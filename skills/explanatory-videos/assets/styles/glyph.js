// Pictures made of typed characters. A drawing is read like a photo: dark parts fill with dense characters, light parts
// with sparse ones, outlines are typed along their line. At a cut every character flies off and lands in the next picture.
(() => {
  // The change begins just before a cut and ends after it, in seconds.
  const OFF = 0.55,
    LAND = 0.73;
  const during = (t, cut) => clamp((t - cut + OFF) / (OFF + LAND), 0, 1);
  const DAY = { ink: ['#a3c3d9', '#6ea6cc', '#3a87bf', '#1c69a5', '#124a7c', '#0b2f55'], orb: [[255, 95, 53], [255, 178, 97]], by: [[123, 130, 173], [72, 166, 214]] }; // biome-ignore format: a row
  const NIGHT = { ink: ['#3f6488', '#5587b3', '#76aede', '#9acbf3', '#c3e2fb', '#eef7ff'], orb: [[251, 244, 220], [201, 220, 248]], by: [[170, 166, 226], [112, 206, 232]] }; // biome-ignore format: a row
  const RAMP = ' .:-=+*xX#';
  const SHAPES = 'path,line,circle,ellipse,rect,polyline,polygon';
  const SVG = 'http://www.w3.org/2000/svg';
  const { sin, cos, PI, min, max, floor, hypot, abs } = Math;
  const mix = (a, b, u) => a + (b - a) * u;
  const smooth = (u) => u * u * (3 - 2 * u);
  const flights = new Map();
  let unit = 1,
    clamp;

  // The character that leans the way a line goes.
  function slope(dx, dy) {
    const a = ((Math.atan2(dy, dx) * 180) / PI + 180) % 180;
    return a < 20 || a > 160 ? '-' : a < 68 ? '\\' : a < 112 ? '|' : '/';
  }
  const hex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const rgb = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  const blend = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
  // Colors meet the way light does, so blue and orange pass through mauve and not through mud.
  const light = (a, b, u) => a.map((v, i) => Math.sqrt(mix(v * v, b[i] * b[i], u)));
  // Greys become ink, by how dense they are. A real color keeps its hue, at a depth that reads on the ground. With
  // `R`, no two characters are quite alike: shades wander, and where a color runs out it mingles with the ink.
  function tone(r, g, b, v, night, R) {
    const hi = max(r, g, b),
      lo = min(r, g, b),
      P = night ? NIGHT : DAY,
      sat = hi < 24 ? 0 : (hi - lo) / hi;
    const ink = () => {
      if (!R) return rgb(P.ink[clamp(floor(v * 6), 0, 5)]);
      const k = clamp(v * 6 - 0.5 + (R() - 0.5) * 2.2, 0, 4.999),
        c = blend(rgb(P.ink[floor(k)]), rgb(P.ink[floor(k) + 1]), k % 1);
      return R() < 0.16 ? blend(c, P.by[floor(R() * P.by.length)], 0.35 + 0.4 * R()) : c;
    };
    const pure = () => {
      const l = (hi + lo) / 510,
        want = (night ? clamp(l, 0.66, 0.82) : clamp(l, 0.3, 0.5)) + (R ? (R() - 0.4) * 0.16 : 0),
        k = want < l ? want / l : 1,
        up = want > l ? (want - l) / (1 - l) : 0,
        c = [r, g, b].map((x) => mix(x * k, 255, up));
      if (!R) return c;
      // Toward the neighbor in the rainbow: red to orange, blue to cyan or violet.
      const near = hi === r ? [246, 176, 92] : hi === b ? [[84, 170, 226], [126, 112, 206]][floor(R() * 2)] : [150, 190, 90]; // biome-ignore format: a row
      return blend(c, near, R() ** 2 * 0.7);
    };
    if (!R) return hex(...(sat < 0.3 ? ink() : pure()));
    const w = smooth(clamp((sat - 0.06) / 0.5, 0, 1));
    return hex(...(w <= 0 ? ink() : w >= 1 ? pure() : light(ink(), pure(), clamp(w + (R() - 0.5) * 1.1, 0, 1))));
  }
  // The color between two, in a few steps, so a flight of thousands stays quick.
  const between = new Map();
  function shade(a, b, u) {
    const k = Math.round(u * 10);
    if (a === b || !k) return a;
    if (k === 10) return b;
    const id = `${a}${b}${k}`;
    let c = between.get(id);
    if (!c) between.set(id, (c = hex(...light(rgb(a), rgb(b), k / 10))));
    return c;
  }
  // How dense a color is typed: a little more contrast than it has.
  const dark = (c) => clamp((1 - (0.3 * c.r + 0.59 * c.g + 0.11 * c.b) / 255 - 0.05) * 1.28, 0, 1);
  const fromCss = (s) => (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);

  // One layer of a drawing as pixels, half as fine as the screen.
  async function raster(svg, layer, K, sc) {
    const m = svg.getScreenCTM(),
      vb = svg.viewBox.baseVal,
      q = m.a / 2,
      w = Math.ceil(vb.width * q),
      h = Math.ceil(vb.height * q);
    for (const e of layer) e.setAttribute('data-now', '');
    const copy = svg.cloneNode(true);
    for (const e of layer) e.removeAttribute('data-now');
    (function keep(e) {
      for (const c of [...e.children]) {
        if (/^(defs|style)$/.test(c.tagName) || c.hasAttribute('data-now')) continue;
        if (c.querySelector('[data-now]')) keep(c);
        else c.remove();
      }
    })(copy);
    for (const e of copy.querySelectorAll('text,.orb,.stream')) e.remove();
    for (const e of copy.querySelectorAll('[data-typed]'))
      e.setAttribute('style', `${e.getAttribute('style') || ''};stroke:none`);
    copy.setAttribute('xmlns', SVG);
    copy.setAttribute('width', w);
    copy.setAttribute('height', h);
    const css = getComputedStyle(sc.el);
    copy.style.cssText = `color:${css.color}`;
    const src = new XMLSerializer()
      .serializeToString(copy)
      .replace(/var\((--[\w-]+)\)/g, (_, v) => css.getPropertyValue(v).trim());
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
    try {
      await img.decode();
    } catch {
      K.problems.push(`beat ${sc.n}: a group in the drawing can't be read, check its SVG`);
      return null;
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, w, h);
    const { data } = x.getImageData(0, 0, w, h),
      ox = m.e + vb.x * m.a,
      oy = m.f + vb.y * m.d;
    let [l, t, r, b] = [w, h, -1, -1];
    for (let i = 3, n = 0; i < data.length; i += 4, n++)
      if (data[i] > 20) {
        l = min(l, n % w);
        r = max(r, n % w);
        t = min(t, floor(n / w));
        b = max(b, floor(n / w));
      }
    return {
      canvas: c,
      at: [ox, oy, w * 2, h * 2],
      box: r < 0 ? null : [ox + l * 2, oy + t * 2, ox + r * 2 + 2, oy + b * 2 + 2],
      solid(px, py) {
        const i = floor((px - ox) / 2),
          j = floor((py - oy) / 2);
        return i >= 0 && j >= 0 && i < w && j < h && data[(j * w + i) * 4 + 3] > 127;
      },
      covers(px, py, R) {
        const i = floor((px - ox) / 2),
          j = floor((py - oy) / 2),
          a = i >= 0 && j >= 0 && i < w && j < h ? data[(j * w + i) * 4 + 3] / 255 : 0;
        return a > 0.94 || (a > 0.03 && R() < a);
      },
      // Average color of a cell, how much of it is covered, and which way its edge runs.
      cell(px, py, cw, ch) {
        const x0 = (px - cw / 2 - ox) / 2,
          y0 = (py - ch / 2 - oy) / 2;
        let [R, G, B, A, gx, gy, n] = [0, 0, 0, 0, 0, 0, 0];
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++, n++) {
            const u = floor(x0 + ((i + 0.5) * cw) / 8),
              v = floor(y0 + ((j + 0.5) * ch) / 8);
            if (u < 0 || v < 0 || u >= w || v >= h) continue;
            const k = (v * w + u) * 4,
              a = data[k + 3] / 255;
            R += data[k] * a;
            G += data[k + 1] * a;
            B += data[k + 2] * a;
            A += a;
            gx += a * (i < 2 ? -1 : 1);
            gy += a * (j < 2 ? -1 : 1);
          }
        return A ? { r: R / A, g: G / A, b: B / A, a: A / n, gx: gx / cw, gy: gy / ch } : null;
      },
    };
  }

  // What belongs together: plain shapes next to each other are one layer, anything with its own cue, characters or
  // movement is a layer by itself.
  const OWN = '[data-cue],[data-chars],[data-move],[data-size],.rows';
  function layers(e) {
    const out = [];
    let run = null;
    for (const c of e.children) {
      if (/^(defs|style|title|desc)$/.test(c.tagName)) continue;
      if (c.matches('text,.orb,.stream')) {
        run = null;
        if (!c.matches('text')) out.push([c]);
      } else if (c.tagName === 'g' && c.querySelector(`${OWN},text,.orb,.stream`)) {
        run = null;
        out.push(...layers(c));
      } else if (c.matches(OWN)) {
        run = null;
        out.push([c]);
      } else if (run) run.push(c);
      else out.push((run = [c]));
    }
    return out;
  }

  const walk = (e, step) => {
    const len = e.getTotalLength(),
      m = e.getScreenCTM(),
      n = max(2, Math.round((len * hypot(m.a, m.b)) / step));
    /** @type {any[]} */
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const p = e.getPointAtLength((len * i) / n);
      return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f];
    });
    // Several lines in one path: between them the pen is up.
    pts.forEach((p, i) => i && (p.up = hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 3 * step));
    return pts;
  };

  async function collect(sc, K, cues) {
    const at = new Map(cues.map((c) => [c.e, c.at])),
      R = K.random(sc.n * 13 + 5),
      P = sc.night ? NIGHT : DAY,
      html = sc.layout === 'html';
    let marks = [];
    const first = sc === K.T.scenes[0];
    const when = (e) => {
      for (let p = e; p && p !== sc.el; p = p.parentElement) if (at.has(p)) return at.get(p);
      const own = html ? '' : e.closest('[style*="--at"]')?.style.getPropertyValue('--at');
      return own ? sc.start + Number.parseFloat(own) : Number.NEGATIVE_INFINITY;
    };
    const add = (g, x, y, s, col, a, from, move) => {
      const late = R() * 0.3,
        turn = R() * 2 * PI,
        far = (140 + R() * 300) * unit;
      marks.push({ g, x, y, s, col, a, ox: x, oy: y, oa: a, os: s, from: from + late, out: 1e9, move, fx: cos(turn) * far, fy: sin(turn) * far * 0.8 }); // biome-ignore format: one mark
    };
    const type = (pts, s, col, a, from, chars) => {
      let left = 0;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1],
          dx = pts[i][0] - x0,
          dy = pts[i][1] - y0,
          d = hypot(dx, dy);
        if (!d) continue;
        if (pts[i].up) {
          left = 0;
          continue;
        }
        const step = s * (abs(dy) > abs(dx) ? 0.82 : 0.62);
        for (; left < d; left += step)
          add(chars ? chars[floor(R() * chars.length)] : slope(dx, dy), x0 + (dx * left) / d, y0 + (dy * left) / d, s, col, a, from); // biome-ignore format: one call
        left -= d;
      }
    };
    // What is in front hides what is behind, from the moment it is there.
    const cover = (hit, from, over = hit) => {
      if (from > sc.start) {
        for (const m of marks) if (!m.path && over(m.ox, m.oy)) m.out = min(m.out, from);
      } else marks = marks.filter((m) => m.path || !over(m.ox, m.oy));
      for (const p of sc.paths) p.pts.forEach((z, i) => hit(z[0], z[1]) && (p.shut[i] = min(p.shut[i], from)));
    };

    for (const svg of html ? sc.el.querySelectorAll('svg') : []) {
      if (svg.parentElement.closest('svg') || svg.closest('.ico')) continue;
      if (!svg.viewBox.baseVal?.width) {
        K.problems.push(`beat ${sc.n}: the drawing needs a viewBox`);
        continue;
      }
      for (const e of svg.querySelectorAll(SHAPES)) {
        if (e.closest('defs') || e.matches('.orb,.stream')) continue;
        const css = getComputedStyle(e);
        if (css.stroke !== 'none' && Number.parseFloat(css.strokeWidth) < 10) e.setAttribute('data-typed', '');
      }
      for (const layer of layers(svg)) {
        const e = layer[0],
          from = when(e),
          set = (k) => e.closest(`[data-${k}]`)?.dataset[k],
          s = (+set('size') || 13) * unit,
          chars = set('chars'),
          act = set('move');
        if (e.matches('.orb')) {
          const b = e.getBoundingClientRect(),
            o = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2, from };
          const fill = e.getAttribute('fill');
          const top = fromCss(getComputedStyle(e).fill);
          o.colors = fill ? [top, top.map((v) => mix(v, 255, 0.45))] : P.orb;
          cover((x, y) => hypot(x - o.x, y - o.y) < o.r + 8 * unit, from);
          o.masks = [];
          sc.orb = o;
          continue;
        }
        if (e.matches('.stream')) {
          const css = getComputedStyle(e),
            m = e.getScreenCTM(),
            size = hypot(m.a, m.b),
            wide = Number.parseFloat(css.strokeWidth) * size,
            pts = walk(e, 6 * unit),
            len = pts.length * 6 * unit,
            [r, g, b] = fromCss(css.stroke),
            to = e.dataset.to && rgb(e.dataset.to);
          const path = {
            pts,
            shut: new Float64Array(pts.length).fill(1e9),
            from,
            speed: ((+set('speed') || 130) * size) / len,
          };
          sc.paths.push(path);
          const n = clamp(Math.round((len / (s * 0.9)) * max(1, wide / (s * 1.25))), 4, 1500),
            list = chars || '=-+~=-x';
          for (let i = 0; i < n; i++) {
            const v = 0.45 + 0.5 * R();
            const near = tone(r, g, b, v, sc.night, R);
            add(list[floor(R() * list.length)], pts[0][0], pts[0][1], s * mix(0.95, 1.2, R()), near, 0.95, Number.NEGATIVE_INFINITY); // biome-ignore format: one call
            const end = to && tone(...to, v, sc.night, R);
            Object.assign(marks.at(-1), { path, u: (i + R()) / n, v: ((R() + R() - 1) * wide) / 2, near, end });
          }
          continue;
        }
        const pic = await raster(svg, layer, K, sc);
        if (!pic) continue;
        if (pic.box) {
          cover(pic.solid, from, (x, y) => pic.covers(x, y, R)); // a see-through part lets some through
          sc.orb?.masks.push({ pic, from });
          const [x0, y0, x1, y1] = pic.box,
            move = act && { act, top: y0, tall: y1 - y0 },
            dx = s * 0.62,
            dy = s * 0.86;
          if (e.closest('.rows')) {
            // Lines of characters that follow the top of the shape, like a ploughed field or a swell.
            for (let x = x0 + dx / 2; x < x1; x += dx) {
              let y = y0;
              while (y < y1 && !pic.solid(x, y)) y += 2;
              const next = (() => {
                let z = y0;
                while (z < y1 && !pic.solid(x + dx, z)) z += 2;
                return z;
              })();
              for (let k = 0; y < y1 && y < K.H + s; k++, y += s * 1.04) {
                const c = pic.cell(x, y + 2, dx, 4),
                  lit = 0.5 + 0.5 * sin(x / (150 * unit) + k * 0.45) * cos(x / (61 * unit) - k * 0.8);
                if (!c || c.a < 0.4) continue;
                const v = clamp(dark(c) * (0.62 + 0.6 * lit) + (R() - 0.5) * 0.14, 0, 1);
                const top = k === 0;
                if (!top && (v < 0.09 || R() < 0.07)) continue;
                const g = top && !chars ? (abs(next - y) < s * 0.25 ? '-' : slope(dx, next - y)) : chars ? chars[floor(R() * chars.length)] : RAMP[clamp(floor(v * 10), 1, 9)]; // biome-ignore format: one choice
                add(g, x, y, s, tone(c.r, c.g, c.b, top ? max(v, 0.55) : v, sc.night, R), 0.72 + 0.28 * v, from, move);
              }
            }
          } else
            for (let y = max(y0, -s) + dy / 2; y < min(y1, K.H + s); y += dy)
              for (let x = max(x0, -s) + dx / 2; x < min(x1, K.W + s); x += dx) {
                const c = pic.cell(x, y, dx, dy);
                if (!c || c.a < 0.04) continue;
                const tint = max(c.r, c.g, c.b) - min(c.r, c.g, c.b) > 76,
                  v = clamp((tint ? 0.2 + dark(c) * 0.8 : dark(c)) + (R() - 0.5) * 0.14, 0, 1);
                if (v < 0.07) continue;
                const edge = hypot(c.gx * dx, c.gy * dy) > 3;
                if (edge && c.a < 0.22) continue;
                if (!edge && c.a < 0.95 && R() > c.a) continue; // see-through parts are thinner
                if (chars && R() > 0.4 + v) continue;
                const g = chars
                  ? chars[floor(R() * chars.length)]
                  : edge
                    ? slope(-c.gy, c.gx)
                    : RAMP[clamp(floor(v * 10), 1, 9)];
                add(g, x, y, s, tone(c.r, c.g, c.b, v, sc.night, R), 0.72 + 0.28 * v, from, move);
              }
        }
        // Outlines, where no later shape of the layer lies over them.
        const shapes = layer.flatMap((x) => [...(x.matches(SHAPES) ? [x] : []), ...x.querySelectorAll(SHAPES)]);
        shapes.forEach((x, i) => {
          if (!x.hasAttribute('data-typed')) return;
          const css = getComputedStyle(x),
            m = x.getScreenCTM(),
            thick = Number.parseFloat(css.strokeWidth) * hypot(m.a, m.b),
            over = shapes.slice(i + 1).filter((z) => getComputedStyle(z).fill !== 'none'),
            n = marks.length;
          const [r, g, b] = fromCss(css.stroke),
            v = clamp(dark({ r, g, b }), 0.3, 0.99);
          type(
            walk(x, 4 * unit),
            clamp(thick * 4, 11 * unit, 22 * unit),
            tone(r, g, b, v, sc.night),
            +css.strokeOpacity,
            from,
            chars,
          );
          for (const k of marks.slice(n))
            k.move = act && pic.box && { act, top: pic.box[1], tall: pic.box[3] - pic.box[1] };
          if (!over.length) return;
          const hidden = new Set(
            marks.slice(n).filter((k) =>
              over.some((z) => {
                const p = new DOMPoint(k.ox, k.oy).matrixTransform(z.getScreenCTM().inverse());
                return z.isPointInFill(p) && !z.isPointInStroke(p);
              }),
            ),
          );
          marks = marks.filter((k) => !hidden.has(k));
        });
      }
      for (const e of svg.querySelectorAll(SHAPES)) if (!e.closest('defs')) e.style.visibility = 'hidden';
      for (const e of svg.querySelectorAll('text')) {
        const b = e.getBoundingClientRect(),
          pad = 16 * unit;
        if (sc.night && e.hasAttribute('fill')) e.style.fill = tone(...fromCss(getComputedStyle(e).fill), 0.99, true);
        sc.texts.push({
          e,
          from: when(e),
          box: [b.left - pad, b.top - pad * 0.4, b.right + pad, b.bottom + pad * 0.4],
        });
      }
      if (!marks.length) K.problems.push(`beat ${sc.n}: the drawing gave no characters, give its shapes a dark fill`);
    }
    if (!html)
      for (const e of sc.el.querySelectorAll('.card,.bar')) {
        const b = e.getBoundingClientRect(),
          from = when(e),
          s = 13 * unit;
        if (e.matches('.bar')) {
          const col = e.matches('.alt') ? P.ink[1] : P.ink[3];
          for (let y = b.top + s / 2; y < b.bottom; y += s * 0.86)
            for (let x = b.left + s / 3; x < b.right; x += s * 0.62)
              add(RAMP[3 + floor(R() * 7)], x, y, s, shade(col, P.ink[floor(R() * 5)], R() * 0.5), 0.7 + 0.3 * R(), from + (0.5 * (x - b.left)) / b.width);
        } else
          type([[b.left, b.top], [b.right, b.top], [b.right, b.bottom], [b.left, b.bottom], [b.left, b.top]], 15 * unit, P.ink[2], 0.9, from); // biome-ignore format: a box
      }
    if (marks.length > 20000)
      K.problems.push(`beat ${sc.n}: ${marks.length} characters, raise data-size on large parts`);
    // The first picture comes together in front of the viewer.
    if (first) for (const m of marks) if (m.from < 0) m.from = 0.05 + R() * 0.5;
    sc.marks = marks;
  }

  // Where every character of a scene is at a moment.
  function pose(sc, t) {
    const local = t - sc.start,
      texts = sc.texts.map((x) => [x.box, clamp((t - x.from) / 0.4, 0, 1)]);
    for (const m of sc.marks) {
      let a = m.oa;
      if (m.path) {
        const { pts, shut, speed, from } = m.path,
          q = (((m.u + local * speed) % 1) + 1) % 1,
          f = q * (pts.length - 1),
          i = min(pts.length - 2, floor(f)),
          [x0, y0] = pts[i],
          [x1, y1] = pts[i + 1],
          d = hypot(x1 - x0, y1 - y0) || 1;
        m.x = mix(x0, x1, f - i) - ((y1 - y0) / d) * m.v;
        m.y = mix(y0, y1, f - i) + ((x1 - x0) / d) * m.v;
        if (m.end) m.col = shade(m.near, m.end, q);
        a *= min(1, q * 14, (1 - q) * 14);
        if (t >= shut[i] || q > (t - from) / 1.1) a = 0;
      } else {
        m.x = m.ox;
        m.y = m.oy;
        if (m.move) {
          const { act, top, tall } = m.move;
          if (act === 'sway')
            m.x += 7 * unit * clamp(1 - (m.oy - top) / tall, 0.08, 1) * sin(local * 1.3 - m.ox / (150 * unit));
          else if (act === 'wave') m.y += 5 * unit * sin(local * 1.25 + m.ox / (105 * unit) + m.oy / (60 * unit));
          else if (act === 'drift') m.x += 9 * unit * local;
        }
        const u = clamp((t - m.from) / 0.85, 0, 1);
        if (u < 1) {
          const k = (1 - u) ** 3;
          m.x += m.fx * k;
          m.y += m.fy * k;
          a *= smooth(u);
        }
        if (t > m.out) a *= clamp(1 - (t - m.out) / 0.5, 0, 1);
      }
      for (const [b, p] of texts) {
        if (!p) continue;
        const gap = max(b[0] - m.x, m.x - b[2], b[1] - m.y, m.y - b[3]);
        if (gap < 24 * unit) a *= 1 - p * (1 - clamp(gap / (24 * unit), 0, 1));
      }
      m.a = a;
    }
  }

  // Gives every character a place in the next picture, and a curved way to get there.
  function flight(a, b, K) {
    if (flights.has(b)) return flights.get(b);
    const R = K.random(b.n * 7 + 400),
      cut = b.start;
    const order = (sc, seen) =>
      sc.marks
        .filter(seen)
        .map((m) => [m, m.ox + (m.path ? m.path.pts[floor(m.u * (m.path.pts.length - 1))][0] - m.ox : 0) + (R() - 0.5) * 0.22 * K.W]) // biome-ignore format: a pair
        .sort((x, y) => x[1] - y[1])
        .map((x) => x[0]);
    const A = order(a, (m) => m.out > cut - OFF),
      B = order(b, (m) => m.from <= cut && (!m.path || m.path.from <= cut)),
      n = max(A.length, B.length),
      out = [];
    let pa, pb;
    for (let i = 0; i < n; i++) {
      const p = A[floor((i * A.length) / n)],
        q = B[floor((i * B.length) / n)];
      out.push({
        p: p || q,
        q: q || p,
        a0: p && p !== pa ? 1 : 0,
        a1: q && q !== pb ? 1 : 0,
        d: R() * 0.26,
        cx: (R() - 0.5) * 0.42 * K.W,
        cy: (R() - 0.6) * 0.7 * K.H,
        w: R() * 2 * PI,
        turn: 0.35 + R() * 0.3,
      });
      pa = p;
      pb = q;
    }
    flights.set(b, out);
    return out;
  }

  let font = '';
  function put(c, g, x, y, s, col, a) {
    if (a < 0.03 || y < -s || y > c.canvas.height + s) return;
    c.globalAlpha = min(1, a);
    c.fillStyle = col;
    const f = `700 ${Math.round(s)}px "JetBrains Mono"`;
    if (f !== font) c.font = font = f;
    c.fillText(g, x, y);
  }

  const grain = [];
  let sheet;
  function orb(c, o, alpha, masks) {
    if (!o || alpha <= 0) return;
    const { x, y, r } = o,
      glow = c.createRadialGradient(x, y, r, x, y, r * 4.4);
    c.globalAlpha = alpha;
    glow.addColorStop(0, `rgba(${o.colors[1]},.26)`);
    glow.addColorStop(1, `rgba(${o.colors[1]},0)`);
    c.fillStyle = glow;
    c.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
    const size = Math.ceil(r * 2 + 4);
    sheet ||= document.createElement('canvas');
    sheet.width = sheet.height = size;
    const z = sheet.getContext('2d'),
      fill = z.createLinearGradient(0, 2, 0, size - 2);
    o.colors.forEach((k, i) => fill.addColorStop(i, `rgb(${k})`));
    z.fillStyle = fill;
    z.beginPath();
    z.arc(size / 2, size / 2, r, 0, 2 * PI);
    z.fill();
    z.fillStyle = 'rgba(255,255,255,.5)';
    for (const [u, v] of grain) z.fillRect(size / 2 + u * r, size / 2 + v * r, 2 * unit, 2 * unit);
    z.globalCompositeOperation = 'destination-out';
    for (const [pic, k] of masks) {
      z.globalAlpha = k;
      z.drawImage(pic.canvas, pic.at[0] - x + size / 2, pic.at[1] - y + size / 2, pic.at[2], pic.at[3]);
    }
    c.drawImage(sheet, x - size / 2, y - size / 2);
  }
  const seen = (o, t) => (o ? clamp((t - o.from) / 0.6, 0, 1) : 0);
  const masks = (o, t, k = 1) => (o ? o.masks.map((m) => [m.pic, k * clamp((t - m.from) / 0.6, 0, 1)]) : []);

  window.NVSTYLE = {
    start(K) {
      clamp = K.clamp;
      unit = min(K.W, K.H) / 1080;
      const R = K.random(5);
      while (grain.length < 330) {
        const p = [R() * 2 - 1, R() * 2 - 1];
        if (hypot(...p) < 0.96) grain.push(p);
      }
      for (const sc of K.T.scenes) {
        const night = sc.beat.ground === 'night';
        if (sc.beat.ground && !/^(day|night)$/.test(sc.beat.ground))
          K.problems.push(`beat ${sc.n}: "ground" is day or night`);
        Object.assign(sc, { night, marks: [], paths: [], texts: [], orb: null });
      }
    },
    ready(sc, K, cues) {
      sc.el.classList.add(sc.night ? 'night' : 'day');
      if (sc.layout === 'html') {
        sc.traced = true; // the characters decide when things come up
        for (const e of sc.el.querySelectorAll('svg .in, svg .draw')) e.classList.remove('in', 'draw');
      }
      sc.load = () => collect(sc, K, cues);
      sc.draw = (_, t) => {
        for (const x of sc.texts) {
          const u = clamp((t - x.from) / 0.45, 0, 1);
          x.e.style.opacity = u < 1 ? String(u) : '';
        }
      };
    },
    swap: {
      d: LAND * 2,
      lead: OFF, // the sound starts when they let go
      draw(v, a, b) {
        const u = during(v * 2 * LAND, LAND);
        a.style.opacity = String(clamp(1.5 - u * 5, 0, 1));
        b.style.opacity = String(clamp(u * 4.5 - 3.3, 0, 1));
      },
    },
    paint(c, W, H, t, K) {
      const list = K.T.scenes;
      let i = list.findIndex((s) => t < s.end);
      if (i < 0) i = list.length - 1;
      let cut = -1;
      if (i && t < list[i].start + LAND) cut = i;
      else if (i < list.length - 1 && t >= list[i].end - OFF) cut = i + 1;
      const a = list[cut < 0 ? i : cut - 1],
        b = list[cut < 0 ? i : cut],
        u = cut < 0 ? 0 : during(t, b.start),
        e = smooth(u);
      const ground = (s) => (s.night ? '#0f1620' : '#fcfcfa');
      document.body.classList.toggle('night', (u > 0.5 ? b : a).night);
      c.globalAlpha = 1;
      c.fillStyle = ground(a);
      c.fillRect(0, 0, W, H);
      if (a.night !== b.night) {
        c.globalAlpha = e;
        c.fillStyle = ground(b);
        c.fillRect(0, 0, W, H);
      }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      font = '';
      pose(a, t);
      if (cut < 0) {
        orb(c, a.orb, seen(a.orb, t), masks(a.orb, t));
        for (const m of a.marks) put(c, m.g, m.x, m.y, m.s, m.col, m.a);
        return;
      }
      pose(b, t);
      const [p, q] = [a.orb, b.orb?.from <= b.start ? b.orb : null];
      if (p && q) {
        const far = hypot(q.x - p.x, q.y - p.y),
          o = {
            x: mix(p.x, q.x, e),
            y: mix(p.y, q.y, e) - min(90 * unit, far * 0.25) * sin(PI * e),
            r: mix(p.r, q.r, e),
            colors: p.colors.map((k, j) => k.map((v, n) => mix(v, q.colors[j][n], e))),
          };
        orb(c, o, 1, [...masks(p, t, clamp(1 - u * 4, 0, 1)), ...masks(q, t, clamp(u * 4 - 3, 0, 1))]);
      } else {
        orb(c, p, clamp(1 - u * 2, 0, 1), masks(p, t));
        orb(c, q, clamp(u * 2 - 1, 0, 1), masks(q, t));
      }
      for (const f of flight(a, b, K)) {
        const s = smooth(clamp((u - f.d) / 0.74, 0, 1)),
          lift = sin(PI * s),
          m = s < f.turn ? f.p : f.q,
          col = shade(f.p.col, f.q.col, smooth(clamp(s * 1.5 - f.turn * 0.5, 0, 1)));
        const x = mix(f.p.x, f.q.x, s) + lift * (f.cx + 40 * unit * cos(f.w + s * 6));
        let y = mix(f.p.y, f.q.y, s) + lift * (f.cy + 32 * unit * sin(f.w + s * 7));
        if (y < 10) y = 20 - y;
        if (y > H) y = 2 * H - y;
        const all = max(f.a0, f.a1),
          alpha = mix(f.p.a * f.a0, f.q.a * f.a1, s) * (1 - 0.18 * lift) * all;
        put(c, m.g, x, y, mix(f.p.s, f.q.s, s), col, alpha);
      }
    },
  };
})();
