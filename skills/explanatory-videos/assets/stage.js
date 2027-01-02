// Draws any moment of the video on demand: seek(t) is a pure function of t.
(() => {
  /** @returns {any} */
  const $ = (s, el = document) => el.querySelector(s);
  /** @returns {any} */
  const el = (cls, html = '', tag = 'div') => {
    const e = document.createElement(tag);
    e.className = cls;
    e.innerHTML = html;
    e.dir = 'auto';
    return e;
  };
  const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const rich = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b style="color:var(--accent)">$1</b>')
      .replace(/\n/g, '<br>');
  const item = (x) => (typeof x === 'string' ? { text: x } : x);
  const norm = (s) =>
    s
      .toLowerCase()
      .normalize('NFKC')
      .replace(/[^\p{L}\p{N}]+/gu, '');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
  const S = window.NVSTYLE || {};
  let T, icons, W, H, K;
  const owner = new Map(); // scene element -> scene
  const problems = [],
    events = [];

  const svg = (d) => `<svg viewBox="0 0 24 24">${d.replace(/<(\w+) /g, '<$1 pathLength="1" ')}</svg>`;
  function icon(name) {
    if (!name) return '';
    if (/^\s*<svg/.test(name)) return `<span class="ico">${name}</span>`;
    if (/\.(svg|png|jpe?g|webp|gif)$/i.test(name))
      return `<span class="ico"><img src="/file/${encodeURIComponent(name)}" style="width:100%;height:100%;object-fit:contain"></span>`;
    if (!icons[name]) {
      const near = Object.keys(icons)
        .filter((k) => name.split('-').some((p) => p.length > 2 && (k.includes(p) || (k.length > 3 && p.includes(k)))))
        .slice(0, 6);
      problems.push(`no icon "${name}"${near.length ? `, try: ${near.join(', ')}` : ''}`);
      return '';
    }
    return `<span class="ico draw">${svg(icons[name])}</span>`;
  }
  const label = (x) =>
    `<span class="txt">${rich(x.text)}${x.note ? `<span class="note">${rich(x.note)}</span>` : ''}</span>`;
  const KW =
    /^(?:const|let|var|function|return|if|else|for|while|import|from|export|default|async|await|class|new|def|in|not|and|or|try|catch|except|throw|raise|with|as|type|interface|public|private|static|void|fn|func|struct|use|pub|match|SELECT|FROM|WHERE|true|false|null|None|True|False)$/;
  const paintCode = (line) =>
    esc(line).replace(
      /(\/\/.*|#(?![0-9a-f]{3,6}\b).*)|("[^"]*"|'[^']*'|`[^`]*`)|\b(\d[\d.]*)\b|\b([A-Za-z_]+)\b/g,
      (m, c, s, n, w) =>
        c
          ? `<i class="c">${c}</i>`
          : s
            ? `<i class="s">${s}</i>`
            : n
              ? `<i class="n">${n}</i>`
              : KW.test(w)
                ? `<i class="k">${w}</i>`
                : m,
    );

  // Each layout returns the scene element; `cue(el, text, explicitCue)` marks what appears with the voice.
  const LAYOUTS = {
    title(b, cue) {
      const s = el('scene title');
      if (b.icon) s.append(el('in', icon(b.icon)));
      s.append(el('in', rich(b.title), 'h1'));
      if (b.sub) {
        const p = el('sub in', rich(b.sub), 'p');
        s.append(p);
        cue(p, b.sub, b.cue);
      }
      return s;
    },
    list(b, cue) {
      const s = el('scene'),
        box = el('items');
      b.items.map(item).forEach((x, i) => {
        const e = el(
          'item card in step',
          (x.icon ? icon(x.icon) : b.numbered ? `<span class="num">${i + 1}</span>` : '') + label(x),
        );
        box.append(e);
        cue(e, x.text, x.cue);
      });
      s.append(box);
      return s;
    },
    flow(b, cue) {
      const s = el('scene'),
        row = el('row');
      b.items.map(item).forEach((x, i) => {
        const n = el('node card in step', icon(x.icon) + label(x));
        if (i) {
          const a = el(
            'arrow draw',
            '<svg viewBox="0 0 60 30"><path pathLength="1" d="M8 15H50L39 5 50 15 39 25"/></svg>',
          );
          row.append(a);
          n.lead = a;
        }
        row.append(n);
        cue(n, x.text, x.cue);
      });
      s.append(row);
      return s;
    },
    compare(b, cue) {
      const s = el('scene'),
        g = el('sides');
      [
        [b.left, 'var(--bad)', 'x'],
        [b.right, 'var(--good)', 'check'],
      ].forEach(([x, c, ic]) => {
        const d = el('side card in', `<h3>${rich(x.title)}</h3>`);
        d.style.setProperty('--c', b.neutral ? 'var(--accent)' : c);
        cue(d, x.title, x.cue);
        (x.items || []).map(item).forEach((y) => {
          const p = el('in', `${icon(y.icon || (b.neutral ? 'dot' : ic))}<span>${rich(y.text)}</span>`, 'p');
          d.append(p);
          cue(p, y.text, y.cue);
        });
        g.append(d);
      });
      s.append(g);
      return s;
    },
    stat(b, cue) {
      const s = el('scene stat'),
        v = el('big in', esc(b.value));
      s.append(v, el('label in', rich(b.label)));
      cue(v, b.value, b.cue, 'hit');
      const m = /^(\D*)([\d,]*\.?\d+)(.*)$/s.exec(b.value);
      if (m)
        v.count = {
          pre: m[1],
          to: +m[2].replace(/,/g, ''),
          dp: (m[2].split('.')[1] || '').length,
          sep: m[2].includes(','),
          post: m[3],
        };
      if (b.sub) {
        const p = el('sub in', rich(b.sub), 'p');
        s.append(p);
        cue(p, b.sub);
      }
      return s;
    },
    bars(b, cue) {
      const s = el('scene'),
        g = el('bars'),
        max = Math.max(...b.items.map((x) => x.value));
      b.items.forEach((x) => {
        const n = el('name in', rich(x.text)),
          t = el(
            'track',
            `<div class="bar${x.dim ? ' alt' : ''}" style="--w:${(x.value / max) * 82}%"></div><span class="val in">${esc(x.label ?? x.value)}</span>`,
          );
        g.append(n, t);
        cue(n, x.text, x.cue);
        n.also = [t];
      });
      s.append(g);
      return s;
    },
    code(b) {
      const s = el('scene'),
        p = el('card in', '', 'pre');
      p.dir = 'ltr';
      p.style.textAlign = 'left';
      b.code
        .replace(/\n$/, '')
        .split('\n')
        .forEach((l, i) => {
          const e = el(`ln${(b.marks || []).includes(i + 1) ? ' hot' : ''}`, paintCode(l) || '&nbsp;', 'span');
          p.append(e);
        });
      s.append(p);
      return s;
    },
    image(b, cue) {
      const s = el('scene pic'),
        i = el('in', '', 'img');
      i.src = `/file/${encodeURIComponent(b.image)}`;
      s.append(i);
      if (b.sub) {
        const p = el('sub in', rich(b.sub), 'p');
        s.append(p);
        cue(p, b.sub);
      }
      return s;
    },
    html(b, cue) {
      const s = el(`scene html${b.full ? ' full' : ''}`, b.html || '');
      s.dir = 'ltr';
      s.querySelectorAll('.draw,.draw *').forEach((e) => {
        if (e.getTotalLength && !e.hasAttribute('pathLength')) e.setAttribute('pathLength', '1');
      });
      s.querySelectorAll('[data-cue]').forEach((e) => cue(e, e.dataset.cue, e.dataset.cue, e.dataset.sfx));
      return s;
    },
    screen() {
      const s = el('scene screen-scene last');
      s.append(
        el(
          'screen',
          '<div class="cam"><img><div class="ring"></div><svg class="ptr" viewBox="0 0 24 24"><path d="M4 2l15.5 11.2-6.8 1.1 3.9 7.3-3 1.6-3.9-7.4L4 20.6z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg></div>',
        ),
      );
      return s;
    },
  };

  // "snap#2" is the second time the voice says "snap".
  function findCue(words, phrase, from) {
    const [, text, nth] = /^(.*\S)#(\d+)$/.exec(phrase) || [0, String(phrase), 1];
    const want = text.split(/\s+/).map(norm).filter(Boolean);
    let left = +nth;
    for (let i = 0; want.length && i + want.length <= words.length; i++)
      if (words[i].start >= from && want.every((w, k) => norm(words[i + k].word) === w) && !--left)
        return words[i].start;
  }
  const moves = (e) => getComputedStyle(e).animationName !== 'none';
  // Stretches of more than a few seconds in which nothing new comes on screen.
  function still(sc, busy) {
    const from = sc.lines?.[0]?.start ?? sc.start,
      clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    let t = from;
    for (const [a, z] of [...busy.sort((x, y) => x[0] - y[0]), [sc.end, sc.end]]) {
      const first = t === from && a < sc.end;
      if (a - t > (first ? 2.4 : 4.5))
        problems.push(
          `beat ${sc.n}: nothing new on screen for ${(a - t).toFixed(1)}s, from ${clock(t)}; show or name something sooner`,
        );
      t = Math.max(t, z);
    }
  }
  // When should this appear? Its cue, else where the voice says it, else its longest word.
  function guess(words, text, from) {
    const direct = findCue(words, text, from);
    if (direct != null) return direct;
    const long = String(text)
      .split(/\s+/)
      .filter((w) => norm(w).length > 3)
      .sort((a, b) => b.length - a.length);
    const hits = long.map((w) => findCue(words, w, from)).filter((x) => x != null);
    return hits.length ? Math.min(...hits) : undefined;
  }

  function build(sc, i, all) {
    const b = sc.beat,
      cues = [];
    const make = S.layouts?.[sc.layout] || LAYOUTS[sc.layout];
    if (!make) {
      problems.push(`beat ${sc.n}: this style has no "${sc.layout}" scene`);
      sc.el = el('scene');
      return;
    }
    const s = make(b, (e, text, cue, kind) => cues.push({ e, text, cue, kind }), K, sc);
    s.classList.add(`is-${sc.layout}`);
    owner.set(s, sc);
    if (b.title && !s.classList.contains('full') && !['title', 'screen'].includes(sc.layout))
      s.prepend(el('in', rich(b.title), 'h2'));
    if (i === all.length - 1) s.classList.add('last');
    s.style.setProperty('--out-at', `${sc.end - sc.start - 0.3}s`);
    let prev = sc.start + 0.1;
    cues.forEach((c, k) => {
      const said = c.cue || c.text ? findCue(sc.words, c.cue || c.text, sc.start) : undefined;
      const secs = said == null && /^\d+(\.\d+)?$/.test(c.cue || '') ? sc.start + +c.cue + 0.12 : undefined; // a time, for scenes without a voice
      let at = said ?? secs ?? (c.cue ? undefined : guess(sc.words, c.text, prev));
      if (c.cue && at == null) problems.push(`beat ${sc.n}: the voice never says "${c.cue}"`);
      if (at == null) at = prev + Math.min(1.2, (sc.end - 0.8 - prev) / (cues.length - k + 1));
      at = clamp(at - 0.12, sc.start + 0.15, Math.max(sc.start + 0.15, sc.end - 0.8));
      c.at = prev = Math.max(at, (said ?? secs) == null ? prev : 0);
      const rel = c.at - sc.start;
      for (const x of [c.e, ...(c.e.also || [])]) x.style.setProperty('--at', `${rel}s`);
      if (c.e.lead) c.e.lead.style.setProperty('--at', `${Math.max(0, rel - 0.35)}s`);
      if (c.e.count) c.e.count.at = c.at;
      if (c.kind !== 'none') events.push({ t: c.at, name: c.kind || 'item', gain: c.kind === 'hit' ? 0.7 : 1 });
    });
    events.push({ t: i ? sc.start - (S.swap?.lead ?? 0.2) : 0.05, name: i ? 'scene' : 'open' });
    sc.steps = cues.filter((c) => c.e.classList.contains('step'));
    sc.counts = cues.filter((c) => c.e.count).map((c) => c.e);
    sc.el = s;
    $('#stage').append(s);
    if (b.js) {
      sc.custom = window.SCENES?.[b.js];
      if (!sc.custom) problems.push(`beat ${sc.n}: ${b.js} did not set window.SCENES["${b.js}"]`);
      sc.cue = (phrase) => (findCue(sc.words, phrase, sc.start) ?? sc.start) - sc.start;
      sc.custom?.setup?.(s, { width: s.clientWidth, height: s.clientHeight, duration: sc.end - sc.start, cue: sc.cue });
    }
    if (sc.layout === 'screen') {
      const box = $('.screen', s),
        r = sc.ratio,
        aw = s.clientWidth,
        ah = s.clientHeight;
      const w = Math.min(aw, ah * r);
      box.style.width = `${w}px`;
      box.style.height = `${w / r}px`;
      return;
    }
    // Looked at before the style takes the drawing apart.
    const idle = [...s.querySelectorAll('[data-cue]')].filter(
      (e) => ![e, ...e.querySelectorAll('*')].some((x) => x.matches('.in,.draw') || moves(x)),
    );
    const busy = cues.map((c) => [c.at, c.at + (+c.e.dataset.grow || 0.8)]);
    for (const a of s.getAnimations({ subtree: true })) {
      const { delay, endTime } = a.effect.getComputedTiming();
      busy.push([sc.start + delay / 1000, sc.start + endTime / 1000]);
    }
    S.ready?.(sc, K, cues);
    for (const x of strokes) if (x.sc === sc) busy.push([x.from, x.to]);
    if (!sc.traced)
      for (const e of idle)
        problems.push(
          `beat ${sc.n}: the part that waits for "${e.dataset.cue}" is there from the start, give it class="in"`,
        );
    if (!b.js && !['stat', 'title'].includes(sc.layout) && (!sc.draw || b.html)) still(sc, busy);
    if (s.classList.contains('full')) return;
    // Fill the screen, then shrink until nothing spills over.
    let f = T.fill || 1.35;
    s.classList.add('measure');
    s.style.fontSize = `${f}rem`;
    const over = () =>
      s.scrollHeight > s.clientHeight + 2 ||
      s.scrollWidth > s.clientWidth + 2 ||
      [...s.querySelectorAll('.txt,h1,h2,.big,.side p,pre')].some(
        (x) => x.scrollWidth > x.clientWidth + 2 && x.clientWidth,
      );
    while (over() && f > 0.5) s.style.fontSize = `${(f -= 0.05)}rem`;
    s.classList.remove('measure');
    if (f < 0.75) problems.push(`beat ${sc.n}: too much on screen (text shrunk to ${Math.round(f * 100)}%), split it`);
  }

  // Puts an element behind a scene, edge to edge, so it moves along when scenes change.
  function behind(sc, e) {
    const s = sc.el;
    e.classList.add('behind');
    e.style.cssText += `;left:${-s.offsetLeft}px;top:${-s.offsetTop}px;width:${W}px;height:${H}px`;
    s.prepend(e);
    return e;
  }

  // Keeps only the painted part of a sheet: moving small pictures is much faster than moving full frames.
  function crop(x, [ox, oy, om], pad) {
    const c = x.e,
      { width: w, height: h } = c,
      k = 8,
      small = document.createElement('canvas');
    small.width = Math.ceil(w / k);
    small.height = Math.ceil(h / k);
    const z = small.getContext('2d', { willReadFrequently: true });
    z.drawImage(c, 0, 0, small.width, small.height);
    const d = z.getImageData(0, 0, small.width, small.height).data;
    let [l, t, r, b] = [small.width, small.height, -1, -1];
    for (let i = 3, n = 0; i < d.length; i += 4, n++)
      if (d[i]) {
        const X = n % small.width,
          Y = (n / small.width) | 0;
        l = Math.min(l, X);
        r = Math.max(r, X);
        t = Math.min(t, Y);
        b = Math.max(b, Y);
      }
    if (r < 0) [l, t, r, b] = [0, 0, 0, 0];
    l = Math.max(0, (l - 1) * k);
    t = Math.max(0, (t - 1) * k);
    r = Math.min(w, (r + 2) * k);
    b = Math.min(h, (b + 2) * k);
    if ((r - l) * (b - t) < w * h * 0.9) {
      const cut = document.createElement('canvas');
      cut.width = r - l;
      cut.height = b - t;
      cut.getContext('2d').drawImage(c, -l, -t);
      c.width = cut.width;
      c.height = cut.height;
      c.getContext('2d').drawImage(cut, 0, 0);
    } else [l, t, r, b] = [0, 0, w, h];
    const full = 100 + pad * 200,
      s = c.style;
    s.left = `${(l / w) * full - pad * 100}%`;
    s.top = `${(t / h) * full - pad * 100}%`;
    s.width = `${((r - l) / w) * full}%`;
    s.height = `${((b - t) / h) * full}%`;
    x.origin = [(ox * w - l) / (r - l), (oy * h - t) / (b - t), (om * h - t) / (b - t)];
    s.transformOrigin = `${x.origin[0] * 100}% ${x.origin[1] * 100}%`;
  }

  // Cuts a full-frame drawing into sheets, one per group directly inside the <svg>, and paints each one once as a
  // picture. A style's `paint(ctx, w, h, sheet)` can then give it real material and light, at no cost per frame.
  // Groups with text stay as they are, because pictures can't use our fonts.
  function sheets(sc, svgEl, paint, { box = [W, H], pad = 0.06 } = {}) {
    const vb = (svgEl.getAttribute('viewBox') || '0 0 1920 1080').split(/[\s,]+/).map(Number),
      k = Math.max(box[0] / vb[2], box[1] / vb[3]),
      px = (box[0] * pad) / k,
      py = (box[1] * pad) / k,
      view = [vb[0] + vb[2] / 2 - box[0] / k / 2 - px, vb[1] + vb[3] / 2 - box[1] / k / 2 - py];
    view.push(box[0] / k + 2 * px, box[1] / k + 2 * py);
    const root = getComputedStyle(document.documentElement);
    const flat = (s) => s.replace(/var\((--[\w-]+)\)/g, (_, v) => root.getPropertyValue(v).trim());
    const shared = flat(
      [...svgEl.children]
        .filter((e) => /^(defs|style)$/.test(e.tagName))
        .map((e) => e.outerHTML)
        .join(''),
    );
    const holder = el('sheets'),
      list = [],
      origin0 = new Map();
    for (const g of [...svgEl.children]) {
      if (/^(defs|style)$/.test(g.tagName)) continue;
      const depth = +(g.dataset.depth ?? 1);
      const b = g.getBBox(),
        origin = [
          (b.x + b.width / 2 - view[0]) / view[2],
          (b.y + b.height - view[1]) / view[3],
          (b.y + b.height / 2 - view[1]) / view[3],
        ];
      const enters = g.classList.contains('in');
      g.classList.remove('in');
      // What moves by itself can't be painted once.
      const live =
        !!g.querySelector('text,.in,.draw,[data-cue],.live') ||
        g.matches('text,.live,.draw') ||
        [g, ...g.querySelectorAll('*')].some(moves);
      const e = live ? document.createElementNS('http://www.w3.org/2000/svg', 'svg') : document.createElement('canvas');
      const x = {
        e,
        depth,
        live,
        origin,
        at: Number.parseFloat(g.style.getPropertyValue('--at')) || 0,
        enters,
        data: { ...g.dataset },
      };
      e.setAttribute('class', `sheet-layer${live ? ' live' : ''}`);
      e.style.cssText = `position:absolute;left:${-pad * 100}%;top:${-pad * 100}%;width:${100 + pad * 200}%;height:${100 + pad * 200}%;transform-origin:${origin[0] * 100}% ${origin[1] * 100}%`;
      if (live) {
        e.setAttribute('viewBox', view.join(' '));
        e.innerHTML = shared;
        e.append(g);
      } else {
        x.src = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${view.join(' ')}" width="${Math.round(box[0] * (1 + 2 * pad))}" height="${Math.round(box[1] * (1 + 2 * pad))}">${shared}${flat(new XMLSerializer().serializeToString(g))}</svg>`;
      }
      // How far this sheet has come in (0 to 1), and its clip while a strip with data-grow is pulled out.
      x.come = (t, d = 1) => (x.enters ? 1 - (1 - clamp((t - x.at) / d, 0, 1)) ** 4 : 1);
      x.grow = (t) => {
        const p = ease(clamp((t - x.at) / +x.data.grow, 0, 1)) * 100;
        const [ox, oy] = [x.origin[0] * 100, x.origin[2] * 100];
        return (
          {
            center: `circle(${p * 1.2}% at ${ox}% ${oy}%)`,
            right: `inset(0 0 0 ${100 - p}%)`,
            top: `inset(0 0 ${100 - p}% 0)`,
            bottom: `inset(${100 - p}% 0 0 0)`,
          }[x.data.from] || `inset(0 ${100 - p}% 0 0)`
        );
      };
      origin0.set(x, origin);
      holder.append(e);
      list.push(x);
    }
    svgEl.replaceWith(holder);
    // Painted when the scene comes up and dropped after it, to save memory.
    const was = sc.show,
      gone = sc.hide;
    sc.show = async () => {
      await was?.();
      for (const x of list) {
        if (x.live || (x.e.width > 1 && x.done)) continue;
        const img = new Image();
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(x.src)}`;
        await img
          .decode()
          .catch(() => problems.push(`beat ${sc.n}: a group in the drawing can't be read, check its SVG`));
        x.e.width = Math.round(box[0] * (1 + 2 * pad));
        x.e.height = Math.round(box[1] * (1 + 2 * pad));
        const c = x.e.getContext('2d');
        if (img.width) c.drawImage(img, 0, 0, x.e.width, x.e.height);
        paint?.(c, x.e.width, x.e.height, x);
        crop(x, origin0.get(x), pad);
        x.done = true;
      }
    };
    sc.hide = () => {
      gone?.();
      for (const x of list)
        if (x.done) {
          x.e.width = x.e.height = 1;
          x.done = false;
        }
    };
    return { holder, list };
  }

  // A slow camera over the sheets: near ones move more. New ones rise a little, or are pulled out by data-grow.
  function glide(list, t, len, { x = -26, y = 0, zoom = 0.02, rise = 26, dur = 0.9 } = {}) {
    const v = t / len - 0.5,
      u = Math.min(W, H) / 1080;
    for (const s of list) {
      const q = s.come(t, dur),
        grows = s.data.grow && s.enters,
        up = grows ? 0 : (1 - q) * rise * u;
      s.e.style.transform = `translate(${(x * v * s.depth * u).toFixed(2)}px,${(y * v * s.depth * u + up).toFixed(2)}px) scale(${(1 + zoom * s.depth * (v + 0.5)).toFixed(5)})`;
      s.e.style.opacity = grows ? '1' : String(q);
      if (grows) s.e.style.clipPath = s.grow(t);
    }
  }

  // Drawing by hand or machine: every line and text of a scene is drawn in order, one after the other.
  const SHAPES = 'path,line,circle,ellipse,rect,polyline,polygon';
  const strokes = [];
  function trace(sc, cues, { line: lineSound, text: textSound, speed = 1 }) {
    if (sc.layout === 'screen') return;
    sc.traced = true;
    const at = new Map(cues.map((c) => [c.e, c.at]));
    const groups = new Map();
    const items = sc.el.querySelectorAll(
      `${SHAPES},text,h1,h2,h3,.txt,.sub,.num,.big,.label,.name,.val,pre .ln,.side p span:last-child,.card,img,.bar`,
    );
    for (const e of items) {
      if (e.closest('defs')) continue;
      let from = sc.start + 0.12;
      for (let p = e; p && p !== sc.el; p = p.parentElement)
        if (at.has(p)) {
          from = at.get(p);
          break;
        } else if (p.classList?.contains('arrow')) {
          from = Math.max(sc.start, (at.get(p.nextElementSibling) ?? from) - 0.35);
          break;
        }
      const g = groups.get(from) || [];
      groups.set(from, g);
      const shape = e.matches(SHAPES),
        css = getComputedStyle(e),
        line = shape && css.stroke !== 'none',
        box = e.getBoundingClientRect();
      let len = box.width;
      if (line) {
        e.setAttribute('pathLength', '1');
        e.style.strokeDasharray = '1.001';
        const round = { circle: 2.6, ellipse: 2.6, rect: 3 }[e.tagName] || 1.25;
        len = Math.max(box.width, box.height) * round;
      }
      const solid = !line && (shape || e.matches('.card,img,.bar'));
      const fast = (line ? 2600 : 1700) * speed * (Math.min(W, H) / 1080);
      g.push({
        e,
        line,
        solid,
        dur: solid ? 0.22 : clamp(len / fast, 0.08, 0.85 / speed),
        color: line ? css.stroke : shape || e.tagName === 'text' ? css.fill : css.color,
        fill: line && css.fill !== 'none',
      });
    }
    const starts = [...groups.keys()].sort((a, b) => a - b);
    starts.forEach((from, i) => {
      const g = groups.get(from),
        total = g.reduce((n, x) => n + x.dur, 0),
        room = (starts[i + 1] ?? sc.end - 0.2) - from,
        k = Math.min(1, Math.max(0.3, room / total));
      let t = from;
      for (const x of g) {
        x.from = t;
        x.to = t += x.dur * k;
        x.sc = sc;
        strokes.push(x);
        if (!x.solid && x.dur * k > 0.12) events.push({ t: x.from, name: x.line ? lineSound : textSound, gain: 0.55 });
      }
    });
  }
  // Shows the drawing as it is at t, and tells where the tool is: on `now`, or between `last` and `next`.
  function traced(t, sc) {
    let now = null,
      last = null,
      next = null;
    for (const x of strokes) {
      const u = clamp((t - x.from) / (x.to - x.from), 0, 1);
      if (x.solid) x.e.style.opacity = String(u);
      else if (x.line) {
        x.e.style.strokeDashoffset = String(1.001 - u * 1.001);
        x.e.style.strokeOpacity = u ? '1' : '0';
        if (x.fill) x.e.style.fillOpacity = String(clamp((t - x.to) / 0.25, 0, 1));
      } else x.e.style.clipPath = `inset(-20% ${100 - u * 104}% -20% -4%)`;
      if (x.solid || x.sc !== sc) continue;
      if (u > 0 && u < 1) now = { x, u };
      if (u >= 1 && (!last || x.to >= last.to)) last = x;
      if (x.from >= t && (!next || x.from < next.from)) next = x;
    }
    const tip = (x, u) => {
      if (x.line && x.e.getPointAtLength) {
        const p = x.e.getPointAtLength(x.e.getTotalLength() * u),
          m = x.e.getScreenCTM();
        return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f];
      }
      const b = x.e.getBoundingClientRect();
      return [b.left + b.width * u, b.top + b.height * (0.55 + 0.28 * Math.sin(u * b.width * 0.09))];
    };
    return { now, last, next, tip };
  }

  function subtitles(t) {
    const c = T.chunks.find((c) => t >= c.start && t < c.end),
      box = $('#subs');
    if (!c) {
      box.innerHTML = '';
      box.cur = null;
      return;
    }
    if (box.cur !== c) {
      box.cur = c;
      box.innerHTML = `<div dir="auto">${c.words.map((w) => `<span>${esc(w.word)}</span>`).join(' ')}</div>`;
    }
    c.words.forEach((w, i) => {
      const next = c.words[i + 1]?.start ?? c.end;
      box.firstChild.children[i].className = t >= next ? 'past' : t >= w.start ? 'cur' : '';
    });
  }

  const at = (list, t) => {
    let lo = 0,
      hi = list.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (list[m].t <= t) lo = m;
      else hi = m - 1;
    }
    return list[lo];
  };
  async function screen(sc, t) {
    const f = at(sc.frames, t),
      img = $('img', sc.el),
      cam = $('.cam', sc.el),
      ptr = $('.ptr', sc.el),
      ring = $('.ring', sc.el);
    if (img.name !== f.file) {
      img.name = f.file;
      img.src = `/file/${encodeURIComponent(f.file)}`;
      await img.decode().catch(() => {});
    }
    const box = cam.parentElement,
      w = box.clientWidth,
      h = box.clientHeight;
    let z = { s: 1, x: 0.5, y: 0.5 };
    for (const k of sc.focus) {
      if (t < k.t) break;
      const u = ease(clamp((t - k.t) / 0.8, 0, 1));
      z = { s: z.s + (k.s - z.s) * u, x: z.x + (k.x - z.x) * u, y: z.y + (k.y - z.y) * u };
    }
    const m = 0.5 / z.s,
      x = clamp(z.x, m, 1 - m),
      y = clamp(z.y, m, 1 - m);
    cam.style.transform = `translate(${w * (0.5 - x * z.s)}px,${h * (0.5 - y * z.s)}px) scale(${z.s})`;
    ptr.style.display = sc.cursor.length ? '' : 'none';
    if (!sc.cursor.length) return;
    const p = at(sc.cursor, t),
      n = sc.cursor[sc.cursor.indexOf(p) + 1];
    const u = n && n.t - p.t < 0.2 ? clamp((t - p.t) / (n.t - p.t || 1), 0, 1) : 0;
    const px = (p.x + ((n?.x ?? p.x) - p.x) * u) * w,
      py = (p.y + ((n?.y ?? p.y) - p.y) * u) * h;
    const click = sc.clicks.filter((c) => c.t <= t).at(-1),
      age = click ? t - click.t : 9;
    ptr.style.transform = `translate(${px}px,${py}px) scale(${(age < 0.15 ? 0.85 : 1) / Math.sqrt(z.s)})`;
    ptr.style.transformOrigin = '0 0';
    ring.style.left = `${(click?.x ?? 0) * w}px`;
    ring.style.top = `${(click?.y ?? 0) * h}px`;
    ring.style.opacity = age < 0.5 ? 0.45 * (1 - age / 0.5) : 0;
    ring.style.transform = `scale(${(0.4 + age * 1.6) / z.s})`;
  }

  // Puts a copy of a shared drawing, from the "parts" file, wherever a drawing says <use href="#its-id">. A real
  // copy, so it moves and draws itself like anything else.
  function useParts(scenes, file) {
    const parse = (html) => {
      const t = document.createElement('template');
      t.innerHTML = html;
      return t.content;
    };
    const lib = parse(file || ''),
      find = (root, id) => [...root.querySelectorAll('[id]')].find((e) => e.id === id);
    const shared = [...lib.querySelectorAll('svg > defs, svg > style')];
    let copies = 0;
    const expand = (html, n) => {
      const doc = parse(html),
        own = new Set([...doc.querySelectorAll('[id]')].map((e) => e.id)),
        open = new Set();
      let left = 500; // a part that holds itself would never end
      for (let u = null; left--; ) {
        u = [...doc.querySelectorAll('use')].find((e) => {
          const id = (e.getAttribute('href') || e.getAttribute('xlink:href') || '').replace(/^#/, '');
          return id && !own.has(id);
        });
        if (!u) break;
        const id = (u.getAttribute('href') || u.getAttribute('xlink:href')).replace(/^#/, ''),
          part = find(lib, id);
        if (!part) {
          problems.push(`beat ${n}: there is no part "${id}" to use`);
          u.remove();
          continue;
        }
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        for (const a of u.attributes)
          if (!/^(xlink:href|href|x|y|width|height)$/.test(a.name)) g.setAttribute(a.name, a.value);
        const x = u.getAttribute('x') || 0,
          y = u.getAttribute('y') || 0;
        if (+x || +y) g.setAttribute('transform', `${g.getAttribute('transform') || ''} translate(${x} ${y})`.trim());
        const copy = /** @type {Element} */ (part.cloneNode(true));
        copy.removeAttribute('id');
        if (copy.tagName === 'symbol') g.append(...copy.childNodes);
        else g.append(copy);
        open.add(u.closest('svg'));
        u.replaceWith(g);
      }
      if (left < 0) problems.push(`beat ${n}: the parts use each other without end`);
      for (const s of open) s?.prepend(...shared.map((e) => e.cloneNode(true)));
      const box = document.createElement('div');
      box.append(doc);
      // Gradients and the like get a name of their own in every drawing: one in a hidden scene doesn't paint.
      copies++;
      return [...lib.querySelectorAll('[id]')]
        .filter((e) => !own.has(e.id))
        .reduce(
          (out, { id }) =>
            out
              .replaceAll(`id="${id}"`, `id="${id}-${copies}"`)
              .replaceAll(`url(#${id})`, `url(#${id}-${copies})`)
              .replaceAll(`href="#${id}"`, `href="#${id}-${copies}"`),
          box.innerHTML,
        );
    };
    const visit = (b, n) => {
      if (/<use\b/.test(b.html || '')) b.html = expand(b.html, n);
      for (const p of b.panels || []) visit(p, n);
    };
    for (const sc of scenes) for (const b of new Set([sc.beat, ...(sc.lines || []).map((l) => l.beat)])) visit(b, sc.n);
  }

  // Every style has a sound for its key moment. If no scene played it, the last thing to appear in the video gets it:
  // that is where the answer is.
  function keyMoment() {
    const last = T.scenes.at(-1),
      hit = T.sounds?.hit,
      here = events.filter((e) => e.t >= last.start);
    if (!hit || [...events, ...(T.events || [])].some((e) => e.name === 'hit') || here.some((e) => e.name === hit))
      return;
    const late = (name) => here.filter((e) => e.name === name).sort((a, b) => b.t - a.t)[0];
    const shown = late('item');
    if (shown) return Object.assign(shown, { name: 'hit', gain: 0.7 });
    const drawn = strokes.filter((x) => x.sc === last).map((x) => x.to),
      riser = late('riser');
    let t;
    if (riser)
      t = riser.t + 1.1; // what it leads up to
    else if (drawn.length) t = Math.max(...drawn);
    else if (last.layout === 'html' && T.scenes.length > 1) t = last.start + 0.3;
    if (t != null) events.push({ t: Math.min(t, last.end - 0.6), name: 'hit', gain: 0.7 });
  }

  window.start = async (timeline, iconSet) => {
    T = timeline;
    icons = iconSet;
    W = innerWidth;
    H = innerHeight;
    document.documentElement.style.fontSize = `${Math.min(W, H) / 54}px`;
    document.body.classList.toggle('tall', H > W);
    const pos = T.subtitles,
      strip = H > W ? '10.5rem' : '7.2rem';
    document.body.style.setProperty('--safe-top', pos === 'top' ? strip : '3rem');
    document.body.style.setProperty('--safe-bottom', pos === 'bottom' ? strip : '3rem');
    $('#subs').className = pos;
    await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
    K = {
      $,
      el,
      esc,
      rich,
      icon,
      item,
      label,
      norm,
      clamp,
      ease,
      findCue,
      svg,
      W,
      H,
      T,
      events,
      problems,
      behind,
      sheets,
      glide,
      trace,
      traced,
      tall: H > W,
    };
    // Repeatable random numbers: the same seed always gives the same picture.
    K.random = (seed = 1) => {
      let s = (seed * 7919 + 17) % 2147483647;
      return () => (s = (s * 16807) % 2147483647) / 2147483647;
    };
    document.body.classList.toggle('swaps', !!S.swap);
    useParts(T.scenes, T.parts);
    await S.start?.(K);
    T.scenes.forEach(build);
    for (const sc of T.scenes) await sc.load?.();
    keyMoment();
    await Promise.all(
      [...document.images]
        .filter((i) => i.getAttribute('src'))
        .map((i) =>
          i.decode().catch(() => problems.push(`could not load image ${decodeURIComponent(i.src.split('/').pop())}`)),
        ),
    );
    T.scenes.forEach((s) => (s.el.style.display = 'none'));
    const c = $('#paint');
    c.width = W;
    c.height = H;
    if (S.paint) {
      S.ctx = c.getContext('2d');
      if (S.once) S.paint(S.ctx, W, H, 0, K);
    }
    if (S.over) {
      const o = $('#over');
      o.width = W;
      o.height = H;
      S.top = o.getContext('2d');
    }
    return { problems, events };
  };

  // Words in the user's drawing that the edge of the frame cuts through at this moment.
  window.cutOff = () => {
    const sc = T.scenes.find((s) => s.el.style.display !== 'none' && s.beat.html);
    if (!sc) return [];
    return [...sc.el.querySelectorAll('text')]
      .filter((e) => {
        const r = e.getBoundingClientRect(),
          y = r.height * 0.25; // the box is taller than the letters
        if (!r.width || r.right <= 0 || r.left >= W || r.bottom <= 0 || r.top >= H) return false;
        if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
        return r.left < -4 || r.right > W + 4 || r.top < -y || r.bottom > H + y;
      })
      .map((e) => e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40));
  };

  window.seek = async (t) => {
    const q = S.fps ? Math.floor(t * S.fps + 1e-6) / S.fps : t; // hand-made styles move in steps
    if (S.paint && !S.once) S.paint(S.ctx, W, H, q, K);
    if (S.boil)
      document
        .querySelectorAll('filter feTurbulence')
        .forEach((f) => f.setAttribute('seed', String(1 + (Math.floor(t * S.boil) % 3))));
    const sc = T.scenes.find((s) => t < s.end) || T.scenes.at(-1);
    // Around a cut, a style may show both scenes and move them itself.
    const half = (S.swap?.d || 0) / 2,
      i = T.scenes.indexOf(sc);
    let cut = -1;
    if (half && i && t < sc.start + half) cut = i;
    else if (half && i < T.scenes.length - 1 && t >= sc.end - half) cut = i + 1;
    const pair = cut < 0 ? [sc] : [T.scenes[cut - 1], T.scenes[cut]];
    for (const s of T.scenes) s.el.style.display = pair.includes(s) ? '' : 'none';
    for (const s of T.scenes) if (!pair.includes(s)) s.hide?.();
    for (const s of pair) await s.show?.();
    if (S.swap) {
      for (const s of pair) s.el.style.cssText = s.css ??= s.el.style.cssText;
      if (pair[1]) S.swap.draw(clamp((q - pair[1].start) / (2 * half) + 0.5, 0, 1), pair[0].el, pair[1].el, K, cut);
    }
    if (sc.steps?.length > 1) {
      const now = sc.steps.filter((c) => c.at <= t).at(-1);
      sc.steps.forEach((c) => c.e.classList.toggle('now', c === now));
    }
    for (const v of sc.counts || []) {
      const c = v.count,
        u = ease(clamp((q - c.at) / 1.1, 0, 1)),
        n = (c.to * u).toFixed(c.dp);
      v.textContent = c.pre + (c.sep ? Number(n).toLocaleString('en-US', { minimumFractionDigits: c.dp }) : n) + c.post;
    }
    for (const a of document.getAnimations()) {
      a.pause();
      const of = /** @type {KeyframeEffect} */ (a.effect).target?.closest('.scene');
      a.currentTime = Math.max(0, (q - (owner.get(of)?.start ?? 0)) * 1000);
    }
    for (const s of pair) {
      await s.custom?.draw?.(Math.max(0, q - s.start), s.el);
      await s.draw?.(Math.max(0, q - s.start), q);
    }
    if (sc.layout === 'screen') await screen(sc, t);
    if (S.over) {
      S.top.clearRect(0, 0, W, H);
      S.over(S.top, W, H, q, sc, K);
    }
    subtitles(t);
  };
})();
