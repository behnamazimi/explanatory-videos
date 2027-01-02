import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { play } from './music.mjs';
import { clip, record } from './record.mjs';
import { known, mix } from './sfx.mjs';
import {
  decode,
  fail,
  ffmpeg,
  ffmpegStream,
  findCue,
  HOME,
  hash,
  installed,
  launch,
  npmInstall,
  RATE,
  ROOT,
  readJson,
  wav,
} from './util.mjs';

export const SIZES = { landscape: [1920, 1080], vertical: [1080, 1920], square: [1080, 1080] };

export function styleFiles(name, dir) {
  const own = path.resolve(dir, name.endsWith('.css') ? name : `${name}.css`);
  const css = fs.existsSync(own) ? own : path.join(ROOT, 'assets/styles', `${name}.css`);
  if (!fs.existsSync(css)) {
    fail(
      `No style "${name}". Available: ${fs
        .readdirSync(path.join(ROOT, 'assets/styles'))
        .filter((f) => f.endsWith('.css'))
        .map((f) => f.slice(0, -4))
        .join(', ')}`,
    );
  }
  const json = css.replace(/\.css$/, '.json');
  return { css, js: css.replace(/\.css$/, '.js'), data: fs.existsSync(json) ? readJson(json) : {} };
}

const layoutOf = (b, style) =>
  b.layout ||
  Object.entries(style.scenes || {}).find(([key]) => b[key] != null)?.[1] ||
  (b.do || b.clip
    ? 'screen'
    : b.html || b.js
      ? 'html'
      : b.code
        ? 'code'
        : b.image
          ? 'image'
          : b.value
            ? 'stat'
            : b.left
              ? 'compare'
              : b.items
                ? b.items[0]?.value != null
                  ? 'bars'
                  : 'list'
                : b.title
                  ? 'title'
                  : null);

