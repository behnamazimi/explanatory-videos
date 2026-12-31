import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { play } from '../skills/explanatory-videos/scripts/lib/music.mjs';
import { plan, srt, styleFiles } from '../skills/explanatory-videos/scripts/lib/render.mjs';
import { KIT_NAMES, sound } from '../skills/explanatory-videos/scripts/lib/sfx.mjs';
import {
  advice,
  deliver,
  findCue,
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

test('a sound cue the voice never says is reported', async () => {
  const voices = [{ words: words('Hello there'), dur: 2 }];
  await assert.rejects(plan({ beats: [{ title: 'Hi', sfx: [['ding', 'goodbye']] }] }, voices, '.', '.'), UserError);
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
  const styles = ['bold', 'chat', 'cinema', 'clean', 'comic', 'retro'];
  styles.push('blueprint', 'math', 'papercut', 'pixel', 'terminal', 'whiteboard');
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
    ['ENOSPC: no space left on device', /disk is full/],
    ['Host system is missing dependencies to run browsers', /install-deps/],
    ['SELF_SIGNED_CERT_IN_CHAIN', /NODE_EXTRA_CA_CERTS/],
  ])
    assert.match(advice(String(error)), /** @type {RegExp} */ (tip));
  assert.equal(advice('beats is empty'), '');
});
