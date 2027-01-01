// One diagram in the dark. A felt pen draws plain shapes by hand, hatches the one that matters, and turns the boxes of
// one scene into those of the next. Everything is painted on the sheet behind the scenes, which hold only the words.
(() => {
  const HALF = 0.5; // seconds a change takes on each side of a cut
  const SHAPES = 'path,line,circle,ellipse,rect,polyline,polygon';
  const num = (e, k) => +e.getAttribute(k) || 0;
  let unit = 1;

  // The outline as points, in order, for the pen to follow. Closed shapes start on the top edge, like a hand would.
  function outline(e) {
    const tag = e.tagName;
    if (tag === 'rect') {
      const w = num(e, 'width'),
        h = num(e, 'height');
      return round(num(e, 'x'), num(e, 'y'), w, h, e.hasAttribute('rx') ? num(e, 'rx') : Math.min(34, w / 5, h / 3.2));
    }
    if (tag === 'circle' || tag === 'ellipse') {
      const rx = num(e, tag === 'circle' ? 'r' : 'rx'),
        ry = num(e, tag === 'circle' ? 'r' : 'ry');
      return Array.from({ length: 73 }, (_, i) => {
        const a = (i / 72) * 2 * Math.PI - 1.9;
        return [num(e, 'cx') + rx * Math.cos(a), num(e, 'cy') + ry * Math.sin(a)];
      });
    }
    const len = e.getTotalLength(),
      n = Math.max(2, Math.min(700, Math.round(len / 4)));
    return Array.from({ length: n + 1 }, (_, i) => {
      const p = e.getPointAtLength((len * i) / n);
      return [p.x, p.y];
    });
  }
  function round(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    const q = Math.PI / 2,
      s = x + r + (w - 2 * r) * 0.12,
      out = [[s, y]];
    for (const [cx, cy, a] of [
      [x + w - r, y + r, -q],
      [x + w - r, y + h - r, 0],
      [x + r, y + h - r, q],
      [x + r, y + r, 2 * q],
    ])
      for (let i = 0; i <= 8; i++) out.push([cx + r * Math.cos(a + (q * i) / 8), cy + r * Math.sin(a + (q * i) / 8)]);
    out.push([s, y]);
    return out;
  }
  // Breaks at jumps (several lines in one path), so the pen lifts instead of crossing the picture.
  const strands = (pts) => {
    const steps = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])),
      gap = 1.7 * [...steps].sort((a, b) => a - b)[steps.length >> 1];
    const out = [[pts[0]]];
    for (let i = 1; i < pts.length; i++)
      if (steps[i - 1] > gap) out.push([pts[i]]);
      else out.at(-1).push(pts[i]);
    return out.filter((s) => s.length > 1);
  };
  const lengths = (pts) => {
    const L = [0];
    for (let i = 1; i < pts.length; i++)
      L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return L;
  };
  const walk = (pts, n) => {
    const L = lengths(pts),
      len = L.at(-1) || 1;
    for (let i = 0, k = 1, out = []; ; i++) {
      const d = (len * i) / n;
      while (k < L.length - 1 && L[k] < d) k++;
      const u = (d - L[k - 1]) / (L[k] - L[k - 1] || 1);
      out.push([pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * u, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * u]);
      if (i === n) return out;
    }
  };
  const area = (pts) => {
    const X = pts.map((p) => p[0]),
      Y = pts.map((p) => p[1]),
      x = Math.min(...X),
      y = Math.min(...Y);
    return { x, y, w: Math.max(...X) - x, h: Math.max(...Y) - y };
  };
  const mix = (a, b, u) => a + (b - a) * u;
  const rgb = (s) => (s.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number);
  const tint = (a, b, u) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], u))).join(',')})`;

  // A felt pen: the line drifts a little, its width breathes, and its ends are soft. `u` is how much is drawn.
  function pen(c, pts, { w, color, seed, u = 1, live = 0, closed = false, wob = 1.5 }) {
    const len = lengths(pts).at(-1);
    if (!len || u <= 0) return;
    const n = Math.max(3, Math.min(400, Math.round(len / (9 * unit)))),
      q = walk(pts, n),
      end = Math.max(1, Math.ceil(n * u)),
      f = (k) => (seed * 12.9898 * (k + 1)) % 6.28,
      b = live * 2.1, // three drawings of the same line take turns, so it stays alive
      a = Math.min(wob, len / (90 * unit)) * unit,
      left = [],
      right = [];
    for (let i = 0; i <= end; i++) {
      const d = ((i / n) * len) / unit;
      q[i][0] += a * (Math.sin(d / 61 + f(0)) + 0.5 * Math.sin(d / 23 + f(1)) + 0.22 * Math.sin(d / 17 + b));
      q[i][1] += a * (Math.sin(d / 67 + f(2)) + 0.5 * Math.sin(d / 21 + f(3)) + 0.22 * Math.sin(d / 19 + b + 2));
    }
    // A hand runs a little past the start, just beside it.
    if (closed && u >= 1) for (let i = 1; i <= 2 && i < n; i++) q.push([q[i][0], q[i][1] + 2.2 * i * unit]);
    const last = closed && u >= 1 ? q.length - 1 : end;
    for (let i = 0; i <= last; i++) {
      const p = q[Math.max(0, i - 1)],
        s = q[Math.min(last, i + 1)],
        m = Math.hypot(s[0] - p[0], s[1] - p[1]) || 1,
        d = ((i / n) * len) / unit,
        z = (((last - i) / n) * len) / unit;
      const h =
        (w / 2) *
        (1 + 0.17 * Math.sin(d / 47 + f(4)) + 0.07 * Math.sin(d / 9 + f(5) + b)) *
        Math.min(1, 0.6 + d / 30, 0.5 + z / 30);
      const nx = (-(s[1] - p[1]) / m) * h,
        ny = ((s[0] - p[0]) / m) * h;
      left.push([q[i][0] + nx, q[i][1] + ny]);
      right.push([q[i][0] - nx, q[i][1] - ny]);
    }
    c.fillStyle = c.strokeStyle = color;
    c.lineWidth = 0.8 * unit;
    c.lineJoin = 'round';
    c.beginPath();
    for (const p of left) c.lineTo(p[0], p[1]);
    for (const p of right.reverse()) c.lineTo(p[0], p[1]);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Loose diagonal lines, laid down one after the other, that leave room around words and lines inside.
  function hatch(c, pts, holes, color, u, seed, live, K) {
    if (u <= 0) return;
    const { x, y, w, h } = area(pts),
      r = K.random(seed + 5),
      small = Math.min(w, h) / unit,
      gap = (small < 60 ? 13 : small < 130 ? 15 : 18) * unit,
      lean = h * 0.8;
    c.save();
    c.beginPath();
    for (const p of pts) c.lineTo(p[0], p[1]);
    c.closePath();
    for (const o of holes) c.roundRect(o.x, o.y, o.w, o.h, 16 * unit);
    c.clip('evenodd');
    c.globalAlpha *= 0.85;
    const from = x - lean,
      to = x + w,
      now = mix(from, to, u);
    for (let a = from, i = 0; a < to; a += gap * (0.84 + r() * 0.32), i++) {
      const b = lean + (r() - 0.5) * 7 * unit,
        thick = (2.5 + r() * 1.1) * unit,
        part = K.clamp((now - a) / (3 * gap) + 0.1, 0, 1);
      if (part <= 0) break;
      const far = u >= 1 ? 1 : part;
      pen(c, [[a, y - 3], [a + b * far, y - 3 + (h + 6) * far]], { w: thick, color, seed: seed + i, live, wob: 0.8 }); // biome-ignore format: a pair of points
    }
    c.restore();
  }

  // Every shape of a scene, measured once in screen pixels, with the moment its line begins and ends.
  function collect(sc, K, cues) {
    const html = sc.layout === 'html',
      at = new Map(cues.map((c) => [c.e, c.at])),
      items = [],
      words = [];
    const when = (e) => {
      for (let p = e; p && p !== sc.el; p = p.parentElement) if (at.has(p)) return at.get(p);
      const own = html ? '' : e.closest('[style*="--at"]')?.style.getPropertyValue('--at');
      return sc.start + (own ? Number.parseFloat(own) : 0.15);
    };
    const fade = (e) => {
      const a = e.closest('.aside');
      if (!a) return 0;
      return Math.min(sc.end - 0.9, when(e) + (+a.dataset.stay || 3.2));
    };
    const alpha = (e) => {
      let o = 1;
      for (let p = e; p && p !== sc.el; p = p.parentElement) o *= +getComputedStyle(p).opacity;
      return o;
    };
    const box = (e, pad = 0) => {
      const b = e.getBoundingClientRect();
      return { x: b.left - pad, y: b.top - pad, w: b.width + 2 * pad, h: b.height + 2 * pad };
    };
    const add = (e, pts, more) => items.push({ e, pts, from: when(e), out: fade(e), alpha: 1, holes: [], ...more });
    if (html)
      for (const e of sc.el.querySelectorAll(`svg :is(${SHAPES},text)`)) {
        if (e.closest('defs,.live')) continue;
        if (e.tagName === 'text') {
          words.push({ e, from: when(e), out: fade(e), long: box(e).w });
          continue;
        }
        const m = e.getScreenCTM(),
          css = getComputedStyle(e),
          size = Math.hypot(m.a, m.b);
        if (css.stroke === 'none') continue;
        const pts = outline(e).map(([x, y]) => [x * m.a + y * m.c + m.e, x * m.b + y * m.d + m.f]),
          closed = /^(rect|circle|ellipse|polygon)$/.test(e.tagName) || /z\s*$/i.test(e.getAttribute('d') || ''),
          hot = closed && e.matches('.hot');
        let fill = hot ? when(e) : 0;
        if (hot && e.dataset.fill) {
          const said = K.findCue(sc.words, e.dataset.fill, sc.start) ?? (+e.dataset.fill + sc.start || undefined);
          if (said == null) K.problems.push(`beat ${sc.n}: the voice never says "${e.dataset.fill}"`);
          fill = Math.min(said ?? fill, sc.end - 0.8) - 0.1;
          sc.fills.push(fill);
        }
        add(e, pts, {
          w: Number.parseFloat(css.strokeWidth) * size,
          color: rgb(css.stroke),
          cover: css.fill === 'none' ? '' : css.fill,
          alpha: alpha(e),
          closed,
          hot,
          fill,
          tip: e.matches('.tip'),
          same: e.dataset.same,
          waits: hot && !!e.dataset.fill,
        });
      }
    else
      for (const e of sc.el.querySelectorAll('.card,.bar')) {
        const b = box(e),
          css = getComputedStyle(document.documentElement),
          hot = e.matches('.bar:not(.alt)'),
          i = items.length;
        add(e, round(b.x, b.y, b.w, b.h, Math.min(24 * unit, b.h / 3)), {
          w: 4.5 * unit,
          color: hot ? hex(css.getPropertyValue('--hue')) : hex(css.getPropertyValue('--pen')),
          cover: '',
          closed: true,
          hot,
          i,
        });
        if (hot) items.at(-1).fill = when(e);
      }
    // Words and open lines inside a hatched shape keep a clear space.
    for (const x of items) {
      if (!x.hot || !html) continue;
      const a = area(x.pts);
      const inner = [...words.map((t) => t.e), ...items.filter((o) => !o.closed).map((o) => o.e)];
      for (const e of inner) {
        const o = box(e, (e.tagName === 'text' ? 10 : 16) * unit);
        if (
          o.x >= a.x - 8 * unit &&
          o.x + o.w <= a.x + a.w + 8 * unit &&
          o.y >= a.y - 8 * unit &&
          o.y + o.h <= a.y + a.h + 8 * unit
        )
          x.holes.push(o);
      }
    }
    // One thing after the other, in the order they are written, each group from its own moment.
    const groups = new Map();
    for (const x of [...items, ...words].sort((a, b) => (a.e.compareDocumentPosition(b.e) & 4 ? -1 : 1))) {
      const long = (x.pts ? lengths(x.pts).at(-1) : x.long * 1.6) / unit;
      x.dur = K.clamp(long / 2600, 0.14, 0.7);
      groups.set(x.from, [...(groups.get(x.from) || []), x]);
    }
    for (const [from, g] of groups) {
      const total = g.reduce((n, x) => n + x.dur * 0.55, 0),
        k = Math.min(1, 1.5 / total);
      let t = from;
      for (const x of g) {
        x.from = t;
        x.to = t + x.dur;
        if (x.hot && !x.waits) x.fill = t + x.dur * 0.6;
        t += x.dur * 0.55 * k;
      }
    }
    // The pen has them now.
    if (html) for (const x of items) x.e.style.visibility = 'hidden';
    sc.pen = { items, words };
  }
  const hex = (s) => [1, 3, 5].map((i) => Number.parseInt(s.trim().slice(i, i + 2), 16));

  // Pairs the shapes that carry over a cut. One box can split into several, and several can close up into one.
  const tags = (x) => (x.same || '').split(/\s+/).filter(Boolean);
  function pairs(a, b) {
    const out = [],
      names = new Set(b.pen.items.flatMap(tags));
    const slices = (one, many) => {
      const o = area(one.pts),
        m = many.map((x) => area(x.pts)),
        mid = (k, s) => m.map((r) => r[k] + r[s] / 2),
        spread = (v) => Math.max(...v) - Math.min(...v),
        wide = spread(mid('x', 'w')) >= spread(mid('y', 'h')),
        order = many.map((_, i) => i).sort((i, j) => (wide ? m[i].x - m[j].x : m[i].y - m[j].y)),
        n = many.length;
      return many.map((_, i) => {
        const k = order.indexOf(i) / n;
        return wide
          ? round(o.x + o.w * k, o.y, o.w / n, o.h, 20 * unit)
          : round(o.x, o.y + o.h * k, o.w, o.h / n, 20 * unit);
      });
    };
    const used = new Set();
    for (const name of names) {
      const has = (x) => !used.has(x) && tags(x).includes(name),
        A = a.pen.items.filter(has),
        B = b.pen.items.filter(has),
        few = A.length < B.length ? A : B,
        many = few === A ? B : A;
      if (!few.length) continue;
      for (const x of [...A, ...B]) used.add(x);
      few.forEach((one, i) => {
        const from = Math.round((i * many.length) / few.length),
          group = many.slice(from, Math.round(((i + 1) * many.length) / few.length)),
          cuts = group.length > 1 ? slices(one, group) : [one.pts];
        group.forEach((x, k) =>
          out.push(few === A ? [{ ...one, pts: cuts[k] }, x] : [x, { ...one, pts: cuts[k] }, one]),
        );
      });
    }
    return out;
  }

  function item(c, x, t, live, K, o = 1) {
    if (t < x.from || o <= 0) return;
    const gone = x.out ? K.clamp((t - x.out) / 0.8, 0, 1) : 0,
      u = x.kept ? 1 : K.ease(K.clamp((t - x.from) / (x.to - x.from), 0, 1)),
      f = x.hot ? K.clamp((t - x.fill) / 0.7, 0, 1) : 0;
    if (gone >= 1) return;
    c.save();
    c.globalAlpha = x.alpha * o * (1 - gone);
    if (x.cover && u > 0.6) {
      c.fillStyle = x.cover;
      c.beginPath();
      for (const p of x.pts) c.lineTo(p[0], p[1]);
      c.fill();
    }
    const color = x.waits ? tint(PEN, x.color, K.clamp(f * 2.5, 0, 1)) : tint(x.color, x.color, 0);
    if (x.hot) hatch(c, x.pts, x.holes, color, f, x.seed, live, K);
    const parts = x.closed ? [x.pts] : (x.parts ||= strands(x.pts));
    parts.forEach((p, i) => {
      const k = K.clamp(u * parts.length - i, 0, 1);
      pen(c, p, { w: x.w, color, seed: x.seed + i, u: k, live, closed: x.closed });
    });
    if (x.tip && u >= 1) {
      const p = x.parts.at(-1),
        e = p.at(-1),
        size = 24 * unit;
      let k = p.length - 2;
      while (k > 0 && Math.hypot(p[k][0] - e[0], p[k][1] - e[1]) < size) k--;
      const a = Math.atan2(e[1] - p[k][1], e[0] - p[k][0]);
      for (const s of [0.52, -0.52])
        pen(c, [[e[0] - size * Math.cos(a + s), e[1] - size * Math.sin(a + s)], e], { w: x.w, color, seed: x.seed + s, live, wob: 0.4 }); // biome-ignore format: a pair of points
    }
    c.restore();
  }

  const PEN = [216, 105, 110];
  window.NVSTYLE = {
    start(K) {
      unit = Math.min(K.W, K.H) / 1080;
      for (const sc of K.T.scenes) Object.assign(sc, { pen: { items: [], words: [] }, pairs: [] }); // recordings stay so
    },
    ready(sc, K, cues) {
      sc.traced = true; // the pen decides when things come up
      sc.fills = [];
      sc.load = () => {
        collect(sc, K, cues);
        let n = sc.n * 31;
        for (const x of sc.pen.items) x.seed = n += 7;
        const i = K.T.scenes.indexOf(sc);
        // What came over from the last scene is there already.
        sc.pairs = i ? pairs(K.T.scenes[i - 1], sc) : [];
        for (const [, b, real] of sc.pairs)
          Object.assign(real || b, {
            kept: true,
            from: sc.start - HALF,
            fill: (real || b).waits ? (real || b).fill : 0,
          });
        for (const t of new Set(sc.fills)) K.events.push({ t, name: 'pencil', gain: 0.7 });
      };
    },
    swap: {
      d: HALF * 2,
      draw(u, a, b, K) {
        a.style.opacity = String(K.clamp(1 - u * 3, 0, 1));
        b.style.opacity = String(K.clamp(u * 3 - 1.4, 0, 1));
      },
    },
    paint(c, W, H, t, K) {
      c.globalAlpha = 1;
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, H);
      const list = K.T.scenes,
        live = Math.floor(t * 5) % 3;
      let i = list.findIndex((s) => t < s.end);
      if (i < 0) i = list.length - 1;
      let cut = -1;
      if (i && t < list[i].start + HALF) cut = i;
      else if (i < list.length - 1 && t >= list[i].end - HALF) cut = i + 1;
      const shown = cut < 0 ? [list[i]] : [list[cut - 1], list[cut]];
      for (const s of shown)
        for (const w of s.pen.words) {
          const u = K.clamp((t - w.from) / (w.to - w.from), 0, 1),
            gone = w.out ? K.clamp((t - w.out) / 0.8, 0, 1) : 0;
          w.e.style.clipPath = u < 1 ? `inset(-20% ${100 - u * 104}% -20% -4%)` : '';
          w.e.style.opacity = gone || w.faded ? String((w.was ??= +getComputedStyle(w.e).opacity) * (1 - gone)) : '';
          w.faded = gone > 0;
        }
      if (cut < 0) {
        for (const x of list[i].pen.items) item(c, x, t, live, K);
        return;
      }
      const [a, b] = shown,
        v = K.clamp((t - b.start) / (2 * HALF) + 0.5, 0, 1),
        moved = new Set(b.pairs.flatMap((p) => p.slice(0, 1).map((x) => x.e))),
        came = new Set(b.pairs.map((p) => (p[2] || p[1]).e));
      for (const x of a.pen.items)
        if (!moved.has(x.e)) item(c, x, Math.max(t, x.from), live, K, K.clamp(1 - v * 3, 0, 1));
      b.pairs.forEach(([p, q], k) => {
        const late = Math.min(0.3, (k / b.pairs.length) * 0.3), // boxes set off one after the other
          u = K.ease(K.clamp((v - late) / 0.7, 0, 1)),
          n = 160,
          P = walk(p.pts, n),
          Q = walk(q.pts, n);
        const wasHot = p.hot && t >= p.fill,
          isHot = q.hot && !q.waits,
          x = {
            ...q,
            pts: P.map((z, j) => [mix(z[0], Q[j][0], u), mix(z[1], Q[j][1], u)]),
            parts: null,
            tip: q.tip && u >= 1,
            closed: p.closed && q.closed,
            w: mix(p.w, q.w, u),
            alpha: mix(p.alpha, q.alpha, u),
            holes: u > 0.9 ? q.holes : [],
            out: 0,
            kept: true,
            from: Number.NEGATIVE_INFINITY,
            waits: false,
            hot: false,
          };
        const A = p.hot && !wasHot ? PEN : p.color,
          B = q.waits ? PEN : q.color;
        x.color = A.map((m, j) => mix(m, B[j], u));
        if (wasHot || isHot) {
          c.save();
          c.globalAlpha = x.alpha * (wasHot ? (isHot ? 1 : 1 - u) : u);
          hatch(c, x.pts, x.holes, tint(wasHot ? p.color : q.color, isHot ? q.color : p.color, u), 1, q.seed, live, K);
          c.restore();
        }
        item(c, x, t, live, K);
      });
      for (const x of b.pen.items) if (!came.has(x.e)) item(c, x, t, live, K, K.clamp(v * 3 - 1.4, 0, 1));
    },
  };
})();
