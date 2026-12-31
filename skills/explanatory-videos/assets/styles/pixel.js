// High-detail pixel art: a small traveller in wide, moody landscapes, drawn on a coarse grid with a fixed palette.
(() => {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // sky: top to horizon. far, mid, near: [light side, body, shadow]. rim: light on edges. ground: [top, body, dark].
  const PLACES = {
    dawn: {
      sky: ['#1f1d47', '#3a2a63', '#6a3a78', '#a84d7c', '#e0716e', '#f7a36a', '#fdd58c'],
      far: ['#c7748a', '#8c4f82', '#6c4078'],
      mid: ['#8d5084', '#5a3a6e', '#452e60'],
      near: ['#4a3264', '#2c2149', '#1f1838'],
      rim: '#ffc583',
      ground: ['#6b4a72', '#2a2046', '#171230'],
      stars: 0.35,
      sun: '#fff0b8',
    },
    day: {
      sky: ['#1b5fb4', '#2f7ccb', '#4c9adb', '#74b6e6', '#9ed0ee', '#c6e5f3', '#e6f4f2'],
      far: ['#c9dcea', '#8fb1cf', '#7196bb'],
      mid: ['#8fb59a', '#4f8a7c', '#3a6f6c'],
      near: ['#4f8f5a', '#2c6248', '#1d4a3d'],
      rim: '#dff2b4',
      ground: ['#8fc05a', '#3c7440', '#234a35'],
      stars: 0,
      sun: '#fffbe0',
    },
    night: {
      sky: ['#070a1f', '#0c1230', '#131d44', '#1c2b5a', '#294070', '#3a5a86', '#53779a'],
      far: ['#4d6b90', '#2c4468', '#22365a'],
      mid: ['#2f4a6c', '#1b2e4e', '#142340'],
      near: ['#223a58', '#101c36', '#0a1226'],
      rim: '#a9cfe6',
      ground: ['#2c4a62', '#101b34', '#080e20'],
      stars: 1,
      sun: '#e9f4ff',
    },
    space: {
      sky: ['#04040f', '#070818', '#0b0d24', '#111432', '#181a42', '#221f50', '#2f2660'],
      far: ['#8d87a8', '#5c5880', '#45426a'],
      mid: ['#77719a', '#48456c', '#353256'],
      near: ['#57527c', '#2f2c4e', '#201e3a'],
      rim: '#e8e2ff',
      ground: ['#8a84a6', '#3b3860', '#211f3c'],
      stars: 1.6,
      sun: '#ffffff',
      bare: true,
    },
    cave: {
      sky: ['#07080f', '#0b0e1a', '#101626', '#142034', '#1a2d44', '#213c52', '#2b4e60'],
      far: ['#2f4c5e', '#1d3344', '#162838'],
      mid: ['#263f52', '#142635', '#0e1c2a'],
      near: ['#1d3242', '#0c1722', '#070e18'],
      rim: '#7fe0d8',
      ground: ['#2c4c5a', '#0f1d2a', '#070d16'],
      stars: 0,
      sun: '#9ff2e6',
      bare: true,
      roof: true,
    },
    city: {
      sky: ['#1a1838', '#2b2250', '#4a2e66', '#7a3d72', '#b45672', '#e07f6c', '#f5b27a'],
      far: ['#a05c80', '#744672', '#5c3a68'],
      mid: ['#6a4070', '#40305c', '#30264c'],
      near: ['#3a2c56', '#1f1a3a', '#15122c'],
      rim: '#ffcf8f',
      ground: ['#54406a', '#1c1734', '#0e0c20'],
      stars: 0.3,
      sun: '#ffe6ac',
      town: true,
    },
  };
  const PAL = {
    k: '#151226',
    w: '#fdf6e3',
    y: '#f6c24c',
    o: '#e78538',
    r: '#d8434a',
    p: '#e98aa2',
    g: '#5ea35c',
    G: '#2f6b4c',
    b: '#3f86dc',
    B: '#1f4a9c',
    c: '#8fd4ee',
    s: '#e2a882',
    n: '#84523a',
    N: '#4f3028',
    l: '#b7b9cc',
    d: '#666a88',
    v: '#7d5cc4',
  };
  // Small sprites. They are doubled with soft corners, shaded and outlined when drawn.
  const ART = {
    crystal: '...c...|..ccb..|..cbb..|.ccbbB.|.ccbbB.|ccbbbBB|ccbbbBB|.cbbBB.|..bBB..',
    heart: '.rr.rr.|rrrrrrr|rrrrrrr|.rrrrr.|..rrr..|...r...',
    star: '....y....|...yyy...|yyyyyyyyy|.yyyyyyy.|..yyyyy..|.yyy.yyy.|.y.....y.',
    chest: '.nnnnnnn.|nooooooon|nnnnynnnn|nooooooon|nooooooon|nnnnnnnnn',
    robot: '...l...|.lllll.|.lclcl.|.lllll.|ddddddd|l.ddd.l|..d.d..|.dd.dd.',
    server: 'ddddddddd|dkkkkkgkd|ddddddddd|dkkkkkykd|ddddddddd|dkkkkkgkd|ddddddddd',
    house: '....r....|...rrr...|..rrrrr..|.rrrrrrr.|.wwwwwww.|.wywnwyw.|.wwwnwww.',
    flag: 'nrrrr..|nrrrrrr|nrrrrrr|nrrr...|n......|n......|n......|n......|n......',
    key: '.yy....|y..yyyy|y..y.y.|.yy....',
    book: 'BBBBBBB|BwwwwwB|BBBBBBB|BBByBBB|BBBBBBB|BwwwwwB|BBBBBBB',
    lamp: '..k..|.kkk.|.yyy.|.ywy.|.yyy.|.kkk.|..k..|..k..|..k..|..k..|..k..|.kkk.',
    rocket: '...r...|..rrr..|..www..|..wcw..|..www..|..www..|.rwwwr.|rrwwwrr|r.ddd.r|..yoy..|...o...',
  };
  const rgb = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  const mixed = (a, b, k) => {
    const [x, y] = [rgb(a), rgb(b)];
    return `#${x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  };
  /** @returns {[HTMLCanvasElement, CanvasRenderingContext2D]} */
  const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d', { willReadFrequently: true })];
  };
  const dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  const field = (K, seed) => {
    const r = K.random(seed),
      t = Array.from({ length: 1024 }, () => r());
    const at = (i, j) => t[(((i * 73) ^ (j * 151)) >>> 0) % 1024];
    const n = (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = (x - i) ** 2 * (3 - 2 * (x - i)),
        v = (y - j) ** 2 * (3 - 2 * (y - j));
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };
    return (x, y = 0) => n(x, y) * 0.55 + n(x * 2.1 + 9, y * 2.1) * 0.28 + n(x * 4.3, y * 4.3 + 5) * 0.17;
  };
  // Sprite from rows of letters: doubled with rounded corners, light from the upper left, dark outline.
  const cache = new Map();
  function sprite(name) {
    if (cache.has(name)) return cache.get(name);
    const rows = (ART[name] || name).split('|').map((r) => [...r]),
      h = rows.length,
      w = Math.max(...rows.map((r) => r.length));
    const at = (x, y) => (rows[y]?.[x] && rows[y][x] !== '.' ? rows[y][x] : ''),
      big = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [p, a, b, c, d] = [at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)];
        const q = [
          c === a && c !== d && a !== b ? a : p,
          a === b && a !== c && b !== d ? b : p,
          d === c && d !== b && c !== a ? c : p,
          b === d && b !== a && d !== c ? d : p,
        ];
        q.forEach((v, i) => {
          big[(y * 2 + (i >> 1)) * w * 2 + x * 2 + (i & 1)] = v;
        });
      }
    const [e, g] = canvas(w * 2 + 2, h * 2 + 2),
      B = (x, y) => (x < 0 || y < 0 || x >= w * 2 || y >= h * 2 ? '' : big[y * w * 2 + x]);
    for (let y = -1; y <= h * 2; y++)
      for (let x = -1; x <= w * 2; x++) {
        const v = B(x, y);
        if (!v) {
          if (B(x - 1, y) || B(x + 1, y) || B(x, y - 1) || B(x, y + 1)) {
            g.fillStyle = PAL.k;
            g.fillRect(x + 1, y + 1, 1, 1);
          }
          continue;
        }
        const col = PAL[v] || '#ff00ff',
          lit = !B(x, y - 1) || !B(x - 1, y),
          low = !B(x, y + 1) || !B(x + 1, y) || (x / (w * 2) + y / (h * 2) > 1.25 && dither(x, y) > 0.5);
        g.fillStyle = v === 'k' ? col : lit ? mixed(col, '#fff6d8', 0.45) : low ? mixed(col, '#1a1440', 0.38) : col;
        g.fillRect(x + 1, y + 1, 1, 1);
      }
    cache.set(name, e);
    return e;
  }
  // A lit ball in four tones.
  function ball(g, cx, cy, r, col, rim) {
    const tones = [
      mixed(col, '#ffffff', 0.6),
      mixed(col, '#ffffff', 0.2),
      mixed(col, '#1a1440', 0.3),
      mixed(col, '#120e2c', 0.62),
    ];
    for (let y = -r - 1; y <= r + 1; y++)
      for (let x = -r - 1; x <= r + 1; x++) {
        const q = Math.hypot(x, y) / r;
        if (q > 1 + 0.6 / r) continue;
        const l =
          (-x * 0.55 - y * 0.6) / r + Math.sqrt(Math.max(0, 1 - q * q)) * 0.55 + (dither(x + 64, y + 64) - 0.5) * 0.28;
        g.fillStyle =
          q > 1 - 0.7 / r && x + y > r * 0.5 && rim ? rim : tones[l > 0.86 ? 0 : l > 0.42 ? 1 : l > -0.02 ? 2 : 3];
        g.fillRect(Math.round(cx) + x, Math.round(cy) + y, 1, 1);
      }
  }
  function molecule(g, x, y, r, col, rim) {
    ball(g, x - r * 0.62, y - r * 0.3, r, mixed(col, '#1a1440', 0.18), rim);
    ball(g, x + r * 0.62, y + r * 0.3, r, col, rim);
  }
  // Light, added in dithered steps.
  function glow(g, cx, cy, r, col, power = 1) {
    g.fillStyle = col;
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const q = 1 - Math.hypot(x, y) / r;
        if (q > 0 && q * q * power > dither(Math.round(cx) + x + 4096, Math.round(cy) + y + 4096))
          g.fillRect(Math.round(cx) + x, Math.round(cy) + y, 1, 1);
      }
  }

  // Everything that does not change is painted once per place and then only slides.
  const sets = new Map();
  function setOf(K, name, w, h, floor, sunAt) {
    const id = `${name}${w}${sunAt}`;
    if (sets.has(id)) return sets.get(id);
    const P = PLACES[name] || PLACES.dawn,
      n = field(K, 11),
      W = Math.round(w * 1.6),
      [sx, sy] = sunAt;
    const layer = (fn) => {
      const [c, g] = canvas(W, h);
      fn(g);
      return c;
    };
    const sky = (() => {
      const [c, g] = canvas(w, h),
        d = g.createImageData(w, h),
        ramp = P.sky.map(rgb);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const near = Math.max(0, 1 - Math.hypot(x - sx, (y - sy) * 1.25) / (w * 0.42));
          let k = (y / floor) ** 1.15 * 5.6 + near * near * 3.4;
          // Banks of cloud, lit from below.
          const cl = n(x * 0.012 + 3, y * 0.045) + n(x * 0.03, y * 0.09 + 7) * 0.35;
          if (!P.bare && cl > 0.74 && y < floor)
            k += (cl - 0.74) * 13 * (name === 'day' ? 1.3 : 0.9) * (n(x * 0.03, (y - 3) * 0.1) > 0.5 ? 1 : -0.7);
          k = K.clamp(k + dither(x, y) - 0.5, 0, 6);
          const col = ramp[Math.round(k)];
          d.data.set([...col, 255], (y * w + x) * 4);
        }
      g.putImageData(d, 0, 0);
      return c;
    })();
    const ridge = (g, base, amp, f, seed, [lit, body, dark], snow) => {
      const top = [];
      for (let x = 0; x < W; x++) {
        const q = 1 - Math.abs(2 * n(x * f + seed, seed) - 1);
        top.push(Math.round(base - amp * q ** 1.6 - 4 * n(x * 0.2, seed)));
      }
      for (let x = 0; x < W; x++) {
        const slope = (top[Math.min(W - 1, x + 5)] - top[Math.max(0, x - 5)]) / 10,
          sun = sx * 1.1 > x - (W - w) / 2 ? 1 : -1;
        for (let y = top[x]; y < h; y++) {
          const deep = y - top[x],
            face = -slope * sun * -1 + (n((x + deep * 0.7) * 0.07, y * 0.03 + seed) - 0.5) * 2.4,
            t = face + (dither(x, y) - 0.5) * 0.7 - deep * 0.006;
          g.fillStyle =
            snow && deep < 12 + 22 * n(x * 0.12, seed + 4) && y < base - amp * (0.3 + 0.3 * n(x * 0.09, seed + 8))
              ? t > 0
                ? P.sky[6]
                : lit
              : t > 0.28
                ? lit
                : t > -0.35
                  ? body
                  : dark;
          g.fillRect(x, y, 1, 1);
        }
        g.fillStyle = P.rim;
        if (slope * sun > 0.1 || dither(x, 0) > 0.7) g.fillRect(x, top[x], 1, 1);
      }
      return top;
    };
    const fir = (g, x, y, s, [lit, body, dark]) => {
      for (let j = 0; j < s; j++) {
        const u = j / s,
          tier = (j % Math.max(3, Math.round(s / 6))) / Math.max(3, Math.round(s / 6)),
          half = Math.max(0, Math.round(u * s * 0.24 * (0.55 + 0.6 * tier)));
        for (let i = -half; i <= half; i++) {
          const side = i / (half + 0.5) + (dither(x + i + 512, y - s + j + 512) - 0.5) * 0.6;
          g.fillStyle = side * (sx > x - (W - w) / 2 ? 1 : -1) > 0.45 ? lit : side > -0.2 ? body : dark;
          g.fillRect(x + i, y - s + j, 1, 1);
        }
      }
      g.fillStyle = dark;
      g.fillRect(x, y, 1, 3);
    };
    const block = (g, x, y, bw, [lit, body, dark], r, bright) => {
      const right = sx > x - (W - w) / 2;
      for (let j = y; j < h; j++)
        for (let i = 0; i < bw; i++) {
          const u = right ? i / bw : 1 - i / bw;
          g.fillStyle = u > 0.72 ? lit : u + (dither(x + i, j) - 0.5) * 0.3 > 0.3 ? body : dark;
          g.fillRect(x + i, j, 1, 1);
        }
      for (let j = y + 4; j < h - 4; j += 5)
        for (let i = 2; i < bw - 3; i += 4)
          if (r() < bright) {
            g.fillStyle = r() < 0.75 ? '#ffd987' : '#ffb35c';
            g.fillRect(x + i, j, 2, 2);
          }
      g.fillStyle = P.rim;
      g.fillRect(x, y, bw, 1);
      if (r() < 0.4) {
        const a = 6 + Math.floor(r() * 16);
        g.fillStyle = body;
        g.fillRect(x + (bw >> 1), y - a, 1, a);
        g.fillStyle = '#ff6a5c';
        g.fillRect(x + (bw >> 1), y - a, 1, 1);
      }
    };
    const r = K.random(21);
    const layers = [
      [
        0.06,
        layer((g) => {
          if (P.town)
            for (let x = -5; x < W; x += 9 + Math.floor(r() * 9))
              block(g, x, Math.round(floor - 40 - r() * 62), 10 + Math.floor(r() * 12), P.far, r, 0.12);
          else ridge(g, floor + 4, h * 0.44, 0.011, 2, P.far, !P.roof);
        }),
      ],
      [
        0.16,
        layer((g) => {
          if (P.town)
            for (let x = -5; x < W; x += 14 + Math.floor(r() * 12))
              block(g, x, Math.round(floor - 22 - r() * 56), 15 + Math.floor(r() * 16), P.mid, r, 0.3);
          else {
            const top = ridge(g, floor + 10, h * 0.24, 0.018, 7, P.mid);
            if (!P.bare)
              for (let x = 0; x < W; x += 3 + Math.floor(r() * 4))
                fir(g, x, top[x] + 3, 6 + Math.floor(r() * 8), P.mid);
          }
        }),
      ],
      [
        0.36,
        layer((g) => {
          if (P.town)
            for (let x = -8; x < W; x += 30 + Math.floor(r() * 26))
              block(g, x, Math.round(floor - 6 - r() * 34), 26 + Math.floor(r() * 22), P.near, r, 0.34);
          else {
            const top = ridge(g, floor + 14, h * 0.12, 0.022, 14, P.near);
            if (!P.bare)
              for (let x = 0; x < W; x += 5 + Math.floor(r() * 9))
                fir(g, x, top[x] + 5, 14 + Math.floor(r() * 24), P.near);
          }
          if (P.roof)
            for (let x = 0; x < W; x++) {
              const q = Math.round(h * (0.1 + 0.34 * n(x * 0.03, 40) ** 2 + 0.16 * n(x * 0.21, 41) ** 3));
              for (let y = 0; y < q; y++) {
                g.fillStyle = q - y < 2 ? P.near[0] : (q - y) / 22 + dither(x, y) * 0.5 < 0.7 ? P.near[1] : P.near[2];
                g.fillRect(x, y, 1, 1);
              }
            }
        }),
      ],
      [
        1,
        layer((g) => {
          const [a, b, c] = P.ground;
          for (let x = 0; x < W; x++) {
            const y0 = Math.round(floor + 9 - 7 * n(x * 0.02, 60));
            for (let y = y0; y < h; y++) {
              const k = (y - y0) / (h - y0) + (dither(x, y) - 0.5) * 0.5 + (n(x * 0.09, y * 0.16) - 0.5) * 0.7;
              g.fillStyle = y - y0 < 2 ? a : k < 0.34 ? b : c;
              g.fillRect(x, y, 1, 1);
            }
            if (!P.bare && !P.town && r() < 0.62) {
              const s = 1 + Math.floor(r() * r() * 9);
              for (let j = 0; j < s; j++) {
                g.fillStyle = j > s - 2 ? P.rim : r() < 0.5 ? a : b;
                g.fillRect(x + Math.round((j * j * (r() < 0.5 ? 1 : -1)) / 26), y0 - j, 1, 1);
              }
            }
            if (r() < 0.02) {
              const s = 2 + Math.floor(r() * 4);
              ball(g, x, y0 + 1, s, b, a);
            }
          }
        }),
      ],
    ];
    const out = { P, sky, layers, W, n };
    sets.set(id, out);
    return out;
  }
  // The traveller, seen from behind: hood, pack, long coat that moves in the wind.
  function traveller(g, x, y, t, walk, rim, look) {
    const px = (c, a, b, w = 1, h = 1) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x) + a, Math.round(y) + b, w, h);
    };
    const [k, coat, fold, warm, strap] = ['#0f0d1f', '#7c3036', '#54202f', '#c0504a', '#c9a05a'];
    const s = walk ? Math.sin(t * 7) : 0,
      wind = Math.round(Math.sin(t * 2.2) + Math.sin(t * 5.1) * 0.6);
    px(k, -3 + Math.round(s * 2), -6, 3, 6);
    px(k, 1 - Math.round(s * 2), -6, 3, 6);
    for (let j = 0; j < 17; j++) {
      const half = 4 + Math.floor(j / 4),
        sway = Math.round((wind * j) / 14);
      px(coat, -half + sway, -22 + j, half * 2, 1);
      px(fold, -half + sway, -22 + j, 2, 1);
      px(fold, 1 + sway, Math.min(-16 + j, -6), 1, 1);
      px(rim, half - 1 + sway, -22 + j, 1, 1);
    }
    px('#3c4a63', -4, -21, 7, 9);
    px('#56698a', -3, -21, 5, 2);
    px(strap, -4, -17, 7, 1);
    px('#8a6a44', -5, -23, 9, 3);
    px('#b08a58', -4, -23, 7, 1);
    const up = look ? -1 : 0;
    px(warm, -3, -30 + up, 6, 7);
    px(coat, -4, -28 + up, 8, 5);
    px(fold, -4, -27 + up, 2, 4);
    px(rim, 3, -28 + up, 1, 4);
    px(rim, -1, -30 + up, 4, 1);
  }
  let travelled = 0;

  window.NVSTYLE = {
    fps: 24,
    layouts: {
      level(b, cue, K, sc) {
        const s = K.el('scene full level', '<canvas></canvas><div class="talk"></div>');
        const w = K.tall ? 270 : K.W === K.H ? 360 : 480,
          h = Math.round((w * K.H) / K.W),
          c = s.querySelector('canvas'),
          g = c.getContext('2d'),
          floor = Math.round(h * (K.tall ? 0.68 : 0.72)),
          sunAt = (b.sun || [68, 46]).map((v, i) => Math.round((v / 100) * (i ? h : w))),
          still = b.walk === false,
          from = travelled,
          len = sc.end - sc.start;
        if (!still) travelled += len * 13;
        c.width = w;
        c.height = h;
        const actors = (b.actors || []).map((a, i) => {
          const m = document.createElement('i');
          cue(m, a.cue || '', a.cue, a.sfx || { beam: 'whoosh', scatter: 'shimmer', sky: 'riser' }[a.do] || 'blip');
          return { ...a, i, at: () => Number.parseFloat(m.style.getPropertyValue('--at')) || 0 };
        });
        const heroX = Math.round(w * (b.heroX ?? (K.tall ? 0.4 : 0.24))),
          talk = s.querySelector('.talk');
        sc.draw = (t, abs) => {
          const skyTo = actors.find((a) => a.do === 'sky'),
            turn = skyTo ? K.clamp((t - skyTo.at()) / 1.8, 0, 1) : 0,
            go = from + (still ? 0 : t * 13);
          const paint = (name) => {
            const set = setOf(K, name, w, h, floor, sunAt),
              { P } = set;
            g.drawImage(set.sky, 0, 0);
            const r = K.random(5);
            for (let i = 0; i < 260 * P.stars; i++) {
              const x = Math.floor(r() * w),
                y = Math.floor(r() ** 1.4 * floor * 0.85),
                q = r(),
                tw = Math.sin(t * (1 + q * 3) + i);
              g.fillStyle = q > 0.9 ? '#ffffff' : tw > 0.2 ? P.sky[6] : P.sky[4];
              g.fillRect(x, y, 1, 1);
              if (q > 0.965 && tw > 0) {
                g.fillStyle = P.sky[4];
                g.fillRect(x - 1, y, 3, 1);
                g.fillRect(x, y - 1, 1, 3);
              }
            }
            if (!P.roof) {
              const R = Math.round(h * 0.058);
              glow(g, sunAt[0], sunAt[1], R * 3, P.sky[6], 0.95);
              g.fillStyle = P.sun;
              for (let y = -R; y <= R; y++) {
                const half = Math.round(Math.sqrt(R * R - y * y));
                g.fillRect(sunAt[0] - half, sunAt[1] + y, half * 2, 1);
              }
            }
            for (const [k, l] of set.layers) {
              const off = Math.round((go * k) % (set.W - w));
              g.drawImage(l, -off, 0);
              // Mist between the layers.
              if (k < 0.5 && k > 0.06) {
                g.fillStyle = P.sky[5];
                for (let y = floor - 16; y < floor + 8; y++)
                  for (let x = 0; x < w; x++) {
                    const m = set.n(x * 0.016 + t * 0.05 + k * 30, y * 0.09) - 0.46 - Math.abs(y - floor + 3) * 0.014;
                    if (m * 3.2 > dither(x, y)) g.fillRect(x, y, 1, 1);
                  }
              }
            }
            return P;
          };
          let P = paint(b.place || 'dawn');
          if (turn > 0) {
            // The new hour spreads from the sun in dithered steps.
            const old = g.getImageData(0, 0, w, h);
            P = paint(skyTo.place || 'day');
            const now = g.getImageData(0, 0, w, h),
              far = Math.hypot(w, h);
            for (let y = 0; y < h; y++)
              for (let x = 0; x < w; x++) {
                const q = turn * 1.6 - Math.hypot(x - sunAt[0], y - sunAt[1]) / far;
                if (q * 3 < dither(x, y)) {
                  const i = (y * w + x) * 4;
                  for (let k = 0; k < 3; k++) now.data[i + k] = old.data[i + k];
                }
              }
            g.putImageData(now, 0, 0);
          }
          const beam = (x0, y0, x1, y1, col, wave, u, wide = 2) => {
            const L = Math.hypot(x1 - x0, y1 - y0),
              [dx, dy] = [(x1 - x0) / L, (y1 - y0) / L],
              hot = mixed(col, '#ffffff', 0.72);
            for (const [q, color] of [
              [wide + 3, col],
              [wide, col],
              [Math.max(1, wide - 1), hot],
            ])
              for (let i = 0; i < L * u; i++) {
                const o = wave ? Math.sin((i / wave) * 6.283 - t * 9) * wave * 0.16 : 0,
                  x = Math.round(x0 + dx * i - dy * o),
                  y = Math.round(y0 + dy * i + dx * o);
                if (q > wide && dither(x + 512, y + 512) > 0.4) continue;
                g.fillStyle = color;
                g.fillRect(x - (q >> 1), y - (q >> 1), q, q);
              }
          };
          for (const a of actors) {
            const age = t - a.at();
            if (age < 0 || a.do === 'sky') continue;
            const px = ((a.x ?? 60) / 100) * w,
              py = ((a.y ?? 40) / 100) * h,
              size = a.size || 2,
              u = 1 - (1 - K.clamp(age / 0.9, 0, 1)) ** 3,
              col = a.color || '#e9e2cf';
            if (a.do === 'beam') {
              const [x1, y1] = [((a.toX ?? 104) / 100) * w, ((a.toY ?? a.y ?? 40) / 100) * h];
              beam(px, py, x1, y1, col, a.wave ?? 0, u, size);
            } else if (a.do === 'scatter') {
              const r = K.random(a.i + 3),
                many = a.count || 22;
              glow(g, px, py, Math.round(26 + 6 * Math.sin(t * 5)), col, 0.8);
              for (let k = 0; k < many; k++) {
                const an = (k / many) * 6.283 + r() * 0.2,
                  L = w * (0.09 + 0.2 * r()) * u,
                  r0 = 15;
                beam(
                  px + Math.cos(an) * r0,
                  py + Math.sin(an) * r0,
                  px + Math.cos(an) * (r0 + L),
                  py + Math.sin(an) * (r0 + L),
                  k % 3 ? col : mixed(col, '#ffffff', 0.35),
                  11,
                  1,
                  1,
                );
              }
            } else {
              const y = py + Math.sin(t * 1.5 + a.i * 2) * 2 + (1 - u) * 14;
              g.globalAlpha = Math.round(u * 4) / 4;
              if (a.sprite === 'molecule') molecule(g, px, y, size * 4, col, P.rim);
              else if (a.sprite === 'ball' || (!a.sprite && a.color)) {
                glow(g, px, y, size * 7, col, 0.7);
                ball(g, px, y, size * 2, col, '#ffffff');
              } else {
                const e = sprite(a.sprite || 'star'),
                  z = Math.max(1, Math.round(size / 2));
                const Y = a.do === 'stand' ? floor + 7 - e.height * z : y - (e.height * z) / 2;
                g.drawImage(e, Math.round(px - (e.width * z) / 2), Math.round(Y), e.width * z, e.height * z);
              }
              g.globalAlpha = 1;
            }
          }
          if (b.hero !== false) traveller(g, heroX, floor + 8, abs, !still, P.rim, b.look ?? still);
          // Dust and fireflies.
          const r = K.random(31);
          for (let i = 0; i < 34; i++) {
            const z = r(),
              x = (r() * w + abs * (3 + z * 9) - go * z * 0.4 + w * 50) % w,
              y = (r() * floor + Math.sin(abs * 0.8 + i) * 7 + h) % h;
            if (Math.sin(abs * 1.6 + i * 2) < -0.1) continue;
            g.fillStyle = z > 0.6 ? P.rim : P.sky[5];
            g.fillRect(Math.round(x), Math.round(y), 1, 1);
          }
          // The line being spoken, typed out.
          const line = sc.lines.filter((l) => abs >= l.start - 0.05).at(-1);
          let text = '';
          for (const wd of line?.words || []) {
            const k = K.clamp((abs - wd.start) / Math.max(0.06, (wd.end - wd.start) * 0.7), 0, 1);
            if (!k) break;
            text += `${wd.word.slice(0, Math.ceil(wd.word.length * k))} `;
          }
          talk.textContent = text;
          talk.style.display = text && K.T.subtitles !== false ? '' : 'none';
        };
        return s;
      },
    },
    // The picture falls apart into larger and larger pixels, and the next one comes together.
    swap: {
      d: 0.5,
      draw(u, a, b) {
        a.style.display = u < 0.5 ? '' : 'none';
        b.style.display = u < 0.5 ? 'none' : '';
        const e = u < 0.5 ? a : b,
          dark = Math.round((1 - Math.abs(u - 0.5) * 2) * 5) / 5;
        e.style.filter = `brightness(${1 - dark})`;
      },
    },
    paint(c, W, H) {
      c.fillStyle = '#0b0a18';
      c.fillRect(0, 0, W, H);
    },
  };
})();
