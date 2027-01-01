#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { look, open, record } from './lib/record.mjs';
import { encode, ends, plan, sheet, srt, stage, strip, styleFiles } from './lib/render.mjs';
import { styled } from './lib/sfx.mjs';
import {
  advice,
  deliver,
  fail,
  ffmpeg,
  lasting,
  loadEnv,
  missing,
  newFolder,
  RATE,
  readJson,
  setup,
  setupNote,
  UserError,
} from './lib/util.mjs';
import { keyFile, provider, voiceBeats, voiceChoices, voiceConfig } from './lib/voice.mjs';

const HELP = `nv setup [kokoro]             download what is missing, and the free voice if they chose it
nv new                        make a temporary folder to work in, and list the voices to choose from
nv key <murf|elevenlabs>      open the file where the user pastes their key
nv look <url|video.json>      list clickable things on the page (after running all "do" steps)
nv login <url> [auth.json]    let the user sign in by hand, save the session
nv voices <provider> [words]  list the voices that match all the words
nv voice <video.json>         record the narration, before there are any pictures
nv draft <video.json>         free preview: two frames of every beat
nv strip <video.json> <beat>  twelve frames of one beat, to check how it moves
nv still <video.json> <beat>  one full-size frame
nv build <video.json> [folder] final video and subtitles, saved in that folder or where the user will look`;

async function read(file) {
  const abs = path.resolve(file || fail(HELP)),
    dir = path.dirname(abs);
  let spec;
  try {
    spec = readJson(abs);
  } catch (e) {
    fail(`Cannot read ${file}: ${e.message}`);
  }
  if (!spec.beats?.length) fail('"beats" is empty');
  loadEnv(dir);
  const cache = path.join(dir, '.nv');
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(path.join(cache, '.gitignore'), '*\n');
  return { spec, dir, cache, base: path.join(dir, path.basename(abs, '.json')) };
}

async function prepare(file, draft) {
  const p = await read(file);
  const style = styleFiles(p.spec.style || 'clean', p.dir).data;
  const v = await voiceBeats(p.spec, p.dir, p.cache, draft, style);
  const timeline = await plan(p.spec, v.voices, p.dir, p.cache);
  return { ...p, ...v, timeline, style };
}

function report({ timeline, voices, label, chars, wanted }, st, title = 'Fix') {
  const notes = [...timeline.problems, ...st.info.problems, ...st.errors.map((e) => `page error: ${e}`)];
  timeline.beats.forEach((b, i) => {
    const v = voices[i],
      wpm = v.samples && v.words.length > 5 ? (v.words.length / v.dur) * 60 : 0;
    if (wpm > 290 || (wpm && wpm < 90))
      notes.push(`beat ${b.n}: voice pace is ${Math.round(wpm)} words/min, listen to it`);
    if (v.dur && b.end - b.start > v.dur + 3.5)
      notes.push(`beat ${b.n}: ${(b.end - b.start - v.dur).toFixed(1)}s without voice`);
  });
  console.log(
    `${timeline.total.toFixed(1)}s, ${timeline.beats.length} beats, voice: ${label}${chars ? `, ${chars} new characters voiced` : ''}`,
  );
  cast(wanted);
  console.log(notes.length ? `${title}:\n- ${[...new Set(notes)].join('\n- ')}` : 'No problems found.');
}

function cast(wanted) {
  if (wanted)
    console.log(`This style's narrator: ${wanted}. To cast one, list voices with nv voices and set "voice".id.`);
}

