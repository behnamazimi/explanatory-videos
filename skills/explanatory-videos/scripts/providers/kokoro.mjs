import { fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fail, failed, HOME, installed, load, wav } from '../lib/util.mjs';
import { estimate, speech } from '../lib/voice.mjs';

// The voice engine runs in a process of its own: on a Mac its native code aborts whatever process it exits in.
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let engine;
function ask(message) {
  if (!installed('kokoro-js'))
    fail('The free voice is not here yet (600 MB). Ask the user if you may download it, then run: nv setup kokoro');
  engine ||= fork(fileURLToPath(import.meta.url), ['--engine'], { serialization: 'advanced' });
  return new Promise((resolve, reject) => {
    const done = (settle) => (value) => {
      engine.off('message', answered).off('exit', died).off('error', died);
      settle(value);
    };
    const answered = done((r) => (r.error ? reject(r.error) : resolve(r.value)));
    const died = done(() => reject("it doesn't run on this computer. Offer Murf or ElevenLabs"));
    engine.on('message', answered).on('exit', died).on('error', died);
    engine.send(message);
  }).catch((e) => failed('The free voice', e));
}

if (process.argv[2] === '--engine') {
  process.on('disconnect', () => process.kill(process.pid, 'SIGKILL')); // skips the native cleanup that aborts
  let tts;
  process.on('message', async (/** @type {any} */ m) => {
    try {
      const { KokoroTTS } = await load('kokoro-js');
      const start = () => KokoroTTS.from_pretrained(MODEL, { dtype: 'q8', device: 'cpu' });
      tts ||= await start().catch((e) => {
        const cache = path.join(HOME, 'node_modules/@huggingface/transformers/.cache', MODEL);
        if (!/protobuf|JSON/i.test(e.message) || !fs.existsSync(cache)) throw e;
        fs.rmSync(cache, { recursive: true }); // an earlier download was cut off
        throw new Error('the last download was cut off. Run the same command again');
      });
      if (m.voices) return process.send({ value: tts.voices });
      const a = await tts.generate(m.text, { voice: m.id, speed: m.speed });
      process.send({ value: { audio: a.audio, sampling_rate: a.sampling_rate } });
    } catch (e) {
      process.send({ error: [e.message, e.cause?.message].filter(Boolean).join(': ') });
    }
  });
}

// Kokoro gives no timings: voice sentence by sentence and estimate the words inside each.
export async function synth(text, { id = 'af_nova', speed = 1 }) {
  const parts = text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+(?=\S)[^\s]*|$)/g) || [text];
  const chunks = [],
    words = [];
  let n = 0,
    rate = 24000;
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    const a = await ask({ text: p, id, speed });
    rate = a.sampling_rate;
    const { from, to } = speech(a.audio, rate);
    words.push(...estimate(p, (n + rate * 0.04) / rate, (n + to - from - rate * 0.1) / rate));
    chunks.push(a.audio.slice(from, to), new Float32Array(Math.round(rate * 0.2)));
    n += to - from + Math.round(rate * 0.2);
  }
  const all = new Float32Array(n);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  return { audio: wav(all, rate), words };
}

export async function voices() {
  return Object.entries(await ask({ voices: true })).map(([id, v]) => ({
    id,
    about: [v.name, v.gender, v.language].join(' '),
  }));
}