// Turn beats + voices + footage into scenes on one clock.
export async function plan(spec, voices, dir, cache) {
  const scenes = [],
    events = [],
    said = [],
    beats = [],
    problems = [];
  for (const [i, beat] of spec.beats.entries())
    for (const b of [beat, ...(beat.panels || [])]) {
      if (!/^[^<\n]+\.(html|svg)$/.test(b.html || '')) continue;
      const f = path.resolve(dir, b.html);
      if (!fs.existsSync(f)) fail(`Beat ${i + 1}: ${b.html} not found`);
      b.html = fs.readFileSync(f, 'utf8');
    }
  const style = styleFiles(spec.style || 'clean', dir).data,
    TAIL = style.gap ?? 0.35,
    base = style.lead ?? 0.25;
  let t = 0;
  for (let i = 0; i < spec.beats.length; i++) {
    const b = spec.beats[i];
    // Some styles can show a plain spoken line by themselves, each on its own or all in one scene.
    const plain = style.plain && (style.plain.each || !scenes.length) ? style.plain.scene : null,
      layout = b.layout || (style.plain?.all && !b.do && !b.clip ? plain : layoutOf(b, style) || plain);
    if (!layout && !scenes.length) fail('The first beat needs something to show: a layout, "do" or "clip".');
    let group = [i],
      rec = null;
    if (b.do) {
      while (spec.beats[i + 1]?.do) group.push(++i);
      rec = await record(
        spec,
        group.map((k) => spec.beats[k]),
        group.map((k) => voices[k]),
        dir,
        cache,
      );
    } else if (b.clip) rec = clip(b, dir, cache);
    const sc = layout
      ? {
          n: group[0] + 1,
          layout,
          beat: b,
          start: t,
          words: [],
          lines: [],
          ...(rec && { ratio: rec.ratio, frames: [], cursor: [], clicks: [], focus: [] }),
        }
      : scenes.at(-1);
    if (layout) scenes.push(sc);
    group.forEach((k, j) => {
      const LEAD = k || rec ? base : base + (style.intro || 0); // time for an opening, such as a countdown
      const beat = spec.beats[k],
        v = voices[k],
        start = t;
      const talk = v.dur ? LEAD + v.dur + TAIL : 0;
      let len = Math.max(talk, 0) || (rec ? 0 : (b.time ?? 2.5));
      if (rec) {
        const [a, z] = rec.spans[j],
          took = z - a;
        const speed = rec.cued || !talk ? 1 : Math.max(1, Math.min(1.6, took / talk));
        len = Math.max(len, took / speed);
        const map = (x) => start + (x - a) / speed,
          inside = (x) => x >= a - 0.001 && (j === group.length - 1 || x < z);
        const before = rec.frames.filter((f) => f.t < a).at(-1);
        if (before) sc.frames.push({ ...before, t: start });
        for (const key of ['frames', 'cursor', 'clicks', 'focus'])
          sc[key].push(...rec[key].filter((f) => inside(f.t)).map((f) => ({ ...f, t: map(f.t) })));
        events.push(
          ...rec.clicks.filter((c) => inside(c.t)).map((c) => ({ t: map(c.t), name: 'click' })),
          ...rec.keys.filter(inside).map((c) => ({ t: map(c), name: 'key', gain: 0.5 })),
        );
      }
      len += beat.hold || 0;
      // A reaction comes after the last words, and needs a moment to be seen.
      if (beat.react && k === spec.beats.length - 1) len = Math.max(len, LEAD + v.dur + 1.7);
      const words = v.words.map((w) => ({ word: w.word, start: start + LEAD + w.start, end: start + LEAD + w.end }));
      sc.words.push(...words);
      sc.lines.push({ start: start + LEAD, end: start + LEAD + v.dur, words, beat });
      said.push(words);
      for (const [name, cue] of beat.sfx || []) {
        const secs = /^\d+(\.\d+)?$/.test(cue) ? start + +cue : undefined,
          at = cue == null ? start + 0.1 : typeof cue === 'number' ? secs : (findCue(words, cue) ?? secs);
        // A video without one of its sounds is better than no video.
        if (at == null) problems.push(`beat ${k + 1}: no "${name}" sound, the voice never says "${cue}"`);
        else if (!known(name, dir)) problems.push(`beat ${k + 1}: there is no sound "${name}"`);
        else events.push({ t: at, name, asked: true });
      }
      beats.push({ n: k + 1, start, end: (t = start + len), voiceAt: start + LEAD });
      sc.end = t;
    });
  }
  const parts = spec.parts && path.resolve(dir, spec.parts);
  if (parts && !fs.existsSync(parts)) fail(`${spec.parts} not found`);
  return {
    title: spec.title,
    parts: parts && fs.readFileSync(parts, 'utf8'),
    scenes,
    events,
    beats,
    problems,
    total: t,
    chunks: chunk(said),
    sounds: style.sounds,
    subtitles: spec.subtitles ?? style.subtitles ?? 'top',
  };
}

// Break narration into short, even subtitle lines, preferring punctuation.
const LINE = 48;
function split(words) {
  const len = (a) => a.reduce((n, w) => n + w.word.length + 1, 0);
  if (words.length < 2 || len(words) <= LINE) return [words];
  let best = 1,
    low = Infinity;
  for (let i = 1; i < words.length; i++) {
    const cost =
      Math.abs(len(words.slice(0, i)) - len(words.slice(i))) -
      (/[.!?]$/.test(words[i - 1].word) ? 60 : /[,;:]$/.test(words[i - 1].word) ? 18 : 0);
    if (cost < low) {
      low = cost;
      best = i;
    }
  }
  return [...split(words.slice(0, best)), ...split(words.slice(best))];
}
function chunk(said) {
  const out = said
    .flatMap((w) => (w.length ? split(w) : []))
    .map((words) => ({ words, start: words[0].start - 0.05, end: words.at(-1).end + 0.25 }));
  out.forEach((c, i) => {
    if (out[i + 1]) c.end = Math.min(c.end, out[i + 1].start);
  });
  return out;
}

