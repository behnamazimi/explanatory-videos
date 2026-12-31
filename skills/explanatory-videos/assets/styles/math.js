// A quiet lecture in the dark: equations whose parts travel into the next line, and graphs that plot themselves.
(() => {
  const NAMED = {
    red: '#fc6255',
    blue: '#58a6ff',
    yellow: '#f4d35e',
    green: '#83c167',
    teal: '#58c4dd',
    purple: '#b18cff',
    white: '#f2efe6',
  };
  const col = (c, d = '#f2efe6') => NAMED[c] || c || d;
  const smooth = (u) => u * u * (3 - 2 * u);
  const fmt = (K, s) =>
    K.esc(s)
      .replace(/\^\{([^}]+)\}|\^(\S)/g, (_, a, b) => `<sup>${a || b}</sup>`)
      .replace(/_\{([^}]+)\}|_(\S)/g, (_, a, b) => `<sub>${a || b}</sub>`)
      .replace(/^frac\((.+),(.+)\)$/, '<i class="frac"><i>$1</i><i>$2</i></i>');
  // A cool to warm scale for surfaces, by height.
  const HEAT = ['#1b2a6b', '#2456c4', '#2f9bd8', '#58c4b0', '#a9d977', '#f4d35e', '#f08a4b', '#e0523f'].map((h) =>
    [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16)),
  );
  const heat = (q, l) => {
    const x = Math.max(0, Math.min(0.9999, q)) * (HEAT.length - 1),
      i = Math.floor(x);
    return `rgb(${HEAT[i].map((v, k) => Math.round(Math.min(255, (v + (HEAT[i + 1][k] - v) * (x - i)) * l))).join()})`;
  };

  window.NVSTYLE = {
    // A dark board with a faint coordinate grid, lit softly behind the subject.
    paint(c, W, H, t, K) {
      c.fillStyle = '#0a0c12';
      c.fillRect(0, 0, W, H);
      const u = Math.min(W, H) / 12,
        g = c.createRadialGradient(W * 0.5, H * 0.44, 0, W * 0.5, H * 0.44, W * 0.6);
      g.addColorStop(0, '#1a2338');
      g.addColorStop(1, '#1a233800');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      const off = (t * u * 0.02) % u;
      for (let i = -1; i * u < W + u; i++)
        for (let j = -1; j * u < H + u; j++) {
          const x = i * u + off,
            y = j * u + off * 0.5,
            a = K.clamp(1 - Math.hypot(x - W / 2, y - H * 0.44) / (W * 0.62), 0, 1) * 0.5;
          c.fillStyle = `rgba(120,150,210,${a})`;
          c.fillRect(x - 1, y - 6, 2, 12);
          c.fillRect(x - 6, y - 1, 12, 2);
        }
    },
    layouts: {
      // surface: "sin(x - t) * exp(-y*y)", x: [from, to], y: [from, to], z: [low, high]. A lit 3D plot that turns slowly.
      surface(b, cue, K, sc) {
        const s = K.el('scene full'),
          c = document.createElement('canvas'),
          g = c.getContext('2d'),
          { W, H } = K,
          u = Math.min(W, H) / 1080;
        c.width = W;
        c.height = H;
        s.append(c);
        const f = new Function('x', 'y', 't', `with (Math) return (${b.surface})`),
          [x0, x1] = b.x || [-6, 6],
          [y0, y1] = b.y || [-6, 6],
          [z0, z1] = b.z || [-1, 1],
          NX = 84,
          NY = 60;
        const notes = (b.points || []).map((q) => {
          const m = K.el('');
          cue(m, q.label || '', q.cue, 'item');
          return { ...q, at: () => Number.parseFloat(m.style.getPropertyValue('--at')) || 0.8 };
        });
        const head = b.title && K.el('sheet-title in', fmt(K, b.title));
        if (head) s.append(head);
        sc.draw = (t) => {
          g.clearRect(0, 0, W, H);
          const grow = smooth(K.clamp(t / 1.4, 0, 1)),
            turn = (b.turn ?? -0.62) + t * 0.035,
            tilt = 0.52,
            size = (K.tall ? W * 0.62 : H * 0.74) * (1 + t * 0.008);
          const eye = (x, y, z) => {
            const X = (x - x0) / (x1 - x0) - 0.5,
              Y = ((y - y0) / (y1 - y0) - 0.5) * (b.depth ?? 1),
              Z = ((z - z0) / (z1 - z0) - 0.5) * 0.34;
            const a = X * Math.cos(turn) - Y * Math.sin(turn),
              d = X * Math.sin(turn) + Y * Math.cos(turn),
              far = 2.6 + d * Math.cos(tilt) - Z * Math.sin(tilt),
              k = (size * 2.9) / far;
            return [W * 0.5 + a * k, H * (K.tall ? 0.42 : 0.46) - (Z * Math.cos(tilt) + d * Math.sin(tilt)) * k, far];
          };
          // The floor: a grid with its axes.
          g.lineWidth = 1.6 * u;
          for (let i = 0; i <= 12; i++) {
            g.strokeStyle = i % 6 ? '#8fa6d81f' : '#8fa6d84a';
            const x = x0 + ((x1 - x0) * i) / 12,
              y = y0 + ((y1 - y0) * i) / 12;
            for (const [p, q] of [
              [eye(x, y0, z0), eye(x, y0 + (y1 - y0) * grow, z0)],
              [eye(x0, y, z0), eye(x0 + (x1 - x0) * grow, y, z0)],
            ]) {
              g.beginPath();
              g.moveTo(p[0], p[1]);
              g.lineTo(q[0], q[1]);
              g.stroke();
            }
          }
          const P = [],
            V = [];
          for (let j = 0; j <= NY; j++)
            for (let i = 0; i <= NX; i++) {
              const x = x0 + ((x1 - x0) * i) / NX,
                y = y0 + ((y1 - y0) * j) / NY,
                z = f(x, y, t) * grow;
              V.push(z);
              P.push(eye(x, y, K.clamp(z, z0, z1)));
            }
          const quads = [];
          for (let j = 0; j < NY; j++)
            for (let i = 0; i < NX; i++) {
              const n = j * (NX + 1) + i;
              quads.push([n, P[n][2] + P[n + NX + 2][2], i, j]);
            }
          quads.sort((a, b) => b[1] - a[1]);
          const steep = 3.2 / (z1 - z0);
          for (const [n, , i, j] of quads) {
            const four = [n, n + 1, n + NX + 2, n + NX + 1],
              dx = (V[n + 1] - V[n]) * steep * (NX / 60),
              dy = (V[n + NX + 1] - V[n]) * steep * (NY / 60),
              l = K.clamp(0.92 - dx * 1.5 + dy * 0.9, 0.38, 1.12);
            g.fillStyle = heat(((V[n] + V[n + NX + 2]) / 2 - z0) / (z1 - z0), l);
            g.beginPath();
            four.forEach((k, q) => g[q ? 'lineTo' : 'moveTo'](P[k][0], P[k][1]));
            g.closePath();
            g.fill();
            g.strokeStyle = g.fillStyle;
            g.lineWidth = 0.8;
            g.stroke();
            // Every few steps a fine line follows the surface.
            g.strokeStyle = '#ffffff30';
            g.lineWidth = 1.3 * u;
            g.beginPath();
            if (i % 6 === 0) {
              g.moveTo(P[n][0], P[n][1]);
              g.lineTo(P[n + NX + 1][0], P[n + NX + 1][1]);
            }
            if (j % 6 === 0) {
              g.moveTo(P[n][0], P[n][1]);
              g.lineTo(P[n + 1][0], P[n + 1][1]);
            }
            g.stroke();
          }
          for (const q of notes) {
            const k = smooth(K.clamp((t - q.at()) / 0.6, 0, 1));
            if (!k) continue;
            const [X, Y] = eye(q.x, q.y, f(q.x, q.y, t)),
              up = 150 * u * k;
            g.globalAlpha = k;
            g.strokeStyle = g.fillStyle = '#f2efe6';
            g.lineWidth = 2 * u;
            g.beginPath();
            g.moveTo(X, Y);
            g.lineTo(X, Y - up);
            g.stroke();
            g.beginPath();
            g.arc(X, Y, 7 * u, 0, 7);
            g.fill();
            g.fillStyle = col(q.color);
            g.font = `400 ${44 * u}px Lora`;
            g.textAlign = 'center';
            g.fillText(q.label || '', X, Y - up - 18 * u);
            g.globalAlpha = 1;
          }
        };
        return s;
      },
      // steps: [{eq: "I = 1 / λ^4", cue}], tokens split by spaces. The same token in the next step glides there.
      formula(b, cue, K, sc) {
        const s = K.el('scene full'),
          box = K.el('eq'),
          color = b.colors || {};
        s.append(box);
        const steps = b.steps.map((x) => (typeof x === 'string' ? { eq: x } : x));
        const probe = K.el('', '', 'span');
        const made = new Map();
        let marks = [];
        const y = K.H * (b.y ?? 0.46);
        sc.load = async () => {
          box.append(probe);
          for (const st of steps) {
            const seen = {};
            st.parts = st.eq.split(/\s+/).map((tok) => {
              seen[tok] = (seen[tok] || 0) + 1;
              const id = `${tok}#${seen[tok]}`;
              if (!made.has(id)) {
                const e = K.el('', fmt(K, tok.replace(/~/g, ' ')), 'span');
                const c = Object.keys(color).find((k) =>
                  new RegExp(`(?<!\\p{L})${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'u').test(tok),
                );
                e.style.color = col(c && color[c]);
                box.append(e);
                made.set(id, e);
              }
              const e = made.get(id);
              const said = Object.keys(b.notes || {}).find((k) => k === tok);
              if (said && !e.querySelector('.below')) {
                const n = K.el('below', K.esc(b.notes[said]), 'span');
                n.style.color = '#9aa3b8';
                const w = e.offsetWidth;
                e.append(n);
                e.wide = w;
              }
              return { id, e, w: e.wide || e.offsetWidth };
            });
            const gap = K.W * (K.tall ? 0.022 : 0.014),
              total = st.parts.reduce((n, p) => n + p.w + gap, -gap),
              k = Math.min(1, (K.W * 0.88) / total);
            let x = K.W / 2 - (total * k) / 2;
            for (const p of st.parts) {
              p.x = x + (p.w * k) / 2;
              p.k = k;
              x += (p.w + gap) * k;
            }
          }
          probe.remove();
        };
        marks = steps.map((st, i) => {
          const m = K.el('');
          if (i || st.cue) cue(m, st.eq, st.cue, i === steps.length - 1 && i ? 'hit' : 'item');
          return m;
        });
        const when = (i) =>
          marks[i].style.getPropertyValue('--at') ? Number.parseFloat(marks[i].style.getPropertyValue('--at')) : 0.15;
        sc.draw = (t) => {
          for (const [id, e] of made) {
            let on = 0,
              x = null,
              k = 1,
              lift = 0;
            steps.forEach((st, i) => {
              const u = smooth(K.clamp((t - when(i)) / 0.9, 0, 1)),
                p = st.parts.find((q) => q.id === id);
              if (!u) return;
              if (p) {
                const j = st.parts.indexOf(p) / st.parts.length;
                const own = on ? u : smooth(K.clamp((t - when(i) - j * 0.45 - (i ? 0.25 : 0)) / 0.5, 0, 1));
                x = x == null || !on ? p.x : x + (p.x - x) * u;
                k = k + (p.k - k) * u;
                lift = on ? Math.sin(u * Math.PI) * -K.H * 0.05 : (1 - own) * K.H * 0.025;
                on = Math.max(on * (1 - u), 0) + own * (on ? u : 1);
              } else on *= 1 - Math.min(1, u * 2.2);
            });
            e.style.opacity = String(on);
            e.style.left = `${x ?? 0}px`;
            e.style.top = `${y + lift}px`;
            e.style.scale = String(k);
          }
        };
        return s;
      },
      // curves: [{f: "(650/x)**4", color, label, cue}], points: [{x, label, color, cue}], x: [from, to], y: [from, to]
      graph(b, cue, K, sc) {
        const s = K.el('scene full'),
          c = document.createElement('canvas'),
          g = c.getContext('2d'),
          { W, H } = K,
          u = Math.min(W, H) / 1080;
        c.width = W;
        c.height = H;
        s.append(c);
        const [x0, x1] = b.x,
          [y0, y1] = b.y;
        const L = W * (K.tall ? 0.13 : 0.12),
          R = W * (K.tall ? 0.92 : 0.9),
          T = H * (K.tall ? 0.2 : 0.12),
          B = H * (K.tall ? 0.72 : 0.76);
        const X = (x) => L + ((x - x0) / (x1 - x0)) * (R - L),
          Y = (y) => B - ((y - y0) / (y1 - y0)) * (B - T);
        const mark = (o, def, kind) => {
          const m = K.el('');
          if (o.cue || o.label) cue(m, o.label || '', o.cue, kind);
          o.at = () => Number.parseFloat(m.style.getPropertyValue('--at')) || def;
        };
        const curves = (b.curves || []).map((q, i) => {
          const o = { ...q, fn: new Function('x', `with (Math) return (${q.f})`) };
          mark(o, 0.7 + i, 'item');
          return o;
        });
        const points = (b.points || []).map((q) => {
          const o = { ...q };
          mark(o, 1.5, 'item');
          return o;
        });
        const text = (str, x, y, size, color, align = 'left', a = 1) => {
          g.globalAlpha = a;
          g.fillStyle = color;
          g.font = `400 ${size * u}px Lora`;
          g.textAlign = /** @type {CanvasTextAlign} */ (align);
          g.fillText(str, x, y);
          g.globalAlpha = 1;
        };
        const ticks = (from, to) => {
          const raw = (to - from) / 5,
            p = 10 ** Math.floor(Math.log10(raw)),
            step = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw * 0.8);
          const out = [];
          for (let v = Math.ceil(from / step) * step; v <= to + 1e-9; v += step) out.push(+v.toFixed(6));
          return out;
        };
        sc.draw = (t) => {
          g.clearRect(0, 0, W, H);
          const a = smooth(K.clamp(t / 0.8, 0, 1));
          g.lineWidth = 2 * u;
          for (const v of ticks(x0, x1)) {
            const k = K.clamp(a * 1.6 - ((v - x0) / (x1 - x0)) * 0.6, 0, 1);
            g.strokeStyle = '#222836';
            g.beginPath();
            g.moveTo(X(v), B);
            g.lineTo(X(v), B - (B - T) * k);
            g.stroke();
            text(String(v), X(v), B + 46 * u, 32, '#8f95a3', 'center', k);
          }
          for (const v of ticks(y0, y1)) {
            g.strokeStyle = '#222836';
            g.beginPath();
            g.moveTo(L, Y(v));
            g.lineTo(L + (R - L) * a, Y(v));
            g.stroke();
            if (v !== y0) text(String(v), L - 18 * u, Y(v) + 11 * u, 32, '#8f95a3', 'right', a);
          }
          g.strokeStyle = '#f2efe6';
          g.lineWidth = 4 * u;
          g.beginPath();
          g.moveTo(L, B - (B - T) * 1.04 * a);
          g.lineTo(L, B);
          g.lineTo(L + (R - L) * 1.02 * a, B);
          g.stroke();
          text(b.xLabel || 'x', R, B + 96 * u, 38, '#f2efe6', 'right', a);
          text(b.yLabel || 'y', L + 20 * u, T - 10 * u, 38, '#f2efe6', 'left', a);
          curves.forEach((q, i) => {
            const k = smooth(K.clamp((t - q.at() - (i ? 0 : 0.2)) / 1.3, 0, 1));
            if (!k) return;
            const n = 240,
              color = col(q.color, Object.values(NAMED)[i + 2]);
            const trail = new Path2D();
            let last;
            for (let j = 0; j <= n * k; j++) {
              const x = x0 + ((x1 - x0) * j) / n,
                y = K.clamp(q.fn(x), y0 - (y1 - y0), y1 + (y1 - y0) * 0.04);
              trail[j ? 'lineTo' : 'moveTo'](X(x), Y(y));
              last = [X(x), Y(y)];
            }
            const paint = q.spectrum ? g.createLinearGradient(X(400), 0, X(700), 0) : color;
            if (q.spectrum)
              ['#8a5cff', '#4f8dff', '#3fd0c9', '#7bdc5c', '#f4d35e', '#ff9a3c', '#fc6255'].forEach((h, j) =>
                paint.addColorStop(j / 6, h),
              );
            if (q.fill !== false && last) {
              // The area under the curve, in fine columns.
              const w = (R - L) / 150;
              g.save();
              g.fillStyle = paint;
              for (let x = L; x < last[0]; x += w) {
                const y = Y(K.clamp(q.fn(x0 + ((x - L) / (R - L)) * (x1 - x0)), y0, y1 * 1.04));
                g.globalAlpha = 0.34;
                g.fillRect(x, y, w * 0.55, B - y);
              }
              g.restore();
            }
            g.lineJoin = 'round';
            g.strokeStyle = paint;
            g.save();
            g.globalAlpha = 0.25;
            g.lineWidth = 22 * u;
            g.stroke(trail);
            g.restore();
            g.lineWidth = 7 * u;
            g.stroke(trail);
            if (k < 1 && last) {
              g.fillStyle = '#fff';
              g.beginPath();
              g.arc(last[0], last[1], 10 * u, 0, 7);
              g.fill();
            }
            if (q.label && k > 0.8)
              text(
                q.label,
                X(q.labelX ?? x1) - (q.labelX ? 0 : 10 * u),
                Y(q.fn(q.labelX ?? x1)) - 40 * u,
                42,
                color,
                q.labelX ? 'left' : 'right',
                (k - 0.8) * 5,
              );
          });
          for (const q of points) {
            const k = smooth(K.clamp((t - q.at()) / 0.6, 0, 1));
            if (!k) continue;
            const y = q.y ?? curves[q.curve || 0].fn(q.x),
              color = col(q.color, '#f4d35e'),
              px = X(q.x),
              py = Y(y);
            g.strokeStyle = color;
            g.lineWidth = 3 * u;
            g.setLineDash([12 * u, 10 * u]);
            g.beginPath();
            g.moveTo(px, B);
            g.lineTo(px, B + (py - B) * k);
            if (q.level) {
              g.moveTo(px, py);
              g.lineTo(px + (L - px) * k, py);
            }
            g.stroke();
            g.setLineDash([]);
            const ping = K.clamp((t - q.at() - 0.35) / 0.8, 0, 1);
            g.globalAlpha = 1 - ping;
            g.beginPath();
            g.arc(px, py, (16 + ping * 70) * u, 0, 7);
            g.stroke();
            g.globalAlpha = 1;
            g.fillStyle = color;
            g.beginPath();
            g.arc(px, py, 15 * u * k, 0, 7);
            g.fill();
            const right = px > W * 0.62;
            text(
              q.label || '',
              px + (right ? -30 : 34) * u,
              py - 44 * u,
              54,
              color,
              right && !q.right ? 'right' : 'left',
              k,
            );
          }
        };
        return s;
      },
    },
    swap: {
      d: 0.9,
      draw(u, a, b) {
        a.style.opacity = String(Math.max(0, 1 - u * 2.2));
        b.style.opacity = String(Math.max(0, u * 2.2 - 1.2));
        a.style.scale = String(1 + u * 0.05);
      },
    },
  };
})();
