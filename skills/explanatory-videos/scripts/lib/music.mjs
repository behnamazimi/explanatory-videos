// A small band. A style writes its tune as patterns; this plays it for the length of the video.
import { fail, RATE } from './util.mjs';

const { sin, exp, PI, sign, tanh, min } = Math;
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// "Am", "F#", "Cmaj7" -> semitones from C, low to high.
function chord(name) {
  const m = /^([A-G])([#b]?)(maj7|m7|7|m|sus)?$/.exec(name) || fail(`Unknown chord "${name}"`);
  const root = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const shape = { m: [0, 3, 7], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 7: [0, 4, 7, 10], sus: [0, 5, 7] }[m[3]] || [
    0, 4, 7,
  ];
  return shape.map((n) => root + n);
}
const hz = (semi, octave) => 16.3516 * 2 ** (octave + semi / 12);
const env = (t, a, k) => min(1, t / a) * exp(-t * k);
const tri = (p) => (2 / PI) * Math.asin(sin(p));

let s = 11;
const noise = () => {
  s = (s * 16807) % 2147483647;
  return (s / 2147483647) * 2 - 1;
};
// Each player: [seconds a note lasts, octave, (t, phase, length) => sample]
const PLAYERS = {
  pluck: [0.9, 5, (t, p) => (sin(p) + 0.3 * sin(p * 3.01) * exp(-t * 20)) * env(t, 0.004, 5)],
  marimba: [0.6, 5, (t, p) => (sin(p) + 0.35 * sin(p * 3.93) * exp(-t * 30)) * env(t, 0.003, 9)],
  bells: [1.8, 6, (t, p) => (sin(p) + 0.3 * sin(p * 2.76) * exp(-t * 6)) * env(t, 0.003, 3) * 0.6],
  piano: [
    1.4,
    4,
    (t, p) => (sin(p) + 0.5 * sin(2 * p) + 0.22 * sin(3 * p) + 0.1 * sin(4 * p)) * env(t, 0.005, 3.4) * 0.7,
  ],
  honky: [0.5, 5, (t, p) => (tri(p) + tri(p * 1.012) + 0.3 * sin(3 * p)) * env(t, 0.004, 7) * 0.6],
  square: [0.2, 5, (t, p, d) => sign(sin(p)) * 0.32 * min(1, (d - t) * 60)],
  lead: [0.4, 5, (t, p, d) => tri(p + 0.12 * sin(t * 36)) * 0.6 * min(1, t * 90) * min(1, (d - t) * 20)],
  bass: [0.42, 2, (t, p) => tanh(1.6 * (sin(p) + 0.35 * sin(2 * p))) * env(t, 0.006, 4.5)],
  synth: [0.3, 3, (t, p) => tanh(2 * (tri(p) + 0.4 * tri(2 * p))) * env(t, 0.004, 9) * 0.6],
  pad: [0, 4, (t, p, d) => (sin(p) + 0.5 * sin(p * 1.004) + 0.25 * sin(2 * p)) * min(1, t * 1.4, (d - t) * 1.4) * 0.34],
  drone: [
    0,
    2,
    (t, p, d) =>
      tanh(1.4 * (sin(p) + 0.6 * sin(p * 1.503) + 0.4 * sin(p * 2.006))) *
      (0.8 + 0.2 * sin(t * 1.7)) *
      min(1, t, (d - t) * 1.2) *
      0.5,
  ],
  // A muted upright piano: every partial dies at its own speed, two strings beat against each other, a soft hammer.
  felt: [
    3.2,
    4,
    (t, p) =>
      (sin(p) * exp(-t * 1.5) +
        0.7 * sin(p * 1.0009 + 0.4) * exp(-t * 1.1) +
        0.34 * sin(p * 2.002) * exp(-t * 2.8) +
        0.13 * sin(p * 3.006) * exp(-t * 5) +
        0.05 * sin(p * 4.014) * exp(-t * 9) +
        noise() * 0.05 * exp(-t * 120)) *
      min(1, t / 0.012) *
      0.5,
  ],
  upright: [
    1.5,
    2,
    (t, p) =>
      (sin(p + 0.5 * exp(-t * 18)) * exp(-t * 2) + 0.4 * sin(2 * p) * exp(-t * 3.6) + 0.14 * sin(3 * p) * exp(-t * 7)) *
      min(1, t / 0.014),
  ],
  kick: [0.3, null, (t) => sin(2 * PI * (48 * t + 9 * (1 - exp(-t * 30)))) * exp(-t * 11) * 1.3],
  snare: [0.2, null, (t) => (noise() * 0.6 + sin(2 * PI * 190 * t) * 0.5) * exp(-t * 22)],
  clap: [0.2, null, (t) => noise() * (exp(-t * 28) + (t < 0.03 ? exp(-((t * 100) % 1) * 5) : 0)) * 0.5],
  hat: [0.05, null, (t) => noise() * exp(-t * 85) * 0.35],
  brush: [0.18, null, (t, _, d) => noise() * sin((PI * t) / d) ** 2 * 0.16],
  tock: [0.09, null, (t) => sin(2 * PI * 940 * t) * exp(-t * 70) * 0.6],
};
const HOLD = { pad: true, drone: true };

const AMBIENCE = {
  projector: (t) => noise() * (exp(-((t * 24) % 1) * 7) * 0.7 + 0.1) + sin(2 * PI * 50 * t) * 0.08,
  hum: (t) => (sin(2 * PI * 60 * t) + 0.5 * sin(2 * PI * 120 * t) + 0.2 * sin(2 * PI * 180 * t)) * 0.3 + noise() * 0.03,
  wind: (() => {
    let lo = 0;
    return (t) => (lo += (noise() - lo) * (0.012 + 0.008 * sin(t * 0.9))) * 5;
  })(),
  vinyl: () => (noise() > 0.9993 ? noise() * 1.4 : noise() * 0.03),
};

/**
 * `parts` are [player, pattern, gain]. A pattern is one bar, split evenly; bars after a "|" follow in turn.
 * In it, 0-9 plays that step of the current chord, x a drum, and . nothing.
 * `human` lets a player be up to that many seconds off the beat, and some notes softer than others.
 * @param {{ human?: number, bpm?: number, chords?: string[], parts?: [string, string, number?][], swing?: number,
 *   ambience?: string | [string, number], gain?: number, beats?: number }} tune
 */
export function play(tune, total) {
  const out = new Float32Array(Math.ceil(total * RATE));
  const { bpm = 100, chords = ['C'], parts = [], swing = 0, gain = 0.12, beats = 4, human = 0 } = tune;
  const bar = (60 / bpm) * beats;
  s = 11;
  let h = 5;
  const loose = () => {
    h = (h * 48271) % 2147483647;
    return (h / 2147483647) * 2 - 1;
  };
  for (const [name, pattern, level = 1] of parts) {
    const [ring, octave, wave] = PLAYERS[name] || fail(`No player "${name}". Band: ${Object.keys(PLAYERS).join(', ')}`);
    const bars = pattern.replace(/ /g, '').split('|');
    for (let b = 0; b * bar < total; b++) {
      const steps = bars[b % bars.length],
        tones = chord(chords[b % chords.length]),
        step = bar / steps.length;
      const strike = (at, tone) => {
        const dur = HOLD[name] ? bar * 1.25 : Math.min(ring, total - at);
        const f =
          tone == null || octave == null
            ? 0
            : hz(tones[tone % tones.length] + 12 * Math.floor(tone / tones.length), octave);
        const late = human ? loose() * human : 0,
          touch = human ? level * (0.82 + 0.18 * loose()) : level;
        const from = Math.max(0, Math.round((at + late) * RATE)),
          n = Math.round(dur * RATE);
        for (let i = 0; i < n && from + i < out.length; i++) {
          const t = i / RATE;
          out[from + i] += wave(t, 2 * PI * f * t, dur) * touch;
        }
      };
      [...steps].forEach((c, i) => {
        if (c === '.') return;
        strike(b * bar + i * step + (i % 2 ? swing * step : 0), /\d/.test(c) ? Number(c) : null);
      });
    }
  }
  const [amb, loud = 0.3] = [tune.ambience || []].flat();
  const back = amb && (AMBIENCE[amb] || fail(`No ambience "${amb}". There is: ${Object.keys(AMBIENCE).join(', ')}`));
  let peak = 0.001;
  for (const v of out) if (Math.abs(v) > peak) peak = Math.abs(v);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const fade = min(1, t / 0.4, (total - t) / 0.9);
    out[i] = ((parts.length ? out[i] / peak : 0) * gain + (back ? back(t) * Number(loud) * 0.2 : 0)) * fade;
  }
  return out;
}
