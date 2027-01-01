// Every sound is made here, so nothing has to be downloaded or licensed.
import fs from 'node:fs';
import path from 'node:path';
import { decode, fail, RATE } from './util.mjs';

const { sin, abs, exp, PI, tanh, sign, min, max } = Math;
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};

/** Samples of fn(seconds, 0..1), with short fades so nothing clicks. */
export function make(dur, fn) {
  seed = 7;
  const a = new Float32Array(Math.round(dur * RATE));
  for (let i = 0; i < a.length; i++) a[i] = fn(i / RATE, i / a.length);
  const fade = min(96, a.length);
  for (let i = 0; i < fade; i++) {
    a[i] *= i / fade;
    a[a.length - 1 - i] *= i / fade;
  }
  return a;
}
const decay = (t, k) => (t < 0 ? 0 : exp(-t * k));
const hum = (u) => sin(PI * u);
const swell = (u) => min(1, u * 8, (1 - u) * 4); // in and out gently
// Tone whose pitch glides from f0 to f1.
const glide = (f0, f1, dur, wave = sin) => {
  let p = 0;
  return (t) => {
    p += (2 * PI * f0 * (f1 / f0) ** min(1, t / dur)) / RATE;
    return wave(p);
  };
};
// Noise through a band-pass whose centre is f(u).
function band(f, q) {
  let lo = 0,
    bp = 0;
  return (u) => {
    const k = 2 * sin((PI * min(f(u), RATE / 7)) / RATE);
    lo += k * bp;
    bp += k * (rnd() - lo - bp / q);
    return bp;
  };
}
const square = (p) => sign(sin(p)) * 0.5;
const bell = (f) => (t) =>
  t < 0 ? 0 : sin(2 * PI * f * t) * decay(t, 6) + 0.25 * sin(2 * PI * f * 2.76 * t) * decay(t, 14);
const wood = (f, k = 45) => {
  const n = band(() => f * 3, 2);
  return (t, u) =>
    (sin(2 * PI * f * t) * 0.8 + sin(2 * PI * f * 2.7 * t) * 0.3) * decay(t, k) + n(u) * decay(t, 160) * 0.5;
};
// Notes played one after another.
const notes = (list, step, wave, k) =>
  make(list.length * step + 0.25, (t) => {
    let v = 0;
    list.forEach((f, i) => {
      if (t >= i * step) v += wave(2 * PI * f * (t - i * step)) * decay(t - i * step, k);
    });
    return v * 0.5;
  });

// Small dry clicks, like metal type being set down, slowing to a stop. Few, short and without any ring: many small
// ringing ones sound like water.
function clicks(a, at) {
  const some = () => abs(rnd()),
    pole = (f) => 1 - exp((-2 * PI * f) / RATE);
  for (let i = 0; i < 10; i++) {
    const from = Math.round(at * RATE),
      low = pole(500 + 300 * some()),
      high = pole(2600 + 1400 * some()),
      k = 170 + 120 * some(),
      loud = 1.2 * (0.35 + 0.65 * some()) * (i > 6 ? 0.5 : 1);
    let l = 0,
      h = 0;
    for (let j = 0; j < (RATE * 6) / k; j++) {
      const t = j / RATE;
      l += (rnd() - l) * high;
      h += (l - h) * low;
      const body = 0.12 * sin(2 * PI * (95 + 60 * exp(-t * 90)) * t) * exp(-t * 55);
      a[from + j] += ((l - h) * exp(-t * k) + body) * min(1, j / 24) * loud;
    }
    at += (0.022 + 0.005 * i) * (0.6 + 0.8 * some());
  }
  return a;
}

