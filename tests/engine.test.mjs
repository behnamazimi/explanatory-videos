import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { play } from '../skills/explanatory-videos/scripts/lib/music.mjs';
import { frameRate, pieces, plan, srt, styleFiles } from '../skills/explanatory-videos/scripts/lib/render.mjs';
import { KIT_NAMES, loudness, mix, sound } from '../skills/explanatory-videos/scripts/lib/sfx.mjs';
import {
  advice,
  deliver,
  findCue,
  lasting,
  newFolder,
  saveFolder,
  UserError,
  wav,
} from '../skills/explanatory-videos/scripts/lib/util.mjs';
import { voiceBeats, voiceChoices } from '../skills/explanatory-videos/scripts/lib/voice.mjs';

const words = (text) => text.split(' ').map((word, i) => ({ word, start: i, end: i + 0.8 }));

test('cues match spoken words, ignoring case and punctuation', () => {
  const w = words('Red passes. Blue scatters, and blue wins');
  assert.equal(findCue(w, 'blue'), 2);
  assert.equal(findCue(w, 'Blue scatters'), 2);
  assert.equal(findCue(w, 'blue', 3), 5);
  assert.equal(findCue(w, 'green'), undefined);
  assert.equal(findCue(w, 'blue#2'), 5);
  assert.equal(findCue(w, 'blue#3'), undefined);
});

test('beats follow each other and leave room for the voice', async () => {
  const voices = [
    { words: words('Why is the sky blue?'), dur: 5 },
    { words: words('Blue scatters.'), dur: 2 },
  ];
  const t = await plan({ beats: [{ title: 'Sky' }, { items: ['Blue'] }] }, voices, '.', '.');
  assert.deepEqual(
    t.scenes.map((s) => s.layout),
    ['title', 'list'],
  );
  assert.equal(t.beats[0].end, t.beats[1].start);
  assert.ok(t.beats[0].end >= 5 && t.total >= 7);
  assert.equal(t.subtitles, 'bottom');
});

test('a sound that cannot be played is reported, and the video goes on without it', async () => {
  const voices = [{ words: words('Hello there'), dur: 2 }];
  const sfx = [
    ['ding', 'goodbye'],
    ['dingg', 'there'],
    ['ding', 'there'],
    ['ding', '1.5'],
  ];
  const t = await plan({ beats: [{ title: 'Hi', sfx }] }, voices, '.', '.');
  assert.equal(t.events.length, 2);
  assert.match(t.problems.join(), /never says "goodbye".*no sound "dingg"/);
});

