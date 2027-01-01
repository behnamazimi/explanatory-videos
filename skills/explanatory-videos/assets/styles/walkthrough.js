// One thing goes through named steps on flat grounds of color. Its code stays on screen and is edited in place.
(() => {
  const KEYWORD =
    /\b(?:const|let|var|function|return|if|else|for|while|import|from|export|default|async|await|class|new|def|in|not|and|or|try|catch|except|throw|raise|with|as|type|interface|public|private|static|void|fn|func|struct|enum|use|pub|match|SELECT|FROM|WHERE|INSERT|UPDATE|JOIN|ORDER|GROUP|BY)\b/g;
  const MONO = 0.6; // width of a letter in JetBrains Mono, in em
  const longest = (rows) => Math.max(1, ...rows.map((r) => r.length));
  const rowsOf = (code) => String(code).replace(/\n$/, '').split('\n');
  let grounds, steps, codes, sizes;

  // Weight is the only highlighting: keys and keywords are bold, comments quiet.
  function weigh(row) {
    const w = new Array(row.length).fill('');
    const mark = (re, tag) => {
      for (const m of row.matchAll(re)) for (let i = 0; i < m[0].length; i++) w[m.index + i] = tag;
    };
    mark(KEYWORD, 'b');
    mark(/"[^"]*"|'[^']*'|`[^`]*`/g, '');
    mark(/"[^"]*"(?=\s*:)/g, 'b');
    mark(/(?:^|\s)(?:\/\/|#\s|--\s).*$/g, 'i');
    return w;
  }
  function paint(row, K, chips = []) {
    const w = weigh(row);
    let out = '',
      i = 0;
    const on = (k) => chips.find(([a, z]) => k >= a && k < z);
    while (i < row.length) {
      const c = on(i),
        end = c ? c[1] : row.length;
      let s = '';
      while (i < end && on(i) === c) {
        const tag = w[i];
        let j = i;
        while (j < end && w[j] === tag && on(j) === c) j++;
        const t = K.esc(row.slice(i, j));
        s += tag && !(c && tag === 'i') ? `<${tag}>${t}</${tag}>` : t;
        i = j;
      }
      out += c ? `<span class="chip" style="opacity:${c[2] ?? 1}">${s}</span>` : s;
    }
    return out;
  }
  // Which row of the old code each new row was, by longest common run of rows.
  function kept(a, b) {
    const n = a.map(() => new Array(b.length + 1).fill(0));
    n.push(new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--)
      for (let j = b.length - 1; j >= 0; j--)
        n[i][j] = a[i] === b[j] ? n[i + 1][j + 1] + 1 : Math.max(n[i + 1][j], n[i][j + 1]);
    const from = b.map(() => -1);
    for (let i = 0, j = 0; i < a.length && j < b.length; )
      if (a[i] === b[j]) from[j++] = i++;
      else if (n[i + 1][j] >= n[i][j + 1]) i++;
      else j++;
    return from;
  }

  // Everything is placed in pixels. `u` is one rem.
  function area(K) {
    const u = Math.min(K.W, K.H) / 54,
      top = K.T.subtitles === 'top' ? (K.tall ? 11 : 7.6) : K.tall ? 6 : 4,
      foot = K.T.subtitles === 'bottom' ? (K.tall ? 11 : 7) : K.tall ? 5 : 2.6;
    const W = K.W / u,
      H = K.H / u,
      bar = H - foot - 3.6;
    const body = K.tall ? [4, top + 15, W - 8, bar - top - 18] : [6, top, 55, bar - top - 3];
    const head = K.tall ? [4, top + 1, W - 8] : [W > 80 ? 66 : 60, top, W - 72];
    return { u, W, H, bar, top, body, head };
  }
  const place = (e, x, y, w, h, u) => {
    e.style.left = `${x * u}px`;
    e.style.top = `${y * u}px`;
    if (w) e.style.width = `${w * u}px`;
    if (h) e.style.height = `${h * u}px`;
  };

  function trackLine(sc, K, A) {
    const line = K.el('track-line'),
      mine = steps.indexOf(sc.beat.step),
      inset = K.tall ? 4 : 3,
      wide = (A.W - inset * 2 - (steps.length - 1) * 0.5) / steps.length,
      roomy = steps.every((s) => s.length * 0.78 < wide);
    steps.forEach((name, i) => {
      const group = K.T.scenes.filter((s) => s.beat.step === name),
        seg = K.el(
          `seg${i < mine ? ' past' : i === mine ? ' here' : ''}${!roomy && i >= steps.length / 2 ? ' end' : ''}`,
        );
      seg.append(K.el('fill'));
      if (roomy || i === mine) seg.append(K.el('', K.esc(name), 'span'));
      seg.from = group[0].start;
      seg.to = group.at(-1).end;
      line.append(seg);
    });
    place(line, inset, A.bar, A.W - inset * 2, 0, A.u);
    line.draw = (now) => {
      [...line.children].forEach((/** @type {any} */ seg, i) => {
        const q = i < mine ? 1 : i > mine ? 0 : K.clamp((now - seg.from) / (seg.to - seg.from), 0, 1);
        seg.firstChild.style.transform = `scaleX(${q})`;
      });
    };
    return line;
  }

  function codeView(sc, cue, K, A) {
    const i = K.T.scenes.indexOf(sc),
      { before, rows, marks, types } = codes[i],
      box = K.el('lines'),
      size = sizes[i],
      old = before ? sizes[before.scene] : size,
      [x, y, w, h] = A.body;
    place(box, x, y, w, h, A.u);
    box.dir = 'ltr';
    const pad = (n, s) => Math.max(0, (h * A.u - n * s * 1.5) * (K.tall ? 0.3 : 0.5)),
      from = before ? kept(before.rows, rows) : rows.map(() => -1);
    for (const m of marks) {
      m.e = document.createElement('i');
      cue(m.e, m.cue || m.to || m.text, m.cue, m.sfx || 'none');
      if (!rows.some((r) => r.includes(m.text))) K.problems.push(`beat ${sc.n}: the code has no "${m.text}" to mark`);
    }
    const line = (html) => {
      const p = K.el('', html, 'p');
      p.style.fontSize = `${size}px`;
      box.append(p);
      return p;
    };
    const gone = (before?.rows || []).map((r, k) => (from.includes(k) ? null : [line(paint(r, K)), k])).filter(Boolean);
    const live = rows.map((r) => line(paint(r, K)));
    let typed = 0;
    const start = rows.map((r, k) => {
      const at = typed;
      if (from[k] < 0) typed += r.trim().length + 2;
      return at;
    });
    const len = sc.end - sc.start,
      pace = Math.max(45, typed / Math.max(0.6, len * 0.55)),
      lead = before && !types ? 0.35 : 0.15;
    // Keys are heard only when a whole new text is written.
    // Uneven, in rows, like a person typing.
    const r = K.random(sc.n);
    if (types)
      rows.forEach((row, k) => {
        for (let c = 0; c < row.trim().length; c += 3 + Math.floor(r() * 5))
          K.events.push({ t: sc.start + lead + (start[k] + c) / pace, name: 'key', gain: 0.18 + 0.2 * r() });
      });
    const put = (p, row, s) => {
      p.style.transform = `translate(0,${row}px) scale(${s / size})`;
    };
    box.draw = (t) => {
      const q = K.ease(K.clamp(t / 0.6, 0, 1));
      for (const [p, k] of gone) {
        p.style.opacity = String(1 - K.clamp(t / 0.25, 0, 1));
        put(p, pad(before.rows.length, old) + k * old * 1.5, old);
      }
      rows.forEach((r, k) => {
        const p = live[k],
          home = pad(rows.length, size) + k * size * 1.5;
        if (from[k] >= 0) {
          const was = pad(before.rows.length, old) + from[k] * old * 1.5;
          put(p, was + (home - was) * q, old + (size - old) * q);
        } else put(p, home, size);
        let text = r;
        const chips = [];
        for (const m of marks) {
          const age = t - (Number.parseFloat(m.e.style.getPropertyValue('--at')) || 0);
          if (age < 0) continue;
          for (let a = text.indexOf(m.text); a >= 0; a = text.indexOf(m.text, a + 1)) {
            const said = m.to == null ? m.text : m.to.slice(0, Math.max(1, Math.ceil(age * 50)));
            text = text.slice(0, a) + said + text.slice(a + m.text.length);
            chips.push([a, a + said.length]);
            a += said.length;
          }
        }
        if (from[k] < 0) {
          const pre = r.length - r.trimStart().length,
            n = Math.floor((t - lead) * pace) - start[k];
          if (n < r.trim().length) text = n <= 0 ? '' : text.slice(0, pre + n);
        }
        const html = paint(
          text,
          K,
          chips.sort((a, b) => a[0] - b[0]),
        );
        if (p.html !== html) p.innerHTML = p.html = html;
      });
    };
    return box;
  }

  // Boxes joined by curves. The first box is the whole, its kids are what it becomes.
  function treeView(sc, cue, K, A) {
    const NS = 'http://www.w3.org/2000/svg',
      svg = /** @type {any} */ (document.createElementNS(NS, 'svg')),
      [x, y, w, h] = A.body,
      ground = grounds[K.T.scenes.indexOf(sc)];
    svg.setAttribute('class', 'tree');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    place(svg, x, y, w, h, A.u);
    const list = [];
    let leaves = 0,
      deep = 0;
    const walk = (raw, level, parent) => {
      const n = { ...K.item(raw), level, parent };
      list.push(n);
      deep = Math.max(deep, level);
      const kids = (n.kids || []).map((k) => walk(k, level + 1, n));
      n.x = kids.length ? (kids[0].x + kids.at(-1).x) / 2 : leaves++ + 0.5;
      return n;
    };
    walk(sc.beat.tree, 0, null);
    const slot = w / leaves,
      bw = Math.min(13, slot - 1.4),
      bh = 6,
      gap = Math.min(14.5, (h - bh) / Math.max(1, deep)),
      high = (h - bh - gap * deep) / 2;
    const size = Math.min(
      1.6,
      ...list.map((n) => (bw - 1) / (Math.max(n.text.length, String(n.note || '').length * 0.92) * MONO)),
    );
    if (size < 1.05) K.problems.push(`beat ${sc.n}: the tree is too wide to read, use fewer or shorter boxes`);
    const skin = {
      yellow: ['#16213f', '#3b69ab', '#ffffff'],
      pale: ['#16213f', '#3b69ab', '#ffffff'],
      blue: ['#16213f', '#ffffff', '#f6d861'],
    }[ground];
    const line = /** @type {any[]} */ ([]);
    for (const n of list) {
      const cx = n.x * slot,
        cy = high + n.level * gap,
        fill = n.hot ? '#f6d861' : skin[Math.min(n.level, 2)],
        ink = /^#(16213f|3b69ab)$/.test(fill) ? '#ffffff' : '#16213f';
      if (n.parent) {
        const px = n.parent.x * slot,
          py = high + n.parent.level * gap + bh,
          mid = (py + cy) / 2;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', `M${px} ${py}C${px} ${mid} ${cx} ${mid} ${cx} ${cy}`);
        p.setAttribute('pathLength', '1');
        p.setAttribute('style', 'stroke-width:.2;stroke-dasharray:1 1');
        svg.prepend(p);
        n.path = p;
      }
      const g = document.createElementNS(NS, 'g');
      g.innerHTML = `<rect x="${cx - bw / 2}" y="${cy}" width="${bw}" height="${bh}" rx=".35" fill="${fill}"/><text x="${cx}" y="${cy + (n.note ? 2.4 : 2.8 + size * 0.36)}" fill="${ink}" font-size="${size}" font-weight="700">${K.esc(n.text)}</text>${n.note ? `<text x="${cx}" y="${cy + 4.4}" fill="${ink}" font-size="${size * 0.92}" font-weight="400">${K.esc(n.note)}</text>` : ''}`;
      svg.append(g);
      n.g = g;
      n.mark = document.createElement('i');
      // A box without a cue comes along with the one above it.
      if (n.cue || !n.parent) cue(n.mark, n.cue || n.text, n.cue, n.sfx || 'none');
      line.push(n);
    }
    const at = (n) =>
      n.cue || !n.parent
        ? n.parent
          ? Number.parseFloat(n.mark.style.getPropertyValue('--at')) || 0
          : 0.2
        : at(n.parent) + 0.3;
    svg.draw = (t) => {
      for (const n of line) {
        const age = t - at(n);
        if (n.path) {
          n.path.style.strokeDashoffset = String(1 - K.ease(K.clamp(age / 0.45, 0, 1)));
          n.path.style.opacity = age > 0 ? '1' : '0';
        }
        n.g.style.opacity = String(K.clamp((age - (n.path ? 0.3 : 0)) / 0.15, 0, 1));
      }
    };
    return svg;
  }

  window.NVSTYLE = {
    start(K) {
      const S = K.T.scenes,
        A = area(K);
      let ground = 'yellow';
      grounds = S.map((s) => (ground = /^(yellow|pale|blue)$/.test(s.beat.ground) ? s.beat.ground : ground));
      steps = [...new Set(S.map((s) => s.beat.step).filter(Boolean))];
      // A step without its own picture goes on with the code the last one left.
      let last = null;
      codes = S.map((s, scene) => {
        const b = s.beat;
        if (!b.step || b.tree || b.html) return null;
        const rows = b.code != null ? rowsOf(b.code) : last ? last.after : [''],
          marks = (b.marks || []).map((m) => (typeof m === 'string' ? { text: m } : { ...m }));
        const after = rows.map((r) => marks.reduce((v, m) => (m.to == null ? v : v.replaceAll(m.text, m.to)), r));
        const near = last && last.scene === scene - 1 ? last : null,
          same = near && kept(near.after, rows).some((k, n) => k >= 0 && /[\p{L}\p{N}]/u.test(rows[n]));
        const before = near && same && { scene: near.scene, rows: near.after };
        last = { scene, after };
        return { rows, after, marks, before, types: !before };
      });
      sizes = codes.map((c) => {
        if (!c) return 0;
        const [, , w, h] = A.body,
          fit = Math.min(w / (Math.max(longest(c.rows), longest(c.after)) * MONO), h / (c.rows.length * 1.5));
        return Math.min(K.tall ? 2 : 2.3, fit) * A.u;
      });
      sizes.forEach((z, i) => {
        if (z && z < 1.1 * A.u)
          K.problems.push(`beat ${S[i].n}: the code is too small to read, show fewer or shorter lines`);
      });
    },
    layouts: {
      step(b, cue, K, sc) {
        const i = K.T.scenes.indexOf(sc),
          A = area(K),
          s = K.el(`scene full step on-${grounds[i]}`),
          fresh = K.T.scenes[i - 1]?.beat.step !== b.step;
        let view;
        if (b.tree) view = treeView(sc, cue, K, A);
        else if (b.html) {
          view = K.el('art', b.html);
          place(view, ...A.body, A.u);
          for (const e of view.querySelectorAll('[data-cue]')) cue(e, e.dataset.cue, e.dataset.cue, e.dataset.sfx);
        } else view = codeView(sc, cue, K, A);
        const head = K.el('head', `<h2>${K.esc(b.step)}</h2>`);
        if (b.path) head.append(K.el('path', K.esc(b.path)));
        if (b.note) head.append(K.el('say', K.rich(b.note)));
        place(head, A.head[0], A.head[1], A.head[2], 0, A.u);
        const bar = trackLine(sc, K, A);
        s.append(view, head, bar);
        sc.load = () => {
          // The step's name is as large as it can be on one line.
          const h2 = head.firstChild;
          s.style.display = '';
          h2.style.whiteSpace = 'nowrap';
          const wide = h2.scrollWidth,
            room = A.head[2] * A.u;
          if (wide > room) h2.style.fontSize = `${(4 * room) / wide}rem`;
          if (!K.tall) {
            const [, y, , h] = A.body;
            head.style.top = `${y * A.u + (h * A.u - head.offsetHeight) * 0.44}px`;
          }
        };
        sc.draw = (t) => {
          view.draw?.(t);
          bar.draw(sc.start + t);
          const q = fresh && grounds[i] === grounds[i - 1] ? K.clamp(t / 0.25, 0, 1) : 1;
          head.style.opacity = String(q);
        };
        return s;
      },
      // The name of the whole thing. Its second part is where the other color begins.
      name(b, cue, K, sc) {
        const i = K.T.scenes.indexOf(sc),
          A = area(K),
          u = A.u,
          s = K.el(`scene full name on-${grounds[i]}`),
          text = String(b.name),
          at = b.split ? text.lastIndexOf(b.split) : -1,
          cut = at < 0 ? text.length : at;
        if (b.split && at < 0) K.problems.push(`beat ${sc.n}: the name has no "${b.split}" to split at`);
        const a = K.el('side-a'),
          z = K.el(`side-b on-${b.onto || 'blue'}`);
        s.append(a, z);
        const first = text.slice(0, cut),
          second = text.slice(cut),
          wide = K.tall ? Math.max(first.length, second.length) : text.length,
          size = Math.min(K.tall ? 6 : 6.4, (A.W - (K.tall ? 8 : 16)) / (wide * MONO)),
          left = K.tall ? 4 : (A.W - wide * MONO * size) / 2,
          edge = left + first.length * MONO * size;
        const add = (to, cls, html, font) => {
          const e = K.el(cls, html);
          e.dir = 'ltr';
          e.style.fontSize = `${font * u}px`;
          to.append(e);
          return e;
        };
        // Both sides hold the whole name, so its letters change color under the edge.
        const wa = add(a, 'word', K.esc(K.tall ? `${first}\n${second}` : text), size),
          wz = add(z, 'word', K.esc(K.tall ? `${first}\n${second}` : text), size);
        const snip = (to, code, x, y, w, h, cueWord) => {
          if (!code) return null;
          const rows = rowsOf(code),
            e = add(
              to,
              'snip',
              rows.map((r) => paint(r, K)).join('\n'),
              Math.min(2, w / (longest(rows) * MONO), h / (rows.length * 1.5)),
            );
          e.style.left = `${x * u}px`;
          e.style.top = `${y * u}px`;
          e.mark = document.createElement('i');
          cue(e.mark, cueWord || '', cueWord, 'none');
          return e;
        };
        const mid = A.H / 2,
          half = K.tall ? mid - size * 1.2 : 0;
        const from = K.tall
          ? snip(a, b.from, left, 9, A.W - 8, half - 13, b.fromCue)
          : snip(a, b.from, left, A.H * 0.42, edge - left - 3, A.H * 0.48, b.fromCue);
        const turn = document.createElement('i');
        if (second) cue(turn, b.splitCue || second, b.splitCue, b.sfx || 'whoosh');
        const to = K.tall
          ? snip(z, b.to, left, mid + size * 1.2 + 4, A.W - 8, half - 13, b.toCue)
          : snip(z, b.to, edge + 2.2, A.H * 0.42, A.W - edge - 5, A.H * 0.48, b.toCue);
        const when = (e) => Number.parseFloat(e.style.getPropertyValue('--at')) || 0;
        sc.draw = (t) => {
          const up = from ? K.ease(K.clamp((t - when(from.mark) + 0.3) / 0.6, 0, 1)) : 0,
            y = K.tall ? mid - size * 1.2 : (A.H - size * 1.2) / 2 + (A.H * 0.2 - (A.H - size * 1.2) / 2) * up;
          for (const e of [wa, wz]) {
            e.style.left = `${left * u}px`;
            e.style.top = `${y * u}px`;
          }
          if (from) from.style.opacity = String(K.clamp((t - when(from.mark)) / 0.3, 0, 1));
          const q = second && b.split ? K.ease(K.clamp((t - when(turn)) / 0.7, 0, 1)) : 0;
          z.style.clipPath = K.tall
            ? `inset(${K.H - (K.H - mid * u) * q}px 0 0 0)`
            : `inset(0 0 0 ${K.W - (K.W - edge * u) * q}px)`;
          if (to) to.style.opacity = String(K.clamp((t - Math.max(when(to.mark), when(turn) + 0.5)) / 0.3, 0, 1));
        };
        return s;
      },
    },
    ready(sc, K) {
      if (/\b(step|name)\b/.test(sc.el.className)) return;
      sc.el.classList.add(`on-${grounds[K.T.scenes.indexOf(sc)]}`);
      K.behind(sc, K.el('ground'));
    },
    // The same ground goes on. A new one slides in from the right, and everything changes color under its edge.
    swap: {
      d: 0.7,
      draw(u, a, b, K, cut) {
        b.style.zIndex = '1';
        if (grounds[cut] === grounds[cut - 1]) {
          (u < 0.5 ? b : a).style.visibility = 'hidden';
          return;
        }
        const q = 1 - K.ease(u);
        const [dx, dy] = [b.offsetLeft, b.offsetTop];
        b.style.clipPath = K.tall
          ? `inset(${K.H * q - dy}px ${-dx}px ${-dy * 9}px ${-dx}px)`
          : `inset(${-dy}px ${-dx}px ${-dy * 9}px ${K.W * q - dx}px)`;
      },
    },
  };
})();