export function srt(chunks) {
  const ts = (s) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 23).replace('.', ',');
  return chunks
    .map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.words.map((w) => w.word).join(' ')}\n`)
    .join('\n');
}

// Extra drawing tools a scene can ask for with "use". Installed the first time one is needed.
const TOOLS = {
  three: ['three', 'build/three.module.js', 'THREE'],
  d3: ['d3', 'dist/d3.min.js'],
  rough: ['roughjs', 'bundled/rough.js'],
  gsap: ['gsap', 'dist/gsap.min.js'],
  lottie: ['lottie-web', 'build/player/lottie_svg.min.js'],
};
async function addTools(page, spec) {
  for (const name of new Set(spec.beats.flatMap((b) => b.use || []))) {
    const [pkg, file, module] =
      TOOLS[name] || fail(`Unknown tool "${name}". Available: ${Object.keys(TOOLS).join(', ')}`);
    if (!installed(pkg)) {
      console.log(`Installing ${pkg}...`);
      npmInstall(pkg);
    }
    const url = `/lib/${pkg}/${file}`;
    if (module)
      await page.evaluate(
        async ([u, g]) => {
          window[g] = await import(u);
        },
        [url, module],
      );
    else await page.addScriptTag({ url });
  }
  for (const js of new Set(spec.beats.map((b) => b.js).filter(Boolean)))
    await page.addScriptTag({ url: `/file/${encodeURIComponent(js)}` });
}

const TYPES = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
};

// A browser page showing the video, ready for seek(t).
export async function stage(spec, timeline, dir) {
  const [width, height] = SIZES[spec.size || 'landscape'] || fail(`size must be ${Object.keys(SIZES).join(', ')}`);
  const style = styleFiles(spec.style || 'clean', dir);
  const browser = await launch(),
    page = await browser.newPage({ viewport: { width, height } });
  const errors = [],
    served = new Set(); // the user's files it asked for
  page.on('pageerror', (e) => errors.push(e.message.split('\n')[0]));
  await page.route('http://stage.local/**', (r) => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname);
    const f =
      p === '/style.css'
        ? style.css
        : p === '/style.js'
          ? style.js
          : p.startsWith('/file/')
            ? path.resolve(dir, p.slice(6))
            : p.startsWith('/lib/')
              ? path.join(HOME, 'node_modules', p.slice(5))
              : path.join(ROOT, 'assets', p);
    if (p.startsWith('/file/')) served.add(p.slice(6));
    if (!fs.existsSync(f))
      return p === '/style.js'
        ? r.fulfill({ contentType: 'text/javascript', body: '' })
        : r.fulfill({ status: 404, body: '' });
    return r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto('http://stage.local/stage.html');
  await addTools(page, spec);
  const info = await page.evaluate(
    ([t, i]) => window.start(t, i),
    [timeline, readJson(path.join(ROOT, 'assets/icons.json'))],
  );
  const shot = async (t) => {
    await page.evaluate((x) => window.seek(x), t);
    return page.screenshot({ type: 'jpeg', quality: 93 });
  };
  return { browser, page, shot, info, errors, served, width, height };
}

// The user's own music file: looped if short, faded at the end.
function song(file, total) {
  if (!fs.existsSync(file)) fail(`Music file not found: ${file}`);
  const a = decode(file),
    out = new Float32Array(Math.ceil(total * RATE));
  for (let i = 0; i < out.length; i++) out[i] = a[i % a.length] * 0.16 * Math.min(1, (out.length - i) / RATE / 1.2);
  return out;
}

// An early and a late frame of every beat: enough to judge the whole video.
export const ends = (beats) =>
  beats.flatMap((b) => [
    { n: b.n, at: Math.min(b.voiceAt + 0.45, (b.start + b.end) / 2) },
    { n: b.n, at: Math.max(b.start, b.end - 0.45) },
  ]);
// Twelve frames of one beat, to see it move.
export const strip = (b) =>
  Array.from({ length: 12 }, (_, i) => ({ n: b.n, at: b.start + ((b.end - b.start) * (i + 0.5)) / 12 }));
export async function sheet(st, moments, file) {
  const cell = st.width > st.height ? 400 : 270,
    cols = st.width > st.height ? 4 : 6;
  const shots = [];
  for (const m of moments) {
    shots.push({ ...m, src: (await st.shot(m.at)).toString('base64') });
    for (const text of await st.page.evaluate(() => window.cutOff()))
      st.info.problems.push(`beat ${m.n}: the edge of the frame cuts off "${text}"`);
  }
  const p = await st.browser.newPage({ viewport: { width: cell * Math.min(cols, shots.length), height: 100 } });
  await p.setContent(
    `<style>body{margin:0;display:grid;grid-template-columns:repeat(${Math.min(cols, shots.length)},${cell}px);font:12px sans-serif;background:#222;color:#fff}img{width:100%;display:block}p{margin:2px 6px}</style>${shots.map((s) => `<div><p>${s.n} @ ${s.at.toFixed(1)}s</p><img src="data:image/jpeg;base64,${s.src}"></div>`).join('')}`,
  );
  await p.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 80 });
  await p.close();
}

