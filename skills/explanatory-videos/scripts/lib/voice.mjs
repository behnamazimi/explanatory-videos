import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decode, fail, HOME, hash, installed, norm, RATE, ROOT, readJson } from './util.mjs';

const KEYS = { murf: 'MURF_API_KEY', elevenlabs: 'ELEVENLABS_API_KEY' };

// What the user can choose from, in words for the agent.
export function voiceChoices() {
  const has = (p) => process.env[KEYS[p]];
  const list = Object.keys(KEYS).map((p) => (has(p) ? `${p} (key found)` : `${p} (needs a key: nv key ${p})`));
  return [...list, `kokoro (free, no key${installed('kokoro-js') ? '' : ', 600 MB download: nv setup kokoro'})`].join(
    ', ',
  );
}

// A file for the user to paste their key into, so that it never goes through the chat.
export function keyFile(name) {
  const key = KEYS[name] || fail(`Choose one of: ${Object.keys(KEYS).join(', ')}`);
  const file = path.join(HOME, '.env');
  fs.mkdirSync(HOME, { recursive: true });
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (!new RegExp(`^\\s*(export\\s+)?${key}\\s*=`, 'm').test(old))
    fs.appendFileSync(file, `${old && !old.endsWith('\n') ? '\n' : ''}${key}=\n`);
  fs.chmodSync(file, 0o600);
  return { key, file };
}

export function voiceConfig(v) {
  const cfg = typeof v === 'string' ? { provider: v } : { ...v };
  if (!cfg.provider) fail(`No voice chosen. Ask the user which one, then set "voice" to its name: ${voiceChoices()}`);
  const key = KEYS[cfg.provider];
  if (key && !process.env[key])
    fail(
      `There is no ${key}. Run nv key ${cfg.provider} so the user can add it (never in chat), or ask if the free voice, "kokoro", is fine.`,
    );
  return cfg;
}

export async function provider(name, dir) {
  const file = /[./\\]/.test(name) ? path.resolve(dir, name) : path.join(ROOT, 'scripts/providers', `${name}.mjs`);
  if (!fs.existsSync(file)) fail(`No voice adapter "${name}". See references/voice-adapter.md to add one.`);
  return import(pathToFileURL(file).href);
}

const tokens = (text) => text.split(/\s+/).filter(Boolean);

// The part of a recording that holds speech, without the silence services add around it.
export function speech(a, rate) {
  const loud = (v) => Math.abs(v) > 0.01;
  const first = a.findIndex(loud);
  if (first < 0) return { from: 0, to: a.length };
  return {
    from: Math.max(0, Math.round(first - rate * 0.04)),
    to: Math.min(a.length, Math.round(a.findLastIndex(loud) + rate * 0.1)),
  };
}

// Spread words over [start, end] by length, with pauses after punctuation.
export function estimate(text, start, end) {
  const words = tokens(text);
  const w = words.map((x) => x.length + 2 + (/[.!?:]$/.test(x) ? 5 : /[,;]$/.test(x) ? 3 : 0));
  const k = (end - start) / w.reduce((a, b) => a + b, 0);
  let t = start;
  return words.map((word, i) => {
    const at = t;
    t += w[i] * k;
    return { word, start: at, end: at + Math.min(w[i], word.length + 2) * k };
  });
}

// Put provider timings (which may be normalized, e.g. "20%" -> "twenty percent") on the script's own words:
// words that match keep their timing, and whatever is left between two matches shares the gap.
export function alignWords(text, timed, dur) {
  if (!timed?.length) return estimate(text, 0, dur);
  const words = tokens(text);
  if (timed.length === words.length) return words.map((word, i) => ({ ...timed[i], word }));
  const out = [];
  let from = 0,
    k = 0;
  const fill = (to, start, end) => {
    if (to > from) out.push(...estimate(words.slice(from, to).join(' '), start, Math.max(end, start + 0.05)));
  };
  words.forEach((word, i) => {
    let j = k;
    while (j < timed.length && j < k + 8 && norm(timed[j].word) !== norm(word)) j++;
    if (!norm(word) || j >= timed.length || j === k + 8) return;
    fill(i, timed[k].start, timed[j].start);
    out.push({ ...timed[j], word });
    from = i + 1;
    k = j + 1;
  });
  fill(words.length, timed[k]?.start ?? out.at(-1)?.end ?? 0, timed.at(-1).end);
  return out;
}