const KIT = {
  // Screens and products
  click: () => {
    const n = band(() => 2600, 2);
    return make(0.05, (t, u) => n(u) * decay(t, 130) * 0.8 + sin(2 * PI * 1500 * t) * decay(t, 260) * 0.4);
  },
  key: () => {
    const n = band(() => 2100, 1.6);
    return make(0.05, (t, u) => n(u) * decay(t, 110) * 0.6 + sin(2 * PI * 170 * t) * decay(t, 80) * 0.3);
  },
  pop: () => {
    const g = glide(620, 280, 0.07);
    return make(0.12, (t) => g(t) * decay(t, 34) * 0.8);
  },
  tick: () => make(0.06, (t) => sin(2 * PI * 2100 * t) * decay(t, 90) * 0.5),
  glass: () => {
    const a = bell(1760),
      b = bell(2637);
    return make(0.7, (t) => (a(t) + b(t - 0.04) * 0.6) * 0.3);
  },
  whoosh: () => {
    const n = band((u) => 350 + 2100 * hum(u) ** 2, 1.1);
    return make(0.5, (_, u) => n(u) * hum(u) ** 2 * 0.8);
  },
  air: () => {
    const n = band((u) => 500 + 700 * u, 0.7);
    return make(0.6, (_, u) => n(u) * hum(u) ** 2 * 0.35);
  },
  success: () => {
    const a = bell(1046.5),
      b = bell(1568);
    return make(0.9, (t) => (a(t) + b(t - 0.09)) * 0.45);
  },
  error: () =>
    make(0.36, (t) => {
      const f = t < 0.15 ? 220 : 174;
      return tanh(3 * sin(2 * PI * f * t)) * (t > 0.12 && t < 0.15 ? 0 : 0.35) * decay(t, 3);
    }),
  ding: () => {
    const a = bell(1318.5);
    return make(0.9, (t) => a(t) * 0.6);
  },
  send: () => {
    const g = glide(420, 980, 0.12);
    return make(0.16, (t, u) => g(t) * hum(u) * 0.6);
  },
  receive: () => notes([880, 1174.7], 0.08, sin, 16),
  // Impact
  thud: () => {
    const g = glide(130, 42, 0.16),
      n = band(() => 300, 1);
    return make(0.3, (t, u) => g(t) * decay(t, 14) * 0.9 + n(u) * decay(t, 45) * 0.4);
  },
  slam: () => {
    const g = glide(210, 38, 0.12),
      n = band((u) => 1800 - 1500 * u, 0.8);
    return make(0.4, (t, u) => tanh(2.2 * g(t) * decay(t, 11)) * 0.9 + n(u) * decay(t, 30) * 0.9);
  },
  snap: () => {
    const n = band(() => 1900, 1.4);
    return make(0.14, (t, u) => n(u) * (decay(t, 60) + decay(t - 0.02, 50)) * 1.1);
  },
  boom: () => {
    const g = glide(72, 27, 0.9),
      n = band((u) => 260 - 200 * u, 0.7);
    return make(2.6, (t, u) => tanh(1.8 * g(t) * decay(t, 1.7)) + n(u) * decay(t, 3) * 0.7);
  },
  riser: () => {
    const n = band((u) => 200 + 3800 * u * u, 1.4),
      g = glide(90, 360, 1.1);
    return make(1.1, (t, u) => (n(u) * 0.7 + g(t) * 0.25) * u ** 2.4);
  },
  shimmer: () => {
    const bells = [2093, 2637, 3136, 3951].map(bell);
    return make(1.6, (t) => bells.reduce((v, b, i) => v + b(t - i * 0.09), 0) * 0.13);
  },
  pow: () => {
    const g = glide(520, 60, 0.18, square),
      n = band((u) => 3200 - 2600 * u, 0.7);
    return make(0.34, (t, u) => tanh(2 * (g(t) * 0.7 + n(u) * 1.1) * decay(t, 12)) * 0.8);
  },
  zip: () => {
    const g = glide(300, 2400, 0.2),
      n = band((u) => 800 + 5000 * u, 2);
    return make(0.22, (t, u) => (g(t) * 0.25 + n(u) * 0.6) * hum(u));
  },
  // By hand
  scribble: () => {
    const n = band((u) => 2300 + 900 * sin(u * 40), 1.6);
    return make(0.35, (t, u) => n(u) * (0.35 + 0.65 * abs(sin(t * 38))) * hum(u) ** 0.5 * 0.45);
  },
  marker: () => {
    const n = band((u) => 3000 + 700 * sin(u * 17), 2.4),
      g = glide(1500, 1750, 0.5);
    return make(0.55, (t, u) => (n(u) * 0.32 + g(t) * 0.035) * (0.4 + 0.6 * abs(sin(t * 21))) * hum(u) ** 0.4);
  },
  // A few uneven pencil strokes on paper, each with its own length, weight and brightness.
  pencil: () => {
    const strokes = [
      [0, 0.13, 0.8, 2600],
      [0.15, 0.1, 0.55, 3300],
      [0.27, 0.15, 0.9, 2400],
      [0.45, 0.12, 0.6, 3000],
      [0.58, 0.2, 0.45, 2200],
    ];
    let f = 2600,
      grain = 0;
    const n = band(() => f, 0.8);
    return make(0.8, (t, u) => {
      const k = strokes.find(([a, d]) => t >= a && t < a + d);
      if (k) f += (k[3] - f) * 0.001;
      grain += (abs(rnd()) - grain) * 0.02; // the tooth of the paper
      return n(u) * (k ? hum((t - k[0]) / k[1]) ** 1.4 * k[2] : 0) * (0.3 + grain) * 0.5;
    });
  },
  wipe: () => {
    const n = band((u) => 900 + 500 * sin(u * 25), 0.9);
    return make(0.6, (t, u) => n(u) * abs(sin(t * 15)) * hum(u) * 0.4);
  },
  paper: () => {
    const n = band((u) => 3800 - 1500 * u, 0.8);
    return make(0.26, (t, u) => n(u) * (0.3 + abs(sin(t * 90 + 3 * sin(t * 31)))) * decay(t, 9) * 0.55);
  },
  page: () => {
    const n = band((u) => 900 + 3000 * hum(u), 0.8);
    return make(0.65, (t, u) => n(u) * (0.5 + 0.5 * abs(sin(t * 47))) * hum(u) ** 1.5 * 0.7);
  },
  // Hundreds of light grains fly, thick in the middle, and the characters click as they land.
  scatter: (take) => {
    const body = band((u) => 1500 + 1300 * hum(u), 0.7),
      high = band(() => 4300, 1.1);
    let grain = 0,
      size = 0;
    const a = make(1.7, (t) => {
      const u = min(1, t / 1.28);
      if (rnd() > 1 - 0.011 * hum(u) ** 1.4) {
        size = 0.3 + 0.7 * abs(rnd());
        grain = 1;
      }
      grain *= 0.9955;
      const n = body(u) * 0.5 + high(u) * 0.5;
      return n * (grain * size + 0.09 * hum(u)) * hum(u) ** 0.8 * 0.5;
    });
    seed = 31 + take * 977; // every landing has its own rhythm
    return clicks(a, 0.72);
  },
  // Only the landing.
  settle: () => {
    seed = 31;
    return clicks(new Float32Array(1.3 * RATE), 0.45);
  },
  tap: () => {
    const w = wood(740);
    return make(0.18, (t, u) => w(t, u) * 0.7);
  },
  stamp: () => {
    const w = wood(190, 30);
    return make(0.25, (t, u) => w(t, u) * 1.1);
  },
  // Machines
  type: () => {
    const n = band(() => 1500, 1.2);
    return make(0.07, (t, u) => (n(u) * decay(t, 75) + n(u) * decay(t - 0.03, 120) * 0.5) * 0.9);
  },
  beep: () => make(0.13, (t, u) => sin(2 * PI * 1046 * t) * min(1, hum(u) * 4) * 0.35),
  boot: () => notes([261.6, 392, 523.3], 0.09, sin, 9),
  plot: () => {
    const g = glide(190, 260, 0.3, square),
      n = band(() => 2800, 3);
    return make(0.34, (t, u) => (g(t) * 0.1 + n(u) * 0.14) * (0.6 + 0.4 * sign(sin(t * 210))) * hum(u) ** 0.3);
  },
  lever: () => {
    const w = wood(320, 60);
    return make(0.2, (t, u) => (w(t, u) + w(t - 0.07, u) * 0.7) * 0.6);
  },
  reel: () => {
    const n = band(() => 1600, 1.3);
    return make(0.5, (t, u) => n(u) * decay((t * 22) % 1, 6) * (1 - u) * 0.9);
  },
  gong: () => {
    const p = [220, 277, 330, 466].map((f, i) => [f, 2 + i * 1.3]);
    return make(1.8, (t) => p.reduce((v, [f, k]) => v + sin(2 * PI * f * t + sin(t * 9)) * decay(t, k), 0) * 0.25);
  },
  // Nature, a few seconds each
  fire: () => {
    const low = band(() => 240, 0.7),
      high = band(() => 2600, 1.2);
    let spark = 0;
    return make(4, (_, u) => {
      if (rnd() > 0.9997) spark = 1;
      spark *= 0.9975;
      return (low(u) * 0.35 + high(u) * spark * 1.6) * swell(u);
    });
  },
  wind: () => {
    const n = band((u) => 420 + 260 * sin(u * 9) + 120 * sin(u * 23), 3);
    return make(4, (_, u) => n(u) * (0.65 + 0.35 * sin(u * 11)) * swell(u) * 0.5);
  },
  rain: () => {
    const n = band(() => 5200, 0.6),
      drop = band(() => 1700, 5);
    let hit = 0;
    return make(4, (_, u) => {
      if (rnd() > 0.9985) hit = 1;
      hit *= 0.992;
      return (n(u) * 0.3 + drop(u) * hit * 0.5) * swell(u);
    });
  },
  waves: () => {
    const n = band((u) => 380 + 1500 * hum(min(1, u * 1.4)) ** 2, 0.6);
    return make(5, (_, u) => n(u) * hum(u ** 0.7) ** 2 * 0.7);
  },
  heartbeat: () => {
    const beat = (t) => (t < 0 ? 0 : sin(2 * PI * (52 * t + 1.2 * (1 - exp(-t * 30)))) * decay(t, 16));
    return make(2.6, (t) => [0, 0.9, 1.8].reduce((v, a) => v + beat(t - a) + 0.7 * beat(t - a - 0.28), 0));
  },
  // Games
  blip: () => make(0.09, (t) => square(2 * PI * (t < 0.04 ? 660 : 990) * t) * 0.56),
  jump: () => {
    const g = glide(260, 820, 0.16, square);
    return make(0.18, (t, u) => g(t) * (1 - u) * 0.6);
  },
  coin: () =>
    make(0.34, (t) => square(2 * PI * (t < 0.07 ? 987.8 : 1318.5) * t) * (t < 0.07 ? 1 : decay(t - 0.07, 9)) * 0.5),
  bump: () => {
    const g = glide(180, 70, 0.1, square);
    return make(0.12, (t, u) => g(t) * (1 - u) * 0.8);
  },
  win: () => notes([523.3, 659.3, 784, 1046.5, 784, 1046.5], 0.1, (p) => square(p) * 0.8, 7),
};
export const KIT_NAMES = Object.keys(KIT);