const commands = {
  async setup(voice) {
    await setup(voice);
    if (voice === 'kokoro') await (await provider(voice)).voices();
    loadEnv(process.cwd());
    console.log(`Ready. Voices: ${voiceChoices()}`);
  },
  new() {
    loadEnv(process.cwd());
    const need = setupNote();
    console.log(`Folder: ${newFolder()}\nVoices: ${voiceChoices()}`);
    if (need) console.log(`First use: ask the user if you may download ${need} Then run: nv setup`);
  },
  async key(name) {
    const { key, file } = keyFile(name);
    const [app, ...flags] = { darwin: ['open', '-t'], win32: ['notepad'] }[process.platform] || ['xdg-open'];
    const opened = await new Promise((resolve) => {
      const p = spawn(app, [...flags, file], { detached: true, stdio: 'ignore' });
      p.on('error', () => resolve(false)).on('spawn', () => resolve(true));
    });
    console.log(
      `${opened ? 'Opened' : 'Ask the user to open'} ${file}\nThe user pastes the key after ${key}= and saves. Then check it with: nv voices ${name}`,
    );
  },
  async look(target = fail(HELP), auth) {
    if (/^https?:/.test(target)) {
      const rig = await open({ auth }, process.cwd());
      await rig.page.goto(target, { waitUntil: 'load' });
      await rig.page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
      console.log(await look(rig.page));
      await rig.browser.close();
      return;
    }
    const { spec, dir, cache } = await read(target);
    const beats = spec.beats
      .filter((b) => b.do)
      .map((b) => ({ do: b.do.map((a) => (a.at(-1)?.cue ? a.slice(0, -1) : a)) }));
    if (!beats.length) fail('No "do" steps in this file');
    console.log(
      await record(
        spec,
        beats,
        beats.map(() => ({ words: [] })),
        dir,
        cache,
        { fast: true, keepOpen: look },
      ),
    );
  },
  async login(url = fail(HELP), file = 'auth.json') {
    const rig = await open({ viewport: [1280, 800] }, process.cwd(), { headless: false });
    await rig.page.goto(url);
    console.log('A browser is open. Sign in, then close the window.');
    let open_ = true;
    rig.page.on('close', () => (open_ = false));
    while (open_) {
      await rig.ctx.storageState({ path: file }).catch(() => {});
      await new Promise((r) => setTimeout(r, 1000));
    }
    fs.chmodSync(file, 0o600);
    await rig.browser.close();
    console.log(`Saved ${file}. It holds a live session: keep it out of git.`);
  },
  async voices(name, ...words) {
    loadEnv(process.cwd());
    const cfg = voiceConfig(name),
      mod = await provider(cfg.provider, process.cwd());
    const all = (await mod.voices(words[0] || '')).filter((v) =>
      words.every((w) => `${v.id} ${v.about}`.toLowerCase().includes(w.toLowerCase())),
    );
    console.log(
      all
        .slice(0, 25)
        .map((v) => `${v.id}  ${v.about}`)
        .join('\n') + (all.length > 25 ? `\n(+${all.length - 25} more, add a filter)` : ''),
    );
  },
  async voice(file) {
    const { spec, dir, cache, base } = await read(file);
    const style = styleFiles(spec.style || 'clean', dir).data;
    const v = await voiceBeats(spec, dir, cache, false, style);
    const lead = style.lead ?? 0.25,
      pad = lead + (style.gap ?? 0.35);
    const parts = [];
    let total = style.intro || 0;
    v.voices.forEach((x, i) => {
      const b = spec.beats[i],
        len = (x.samples ? x.dur + pad : (b.time ?? 2.5)) + (b.hold || 0);
      total += len;
      if (!x.samples) return;
      console.log(`${i + 1}  ${x.dur.toFixed(1)}s  ${b.say}`);
      parts.push(x.samples, new Float32Array(Math.round(pad * RATE)));
    });
    if (!parts.length) fail('There are no lines to voice');
    const pcm = Buffer.concat(parts.map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)));
    const out = `${base}-voice.m4a`;
    ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5', out], pcm);
    console.log(
      `Voice: ${v.label}, ${v.chars} new characters voiced. The video will be about ${Math.round(total)}s, pauses included.`,
    );
    cast(v.wanted);
    console.log(`Narration: ${out}`);
  },
  async draft(file) {
    const p = await prepare(file, true),
      st = await stage(p.spec, p.timeline, p.dir);
    await sheet(st, ends(p.timeline.beats), `${p.base}-sheet.jpg`);
    report(p, st);
    console.log(`${p.base}-sheet.jpg`);
    await st.browser.close();
  },
  async strip(file, n) {
    const p = await prepare(file, true),
      b = p.timeline.beats[n - 1] || fail(`There is no beat ${n}`),
      st = await stage(p.spec, p.timeline, p.dir);
    await sheet(st, strip(b), `${p.base}-${n}-strip.jpg`);
    console.log(`${p.base}-${n}-strip.jpg`);
    await st.browser.close();
  },
  async still(file, n) {
    const p = await prepare(file, true),
      st = await stage(p.spec, p.timeline, p.dir);
    const b = p.timeline.beats[n - 1] || fail(`There is no beat ${n}`),
      out = `${p.base}-${n}.jpg`;
    fs.writeFileSync(out, await st.shot(Math.max(b.start, b.end - 0.45)));
    console.log(out);
    await st.browser.close();
  },
  async build(file, folder) {
    const p = await prepare(file, false),
      st = await stage(p.spec, p.timeline, p.dir);
    await sheet(st, ends(p.timeline.beats), `${p.base}-sheet.jpg`);
    await st.browser.close();
    const all = [...p.timeline.events, ...st.info.events]
      .filter((e) => p.spec.sfx !== false || e.asked)
      .map((e) => ({ ...e, hit: e.name === 'hit', name: styled(e.name, p.style.sounds) }));
    const events = thin(all.filter((e) => e.name));
    let next = 0.25;
    const made = await encode(p.spec, p.timeline, p.voices, events, p.dir, p.cache, `${p.base}.mp4`, st.served, (f) => {
      if (f >= next) {
        console.log(`${Math.round(next * 100)}%`);
        next += 0.25;
      }
    });
    fs.writeFileSync(`${p.base}.srt`, srt(p.timeline.chunks));
    report(p, st, 'The video is ready. Could be better');
    if (made.fresh < made.scenes)
      console.log(`Rendered ${made.fresh} of ${made.scenes} scenes. The rest had not changed.`);
    const video = deliver(p.base, p.spec.title, folder);
    console.log(`Video: ${video}\nSheet: ${p.base}-sheet.jpg`);
    if (!lasting(path.dirname(video)))
      console.log('That folder may be cleared. Build without naming a folder to save in Downloads.');
  },
};

// Drop automatic sounds that would pile up on each other. The key moment is never the one to go.
function thin(events) {
  const out = [],
    hits = events.filter((e) => e.hit);
  for (const e of events.sort((a, b) => a.t - b.t)) {
    const extra = !e.asked && !e.hit && e.name !== 'key';
    if (extra && [...out, ...hits].some((o) => o.name !== 'key' && Math.abs(e.t - o.t) < 0.22)) continue;
    out.push(e);
  }
  return out;
}

const [cmd, ...args] = process.argv.slice(2);
try {
  if (!commands[cmd]) fail(HELP);
  if (!['setup', 'new', 'key', 'voices'].includes(cmd) && missing().length)
    fail(`Not set up yet. Ask the user if you may download ${setupNote()} Then run: nv setup`);
  await commands[cmd](...args);
  process.exit(0);
} catch (e) {
  console.error(e instanceof UserError ? e.message : e.stack + advice(e.message));
  process.exit(1);
}
