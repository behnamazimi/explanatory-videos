// Moving type: every spoken phrase is a modernist poster, set tight and large over one abstract picture.
(() => {
  const PAPER = '#ebe6db',
    INK = '#131416',
    RED = '#dd3b1c',
    BLUE = '#1c40c9';
  // Ground, type, art.
  const FIELDS = [
    [PAPER, INK, RED],
    [INK, PAPER, '#8fa6d8'],
    [PAPER, INK, BLUE],
    [RED, PAPER, INK],
  ];
  const HUES = ['#5b3aa8', '#2f49c4', '#2a7fc9', '#2b9c8e', '#5d9f45', '#d9b22f', '#e08327', '#d2401f'];
  const clean = (w) => w.replace(/^[^\p{L}\p{N}$€£%]+|[^\p{L}\p{N}%?!.]+$/gu, '');
  const key = (w) => clean(w).replace(/[?!.]/g, '').toUpperCase();
  const out4 = (u) => 1 - (1 - u) ** 4;
  // Big abstract pictures. Each moves slowly and is cropped by the frame.
  const ART = {
    // Bars of light, thin to wide.
    spectrum(g, W, H, age, _c, K) {
      const n = 40;
      let x = W * 0.42;
      for (let i = 0; i < n; i++) {
        const q = i / (n - 1),
          w = W * (0.004 + 0.022 * q ** 1.4),
          e = out4(K.clamp((age - i * 0.014) / 0.7, 0, 1)),
          h = H * 1.02 * e;
        g.fillStyle = K.mixHue(q);
        g.fillRect(x, i % 2 ? H - h : 0, w, h);
        x += w + W * (0.0035 + 0.004 * q);
      }
    },
    // A field of lines bent by one long wave.
    wave(g, W, H, age, c, K) {
      g.strokeStyle = c;
      const e = out4(K.clamp(age / 0.6, 0, 1));
      for (let i = 0; i < 64; i++) {
        const y = H * (-0.12 + (i / 63) * 1.24);
        g.lineWidth = H * (0.0016 + 0.0075 * (0.5 + 0.5 * Math.sin(i * 0.21 + age * 0.5)) ** 2);
        g.beginPath();
        for (let x = -20; x <= W * 1.02 * e; x += 12) {
          const a = H * 0.075 * Math.sin((x / W) * 5.4 + i * 0.045 - age * 0.9);
          if (x < 0) g.moveTo(x, y + a);
          else g.lineTo(x, y + a);
        }
        g.stroke();
      }
    },
    // One point throwing lines everywhere.
    burst(g, W, H, age, c, K) {
      const r = K.random(8),
        cx = W * 0.73,
        cy = H * 0.42,
        e = out4(K.clamp(age / 0.9, 0, 1));
      g.fillStyle = c;
      for (let i = 0; i < 230; i++) {
        const a = (i / 230) * 6.2832 + r() * 0.02 + age * 0.012,
          r0 = H * (0.1 + 0.05 * r()),
          r1 = r0 + H * (0.15 + 1.1 * r() ** 1.6) * e,
          w = 0.0035 + 0.006 * r();
        g.beginPath();
        g.moveTo(cx + Math.cos(a - 0.004) * r0, cy + Math.sin(a - 0.004) * r0);
        g.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
        g.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
        g.fill();
      }
    },
    // Rings cut into turning arcs.
    rings(g, W, H, age, c, K) {
      const r = K.random(4),
        cx = W * 0.76,
        cy = H * 0.5;
      g.strokeStyle = c;
      for (let i = 1; i < 19; i++) {
        const R = H * 0.043 * i,
          a = r() * 6.28 + age * (0.06 + 0.2 * r()) * (i % 2 ? 1 : -1),
          e = out4(K.clamp((age - i * 0.02) / 0.9, 0, 1));
        g.lineWidth = H * (0.004 + 0.022 * r());
        g.beginPath();
        g.arc(cx, cy, R, a, a + (1.6 + r() * 4.2) * e);
        g.stroke();
      }
    },
    // A lit sphere, printed in dots.
    dots(g, W, H, age, c, K) {
      const cx = W * 0.72,
        cy = H * 0.52,
        R = H * 0.62,
        s = H / 62,
        e = out4(K.clamp(age / 0.9, 0, 1));
      g.fillStyle = c;
      const lx = -0.5 + age * 0.05;
      for (let j = -40; j <= 40; j++)
        for (let i = -40; i <= 40; i++) {
          const x = (i + (j % 2) / 2) * s,
            y = j * s * 0.88,
            q = (x * x + y * y) / (R * R);
          if (q > 1) continue;
          const lit = K.clamp((x / R) * lx + (y / R) * -0.55 + Math.sqrt(1 - q) * 0.68, 0, 1),
            d = s * 0.7 * Math.sqrt(1 - lit) * e;
          if (d < 0.6) continue;
          g.beginPath();
          g.arc(cx + x, cy + y, d, 0, 7);
          g.fill();
        }
    },
    none() {},
  };
  const ORDER = ['dots', 'rings', 'wave', 'burst'];
  // Short phrases, ending at punctuation where possible.
  function phrases(words) {
    const out = [];
    let now = [];
    words.forEach((w, i) => {
      now.push(w);
      const len = now.reduce((n, x) => n + x.word.length, 0);
      if (/[.,!?;:…]["']?$/.test(w.word) || now.length === 4 || (len > 15 && i < words.length - 2)) {
        out.push(now);
        now = [];
      }
    });
    if (now.length) out.push(now);
    return out;
  }
  // Break a phrase into short rows, set flush left.
  function rows(phrase, max) {
    const out = [];
    for (const w of phrase) {
      const text = clean(w.word),
        last = out.at(-1);
      if (!text) continue;
      if (last && last.reduce((n, x) => n + x.text.length + 1, 0) + text.length <= max)
        last.push({ text, at: w.start });
      else out.push([{ text, at: w.start }]);
    }
    return out;
  }
  let grain;

  window.NVSTYLE = {
    start(K) {
      K.mixHue = (q) => {
        const x = q * (HUES.length - 1),
          i = Math.min(HUES.length - 2, Math.floor(x)),
          at = (h, k) => Number.parseInt(h.slice(1 + k * 2, 3 + k * 2), 16);
        return `rgb(${[0, 1, 2].map((k) => Math.round(at(HUES[i], k) + (at(HUES[i + 1], k) - at(HUES[i], k)) * (x - i))).join()})`;
      };
      grain = document.createElement('canvas');
      grain.width = grain.height = 400;
      const g = grain.getContext('2d'),
        d = g.createImageData(400, 400),
        r = K.random(6);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i] = d.data[i + 1] = d.data[i + 2] = r() > 0.5 ? 255 : 0;
        d.data[i + 3] = r() * 20;
      }
      g.putImageData(d, 0, 0);
    },
    layouts: {
      type(b, _cue, K, sc) {
        const s = K.el('scene full'),
          c = document.createElement('canvas'),
          g = c.getContext('2d');
        c.width = K.W;
        c.height = K.H;
        s.append(c);
        const pick = (o, words) => {
          if (typeof o === 'string') return o;
          for (const [k, v] of Object.entries(o || {})) if (words.some((w) => key(w.text) === key(k))) return v;
        };
        const face = (size, weight = 800) => `${weight} ${size}px Inter`;
        const cards = phrases(sc.lines.flatMap((l) => l.words)).map((p, i, all) => {
          const r = rows(p, K.tall ? 8 : 11),
            words = r.flat(),
            hot = pick(b.paint, words);
          let [bg, fg, tone] = FIELDS[(i + sc.n * 3 + 1) % FIELDS.length];
          const art = pick(b.art, words) || ORDER[(i + sc.n) % ORDER.length],
            note = pick(b.note, words);
          if (art === 'spectrum') [bg, fg] = [INK, PAPER];
          if (hot) [bg, fg, tone] = [hot, PAPER, INK];
          g.font = face(200);
          g.letterSpacing = '-11px';
          // All rows share one size, set by the longest and by the height.
          const wide = Math.max(...r.map((ws) => g.measureText(ws.map((w) => w.text).join(' ')).width)),
            size = Math.min(
              (200 * K.W * (r.length === 1 && words.length === 1 ? 0.9 : 0.8)) / wide,
              (K.H * (note ? 0.7 : 0.84)) / (r.length * 0.86),
              K.H * 0.62,
            );
          // The last poster lands harder.
          const first = sc === K.T.scenes.at(-1) && i === all.length - 1 ? 'hit' : 'thud';
          p.forEach((w, n) => K.events.push({ t: w.start - 0.03, name: n ? 'tick' : first, gain: n ? 0.35 : 0.8 }));
          return {
            r,
            size,
            bg,
            fg,
            tone,
            from: p[0].start - 0.07,
            art,
            note,
          };
        });
        sc.draw = (_, t) => {
          const card = cards.filter((x) => t >= x.from).at(-1) || cards[0];
          if (!card) return;
          const age = t - card.from,
            { size } = card,
            m = Math.min(K.W, K.H) * 0.06,
            lead = size * 0.86;
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.fillStyle = card.bg;
          g.fillRect(0, 0, K.W, K.H);
          g.save();
          const z = 1.02 + age * 0.012;
          g.translate(K.W / 2, K.H / 2);
          g.scale(z, z);
          g.translate(-K.W / 2, -K.H / 2);
          (ART[card.art] || ART.none)(g, K.W, K.H, age + 0.12, card.tone, K);
          g.restore();
          // The type stands on the lower margin; every word rises out of its own baseline.
          g.textBaseline = 'alphabetic';
          g.font = face(size);
          g.letterSpacing = `${-0.055 * size}px`;
          card.r.forEach((ws, i) => {
            const y = K.H - m * (K.tall ? 4 : 1) - (card.r.length - 1 - i) * lead - size * 0.02;
            let x = m - size * 0.05 + age * size * 0.004;
            for (const w of ws) {
              const u = out4(K.clamp((t - w.at + 0.07) / 0.34, 0, 1)),
                wide = g.measureText(`${w.text} `).width;
              if (u > 0) {
                g.save();
                g.beginPath();
                g.rect(x - size, y - size * 0.84, wide + size * 2, size * 1.06);
                g.clip();
                g.fillStyle = card.fg;
                g.fillText(w.text, x, y + (1 - u) * size);
                g.restore();
              }
              x += wide;
            }
          });
          if (card.note) {
            const f = Math.min(K.W, K.H) * 0.03,
              u = out4(K.clamp((age - 0.15) / 0.5, 0, 1));
            g.globalAlpha = u;
            g.fillStyle = card.fg;
            g.fillRect(m, m, (K.W - 2 * m) * u, Math.max(2, K.H * 0.0028));
            g.font = face(f, 700);
            g.letterSpacing = `${-0.01 * f}px`;
            const lines = String(card.note).split('\n');
            const w = Math.max(...lines.map((l) => g.measureText(l).width));
            g.fillStyle = card.bg;
            g.fillRect(m - f * 0.5, m + f * 0.45, w + f, f * (1.32 * lines.length + 0.35));
            g.fillStyle = card.fg;
            lines.forEach((l, i) => g.fillText(l, m, m + f * (1.55 + 1.32 * i)));
            g.globalAlpha = 1;
          }
        };
        return s;
      },
    },
    over(c, W, H, t, _, K) {
      const r = K.random(Math.floor(t * 12) + 3);
      for (let x = -Math.floor(r() * 400); x < W; x += 400)
        for (let y = -Math.floor(r() * 400); y < H; y += 400) c.drawImage(grain, x, y);
    },
  };
})();