const cache = {};
/** `take` gives a scatter another rhythm, so a repeated one is never a copy. */
export function sound(name, dir, take = 0) {
  const key = take ? `${name} ${take}` : name;
  if (cache[key]) return cache[key];
  if (KIT[name]) return (cache[key] = KIT[name](take));
  const f = path.resolve(dir, name);
  if (!fs.existsSync(f)) fail(`No sound "${name}". Kit: ${KIT_NAMES.join(', ')}, or a path to an audio file.`);
  return (cache[name] = decode(f));
}

// What a style plays for: item (something appears), hit (the key number), scene (a cut), open (the first frame).
const DEFAULTS = { item: 'pop', hit: 'ding', scene: 'whoosh', open: null, click: 'click', key: 'key' };
export const known = (name, dir) => name in KIT || name in DEFAULTS || fs.existsSync(path.resolve(dir, name));
export const styled = (name, sounds = {}) => (name in DEFAULTS ? { ...DEFAULTS, ...sounds }[name] : name);

// Loudness as the ear hears it (the K-weighting of ITU-R BS.1770), in tenths of a second.
function blocks(a) {
  const size = RATE / 10,
    out = [];
  let [x1, x2, y1, y2, z1, z2, sum] = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < a.length; i++) {
    const x = a[i],
      y = 1.53512486 * x - 2.6916962 * x1 + 1.19839281 * x2 + 1.69065929 * y1 - 0.73248077 * y2,
      z = y - 2 * y1 + y2 + 1.99004745 * z1 - 0.99007225 * z2;
    [x2, x1, y2, y1, z2, z1] = [x1, x, y1, y, z1, z];
    sum += z * z;
    if ((i + 1) % size === 0 || i === a.length - 1) {
      out.push(sum / size);
      sum = 0;
    }
  }
  return out;
}
const dB = (power) => 10 * Math.log10(power + 1e-12) - 0.691;
const mean = (list) => list.reduce((n, v) => n + v, 0) / (list.length || 1);
/** How loud a recording is, leaving out its pauses. */
export function loudness(a) {
  const list = blocks(a),
    floor = mean(list) / 10;
  return dB(mean(list.filter((v) => v >= floor)));
}
const loudest = (a) => dB(blocks(a).reduce((n, v) => max(n, v), 0));
const times = (db) => 10 ** (db / 20);
const SILENT = -60;

