// One terminal session in a modern setup: commands are typed, tables and meters print, pictures and plots are drawn in dots.
(() => {
  const past = []; // blocks from earlier scenes stay in the scrollback
  const C = {
    text: '#c8d0e0',
    dim: '#5d6880',
    blue: '#7aa7ff',
    cyan: '#6fd0d8',
    green: '#8fd08a',
    yellow: '#e5c07b',
    red: '#f0776d',
    violet: '#b99af0',
  };

  // A picture as fine dots, two by four in every character cell, as terminal plotting tools draw them.
  async function dots(from, cols) {
    // An SVG file is read as text, so it also works without its xmlns.
    const art = /\.svg$/i.test(from) ? await (await fetch(`/file/${encodeURIComponent(from)}`)).text() : from;
    const src = /<svg/.test(art)
      ? `data:image/svg+xml,${encodeURIComponent(art.replace(/<svg(?![^>]*xmlns=)/, '<svg xmlns="http://www.w3.org/2000/svg"'))}`
      : `/file/${encodeURIComponent(art)}`;
    const img = new Image();
    img.src = src;
    await img.decode();
    const box = /viewBox=["']([\d.\s-]+)["']/.exec(art)?.[1].split(/\s+/).map(Number),
      ratio = box ? box[2] / box[3] : img.width / img.height;
    const w = cols * 2,
      h = Math.round(w / ratio / 4) * 4,
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data,
      cells = [],
      BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4,
          l = ((d[o + 3] / 255) * Math.max(d[o], d[o + 1], d[o + 2])) / 255;
        if (l > 0.08 + (BAYER[(y & 3) * 4 + (x & 3)] / 16) * 0.62)
          cells.push([
            x,
            y,
            `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`,
            Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1,
          ]);
      }
    return { cells, w, h };
  }
  const span = (c, t, K) => `<span style="color:${c}">${K.esc(t)}</span>`;
  // Colors for what is typed: program, flags, strings, numbers, pipes.
  const paintCmd = (t, K) =>
    t
      .split(/(\s+)/)
      .map((w, i) =>
        /^\s*$/.test(w)
          ? w
          : i === 0
            ? span(C.green, w, K)
            : /^-/.test(w)
              ? span(C.cyan, w, K)
              : /^["']/.test(w)
                ? span(C.yellow, w, K)
                : /^[|>&]/.test(w)
                  ? span(C.violet, w, K)
                  : /^[\d.]+/.test(w)
                    ? span(C.yellow, w, K)
                    : span(C.text, w, K),
      )
      .join('');
  const EIGHTHS = ' ▏▎▍▌▋▊▉█';

  window.NVSTYLE = {
    layouts: {
      session(b, cue, K, sc) {
        const s = K.el('scene full'),
          tty = K.el('tty', '<div></div>'),
          page = tty.firstChild,
          mine = [];
        s.append(tty);
        const wide = K.W * (K.tall ? 0.86 : 0.8);
        const waits = [];
        for (const raw of b.lines) {
          const l = typeof raw === 'string' ? { text: raw } : raw,
            kind =
              l.kind ||
              (/^\$ /.test(l.text)
                ? 'cmd'
                : /^# /.test(l.text)
                  ? 'note'
                  : /^(ok|done|✓)/i.test(l.text)
                    ? 'ok'
                    : /^(warn|!)/i.test(l.text)
                      ? 'warn'
                      : /^(err|fail|✗)/i.test(l.text)
                        ? 'err'
                        : 'out');
          const d = { l, kind, text: (l.text || '').replace(/^\$ /, ''), e: null, at: 0 };
          if (l.art) {
            d.e = document.createElement('canvas');
            waits.push(
              dots(l.art, l.cols || (K.tall ? 60 : 118)).then((pic) => {
                d.pic = pic;
                d.w = Math.floor(((l.cols ? (wide * l.cols) / 118 : wide) / pic.w) * 2) / 2;
                d.e.width = d.w * pic.w;
                d.e.height = d.w * pic.h;
              }),
            );
          } else if (l.table) {
            // First row is the header. Columns are as wide as their longest cell.
            d.e = K.el('grid');
            d.e.style.gridTemplateColumns = `repeat(${l.table[0].length}, auto)`;
            d.rows = l.table.map((row, i) =>
              row.map((v, k) => {
                const e = K.el(i ? 'cell' : 'cell top', K.esc(v));
                const tone =
                  l.colors?.[String(v)] || (i && l.colors?.[String(row[0])] && !k ? l.colors[String(row[0])] : '');
                if (tone) e.style.color = tone;
                else if (/^[-+]?[\d.,]+/.test(String(v))) e.classList.add('num-cell');
                d.e.append(e);
                return e;
              }),
            );
          } else d.e = K.el(kind, '', 'p');
          page.append(d.e);
          // `cue` calls set --at on a stand-in, because these lines are revealed in draw.
          d.mark = document.createElement('i');
          cue(
            d.mark,
            l.text || l.cue || '',
            l.cue,
            kind === 'cmd'
              ? 'none'
              : l.sfx || (kind === 'ok' ? 'success' : kind === 'err' ? 'error' : l.art ? 'type' : 'item'),
          );
          mine.push(d);
        }
        sc.load = async () => {
          await Promise.all(waits);
          for (const p of [...past].reverse()) {
            const e = p.cloneNode(true);
            if (p.tagName === 'CANVAS') e.getContext('2d').drawImage(p, 0, 0);
            e.classList.remove('caret');
            page.prepend(e);
          }
          for (const d of mine)
            if (d.kind === 'cmd')
              for (let i = 0; i < d.text.length; i += 2)
                K.events.push({ t: sc.start + d.at() + i * 0.035, name: 'key', gain: 0.6 });
          // Leave this scene's finished output for the next one.
          for (const d of mine) paint(d, 99);
          past.push(...mine.map((d) => d.e));
        };
        for (const d of mine) d.at = () => Number.parseFloat(d.mark.style.getPropertyValue('--at')) || 0;
        function paint(d, t) {
          const age = t - d.at();
          d.e.style.display = age >= 0 ? '' : 'none';
          if (age < 0) return;
          if (d.pic) {
            const g = d.e.getContext('2d'),
              { cells, w: across } = d.pic,
              z = d.w,
              live = d.l.live !== false && t < 99;
            g.clearRect(0, 0, d.e.width, d.e.height);
            for (const [x, y, color, r] of cells) {
              const from = age / 1.1 - x / across;
              if (from < 0) continue;
              // A few dots flicker, as if the picture were still being measured.
              if (live && r > 0.93 && Math.sin(t * 7 + r * 900) > 0.2) continue;
              g.fillStyle = from < 0.02 ? '#fff' : color;
              g.fillRect(x * z, y * z, z * 0.8, z * 0.8);
            }
            return;
          }
          if (d.l.bar != null) {
            const wide = K.W > K.H,
              n = wide ? 48 : 24,
              u = K.ease(K.clamp(age / 1, 0, 1)) * (d.l.bar / 100),
              eighth = Math.round(n * u * 8),
              full = eighth >> 3,
              rest = eighth % 8 ? EIGHTHS[eighth % 8] : '';
            d.e.innerHTML = `${K.esc(d.text.padEnd(wide ? 16 : 9))}${span(d.l.color || C.blue, '█'.repeat(full) + rest, K)}${span('#232c3d', '█'.repeat(n - full - (rest ? 1 : 0)), K)}  ${span(C.text, d.l.value ?? `${Math.round(u * 100)}%`, K)}`;
            return;
          }
          if (d.rows) {
            d.rows.forEach((row, i) => {
              for (const e of row) e.style.opacity = age > i * 0.14 ? '1' : '0';
            });
            return;
          }
          const n = d.kind === 'cmd' ? Math.floor(age / 0.035) : Math.floor(age / 0.008);
          const said = d.text.slice(0, n);
          if (d.kind === 'cmd')
            d.e.innerHTML = `${span(C.blue, '~/sky', K)} ${span(C.violet, '❯', K)} ${paintCmd(said, K)}`.replace(
              '~/sky',
              K.esc(b.path || '~'),
            );
          else if (/^(ok|warn|err)$/.test(d.kind)) {
            const [, head, tail] = /^(\S*)([\s\S]*)$/.exec(said);
            d.e.innerHTML = `<b class="tag">${K.esc(head)}</b>${K.esc(tail)}`;
          } else d.e.textContent = said;
          if (d.l.color) d.e.style.color = d.l.color;
        }
        sc.draw = (local) => {
          for (const d of mine) paint(d, local);
          const on = mine.filter((d) => local >= d.at() && d.e.tagName === 'P').at(-1);
          for (const d of mine) d.e.classList.toggle('caret', d === on && (local * 2) % 1 < 0.62);
          // Scroll like a real terminal once the screen is full.
          const spill = page.scrollHeight - tty.clientHeight;
          page.style.transform = `translateY(${-Math.max(0, spill)}px)`;
        };
        return s;
      },
    },
    // The bar at the foot of the screen: session, windows, clock.
    over(c, W, H, t, sc, K) {
      const u = Math.min(W, H) / 1080,
        h = 46 * u,
        y = H - h;
      c.fillStyle = '#141a26';
      c.fillRect(0, y, W, h);
      c.font = `700 ${22 * u}px "JetBrains Mono"`;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      const name = String(K.T.title || 'session')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 28);
      let x = 0;
      for (const [text, fg, bg] of [
        [` ${name} `, '#0c1018', C.blue],
        ...K.T.scenes.map((s, i) => [` ${i + 1} `, s === sc ? C.text : C.dim, s === sc ? '#263149' : '#141a26']),
      ]) {
        const w = c.measureText(text).width + 14 * u;
        c.fillStyle = bg;
        c.fillRect(x, y, w, h);
        c.fillStyle = fg;
        c.fillText(text, x + 7 * u, y + h / 2 + u);
        x += w;
      }
      c.textAlign = 'right';
      c.fillStyle = C.dim;
      const s = Math.floor(t);
      c.fillText(
        `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`,
        W - 24 * u,
        y + h / 2 + u,
      );
    },
  };
})();