// Voice every beat. Each line is cached, so only changed lines cost credits.
// A draft never voices anything: it uses the lines that are there, and estimates the others.
export async function voiceBeats(spec, dir, cache, draft, style = {}) {
  const silent = spec.voice === 'none' || !spec.beats.some((b) => b.say?.trim());
  draft ||= silent;
  const cfg = draft
    ? typeof spec.voice === 'object'
      ? { ...spec.voice }
      : { provider: spec.voice || 'none' }
    : voiceConfig(spec.voice);
  const mod = draft ? null : await provider(cfg.provider, dir);
  const chosen = !!cfg.id;
  const saved = path.join(cache, `voice-${path.basename(cfg.provider || 'none')}.json`);
  if (!chosen && mod?.defaultVoice && !fs.existsSync(saved))
    fs.writeFileSync(saved, JSON.stringify(await mod.defaultVoice()));
  if (!chosen && fs.existsSync(saved)) cfg.id = readJson(saved).id;
  // Each style has its own narrator, for the services whose voices everyone has. For others the note says who fits.
  const role = style.voice || {},
    fit = typeof role[cfg.provider] === 'string' ? { id: role[cfg.provider] } : role[cfg.provider] || {};
  const { cast, ...usual } = fit;
  if (!cfg.id) Object.assign(cfg, { ...usual, ...cfg });
  cfg.speed ||= role.speed || 1;
  // `who` on a beat picks another speaker, from the video's own "cast" or the style's.
  const lineCfg = (b) => {
    const id = b.who && (spec.cast?.[b.who] || cast?.[b.who] || (cfg.provider === 'kokoro' && role.cast?.[b.who]));
    return { ...cfg, ...(typeof id === 'string' ? { id } : id), ...(b.tone && { tone: b.tone }) };
  };
  let chars = 0,
    guessed = 0;
  const out = [];
  for (const [i, b] of spec.beats.entries()) {
    const text = (b.say || '').trim();
    if (!text) {
      out.push({ dur: 0, words: [], samples: null });
      continue;
    }
    const line = lineCfg(b),
      base = path.join(cache, `say-${hash([line, text])}`);
    if (draft && (silent || !fs.existsSync(`${base}.json`))) {
      const dur = Math.max(0.8, text.length / 14.5 / line.speed);
      out.push({ dur, words: estimate(text, 0, dur), samples: null });
      guessed++;
      continue;
    }
    if (!fs.existsSync(`${base}.json`)) {
      const near = (k) => (spec.beats[k]?.who === b.who ? spec.beats[k]?.say : undefined);
      const r = await mod.synth(text, { ...line, before: near(i - 1), after: near(i + 1) });
      fs.writeFileSync(`${base}.audio`, r.audio);
      fs.writeFileSync(`${base}.json`, JSON.stringify(r.words || null));
      chars += text.length;
    }
    const raw = decode(`${base}.audio`, role.fx),
      { from, to } = speech(raw, RATE);
    const samples = raw.subarray(from, to),
      dur = samples.length / RATE,
      shift = from / RATE;
    if (dur < 0.2) {
      fs.rmSync(`${base}.json`);
      fail(`Voice came back empty for: "${text.slice(0, 60)}"`);
    }
    const words = alignWords(text, readJson(`${base}.json`), raw.length / RATE).map((w) => ({
      word: w.word,
      start: Math.max(0, w.start - shift),
      end: Math.min(dur, w.end - shift),
    }));
    out.push({ dur, words, samples });
  }
  return {
    voices: out,
    label: guessed
      ? `timing estimated${guessed < spec.beats.filter((b) => b.say?.trim()).length ? ` for ${guessed} of the lines` : ''}`
      : silent
        ? 'none'
        : `${path.basename(cfg.provider)} ${cfg.id || ''}`.trim(),
    wanted: !draft && !chosen && !fit.id ? role.about : null,
    chars,
  };
}
