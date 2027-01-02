import { execFileSync, spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const HOME = process.env.EXPLANATORY_VIDEOS_HOME || path.join(os.homedir(), '.explanatory-videos');
export const RATE = 48000;
const PLAYWRIGHT = 'playwright@1.63.0';

export class UserError extends Error {}
export const fail = (msg) => {
  throw new UserError(msg);
};
export const hash = (v) => crypto.createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 12);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

// Videos are made in a temporary folder unless the user keeps them in a folder of their own.
export const newFolder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'explanatory-video-'));

function inside(dir, parents) {
  const real = fs.realpathSync(dir);
  return parents.some((p) => fs.existsSync(p) && !path.relative(fs.realpathSync(p), real).startsWith('..'));
}
// A folder the user keeps, and not one that belongs to the system or to an app and may be cleared.
export function lasting(dir) {
  if (inside(dir, [os.tmpdir(), '/tmp', HOME])) return false;
  const [top, next = ''] = path.relative(fs.realpathSync(os.homedir()), fs.realpathSync(dir)).split(path.sep);
  if (top === 'Library') return /^(Mobile Documents|CloudStorage)$/.test(next); // iCloud, Dropbox and others
  return top !== 'AppData' && !/^\.[^.]/.test(top);
}

// Where the user will look for the finished video: the folder they work in, or else Downloads.
export function saveFolder(cwd = process.cwd()) {
  const home = os.homedir();
  const nowhere = [home, path.parse(cwd).root].some((d) => path.relative(d, cwd) === '');
  try {
    fs.accessSync(cwd, fs.constants.W_OK);
    if (!nowhere && lasting(cwd)) return cwd;
  } catch {} // read-only
  const downloads = path.join(home, 'Downloads');
  return fs.existsSync(downloads) ? downloads : home;
}

// Copy `<base>.mp4` and `.srt` out of a folder that won't last, never over an existing file.
export function deliver(base, title, to) {
  if (!to && lasting(path.dirname(base))) return `${base}.mp4`;
  const dir = path.resolve(to || saveFolder());
  fs.mkdirSync(dir, { recursive: true });
  const name = (title || '')
    .replace(/[\\/:*?"<>|\p{C}\s]+/gu, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 80);
  const stem = path.join(dir, name.trim() || path.basename(base));
  let out = stem;
  for (let n = 2; ['.mp4', '.srt'].some((x) => fs.existsSync(out + x)); n++) out = `${stem} ${n}`;
  for (const x of ['.mp4', '.srt']) fs.copyFileSync(base + x, out + x, fs.constants.COPYFILE_EXCL);
  return `${out}.mp4`;
}

// Turns an error from npm, a download, the browser or the system into what to do about it.
/** @type {[RegExp, string][]} */
const CAUSES = [
  [/ENOSPC|no space left/i, 'The disk is full. Ask the user to free some space, then run this again.'],
  [
    /missing dependencies|shared librar|cannot open shared object/i,
    `Linux lacks some libraries the browser needs. Ask the user to run this; it needs administrator rights:\nsudo "${process.execPath}" "${path.join(HOME, 'node_modules/playwright/cli.js')}" install-deps chromium`,
  ],
  [
    /certificate|SELF_SIGNED|UNABLE_TO_(GET|VERIFY)/i,
    'A company network checks the traffic here. Ask the user for its certificate file, and set NODE_EXTRA_CA_CERTS to its path.',
  ],
  [
    /ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ENETUNREACH|EHOSTUNREACH|fetch failed|socket hang up|tunneling|status(?: code)?:? 40[37]|E40[37]/i,
    'The download was blocked, or there is no internet. If you run in a sandbox, run this again with network access. Behind a company proxy, set HTTPS_PROXY to its address.',
  ],
  [
    // Node reports a read-only folder as missing when it makes a folder in it.
    /EACCES|EPERM|EROFS|ENOENT[^\n]* mkdir|permission denied|operation not permitted/i,
    `The system didn't allow this. If you run in a sandbox, run this again outside it: ask the user for that permission once, for every nv command. If it is only that ${HOME} can't be written to, set EXPLANATORY_VIDEOS_HOME to another folder.`,
  ],
];
export function advice(error) {
  const tip = CAUSES.find(([re]) => re.test(error))?.[1];
  return tip ? `\n${tip}\nMore: references/setup.md` : '';
}
export const failed = (what, error) => fail(`${what} failed: ${error.trim().slice(0, 400)}${advice(error)}`);

export function npmInstall(...pkgs) {
  try {
    fs.mkdirSync(HOME, { recursive: true });
    const pkg = path.join(HOME, 'package.json');
    if (!fs.existsSync(pkg)) fs.writeFileSync(pkg, '{"private":true}');
  } catch (e) {
    failed(`Writing to ${HOME}`, e.message);
  }
  const cache = path.join(HOME, 'npm-cache'); // npm would leave hundreds of MB in the user's own
  const r = spawnSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', ...pkgs], {
    cwd: HOME,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    env: { ...process.env, npm_config_cache: cache },
  });
  fs.rmSync(cache, { recursive: true, force: true });
  if (r.status !== 0) failed(`Installing ${pkgs.join(' ')}`, r.stderr || r.error?.message || '');
}

