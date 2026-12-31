// A paper sculpture in a box, lit from behind: many cut sheets at different depths, with real grain, edges,
// shadows and haze. The camera moves slowly between them.
(() => {
  // Sky from top to bottom, haze that far sheets fade into, colours of the land from far to near, colour of the light.
  const LIGHTS = {
    dawn: {
      sky: ['#5a4a66', '#c98468', '#f2c793'],
      haze: '#eebd92',
      land: ['#b87d6c', '#8a5f68', '#5d4a5e', '#3a3650', '#201f38'],
      glow: '#ffe2ae',
    },
    day: {
      sky: ['#1d5c97', '#5c9cc8', '#cfe3e6'],
      haze: '#c5dde4',
      land: ['#8fb0b8', '#5f8c96', '#3c6a72', '#234a52', '#12303a'],
      glow: '#fff6dc',
    },
    dusk: {
      sky: ['#1c2348', '#7a4668', '#e58a5c'],
      haze: '#cf7f68',
      land: ['#96586a', '#683f60', '#452f54', '#2b2242', '#17142b'],
      glow: '#ffc98a',
    },
    night: {
      sky: ['#070d22', '#12244a', '#2c4a78'],
      haze: '#284571',
      land: ['#234069', '#1a3155', '#122443', '#0c1932', '#060e20'],
      glow: '#cfe0ff',
    },
  };
  const f = (v) => v.toFixed(1);
  let grain, dust;

  // Everything the box holds besides the subject. Coordinates are those of a 1920x1080 drawing.
  function ridge(r, y, rough, trees, big) {
    let d = `M-200 1400V${f(y)}`;
    const a = [r() * 9, r() * 9, r() * 9];
    const at = (x) =>
      y - rough * (0.62 * Math.sin(x / 390 + a[0]) + 0.3 * Math.sin(x / 151 + a[1]) + 0.14 * Math.sin(x / 57 + a[2]));
    for (let x = -200; x <= 2120; x += 12) {
      const h = at(x) + (r() - 0.5) * rough * 0.05;
      if (trees && r() < trees) {
        const s = big * (0.55 + r() * 0.75);
        d += `L${x} ${f(h)}`;
        // A fir, tier by tier.
        const n = 7,
          left = [];
        for (let i = 0; i < n; i++) {
          const w = s * 0.3 * (1 - i / n),
            Y = h - s * (0.12 + (i / n) * 0.86);
          left.push([-w * (0.9 + r() * 0.2), Y + s * 0.035], [-w * 0.42, Y - s * 0.045]);
        }
        d += `L${f(x - s * 0.03)} ${f(h)}L${f(x - s * 0.03)} ${f(h - s * 0.1)}`;
        for (const [a, b] of left) d += `L${f(x + a)} ${f(b)}`;
        d += `L${x} ${f(h - s * 1.08)}`;
        for (const [a, b] of left.reverse()) d += `L${f(x - a)} ${f(b)}`;
        d += `L${f(x + s * 0.03)} ${f(h - s * 0.1)}L${f(x + s * 0.03)} ${f(h)}`;
      }
      d += `L${x} ${f(h)}`;
    }
    return `<path d="${d}V1400Z"/>`;
  }
  function peaks(r, y, h) {
    let d = `M-200 1400V${y}`,
      cuts = '',
      x = -200;
    while (x < 2120) {
      const w = 170 + r() * 260,
        top = y - h * (0.45 + r() * 0.75),
        px = x + w * (0.4 + r() * 0.2);
      for (let i = 1; i <= 7; i++)
        d += `L${f(x + (px - x) * (i / 7))} ${f(y + (top - y) * (i / 7) + (i < 7 ? (r() - 0.5) * h * 0.09 : 0))}`;
      for (let i = 1; i <= 7; i++)
        d += `L${f(px + (x + w - px) * (i / 7))} ${f(top + (y - h * 0.08 - top) * (i / 7) + (i < 7 ? (r() - 0.5) * h * 0.09 : 0))}`;
      // The side away from the light is a second, darker cut.
      cuts += `<path d="M${f(px)} ${f(top + 4)}L${f(px + w * 0.05)} ${f(top + (y - top) * 0.4)}L${f(px - w * 0.03)} ${f(top + (y - top) * 0.62)}L${f(px + w * 0.09)} ${y + 40}L${f(x + w + 30)} ${y + 40}Z" fill="#000" opacity=".13"/>`;
      x += w;
    }
    return `<path d="${d}V1400Z"/>${cuts}`;
  }
  function city(r, y, tall, lit) {
    let d = '',
      win = '';
    for (let x = -200; x < 2120; ) {
      const w = 46 + r() * 96,
        h = tall * (0.3 + r() ** 1.6),
        top = y - h;
      d += `M${f(x)} 1400V${f(top)}`;
      const k = r();
      if (k < 0.2) d += `L${f(x + w / 2)} ${f(top - w * 0.55)}L${f(x + w)} ${f(top)}`;
      else if (k < 0.4)
        d += `H${f(x + w * 0.2)}V${f(top - 22)}H${f(x + w * 0.45)}V${f(top - 90)}h4V${f(top - 22)}H${f(x + w * 0.8)}V${f(top)}`;
      else if (k < 0.55) d += `Q${f(x + w / 2)} ${f(top - w * 0.6)} ${f(x + w)} ${f(top)}`;
      d += `H${f(x + w)}V1400Z`;
      for (let wy = top + 18; lit && wy < y - 6; wy += 21)
        for (let wx = x + 10; wx < x + w - 12; wx += 15)
          if (r() < 0.34) win += `<rect x="${f(wx)}" y="${f(wy)}" width="7" height="11"/>`;
      x += w + (r() < 0.25 ? r() * 26 : -1);
    }
    return `<path d="${d}"/>${win ? `<g fill="${lit}">${win}</g>` : ''}`;
  }
  function waves(r, y, amp) {
    let d = `M-200 1400V${y}`;
    const a = r() * 90;
    for (let x = -200 - a; x < 2160; x += 92)
      d += `Q${f(x + 30)} ${f(y - amp)} ${f(x + 62)} ${f(y - amp * 0.35)}Q${f(x + 82)} ${f(y + amp * 0.3)} ${f(x + 92)} ${f(y)}`;
    return `<path d="${d}V1400Z"/>`;
  }
  function branch(r, side) {
    // Dark leaves close to the lens, at one edge.
    let s = '';
    for (let b = 0; b < 5; b++) {
      let x = side < 0 ? -140 : 2060,
        y = 1180 - b * 70,
        a = side < 0 ? -0.95 + b * 0.16 : Math.PI + 0.95 - b * 0.16;
      let stem = `M${f(x)} ${f(y)}`;
      for (let i = 0; i < 11; i++) {
        a += -side * 0.055 * (1 + r());
        x += Math.cos(a) * 44;
        y += Math.sin(a) * 44;
        stem += `L${f(x)} ${f(y)}`;
        for (const q of [-1, 1])
          s += `<path d="M0 0Q26 -17 74 0Q26 17 0 0" transform="translate(${f(x)} ${f(y)}) rotate(${f((a * 180) / Math.PI + q * (42 + r() * 14))}) scale(${f(1.25 - i * 0.07)})"/>`;
      }
      s += `<path d="${stem}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`;
    }
    return s;
  }
  function box(set, light, sun, r) {
    const L = LIGHTS[light] || LIGHTS.dawn,
      [sx, sy] = sun,
      g = (depth, fill, body) => `<g data-depth="${depth}" data-set="1" fill="${fill}" color="${fill}">${body}</g>`;
    let far = '',
      near = '';
    // The sky is itself a stack of sheets, each with a wavy hole around the light.
    const mix = (a, b, u) =>
      `#${[1, 3, 5]
        .map((i) =>
          Math.round(Number.parseInt(a.slice(i, i + 2), 16) * (1 - u) + Number.parseInt(b.slice(i, i + 2), 16) * u)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
    const hue = (u) => (u < 0.5 ? mix(L.sky[2], L.sky[1], u * 2) : mix(L.sky[1], L.sky[0], u * 2 - 1));
    far += g(0, L.glow, '<rect x="-300" y="-300" width="2520" height="1700"/>');
    for (let i = 0; i < 6; i++) {
      const R = 190 + i * 185 + i * i * 9,
        q = r() * 9;
      let hole = '';
      for (let a = 0; a < 90; a++) {
        const w = (a / 90) * Math.PI * 2,
          m = R * (1 + 0.035 * Math.sin(w * 5 + q) + 0.03 * Math.sin(w * 9 - q * 2));
        hole += `${a ? 'L' : 'M'}${f(sx + Math.cos(w) * m * 1.12)} ${f(sy + Math.sin(w) * m)}`;
      }
      far += g(
        0.1 + i * 0.1,
        hue((i + 0.35) / 6),
        `<path fill-rule="evenodd" d="M-300 -300H2220V1500H-300Z${hole}Z"/>`,
      );
    }
    const c = L.land,
      lit = light === 'day' ? '' : '#ffd890';
    if (set === 'mountains') {
      far += g(0.8, c[0], peaks(r, 760, 330)) + g(1.1, c[1], peaks(r, 840, 250));
      near =
        g(1.7, c[2], ridge(r, 850, 46, 0.34, 58)) +
        g(2.4, c[3], ridge(r, 935, 40, 0.3, 112)) +
        g(3.4, c[4], ridge(r, 1035, 26, 0.12, 215));
    } else if (set === 'city') {
      far += g(0.8, c[0], city(r, 800, 420)) + g(1.2, c[1], city(r, 850, 380, lit));
      near =
        g(1.8, c[2], city(r, 930, 300, lit)) +
        g(2.6, c[3], city(r, 1010, 200, lit)) +
        g(3.4, c[4], ridge(r, 1050, 14, 0.2, 90));
    } else if (set === 'sea') {
      far += g(0.7, c[0], peaks(r, 730, 130));
      for (let i = 0; i < 3; i++)
        far += g(0.9 + i * 0.25, mix(c[0], c[2], (i + 1) / 4), waves(r, 745 + i * 45, 12 + i * 6));
      for (let i = 0; i < 4; i++) near += g(1.7 + i * 0.5, mix(c[2], c[4], i / 3), waves(r, 880 + i * 52, 30 + i * 9));
    } else if (set === 'forest') {
      far += g(0.9, c[0], ridge(r, 780, 50, 0.5, 130)) + g(1.3, c[1], ridge(r, 860, 40, 0.42, 200));
      near =
        g(2, c[2], ridge(r, 950, 30, 0.2, 330)) +
        g(2.8, c[3], ridge(r, 1040, 20, 0.05, 560)) +
        g(3.6, c[4], branch(r, -1) + branch(r, 1));
    } else if (set === 'hills') {
      far += g(0.8, c[0], ridge(r, 740, 70, 0.02, 40)) + g(1.2, c[1], ridge(r, 820, 60, 0.05, 60));
      near =
        g(1.8, c[2], ridge(r, 900, 50, 0.05, 90)) +
        g(2.6, c[3], ridge(r, 980, 36, 0.03, 130)) +
        g(3.6, c[4], branch(r, 1));
    }
    return [far, near];
  }

  window.NVSTYLE = {
    start(K) {
      // Paper: soft lumps and fibres, lit from the upper left.
      const n = 512,
        r = K.random(5);
      grain = document.createElement('canvas');
      grain.width = grain.height = n;
      const g = grain.getContext('2d'),
        map = new Float32Array(n * n);
      for (const [cell, amp] of [
        [48, 0.35],
        [7, 0.3],
        [3, 0.5],
        [1, 0.4],
      ]) {
        const m = Math.ceil(n / cell),
          v = Array.from({ length: m * m }, r);
        for (let y = 0; y < n; y++)
          for (let x = 0; x < n; x++) {
            const X = x / cell,
              Y = y / cell,
              i = Math.floor(X),
              j = Math.floor(Y);
            const a = X - i,
              b = Y - j,
              q = (p, s) => v[(s % m) * m + (p % m)];
            map[y * n + x] +=
              amp *
              ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b);
          }
      }
      for (let i = 0; i < 1500; i++) {
        let x = r() * n,
          y = r() * n,
          a = r() * 7;
        const w = 0.12 + r() * 0.3;
        for (let s = 0; s < 14 + r() * 26; s++) {
          map[(((y | 0) + n) % n) * n + (((x | 0) + n) % n)] += w;
          x += Math.cos(a);
          y += Math.sin(a);
          a += (r() - 0.5) * 0.3;
        }
      }
      const d = g.createImageData(n, n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const at = (p, q) => map[((q + n) % n) * n + ((p + n) % n)];
          const l = 128 + (at(x - 1, y - 1) - at(x + 1, y + 1)) * 46;
          d.data.set([l, l, l, 255], (y * n + x) * 4);
        }
      g.putImageData(d, 0, 0);
      const s = K.random(12);
      dust = Array.from({ length: 46 }, () => [s(), s(), s(), s()]);
    },
    ready(sc, K) {
      if (sc.layout === 'screen') return;
      const b = sc.beat,
        e = sc.el,
        full = e.classList.contains('full'),
        light = LIGHTS[b.light] ? b.light : 'dawn',
        L = LIGHTS[light],
        sun = b.sun || (K.tall ? [960, 330] : [960, 430]),
        own = full && e.querySelector('svg');
      const [far, near] = box(b.set || (full ? 'none' : 'hills'), light, sun, K.random(b.seed || 4));
      const art = K.el('');
      art.innerHTML = `<svg viewBox="0 0 1920 1080">${own ? [...own.querySelectorAll('defs,style')].map((x) => x.outerHTML).join('') : ''}${far}<g id="own"></g>${near}</svg>`;
      const svg = art.firstChild;
      if (own) {
        for (const g of [...own.children]) if (!/^(defs|style)$/.test(g.tagName)) svg.querySelector('#own').before(g);
        own.remove();
      }
      svg.querySelector('#own').remove();
      // Sheets lie in order of depth, whoever drew them.
      const all = [...svg.children].filter((x) => !/^(defs|style)$/.test(x.tagName));
      all
        .map((x, i) => [x, +(x.dataset.depth ?? 1.5), i])
        .sort((p, q) => p[1] - q[1] || p[2] - q[2])
        .forEach(([x]) => svg.append(x));
      const back = K.behind(sc, K.el('lightbox'));
      back.append(svg);
      const u = Math.min(K.W, K.H) / 1080;
      const { list } = K.sheets(sc, svg, (c, w, h, x) => {
        const cut = document.createElement('canvas');
        cut.width = w;
        cut.height = h;
        const k = cut.getContext('2d');
        k.drawImage(c.canvas, 0, 0);
        const keep = (mode, alpha, draw) => {
          c.save();
          c.globalCompositeOperation = mode;
          c.globalAlpha = alpha;
          draw();
          c.restore();
          c.save();
          c.globalCompositeOperation = 'destination-in';
          c.drawImage(cut, 0, 0);
          c.restore();
        };
        if (x.depth > 0) {
          // Haze: far sheets fade into the light.
          const fog = K.clamp(0.42 - x.depth * 0.24, 0, 0.4);
          if (fog && x.data.set && x.depth > 0.65)
            keep('source-atop', 1, () => {
              const v = c.createLinearGradient(0, h * 0.35, 0, h * 0.95);
              v.addColorStop(0, `${L.haze}10`);
              v.addColorStop(
                1,
                L.haze +
                  Math.round((fog + 0.4) * 255)
                    .toString(16)
                    .padStart(2, '0'),
              );
              c.fillStyle = v;
              c.fillRect(0, 0, w, h);
            });
          keep('soft-light', 0.6, () => {
            c.fillStyle = c.createPattern(grain, 'repeat');
            c.fillRect(0, 0, w, h);
          });
          // Light from the lamp behind, falling off to the edges.
          keep('soft-light', 0.75, () => {
            const X = ((sun[0] + 115) / 2150) * w,
              Y = ((sun[1] + 65) / 1210) * h,
              v = c.createRadialGradient(X, Y, 0, X, Y, w * 0.62);
            v.addColorStop(0, '#fff');
            v.addColorStop(0.35, '#a8a8a8');
            v.addColorStop(1, '#101010');
            c.fillStyle = v;
            c.fillRect(0, 0, w, h);
          });
          // The cut edge of the sheet: bright towards the light, dark away from it.
          const rim = (dx, dy, color, alpha) => {
            const q = document.createElement('canvas');
            q.width = w;
            q.height = h;
            const z = q.getContext('2d');
            z.drawImage(cut, 0, 0);
            z.globalCompositeOperation = 'source-in';
            z.fillStyle = color;
            z.fillRect(0, 0, w, h);
            z.globalCompositeOperation = 'destination-out';
            z.drawImage(cut, dx * u, dy * u);
            c.globalAlpha = alpha;
            c.drawImage(q, 0, 0);
            c.globalAlpha = 1;
          };
          rim(-1.6, -2, '#000', 0.22);
          rim(1.3, 2.2, L.glow, 0.7);
        }
        // Shadow on the sheets behind it: a sharp one at the edge and a wide soft one.
        k.clearRect(0, 0, w, h);
        k.drawImage(c.canvas, 0, 0);
        c.clearRect(0, 0, w, h);
        for (const [blur, dy, a] of [
          [70, 26, 0.42],
          [26, 11, 0.34],
          [5, 3, 0.35],
        ]) {
          c.shadowColor = `rgba(18,8,24,${x.depth ? a : 0})`;
          c.shadowBlur = blur * u;
          c.shadowOffsetY = dy * u;
          c.drawImage(cut, 0, 0);
        }
        c.shadowColor = 'transparent';
      });
      const len = sc.end - sc.start,
        dir = sc.n % 2 ? 1 : -1;
      sc.draw = (t) => {
        const v = t / len - 0.5;
        for (const x of list) {
          const d = x.depth,
            q = x.come(t, 1.1),
            sway = x.data.sway ? Math.sin(t * 1.1 + x.at * 9 + x.depth * 40) * +x.data.sway : 0,
            grows = x.data.grow && x.enters,
            rise = grows ? 0 : 1 - q;
          x.e.style.transform = `translate(${(dir * v * -34 * d * u).toFixed(2)}px,${(rise * 120 * u - v * 5 * d * u).toFixed(2)}px) scale(${(1 + 0.024 * d * (v + 0.5)).toFixed(4)}) rotate(${(rise * -3 + sway).toFixed(3)}deg)`;
          x.e.style.opacity = grows ? '1' : String(Math.min(1, q * 3));
          if (grows) x.e.style.clipPath = x.grow(t);
        }
      };
    },
    // The camera passes through one box into the next.
    swap: {
      d: 0.9,
      draw(u, a, b, K) {
        const e = K.ease(u);
        a.style.zIndex = '1';
        b.style.zIndex = '0';
        for (const x of [a, b]) x.style.transformOrigin = `${K.W / 2 - x.offsetLeft}px ${K.H * 0.45 - x.offsetTop}px`;
        a.style.transform = `scale(${1 + e * 0.5})`;
        a.style.opacity = String(1 - K.ease(K.clamp(u * 2.6 - 0.8, 0, 1)));
        b.style.transform = `scale(${0.9 + e * 0.1})`;
      },
    },
    // Dust in the light, and the dark edges of the box.
    over(c, W, H, t) {
      for (const [x, y, z, w] of dust) {
        const X = ((x + t * 0.006 * (z - 0.3)) % 1) * W,
          Y = ((y - t * 0.008 * (0.4 + w) + 9) % 1) * H,
          r = (0.6 + z * z * 3.2) * (H / 1080);
        c.fillStyle = `rgba(255,240,215,${0.1 + 0.16 * (1 - z) + 0.05 * Math.sin(t * 1.4 + w * 40)})`;
        c.beginPath();
        c.arc(X, Y, r, 0, 7);
        c.fill();
      }
      const v = c.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.45, W / 2, H * 0.5, Math.hypot(W, H) * 0.56);
      v.addColorStop(0, '#0a051400');
      v.addColorStop(1, '#0a051499');
      c.fillStyle = v;
      c.fillRect(0, 0, W, H);
    },
  };
})();
