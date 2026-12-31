// A graphic novel page: inked, printed panels, and a camera that travels from one to the next.
(() => {
  // Panel boxes in percent of the page, for one to four panels.
  const WIDE = {
    1: [[2.5, 4, 95, 92]],
    2: [
      [2, 4, 50, 92],
      [54, 4, 44, 92],
    ],
    3: [
      [2, 4, 48, 92],
      [52, 4, 46, 44],
      [52, 52, 46, 44],
    ],
    4: [
      [2, 4, 54, 44],
      [58, 4, 40, 44],
      [2, 52, 40, 44],
      [44, 52, 54, 44],
    ],
  };
  const TALL = {
    1: [[4, 6, 92, 88]],
    2: [
      [4, 3, 92, 46],
      [4, 51, 92, 46],
    ],
    3: [
      [4, 3, 92, 30],
      [4, 35, 92, 30],
      [4, 67, 92, 30],
    ],
    4: [
      [4, 2.5, 92, 22],
      [4, 26.5, 92, 22],
      [4, 50.5, 92, 22],
      [4, 74.5, 92, 22],
    ],
  };
  // Five inks per page mood, from black to paper, and one accent.
  const TONES = {
    night: { k: '#0d1220', d: '#1b2c49', m: '#33597f', l: '#86adc6', p: '#efe4cc', a: '#cf4530', w: '#f0b45a' },
    dawn: { k: '#170f1a', d: '#4b2438', m: '#a5472f', l: '#e39a4c', p: '#f7dfae', a: '#cf4530', w: '#ffe3a0' },
    day: { k: '#0f1722', d: '#1d5688', m: '#3f8dbf', l: '#a3cfe2', p: '#f3ead4', a: '#cf4530', w: '#f7e3b0' },
    grey: { k: '#14151a', d: '#3a3e47', m: '#6f747c', l: '#b5b4ae', p: '#eee6d6', a: '#cf4530', w: '#f3dfae' },
  };
  const f = (n) => n.toFixed(1);
  const poly = (p) => `M${p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
  const defs = (P) => {
    const line = (id, a, w, gap, c = P.k) =>
      `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><path d="M0 ${gap / 2}H${gap}" stroke="${c}" stroke-width="${w}"/></pattern>`;
    const dot = (id, r, c) =>
      `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="4.5" cy="4.5" r="${r}" fill="${c}"/></pattern>`;
    return `<defs>${line('hatch', -52, 2.2, 8)}${line('hatch2', -52, 4, 8)}${line('hatch3', 38, 2, 8)}${line('light', -52, 2.2, 9, P.p)}${dot('dots', 2.2, P.k)}${dot('dots2', 3.4, P.k)}${dot('glow', 2.6, P.p)}<filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4.5" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
  };
  const rect = (x, y, w, h, fill) => `<path d="M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z" fill="${fill}"/>`;
  // Printed sky: flat bands, and dots that grow towards the dark end.
  const sky = (P, [sx, sy], r) => {
    let s = rect(-200, -200, 2000, 1300, P.d);
    for (const [R, c] of [
      [1150, P.m],
      [720, P.l],
      [330, P.p],
    ])
      s += `<circle cx="${sx}" cy="${sy}" r="${R}" fill="${c}"/>`;
    const at = { [P.d]: '', [P.m]: '', [P.l]: '' };
    for (let y = -90, n = 0; y < 990; y += 9, n++)
      for (let x = -90 + (n % 2) * 5.5; x < 1690; x += 11) {
        const D = Math.hypot(x - sx, y - sy);
        for (const [R, from, c] of [
          [1150, 700, P.d],
          [720, 330, P.m],
          [330, 130, P.l],
        ]) {
          const q = ((D - from) / (R - from)) * 5.6;
          if (D < R + 5 && q > 0.7)
            at[c] += `M${f(x - q)} ${y}a${f(q)} ${f(q)} 0 1 0 ${f(2 * q)} 0a${f(q)} ${f(q)} 0 1 0 ${f(-2 * q)} 0`;
        }
      }
    for (const [c, d] of Object.entries(at)) s += `<path d="${d}" fill="${c}"/>`;
    // Brushed streaks of cloud.
    let c = '';
    for (let i = 0; i < 16; i++) {
      const x = r() * 1800 - 200,
        y = 40 + r() * 520,
        w = 160 + r() * 520,
        h = 5 + r() * 15;
      c += `<path d="M${f(x)} ${f(y)}q${f(w * 0.3)} ${f(-h * 1.6)} ${f(w * 0.55)} ${f(-h * 0.4)}t${f(w * 0.45)} ${f(-h * 0.2)}q${f(-w * 0.3)} ${f(h * 1.1)} ${f(-w * 0.52)} ${f(h)}t${f(-w * 0.48)} ${f(-h * 0.4)}z" fill="${i % 3 ? P.p : P.k}" opacity="${i % 3 ? 0.85 : 0.8}"/>`;
    }
    return `<g data-depth="0">${s}</g><g data-depth=".25">${c}</g>`;
  };
  const tower = (P, r, x, y, w, near) => {
    // One building: a lit front, a black side, windows, and things on the roof.
    const side = w * (0.24 + r() * 0.2),
      front = near ? P.k : r() < 0.5 ? P.d : P.m;
    let s = rect(x, y, w, 1100 - y, front) + rect(x + w - side, y, side, 1100 - y, P.k);
    if (!near)
      s +=
        rect(x + w - side * 1.9, y, side * 0.9, 1100 - y, 'url(#hatch2)') +
        rect(x, y, w - side, 1100 - y, 'url(#hatch)').replace('/>', ' opacity=".35"/>');
    s += rect(x - 5, y - 9, w + 10, 13, P.k) + rect(x, y + 14, w - side, 3, near ? P.d : P.k);
    if (near) s += rect(x, y, 4, 1100 - y, P.m);
    const cw = near ? 15 : 9,
      ch = near ? 22 : 13,
      cols = Math.floor((w - side - cw * 0.6) / (cw * 1.75));
    for (let Y = y + 32; Y < 960; Y += ch * 1.7)
      for (let i = 0; i < cols; i++) {
        const q = r(),
          X = x + cw * 0.8 + i * cw * 1.75;
        if (q < 0.22) s += rect(X, Y, cw, ch, P.w) + rect(X, Y + ch * 0.45, cw, 1.6, P.k);
        else if (!near || q < 0.6) s += rect(X, Y, cw, ch, near ? P.d : P.k);
      }
    const q = r(),
      m = x + w * (0.25 + r() * 0.3);
    if (q < 0.34) {
      // A water tank.
      const t = near ? 1.5 : 0.8;
      s += `<g transform="translate(${f(m)} ${f(y - 8)}) scale(${t})"><path d="M-20 0L-15 -30M20 0L15 -30M0 0V-30M-18 -8L16 -26M18 -8L-16 -26" stroke="${P.k}" stroke-width="3.4" fill="none"/><path d="M-24 -30V-72L0 -92L24 -72V-30Z" fill="${P.k}"/><path d="M-19 -34V-70H-9V-34Z" fill="${P.m}"/><path d="M-24 -44H24M-24 -58H24" stroke="${P.k}" stroke-width="2"/></g>`;
    } else if (q < 0.7) {
      const h = 60 + r() * 130;
      s += `<path d="M${f(m)} ${f(y)}V${f(y - h)}M${f(m - 13)} ${f(y - h * 0.55)}H${f(m + 13)}M${f(m - 8)} ${f(y - h * 0.75)}H${f(m + 8)}" stroke="${P.k}" stroke-width="${near ? 5 : 3}"/>`;
    } else s += rect(m, y - 34, w * 0.3, 34, P.k);
    return s;
  };
  const SETS = {
    // Rooftops against a printed sky.
    city(P, r, at) {
      let s = sky(P, at, r);
      let far = '';
      for (let x = -160; x < 1750; ) {
        const w = 40 + r() * 80,
          h = 430 + r() * 230;
        far +=
          rect(x, h, w, 700, P.m) +
          rect(x + w * 0.6, h, w * 0.4, 700, P.d) +
          rect(x, h, w, 700, 'url(#hatch)').replace('/>', ' opacity=".5"/>');
        x += w * (0.8 + r() * 0.4);
      }
      s += `<g data-depth=".5">${far}</g>`;
      for (const [d, top, vary, W, near] of /** @type {[number, number, number, number, boolean][]} */ ([
        [1, 470, 210, 110, false],
        [1.8, 640, 170, 190, true],
      ])) {
        let g = '';
        for (let x = -180; x < 1760; ) {
          const w = W * (0.7 + r() * 0.8);
          g += tower(P, r, x, top + r() * vary, w, near);
          x += w * (near ? 1 + r() * 0.5 : 0.95 + r() * 0.15);
        }
        s += `<g data-depth="${d}">${g}</g>`;
      }
      return s;
    },
    // Looking straight up between the buildings.
    street(P, r, at) {
      const [cx, cy] = at;
      let s = sky(P, at, r);
      const pt = (a, R) => [cx + Math.cos(a) * R * 1.25, cy + Math.sin(a) * R];
      const mix = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
      const N = 11,
        blocks = [];
      let a = r();
      for (let i = 0; i < N; i++) {
        const w = ((Math.PI * 2) / N) * (0.8 + r() * 0.4);
        blocks.push([a, a + w * 0.98, 235 + r() * 210]);
        a += w;
      }
      for (const depth of [0, 1]) {
        let g = '';
        for (const [i, [a0, a1, R]] of blocks.entries()) {
          if (i % 2 !== depth) continue;
          const T0 = pt(a0 - depth * 0.05, R),
            T1 = pt(a1 + depth * 0.05, R * (0.94 + r() * 0.12)),
            B0 = pt(a0 - depth * 0.05, 1900),
            B1 = pt(a1 + depth * 0.05, 1900),
            lit = Math.sin((a0 + a1) / 2) < 0.2;
          const quad = (u0, u1, v0, v1) =>
            poly([
              mix(mix(T0, B0, v0), mix(T1, B1, v0), u0),
              mix(mix(T0, B0, v0), mix(T1, B1, v0), u1),
              mix(mix(T0, B0, v1), mix(T1, B1, v1), u1),
              mix(mix(T0, B0, v1), mix(T1, B1, v1), u0),
            ]);
          const body = quad(0, 1, 0, 1);
          g += `<path d="${body}" fill="${lit ? P.d : P.k}" stroke="${P.k}" stroke-width="7"/>`;
          if (lit)
            g += `<path d="${quad(0.62, 1, 0, 1)}" fill="${P.k}"/><path d="${quad(0.3, 0.64, 0, 1)}" fill="url(#hatch2)"/>`;
          for (let v = 0.012, step = 0.013; v < 0.8; v += step * 1.75, step *= 1.13)
            for (let c = 0; c < 6; c++) {
              const q = r(),
                u = 0.07 + c * 0.15;
              if (q < 0.17) g += `<path d="${quad(u, u + 0.09, v, v + step)}" fill="${P.w}"/>`;
              else if (q < 0.8)
                g += `<path d="${quad(u, u + 0.09, v, v + step)}" fill="${lit ? (c > 3 ? P.d : P.m) : P.d}"/>`;
            }
          g += `<path d="${quad(-0.03, 1.03, -0.006, 0.008)}" fill="${lit ? P.l : P.m}" stroke="${P.k}" stroke-width="4"/>`;
        }
        s += `<g data-depth="${0.8 + depth * 0.8}">${g}</g>`;
      }
      return s;
    },
    sky: (P, r, at) => sky(P, at, r),
    // Ink lines racing to one point.
    burst(P, r, [cx, cy]) {
      let g = '';
      for (let i = 0; i < 170; i++) {
        const a = r() * 7,
          R = 250 + r() * 420,
          w = 0.004 + r() * 0.02,
          at = (q, R) => [cx + Math.cos(q) * R * 1.35, cy + Math.sin(q) * R];
        g += `<path d="${poly([at(a, R), at(a + w, 1900), at(a - w, 1900)])}" fill="${i % 5 ? P.k : P.p}"/>`;
      }
      return `${sky(P, [cx, cy], r)}<g data-depth=".7">${g}</g>`;
    },
    speed(P, r, at) {
      let g = '';
      for (let i = 0; i < 120; i++) {
        const y = r() * 940 - 20,
          x = r() * 1500 - 300,
          w = 300 + r() * 900,
          h = 1.5 + r() * 7 * (Math.abs(y - at[1]) / 450);
        g += `<path d="M${f(x)} ${f(y)}l${f(w)} ${f(-h)}v${f(h * 2)}z" fill="${i % 4 ? P.k : P.p}"/>`;
      }
      return `${sky(P, at, r)}<g data-depth=".7">${g}</g>`;
    },
  };
  let fiber;
  const noise = (K) => {
    const c = document.createElement('canvas');
    c.width = c.height = 320;
    const z = c.getContext('2d'),
      d = z.createImageData(320, 320),
      r = K.random(5);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = r();
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0.5 ? 255 : 40;
      d.data[i + 3] = Math.abs(v - 0.5) ** 2 * 190;
    }
    z.putImageData(d, 0, 0);
    return c;
  };
  // Ink never covers paper evenly.
  const grain = (K, c, w, h) => {
    fiber ||= noise(K);
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = 0.55;
    c.fillStyle = c.createPattern(fiber, 'repeat');
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  };
  window.NVSTYLE = {
    fps: 24,
    layouts: {
      page(b, cue, K, sc) {
        const s = K.el('scene full'),
          sheet = K.el('sheet'),
          list = b.panels || [b],
          boxes = (K.W < K.H * 1.3 ? TALL : WIDE)[Math.min(4, list.length)];
        s.append(sheet);
        const cams = list.slice(0, 4).map((p, i) => {
          const [x, y, w, h] = boxes[i],
            e = K.el('panel');
          e.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
          const P = TONES[p.tone] || TONES.night,
            art = K.el(
              'art',
              (p.html || '<svg viewBox="0 0 1600 900"></svg>').replace(/var\(--([kdmlpaw])\)/g, (_, k) => P[k]),
            ),
            v = art.querySelector('svg');
          art.dir = 'ltr';
          if (v) {
            // The set and the ink patterns go into the drawing, so they print as one picture.
            const set =
              p.set === 'none' || (p.html && !p.set)
                ? ''
                : (SETS[p.set] || SETS.city)(P, K.random((p.seed ?? 0) * 31 + sc.n * 7 + i + 1), p.sun || [800, 420]);
            v.insertAdjacentHTML('afterbegin', defs(P) + set);
          }
          e.append(art);
          sheet.append(e);
          if (i || p.cue) cue(e, p.caption || p.say || '', p.cue, 'whoosh');
          else {
            e.style.setProperty('--at', '0s');
            e.classList.add('first');
          }
          art
            .querySelectorAll('[data-cue]')
            .forEach((x) => cue(x, x.dataset.cue, x.dataset.cue, x.dataset.sfx || 'none'));
          if (p.caption) e.append(K.el(`cap ${p.at === 'bottom' ? 'b' : 'a'}`, K.rich(p.caption)));
          if (p.bubble) {
            const q = K.el('say in', K.rich(p.bubble.text ?? p.bubble));
            q.style.left = `${p.bubble.x ?? 62}%`;
            q.style.top = `${p.bubble.y ?? 28}%`;
            e.append(q);
            cue(q, p.bubble.text ?? p.bubble, p.bubble.cue, 'pop');
          }
          if (p.bang) {
            const q = K.el('bang boom', `<b>${K.esc(p.bang.text ?? p.bang)}</b>`);
            q.style.left = `${p.bang.x ?? 65}%`;
            q.style.top = `${p.bang.y ?? 55}%`;
            e.append(q);
            cue(q, p.bang.text ?? p.bang, p.bang.cue, 'hit');
          }
          const z = Math.min(100 / (w + 5), 100 / (h + 9));
          e.style.setProperty('--z', String(z));
          e.style.setProperty('--bang', `${Math.min(K.H * 0.2, K.W * 0.2, ((w * K.W) / 100) * 0.26 * z) / z}px`);
          return {
            e,
            art,
            w: (w / 100) * K.W,
            h: (h / 100) * K.H,
            x: ((x + w / 2) / 100) * K.W,
            y: ((y + h / 2) / 100) * K.H,
            z,
          };
        });
        sc.cams = cams;
        const len = sc.end - sc.start;
        sc.draw = (t) => {
          let v = cams[0];
          const at = (c) => Number.parseFloat(c.e.style.getPropertyValue('--at')) || 0;
          const mix = (to, u) => {
            const k = K.ease(K.clamp(u, 0, 1));
            v = { x: v.x + (to.x - v.x) * k, y: v.y + (to.y - v.y) * k, z: v.z + (to.z - v.z) * k };
          };
          for (const c of cams.slice(1)) mix(c, (t - at(c) + 0.1) / 0.8);
          // The last look is the whole page.
          if (cams.length > 1 && sc.el.classList.contains('last'))
            mix({ x: K.W / 2, y: K.H / 2, z: 1 }, (t - len + 1.9) / 1);
          const z = v.z * (1 + 0.03 * (t / len)),
            keep = (c, size) => K.clamp(c, size / 2 / z, size - size / 2 / z);
          v = { ...v, x: keep(v.x, K.W), y: keep(v.y, K.H) };
          let shake = 0;
          for (const q of s.querySelectorAll('.bang')) {
            const age = t - (Number.parseFloat(q.style.getPropertyValue('--at')) || 0);
            if (age > 0 && age < 0.4) shake = (1 - age / 0.4) * K.H * 0.007;
          }
          sheet.style.transform = `translate(${K.W / 2 - v.x * z + Math.sin(t * 95) * shake}px,${K.H / 2 - v.y * z + Math.cos(t * 83) * shake}px) scale(${z})`;
          for (const c of cams) c.paint?.(t, at(c), v);
        };
        return s;
      },
    },
    ready(sc, K) {
      for (const c of sc.cams || []) {
        const v = c.art.querySelector('svg');
        if (!v) continue;
        for (const g of v.children)
          if (g.tagName === 'g' && !g.querySelector('text')) g.setAttribute('filter', 'url(#ink)');
        const { list } = K.sheets(sc, v, (ctx, w, h) => grain(K, ctx, w, h), {
          box: [c.w * c.z, c.h * c.z],
          pad: 0.05,
        });
        // Layers slide against each other while the camera moves over the panel.
        c.paint = (t, at) => {
          const u = K.clamp((t - at) / 6, 0, 1.4) - 0.4;
          for (const x of list) {
            const q = x.come(t, 0.5),
              grows = x.data.grow && x.enters;
            x.e.style.transform = `translate(${(-u * x.depth * c.w * 0.016).toFixed(2)}px,${(x.enters && !grows ? (1 - q) * c.h * 0.05 : 0).toFixed(2)}px) scale(${(1 + 0.018 * x.depth * (u + 0.4)).toFixed(4)})`;
            x.e.style.opacity = grows ? '1' : String(q);
            if (grows) x.e.style.clipPath = x.grow(t);
          }
        };
      }
    },
    // The next page slides in beside this one.
    swap: {
      d: 0.7,
      draw(u, a, b, K) {
        const e = K.ease(u);
        a.style.transform = `translateX(${-e * K.W * 1.02}px)`;
        b.style.transform = `translateX(${(1 - e) * K.W * 1.02}px)`;
      },
    },
    // Warm, uncoated paper.
    paint(c, W, H, _t, K) {
      c.fillStyle = '#ece2cd';
      c.fillRect(0, 0, W, H);
      fiber ||= noise(K);
      c.globalAlpha = 0.5;
      c.fillStyle = c.createPattern(fiber, 'repeat');
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
    },
  };
})();