// Hand-made styles move 24 times a second, so more frames would only repeat. Recordings stay smooth.
export const frameRate = (spec, dir) =>
  spec.fps || (!spec.beats.some((b) => b.do || b.clip) && styleFiles(spec.style || 'clean', dir).data.fps) || 30;

// Cuts the video into parts of a few seconds, each named after everything that decides how it looks. A part that
// was rendered before under the same name is used again. When in doubt, something belongs in the name.
export function pieces(spec, timeline, dir, fps, served = []) {
  const style = styleFiles(spec.style || 'clean', dir),
    read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''),
    code = read(style.js),
    own = !style.css.startsWith(ROOT);
  const digest = (f) => {
    const file = path.resolve(dir, f);
    return fs.existsSync(file) && fs.statSync(file).isFile()
      ? crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex')
      : null;
  };
  const engine = ['stage.js', 'stage.css', 'stage.html', 'icons.json'].map((f) => read(path.join(ROOT, 'assets', f)));
  // Sounds and tones don't change the picture.
  const looks = timeline.scenes.map((s) => JSON.stringify(s, (k, v) => (k === 'sfx' || k === 'tone' ? undefined : v)));
  const files = looks.map((s) => [
    ...new Set([...s.matchAll(/[^\s"'()<>\\=]+\.\w{2,5}\b/g)].map((m) => plainName(m[0].replace(/^\/file\//, '')))),
  ]);
  const named = new Set(files.flat());
  const shared = [
    read(fileURLToPath(import.meta.url)),
    engine,
    read(style.css),
    code,
    style.data,
    [spec.size, fps, timeline.title, timeline.subtitles, timeline.scenes.length],
    // Files only the code of a scene asked for could be in any scene.
    [...served].filter((f) => !named.has(f)).map((f) => [f, digest(f)]),
    /\.total\b/.test(code) && timeline.total,
    own && looks, // a style from outside may look at any scene
  ];
  const base = hash(shared),
    last = timeline.scenes.length - 1,
    end = Math.ceil(timeline.total * fps),
    first = (i) => (i > last ? end : i ? Math.ceil(timeline.scenes[i].start * fps - 1e-6) : 0);
  const about = looks.map((s, i) => [
    s,
    files[i].map(digest),
    /<use\b/.test(s) && timeline.parts,
    style.data.carries && looks.slice(0, i), // earlier scenes stay on screen
    timeline.chunks.filter((c) => c.end > timeline.scenes[i].start && c.start < timeline.scenes[i].end),
  ]);
  return timeline.scenes.flatMap((s, i) => {
    const a = first(i),
      b = first(i + 1),
      near = Math.round(NEAR_CUT * fps),
      whole = b - a < near * 3;
    // Around a cut, the scenes on both sides can show. Further in, only this one does.
    const from = i && !whole ? a + near : a,
      to = i < last && !whole ? b - near : b;
    const count = Math.max(1, Math.round((to - from) / fps / 3));
    const marks = [a, ...Array.from({ length: count }, (_, k) => from + Math.floor(((to - from) * k) / count)), to, b];
    return marks.flatMap((x, k) => {
      const z = marks[k + 1];
      if (!(z > x)) return [];
      const key = hash([
        [base, i, s.start, s.end, x, z, about[i]],
        (whole || x < from) && about[i - 1],
        (whole || z > to) && about[i + 1],
      ]);
      return [{ scene: i, a: x, b: z, key }];
    });
  });
}
const plainName = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

const MOST_BROWSERS = 4;
const NEAR_CUT = 0.75; // seconds: longer than half the longest change of scene in any style
export async function encode(spec, timeline, voices, events, dir, cache, out, served, onProgress) {
  const tmp = fs.mkdtempSync(path.join(cache, 'build-')); // builds may run side by side
  // Sound first, so a mistake there shows before the long part.
  const track = path.join(tmp, 'track.wav');
  const tune =
    spec.music === false || typeof spec.music === 'string' ? null : styleFiles(spec.style || 'clean', dir).data.music;
  const pcm = mix({
    total: timeline.total,
    voices: timeline.beats.map((b, i) => ({ at: b.voiceAt, samples: voices[i].samples, dur: voices[i].dur })),
    events,
    music:
      spec.music && typeof spec.music === 'string'
        ? song(path.resolve(dir, spec.music), timeline.total)
        : tune && play(tune, timeline.total),
    dir,
  });
  fs.writeFileSync(track, wav(pcm));
  const quiet = !pcm.some((v) => Math.abs(v) > 0.001);
  const fps = frameRate(spec, dir),
    store = path.join(cache, 'parts');
  fs.mkdirSync(store, { recursive: true });
  const parts = pieces(spec, timeline, dir, fps, served).map((p) => ({ ...p, file: path.join(store, `${p.key}.mp4`) }));
  const todo = parts.filter((p) => !fs.existsSync(p.file)),
    fresh = new Set(todo.map((p) => p.scene)).size;
  const n = todo.reduce((sum, p) => sum + p.b - p.a, 0);
  const workers = Math.min(
    MOST_BROWSERS,
    Math.max(1, Math.floor(Math.min(os.cpus().length / 2, os.totalmem() / 3e9))),
    todo.length,
    Math.ceil(n / 60),
  );
  let done = 0,
    next = 0;
  const work = async () => {
    const st = await stage(spec, timeline, dir);
    for (let p = todo[next++]; p; p = todo[next++]) {
      const part = path.join(tmp, `${p.key}.mp4`);
      const ff = ffmpegStream([
        '-f',
        'image2pipe',
        '-c:v',
        'mjpeg',
        '-framerate',
        String(fps),
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '17',
        '-maxrate', // film grain would otherwise make huge files
        '8M',
        '-bufsize',
        '16M',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        part,
      ]);
      let err = '';
      ff.stderr.on('data', (d) => (err += d));
      ff.stdin.on('error', () => {});
      const closed = new Promise((r) => ff.on('close', r));
      for (let i = p.a; i < p.b; i++) {
        const jpg = await st.shot(i / fps);
        if (!ff.stdin.write(jpg)) await Promise.race([new Promise((r) => ff.stdin.once('drain', r)), closed]);
        onProgress?.(++done / n);
      }
      ff.stdin.end();
      if (await closed) fail(`ffmpeg failed: ${err.slice(-400)}`);
      fs.renameSync(part, p.file); // only whole parts are kept
    }
    await st.browser.close();
  };
  await Promise.all(Array.from({ length: workers }, work));
  const list = path.join(store, `${path.basename(tmp)}.txt`);
  fs.writeFileSync(list, parts.map((p) => `file '${path.basename(p.file)}'`).join('\n'));
  ffmpeg([
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    list,
    '-i',
    track,
    '-c:v',
    'copy',
    ...(quiet ? [] : ['-af', 'loudnorm=I=-16:TP=-1.5:LRA=11']),
    '-ar',
    String(RATE),
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    out,
  ]);
  fs.rmSync(tmp, { recursive: true });
  fs.rmSync(list);
  // Parts of earlier versions go, unless another build may still be using them.
  const used = new Set(parts.map((p) => p.file));
  for (const f of fs.readdirSync(store).map((x) => path.join(store, x)))
    if (!used.has(f) && Date.now() - fs.statSync(f).mtimeMs > 36e5) fs.rmSync(f, { force: true });
  return { scenes: timeline.scenes.length, fresh };
}