export async function load(name) {
  const req = createRequire(path.join(HOME, 'package.json'));
  return import(pathToFileURL(req.resolve(name)).href);
}
export const installed = (name) => fs.existsSync(path.join(HOME, 'node_modules', name));

// Some systems have an ffmpeg without the usual video format; then use our own.
let found;
export function ffmpegPath() {
  if (found) return found;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' });
  if (r.status === 0 && /libx264 /.test(r.stdout) && / aac /.test(r.stdout)) return (found = 'ffmpeg');
  if (!installed('ffmpeg-static')) return null;
  const own = createRequire(path.join(HOME, 'package.json'))('ffmpeg-static');
  return own && fs.existsSync(own) ? (found = own) : null;
}
export function ffmpeg(args, input) {
  const bin = ffmpegPath() || fail('ffmpeg is missing. Run: nv setup');
  try {
    return execFileSync(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { input, maxBuffer: 1 << 30 });
  } catch (e) {
    const why = String(e.stderr || '').trim() || e.message; // a blocked start leaves nothing in stderr
    fail(`ffmpeg failed: ${why.slice(-500)}${advice(why)}`);
  }
}
export const ffmpegStream = (args) =>
  spawn(ffmpegPath(), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'ignore', 'pipe'] });

// The browser is ready once it has opened here; this file remembers which version that was.
const READY = path.join(HOME, 'browser-ready');
const browserReady = () =>
  installed('playwright') && fs.existsSync(READY) && fs.readFileSync(READY, 'utf8') === PLAYWRIGHT;

// What still has to be downloaded, with rough sizes in MB on disk.
export const missing = (voice) =>
  [
    !browserReady() && ['a browser', 650],
    !ffmpegPath() && ['ffmpeg', 80],
    voice === 'kokoro' && !installed('kokoro-js') && ['the free voice', 600],
  ].filter(Boolean);
const total = (list) => list.reduce((n, [, mb]) => n + mb, 0);
function freeSpace() {
  let dir = HOME;
  while (!fs.existsSync(dir)) dir = path.dirname(dir);
  const s = fs.statfsSync(dir);
  return Math.floor((s.bavail * s.bsize) / 1e6);
}
export function setupNote(voice) {
  const list = missing(voice),
    free = freeSpace();
  if (!list.length) return '';
  const what = list.map(([name, mb]) => `${name} (${mb} MB)`).join(', ');
  const full = free < total(list) + 300 ? ` There is not enough disk space: ${free} MB is free.` : '';
  return `${what}. No administrator rights are needed.${full}`;
}

export async function setup(voice) {
  const need = missing(voice);
  if (need.length && freeSpace() < total(need) + 300) fail(`To download: ${setupNote(voice)}`);
  if (!ffmpegPath()) {
    console.log('Downloading ffmpeg...');
    npmInstall('ffmpeg-static');
    if (!ffmpegPath())
      fail('There is no ready-made ffmpeg for this system. Ask the user to install ffmpeg themselves.');
  }
  if (voice === 'kokoro' && !installed('kokoro-js')) {
    console.log('Downloading the free voice...');
    npmInstall('kokoro-js');
  }
  if (browserReady()) return;
  console.log('Downloading the browser...');
  npmInstall(PLAYWRIGHT);
  const cli = path.join(HOME, 'node_modules/playwright/cli.js');
  const r = spawnSync(process.execPath, [cli, 'install', 'chromium'], { encoding: 'utf8' });
  try {
    await (await launch()).close(); // their own Chrome or Edge will do if the download was blocked
  } catch (e) {
    failed('Opening the browser', r.status === 0 ? e.message : r.stderr || r.stdout);
  }
  fs.writeFileSync(READY, PLAYWRIGHT);
}

export async function launch(opts = {}) {
  const pw = await load('playwright');
  const chromium = pw.chromium || pw.default.chromium;
  let first;
  for (const channel of [undefined, 'chrome', 'msedge'])
    try {
      return await chromium.launch({ ...opts, channel });
    } catch (e) {
      first ||= e;
    }
  throw first;
}

export function loadEnv(dir) {
  for (const f of [path.join(dir, '.env'), path.join(process.cwd(), '.env'), path.join(HOME, '.env')]) {
    if (!fs.existsSync(f)) continue;
    for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
      const m = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (m?.[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
}

// Decode any audio file to mono float samples at RATE.
export function decode(file, filter) {
  const b = ffmpeg([
    '-i',
    file,
    ...(filter ? ['-af', filter] : []),
    '-f',
    'f32le',
    '-ac',
    '1',
    '-ar',
    String(RATE),
    '-',
  ]);
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
}

export function wav(samples, rate = RATE) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + samples.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  return b;
}

export const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]+/gu, '');
// First time (s) at which `phrase` is spoken, at or after `from`. Undefined when absent. "snap#2" is the second time.
export function findCue(words, phrase, from = -1) {
  const [, text, nth] = /^(.*\S)#(\d+)$/.exec(phrase) || [0, String(phrase), 1];
  const want = text.split(/\s+/).map(norm).filter(Boolean);
  if (!want.length) return undefined;
  let left = +nth;
  for (let i = 0; i + want.length <= words.length; i++) {
    if (words[i].start >= from && want.every((w, k) => norm(words[i + k].word) === w) && !--left) return words[i].start;
  }
  return undefined;
}
