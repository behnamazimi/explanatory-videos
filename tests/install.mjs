// Slower check, done the way people use the skill: install it with `npx skills` into an empty
// home folder, then use that copy to build an explainer and a recording with the free voice.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { decode, HOME } from '../skills/explanatory-videos/scripts/lib/util.mjs';

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const style = process.argv[2] || 'papercut';
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'nv-home-'));
const downloads = path.join(home, 'Downloads');
fs.mkdirSync(downloads);

// Only the skill is new to this home; the browser and ffmpeg it downloads are reused.
/** @type {NodeJS.ProcessEnv} */
const env = { ...process.env, HOME: home, USERPROFILE: home, EXPLANATORY_VIDEOS_HOME: HOME, DISABLE_TELEMETRY: '1' };
if (!env.PLAYWRIGHT_BROWSERS_PATH) {
  const cache = { darwin: 'Library/Caches', win32: 'AppData/Local' }[process.platform] || '.cache';
  env.PLAYWRIGHT_BROWSERS_PATH = path.join(os.homedir(), cache, 'ms-playwright');
}
const cli = path.join(ROOT, 'node_modules/skills/bin/cli.mjs');
const add = ['add', ROOT, '-g', '-y', '-a', 'claude-code', 'codex'];
await run(process.execPath, [cli, ...add], { cwd: home, env });
const skill = path.join(home, '.claude/skills/explanatory-videos');
assert.ok(fs.existsSync(path.join(skill, 'SKILL.md')), 'not installed for Claude Code');
assert.ok(fs.existsSync(path.join(home, '.agents/skills/explanatory-videos/SKILL.md')), 'not installed for Codex');
assert.ok(!fs.realpathSync(skill).startsWith(fs.realpathSync(ROOT)), 'the installed skill still points at this repo');

const nv = (...args) =>
  process.platform === 'win32'
    ? run('cmd', ['/c', path.join(skill, 'scripts/nv.cmd'), ...args], { cwd: home, env })
    : run('sh', [path.join(skill, 'scripts/nv'), ...args], { cwd: home, env });
await nv('setup', 'kokoro');

// Asked from the home folder, so the work is temporary and the video belongs in Downloads.
async function build(name) {
  const started = await nv('new');
  const at = /^Folder: (.+)$/m.exec(started.stdout)?.[1] || '';
  fs.cpSync(path.join(ROOT, 'website/samples'), at, { recursive: true });
  const file = path.join(at, `${name}.json`);
  // The samples are cast with voices that need a key.
  const spec = { ...JSON.parse(fs.readFileSync(file, 'utf8')), voice: 'kokoro', cast: undefined };
  fs.writeFileSync(file, JSON.stringify(spec));
  const { stdout } = await nv('build', file);
  assert.match(stdout, /No problems found/, stdout);
  const video = /^Video: (.+)$/m.exec(stdout)?.[1] || '';
  assert.equal(path.dirname(video), downloads);
  const sound = decode(video);
  const seconds = sound.length / 48000;
  assert.ok(seconds > 5, `${name}: too short`);
  assert.ok(
    sound.some((v) => Math.abs(v) > 0.1),
    `${name}: silent`,
  );
  assert.match(fs.readFileSync(video.replace(/mp4$/, 'srt'), 'utf8'), /^1\n00:00:0/);
  console.log(`${name}: ${seconds.toFixed(1)}s, ${video}`);

  // A new sound must not render the whole video again, nor change its length.
  spec.beats.at(-1).sfx = [['ding', '0.5']];
  fs.writeFileSync(file, JSON.stringify(spec));
  const again = (await nv('build', file)).stdout;
  assert.match(again, /Rendered 0 of \d+ scenes/, again);
  const second = /^Video: (.+)$/m.exec(again)?.[1] || '';
  assert.ok(Math.abs(decode(second).length / 48000 - seconds) < 0.05, `${name}: the rebuild has another length`);
}

// An agent that can't look at pictures must still hear about words that don't fit.
async function cutOff() {
  const file = path.join(fs.mkdtempSync(path.join(home, 'cut-')), 'video.json');
  const label = (x, text) => `<text x="${x}" y="500" font-size="60">${text}</text>`;
  const html = `<svg viewBox="0 0 1920 1080">${label(200, 'Fits well')}${label(1700, 'Runs off the edge')}</svg>`;
  fs.writeFileSync(file, JSON.stringify({ style, beats: [{ html, full: true, time: 2 }] }));
  const { stdout } = await nv('draft', file);
  assert.match(stdout, /beat 1: the edge of the frame cuts off "Runs off the edge"/, stdout);
  assert.doesNotMatch(stdout, /Fits well/);
}
await Promise.all([build(style), build('recording'), cutOff()]);