test('drafts use recorded lines, and never record any', async () => {
  const dir = newFolder();
  const spec = { voice: './fake.mjs', beats: [{ say: 'Hello there.' }, { say: 'Bye.', tone: 'Sad' }] };
  fs.writeFileSync(path.join(dir, 'tone.wav'), wav(new Float32Array(48000).fill(0.5)));
  fs.writeFileSync(
    path.join(dir, 'fake.mjs'),
    `import fs from 'node:fs';
export const synth = async (text, { tone }) => {
  fs.appendFileSync(new URL('log.txt', import.meta.url), text + (tone || '') + ';');
  return { audio: fs.readFileSync(new URL('tone.wav', import.meta.url)), words: null };
};`,
  );
  const voice = (draft) => voiceBeats(spec, dir, dir, draft);
  try {
    assert.match((await voice(true)).label, /^timing estimated$/);
    assert.ok(!fs.existsSync(path.join(dir, 'log.txt')));
    const built = await voice(false),
      draft = await voice(true);
    assert.equal(fs.readFileSync(path.join(dir, 'log.txt'), 'utf8'), 'Hello there.;Bye.Sad;');
    assert.deepEqual(
      draft.voices.map((v) => v.dur),
      built.voices.map((v) => v.dur),
    );
    spec.beats[1].say = 'Goodbye.';
    assert.match((await voice(true)).label, /for 1 of the lines/);
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

test('a rebuild renders only what changed', async () => {
  const beats = (...titles) => titles.map((title) => ({ title, time: 6 }));
  const cut = async (spec) => {
    const voices = spec.beats.map(() => ({ words: [], dur: 0 }));
    return pieces(spec, await plan(structuredClone(spec), voices, '.', '.'), '.', 30);
  };
  const changed = async (a, b) => {
    const old = new Set((await cut(a)).map((p) => p.key));
    return (await cut(b)).filter((p) => !old.has(p.key));
  };
  const spec = { style: 'clean', beats: beats('One', 'Two', 'Three', 'Four', 'Five') };
  const parts = await cut(spec);
  parts.forEach((p, i) => assert.equal(p.a, parts[i - 1]?.b ?? 0));
  assert.equal(parts.at(-1)?.b, 900);
  assert.deepEqual(await changed(spec, spec), []);
  // The scene itself, and the moment around its two cuts.
  const again = await changed(spec, { ...spec, beats: beats('One', 'Two', 'New', 'Four', 'Five') });
  assert.ok(again.every((p) => p.a >= 337 && p.b <= 563));
  assert.equal(again.filter((p) => p.scene === 2).length, parts.filter((p) => p.scene === 2).length);
  // Sounds don't change the picture; the shape of the video changes all of it.
  const loud = spec.beats.map((b) => ({ ...b, sfx: [['ding', '1']] }));
  assert.deepEqual(await changed(spec, { ...spec, beats: loud }), []);
  assert.equal((await changed(spec, { ...spec, size: 'square' })).length, parts.length);
});

test('styles that move in steps are saved at that speed, recordings are not', () => {
  assert.equal(frameRate({ style: 'retro', beats: [{ title: 'Hi' }] }, '.'), 24);
  assert.equal(frameRate({ style: 'retro', beats: [{ clip: 'a.mp4' }] }, '.'), 30);
  assert.equal(frameRate({ style: 'clean', beats: [{ title: 'Hi' }] }, '.'), 30);
  assert.equal(frameRate({ style: 'retro', fps: 60, beats: [{ title: 'Hi' }] }, '.'), 60);
});

test('subtitle files use the SRT format', () => {
  const chunk = { start: 0.5, end: 61.25, words: [{ word: 'Hello' }, { word: 'there.' }] };
  assert.equal(srt([chunk]), '1\n00:00:00,500 --> 00:01:01,250\nHello there.\n');
});

test('unknown styles are reported with the available ones', () => {
  assert.throws(() => styleFiles('nope', '.'), /Available: .*bold.*whiteboard/);
});

test('audio files have a correct header and clip loud samples', () => {
  const b = wav(new Float32Array([0, 2, -2]));
  assert.equal(b.toString('latin1', 0, 4), 'RIFF');
  assert.equal(b.length, 44 + 6);
  assert.equal(b.readInt16LE(46), 32767);
  assert.equal(b.readInt16LE(48), -32767);
});

test('every style has music that plays and sounds that exist', () => {
  const styles = ['bold', 'chat', 'cinema', 'clean', 'comic', 'glyph', 'retro'];
  styles.push('blueprint', 'math', 'papercut', 'pixel', 'sketch', 'terminal', 'walkthrough', 'whiteboard');
  for (const s of styles) {
    const { music, sounds } = styleFiles(s, '.').data;
    const level = play(music, 6).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(level > 0.03 && level < 0.6, `${s}: music level ${level}`);
    for (const name of Object.values(sounds)) if (name) assert.ok(KIT_NAMES.includes(name), `${s}: no sound "${name}"`);
  }
  for (const name of KIT_NAMES)
    assert.ok(
      sound(name, '.').some((v) => Math.abs(v) > 0.05),
      `${name} is silent`,
    );
  assert.notDeepEqual(sound('scatter', '.', 1), sound('scatter', '.'), 'two takes of scatter are the same');
});

test('drawings kept in files are read for every beat', async () => {
  const voices = [1, 2].map(() => ({ words: words('Look here'), dur: 2 }));
  const beats = [{ html: 'art/clean-1.svg' }, { panels: [{ html: 'art/comic-1.svg' }] }];
  await plan({ style: 'comic', beats }, voices, 'website/samples', '.');
  assert.match(beats[0].html, /^<svg/);
  assert.match(beats[1].panels[0].html, /^<svg/);
  await assert.rejects(plan({ beats: [{ html: 'art/none.svg' }] }, voices, '.', '.'), UserError);
});

test('videos made in a temporary folder are saved where the user will look', () => {
  const tmp = newFolder(),
    to = path.join(tmp, 'out'),
    base = path.join(tmp, 'video');
  try {
    for (const x of ['.mp4', '.srt']) fs.writeFileSync(base + x, 'new');
    assert.equal(deliver(base, 'Why? Because: a/b', to), path.join(to, 'Why Because a b.mp4'));
    assert.equal(deliver(base, 'Why? Because: a/b', to), path.join(to, 'Why Because a b 2.mp4'));
    assert.equal(deliver(base, '..', to), path.join(to, 'video.mp4'));
    const fallback = saveFolder(tmp);
    assert.ok([os.homedir(), path.join(os.homedir(), 'Downloads')].includes(fallback));
    assert.equal(saveFolder(os.homedir()), fallback);
    assert.equal(saveFolder(path.parse(tmp).root), fallback);
    assert.ok(lasting('.'));
    for (const d of ['Library/Application Support', 'AppData/Local', '.config']) {
      const own = path.join(os.homedir(), d);
      if (fs.existsSync(own)) assert.ok(!lasting(own), own);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true });
  }
});

test('a voice is never chosen without asking', async () => {
  const saved = { ...process.env };
  const build = (voice) => voiceBeats({ voice, beats: [{ say: 'Hello.' }] }, '.', '.', false);
  try {
    delete process.env.MURF_API_KEY;
    assert.match(voiceChoices(), /murf \(needs a key/);
    await assert.rejects(build('murf'), /There is no MURF_API_KEY/);
    process.env.MURF_API_KEY = 'x';
    assert.match(voiceChoices(), /murf \(key found\)/);
    await assert.rejects(build(undefined), /No voice chosen/);
    assert.equal((await voiceBeats({ beats: [{ title: 'Silent' }] }, '.', '.', false)).voices[0].dur, 0);
  } finally {
    process.env = saved;
  }
});

test('errors from other programs come with a next step', () => {
  for (const [error, tip] of [
    ['npm error code ENOTFOUND', /network access/],
    ["EACCES: permission denied, mkdir '/x'", /EXPLANATORY_VIDEOS_HOME/],
    ["ENOENT: no such file or directory, mkdir '/x'", /sandbox/], // a read-only folder, in Node's words
    ['spawnSync ffmpeg EPERM', /sandbox/],
    ['ENOSPC: no space left on device', /disk is full/],
    ['Host system is missing dependencies to run browsers', /install-deps/],
    ['SELF_SIGNED_CERT_IN_CHAIN', /NODE_EXTRA_CA_CERTS/],
  ])
    assert.match(advice(String(error)), /** @type {RegExp} */ (tip));
  assert.equal(advice('beats is empty'), '');
});

test('voice, music and effects keep their distance, however loud they come in', () => {
  const tone = (secs, gain, hz = 440) =>
    Float32Array.from({ length: secs * 48000 }, (_, i) => gain * Math.sin((i / 48000) * 2 * Math.PI * hz));
  const part = (a, from, to) => loudness(a.subarray(from * 48000, to * 48000));
  for (const [voice, tune] of [
    [0.02, 0.9],
    [0.8, 0.01],
  ]) {
    const voices = [{ at: 4, dur: 4, samples: tone(4, voice) }];
    const all = { total: 12, dir: '.', events: [] };
    const talk = part(mix({ ...all, voices }), 5, 7);
    const full = mix({ ...all, voices: voices.map((v) => ({ ...v, samples: tone(4, 0) })), music: tone(12, tune) });
    assert.ok(Math.abs(talk + 20) < 0.5, `voice at ${talk}`);
    assert.ok(Math.abs(part(full, 0.5, 3) - talk + 12) < 0.5, 'music in a pause');
    assert.ok(Math.abs(part(full, 5, 7) - talk + 18) < 0.5, 'music under the voice');
  }
  const boom = [{ t: 5, name: 'boom', gain: 3 }];
  const quiet = mix({ total: 12, dir: '.', events: boom, voices: [{ at: 4, dur: 4, samples: tone(4, 0) }] });
  assert.ok(part(quiet, 5, 5.5) < -27, 'an effect covers the voice');
});

test('a reaction to the last message can be seen', async () => {
  const voices = [{ words: words('Exactly.'), dur: 1 }];
  const t = await plan({ style: 'chat', beats: [{ who: 'nora', say: 'Exactly.', react: '👍' }] }, voices, '.', '.');
  assert.ok(t.total - t.scenes[0].lines[0].end > 1.5);
});

test('with Murf, every style has a narrator of its own, and a missing tone is no reason to stop', async (c) => {
  const dir = newFolder(),
    sent = [],
    tone = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i / 10) / 2);
  const { MURF_API_KEY } = process.env;
  process.env.MURF_API_KEY = 'test';
  c.mock.method(globalThis, 'fetch', async (_, { body }) => {
    sent.push(JSON.parse(body));
    if (sent.at(-1).voiceId === 'gone')
      return Response.json({ errorMessage: 'Invalid voice_id gone' }, { status: 400 });
    if (sent.at(-1).style) return new Response('unknown style', { status: 400 });
    return Response.json({ encodedAudio: wav(tone).toString('base64') });
  });
  c.mock.method(console, 'log', () => {});
  try {
    const voice = (spec, name) => voiceBeats({ voice: 'murf', ...spec }, dir, dir, false, styleFiles(name, '.').data);
    const r = await voice({ beats: [{ say: 'Hello there.' }] }, 'retro');
    assert.equal(r.wanted, null);
    assert.match(sent[0].voiceId, /^en-UK-/);
    assert.ok(sent[0].style && !sent[1].style);
    await voice({ voice: { provider: 'murf', id: 'en-US-natalie' }, beats: [{ say: 'Hello again.' }] }, 'retro');
    assert.equal(sent.at(-1).voiceId, 'en-US-natalie');
    assert.ok(!sent.at(-1).style, 'the tone of another voice');
    const gone = voice({ voice: { provider: 'murf', id: 'gone' }, beats: [{ say: 'Hello.' }] }, 'retro');
    await assert.rejects(gone, /nv voices murf/);
  } finally {
    if (MURF_API_KEY === undefined) delete process.env.MURF_API_KEY;
    else process.env.MURF_API_KEY = MURF_API_KEY;
    fs.rmSync(dir, { recursive: true });
  }
});
