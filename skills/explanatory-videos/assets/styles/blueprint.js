// A drafting machine: a plotter head draws the plan line by line, sheet after sheet, with a title block that fills in.
(() => {
  let sheet;
  window.NVSTYLE = {
    start(K) {
      // Section hatching for cut parts, shared by all sheets.
      const shared = K.el(
        '',
        `<svg width="0" height="0">${`<defs>${[
          ['cut', 45, 12, '#dbe9f8'],
          ['cut2', -45, 12, '#dbe9f8'],
          ['fine', 45, 6, '#9fc0e2'],
        ]
          .map(
            ([id, a, d, c]) =>
              `<pattern id="${id}" width="${d}" height="${d}" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><path d="M0 0H${d}" stroke="${c}" stroke-width="1.6"/></pattern>`,
          )
          .join('')}</defs>`}</svg>`,
      );
      shared.style.cssText = 'position:absolute;width:0;height:0';
      document.body.append(shared);
    },
    ready(sc, K, cues) {
      K.trace(sc, cues, { line: 'plot', text: 'type', speed: 1.25 });
    },
    swap: {
      d: 0.8,
      draw(u, a, b, K) {
        // The sheet is pulled up in one mechanical move, with a hard stop.
        const e = u < 0.8 ? K.ease(u / 0.8) * 1.015 : 1.015 - 0.015 * ((u - 0.8) / 0.2);
        a.style.transform = `translateY(${-e * K.H}px)`;
        b.style.transform = `translateY(${(1 - e) * K.H}px)`;
      },
    },
    paint(c, W, H, t, K) {
      const u = Math.min(W, H) / 54,
        list = K.T.scenes;
      // The grid moves with the sheets.
      let shift = 0;
      list.forEach((s, i) => {
        if (i) shift += K.ease(K.clamp((t - s.start + 0.4) / 0.64, 0, 1));
      });
      const off = (shift * H) % (10 * u);
      // Cyanotype paper: uneven wash, fibers, and the folds of a sheet kept in a drawer.
      if (!sheet) {
        sheet = document.createElement('canvas');
        sheet.width = W;
        sheet.height = H;
        const q = sheet.getContext('2d'),
          r = K.random(8);
        q.fillStyle = '#0f3a70';
        q.fillRect(0, 0, W, H);
        for (let i = 0; i < 46; i++) {
          const x = r() * W,
            y = r() * H,
            R = (0.12 + r() * 0.4) * W,
            g = q.createRadialGradient(x, y, 0, x, y, R);
          g.addColorStop(0, r() < 0.5 ? '#2c6bb40f' : '#0218390f');
          g.addColorStop(1, '#0000');
          q.fillStyle = g;
          q.fillRect(0, 0, W, H);
        }
        for (let i = 0; i < 9000; i++) {
          q.fillStyle = r() < 0.5 ? '#ffffff0b' : '#00000014';
          q.fillRect(r() * W, r() * H, 1 + r() * 7, 1);
        }
        for (const [x, y, w, h] of [
          [W / 3, 0, 5 * u, H],
          [(W * 2) / 3, 0, 5 * u, H],
          [0, H / 2, W, 5 * u],
        ]) {
          const g = w < h ? q.createLinearGradient(x, 0, x + w, 0) : q.createLinearGradient(0, y, 0, y + h);
          g.addColorStop(0, '#ffffff12');
          g.addColorStop(0.08, '#00102a26');
          g.addColorStop(1, '#0000');
          q.fillStyle = g;
          q.fillRect(x, y, w, h);
        }
        const v = q.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.62);
        v.addColorStop(0, '#3f86d022');
        v.addColorStop(1, '#021533a0');
        q.fillStyle = v;
        q.fillRect(0, 0, W, H);
      }
      c.drawImage(sheet, 0, 0);
      c.lineWidth = 1;
      for (let i = 0; i * u < Math.max(W, H) + 10 * u; i++) {
        c.strokeStyle = i % 5 ? '#ffffff08' : '#ffffff17';
        c.beginPath();
        c.moveTo(i * u, 0);
        c.lineTo(i * u, H);
        c.moveTo(0, i * u - off);
        c.lineTo(W, i * u - off);
        c.stroke();
      }
    },
    over(c, W, H, t, sc, K) {
      const { now, last, next, tip } = K.traced(t, sc),
        u = Math.min(W, H) / 54;
      const park = [W * 0.9, H * 0.12];
      let p;
      if (now) p = tip(now.x, now.u);
      else {
        const a = last ? tip(last, 1) : park,
          b = next ? tip(next, 0) : park,
          t0 = last ? last.to : sc.start,
          t1 = next ? next.from : t0 + 0.8;
        // A machine moves one axis after the other.
        const k = K.clamp((t - Math.max(t0, t1 - 0.5)) / Math.max(0.05, Math.min(0.5, t1 - t0)), 0, 1);
        p = [a[0] + (b[0] - a[0]) * K.clamp(k * 2, 0, 1), a[1] + (b[1] - a[1]) * K.clamp(k * 2 - 1, 0, 1)];
      }
      // The pen carriage on its two rails.
      c.strokeStyle = '#ffd16638';
      c.lineWidth = u * 0.05;
      c.beginPath();
      c.moveTo(p[0], 0);
      c.lineTo(p[0], H);
      c.moveTo(0, p[1]);
      c.lineTo(W, p[1]);
      c.stroke();
      c.strokeStyle = '#ffd166';
      c.lineWidth = u * 0.09;
      c.beginPath();
      c.arc(p[0], p[1], u * 0.62, 0, 7);
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        c.moveTo(p[0] + a * u * 0.35, p[1] + b * u * 0.35);
        c.lineTo(p[0] + a * u * 1.1, p[1] + b * u * 1.1);
      }
      c.stroke();
      if (now) {
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(p[0], p[1], u * 0.16, 0, 7);
        c.fill();
      }
      // Frame and title block stay in place.
      c.strokeStyle = '#bcd5f0';
      c.lineWidth = u * 0.1;
      const m = u * 1.9,
        bh = u * 4.2;
      c.strokeRect(m, m, W - 2 * m, H - 2 * m);
      c.lineWidth = u * 0.05;
      c.strokeRect(m - u, m - u, W - 2 * m + 2 * u, H - 2 * m + 2 * u);
      // Zones along the frame, to find a detail by letter and number.
      c.fillStyle = '#a9c6e8';
      c.font = `400 ${u * 0.7}px "JetBrains Mono"`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const nx = K.tall ? 4 : 8,
        ny = K.tall ? 8 : 4;
      c.beginPath();
      for (let i = 0; i < nx; i++) {
        const w = (W - 2 * m) / nx,
          x = m + i * w;
        for (const y of [m - u / 2, H - m + u / 2]) c.fillText(String(i + 1), x + w / 2, y);
        if (i)
          for (const y of [m - u, H - m]) {
            c.moveTo(x, y);
            c.lineTo(x, y + u);
          }
      }
      for (let i = 0; i < ny; i++) {
        const h = (H - 2 * m) / ny,
          y = m + i * h;
        for (const x of [m - u / 2, W - m + u / 2]) c.fillText('ABCDEFGH'[i], x, y + h / 2);
        if (i)
          for (const x of [m - u, W - m]) {
            c.moveTo(x, y);
            c.lineTo(x + u, y);
          }
      }
      c.stroke();
      c.textBaseline = 'alphabetic';
      c.lineWidth = u * 0.1;
      c.fillStyle = '#0d3465';
      c.fillRect(m, H - m - bh, W - 2 * m, bh);
      c.strokeRect(m, H - m - bh, W - 2 * m, bh);
      const cols = K.tall ? [0, 0.68] : [0, 0.56, 0.72, 0.86];
      const n = K.T.scenes.length,
        name = String(K.T.title || 'Untitled').toUpperCase();
      const vals = K.tall
        ? [
            ['TITLE', name],
            ['SHEET', `${sc.n}/${n}`],
          ]
        : [
            ['TITLE', name],
            ['SCALE', 'NONE'],
            ['TIME', `${t.toFixed(1).padStart(4, '0')} S`],
            ['SHEET', `${K.T.scenes.indexOf(sc) + 1}/${n}`],
          ];
      c.textAlign = 'left';
      vals.forEach(([k, v], i) => {
        const x = m + cols[i] * (W - 2 * m);
        if (i) {
          c.beginPath();
          c.moveTo(x, H - m - bh);
          c.lineTo(x, H - m);
          c.stroke();
        }
        c.fillStyle = '#a9c6e8';
        c.font = `400 ${u * 0.8}px "JetBrains Mono"`;
        c.fillText(k, x + u * 0.8, H - m - bh + u * 1.4);
        c.fillStyle = '#eef5ff';
        c.font = `700 ${u * 1.45}px "JetBrains Mono"`;
        c.fillText(v, x + u * 0.8, H - m - u * 0.95, ((cols[i + 1] ?? 1) - cols[i]) * (W - 2 * m) - u * 1.4);
      });
    },
  };
})();