// The balance of every video, in dB. Everything is set against the voice, so each style and narrator is as clear.
const VOICE = -20;
const MUSIC = { spoken: -18, pause: -12 };
const EFFECT = { spoken: -8, pause: 3 }; // at most; softer ones stay as they are

/**
 * One mono track.
 * @param {{ total: number, voices: {at: number, samples: Float32Array | null, dur: number}[],
 *   events: {t: number, name: string, gain?: number}[], music?: Float32Array | null, dir: string }} parts
 */
export function mix({ total, voices, events, music, dir }) {
  const out = new Float32Array(Math.ceil(total * RATE));
  // 1 while someone speaks, 0 in the pauses, with short slopes. One value per millisecond.
  const MS = RATE / 1000,
    spoken = new Float32Array(Math.ceil(total * 1000) + 1);
  for (const v of voices) {
    if (!v.samples) continue;
    const from = v.at - 0.25,
      to = v.at + v.dur + 0.25;
    for (let i = max(0, Math.floor(from * 1000)); i < spoken.length && i < to * 1000; i++)
      spoken[i] = max(spoken[i], min(1, (i / 1000 - from) / 0.2, (to - i / 1000) / 0.2));
  }
  const add = (s, t, gain) => {
    const o = max(0, Math.round(t * RATE));
    for (let i = 0; i < s.length && o + i < out.length; i++) out[o + i] += s[i] * gain(o + i);
  };
  // Between two levels, following the voice.
  const follow = (pause, talk) => (i) => {
    const u = spoken[Math.floor(i / MS)];
    return pause + (talk - pause) * u;
  };
  for (const v of voices) {
    const now = v.samples ? loudness(v.samples) : SILENT;
    if (now > SILENT) add(v.samples, v.at, () => times(VOICE - now));
  }
  let takes = 0;
  for (const e of events) {
    const s = sound(e.name, dir, e.name === 'scatter' ? takes++ : 0),
      g = (e.gain ?? 1) * 0.3,
      now = loudest(s) + 20 * Math.log10(g || 1e-6),
      cap = (most) => g * times(min(0, VOICE + most - now));
    add(s, e.t, follow(cap(EFFECT.pause), cap(EFFECT.spoken)));
  }
  const tune = music ? loudness(music) : SILENT;
  if (tune > SILENT) add(music, 0, follow(times(VOICE + MUSIC.pause - tune), times(VOICE + MUSIC.spoken - tune)));
  const peak = out.reduce((n, v) => max(n, abs(v)), 0);
  if (peak > 0.98) for (let i = 0; i < out.length; i++) out[i] *= 0.98 / peak;
  return out;
}
