// The skill's parts must agree with each other and with the website.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const names = (dir, ext) =>
  fs
    .readdirSync(path.join(ROOT, dir))
    .filter((f) => f.endsWith(ext))
    .map((f) => f.slice(0, -ext.length))
    .sort();
const SKIP = new Set(['node_modules', 'dist', '.git', '.nv', 'videos', '.DS_Store']);
const walk = (dir) =>
  fs
    .readdirSync(path.join(ROOT, dir), { withFileTypes: true })
    .filter((e) => !SKIP.has(e.name))
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

const styles = names('skills/explanatory-videos/assets/styles', '.css');

test('SKILL.md follows the Agent Skills format', () => {
  const skill = read('skills/explanatory-videos/SKILL.md');
  const field = (k) => new RegExp(`^${k}: (.+)$`, 'm').exec(skill.split('---')[1])?.[1] ?? '';
  assert.match(skill, /^---\nname: /); // some agents don't accept a blank line here
  assert.equal(field('name'), 'explanatory-videos');
  assert.ok(field('description').length > 0 && field('description').length <= 1024);
  assert.ok(field('compatibility').length <= 500);
  assert.ok(skill.split('\n').length < 500);
});

test('every style has a guide, a row in SKILL.md, a sample and a place on the website', () => {
  assert.deepEqual(names('skills/explanatory-videos/references/styles', '.md'), styles);
  const listed = [...read('website/src/styles.ts').matchAll(/\bid: '([\w-]+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(listed, styles);
  for (const s of styles) {
    assert.match(read('skills/explanatory-videos/SKILL.md'), new RegExp(`\\b${s}\\b`), `${s} is missing from SKILL.md`);
    for (const f of [`${s}.mp4`, `${s}.jpg`, `${s}-small.jpg`])
      assert.ok(fs.existsSync(path.join(ROOT, 'website/public/media', f)), `website/public/media/${f} is missing`);
  }
});

test('all style samples explain the blue sky, each in its own words', () => {
  const stories = styles.map((s) => {
    const spec = JSON.parse(read(`website/samples/${s}.json`));
    assert.equal(spec.style, s);
    const story = spec.beats.map((b) => b.say).join(' ');
    for (const word of ['sky', 'blue']) assert.match(story, new RegExp(word, 'i'), `${s} never says "${word}"`);
    return story;
  });
  assert.equal(new Set(stories).size, styles.length);
});

test('every style has its own staging, narrator, music and sounds', () => {
  const data = styles.map((s) => {
    assert.ok(fs.existsSync(path.join(ROOT, `skills/explanatory-videos/assets/styles/${s}.js`)), `${s}.js is missing`);
    return JSON.parse(read(`skills/explanatory-videos/assets/styles/${s}.json`));
  });
  for (const pick of [(d) => d.voice.about, (d) => d.voice.kokoro + d.voice.speed, (d) => d.music, (d) => d.sounds])
    assert.equal(new Set(data.map((d) => JSON.stringify(pick(d)))).size, styles.length);
});

test('files named in the instructions exist', () => {
  const inSkill = ['skills/explanatory-videos/SKILL.md', ...walk('skills/explanatory-videos/references')];
  for (const f of ['AGENTS.md', 'README.md', ...inSkill])
    for (const [, p] of read(f).matchAll(/`((?:references|scripts|assets|website|skills)\/[\w./-]+)`/g)) {
      const found = [inSkill.includes(f) ? '' : '.', 'skills/explanatory-videos'].some(
        (base) => base && fs.existsSync(path.join(ROOT, base, p)),
      );
      assert.ok(found, `${f} names ${p}, which does not exist`);
    }
});

test('the skill works on its own, without the rest of this folder', () => {
  for (const f of walk('skills/explanatory-videos').filter((f) => /\.(mjs|js|css|html|md)$/.test(f)))
    assert.doesNotMatch(
      read(f),
      /website\/|tests\/|package-lock|skills\/explanatory-videos/,
      `${f} refers to something outside the skill`,
    );
});

test('no API keys or sign-ins in the folder', () => {
  const key =
    /\b(?:sk_[0-9a-f]{32,}|ap2_[\w-]{20,}|sk-[\w-]{20,}|gh[pousr]_\w{30,})|^\s*\w*(?:API_KEY|TOKEN|SECRET)[ \t]*=[ \t]*[^\s'"]/m;
  const ignored = new Set(['.env', 'auth.json']); // listed in .gitignore
  for (const f of walk('.')) {
    if (ignored.has(path.basename(f)) || /\.(mp4|jpg|png|woff2|zip)$/.test(f)) continue;
    assert.doesNotMatch(read(f), key, `${f} looks like it holds a key`);
  }
});

test('tests and videos use the same browser version', () => {
  const pin = /playwright@([\d.]+)/.exec(read('skills/explanatory-videos/scripts/lib/util.mjs'))?.[1];
  assert.equal(JSON.parse(read('package.json')).devDependencies.playwright, pin);
});
