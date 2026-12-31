// A conversation in a real messaging app: people type, send pictures, react. One thread, filmed in soft window light.
(() => {
  const TONES = [
    ['#6b7f99', '#2f3d52'],
    ['#c08a5e', '#6d4327'],
    ['#7d9a80', '#3a5542'],
    ['#a77a94', '#563a50'],
  ];
  const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const avatar = (name, tone) =>
    `<div class="ava" style="background:radial-gradient(circle at 32% 24%,${tone.join()})">${name.charAt(0).toUpperCase()}</div>`;
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    call: '<path d="M6.5 3.5l3 4.5-2 2.5c1 2.200 3.800 5 6 6l2.500-2 4.500 3c-.5 2-2 3.500-4 3.500C10 21 3 14 3 7.500c0-2 1.500-3.500 3.500-4z"/>',
    video:
      '<rect x="3" y="6.500" width="12.500" height="11" rx="2.500"/><path d="M15.500 10.500L21 7.500v9l-5.500-3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  };
  const ico = (n) => `<svg class="i" viewBox="0 0 24 24">${ICONS[n]}</svg>`;

  let room = null;

  window.NVSTYLE = {
    once: true,
    // A room out of focus: late light through a window, and a plant's shadow.
    paint(screen, W, H, _t, K) {
      if (room?.width === W && room.height === H) return screen.drawImage(room, 0, 0);
      room = Object.assign(document.createElement('canvas'), { width: W, height: H });
      const c = room.getContext('2d');
      const r = K.random(4),
        g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#d9d3c8');
      g.addColorStop(0.5, '#c3bfb8');
      g.addColorStop(1, '#8f9298');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      c.save();
      c.filter = `blur(${H * 0.022}px)`;
      c.transform(1, -0.16, -0.38, 1, W * 0.12, H * 0.02);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          c.fillStyle = `rgba(255,240,212,${0.62 - i * 0.05 - j * 0.07})`;
          c.fillRect(W * (0.02 + i * 0.27), H * (0.02 + j * 0.31), W * 0.225, H * 0.26);
        }
      c.restore();
      c.save();
      c.filter = `blur(${H * 0.013}px)`;
      c.fillStyle = '#4b4a4a38';
      for (let k = 0; k < 9; k++) {
        const a = -2.7 + k * 0.29 + r() * 0.1,
          L = H * (0.36 + r() * 0.34),
          x = W * 0.94,
          y = H * 1.02;
        for (let q = 0.18; q < 1; q += 0.055)
          for (const side of [-1, 1]) {
            const px = x + Math.cos(a) * L * q,
              py = y + Math.sin(a) * L * q + q * q * H * 0.08,
              b = a + side * (0.75 + q * 0.2),
              l = H * 0.12 * (1 - q * 0.6);
            c.beginPath();
            c.moveTo(px, py);
            c.quadraticCurveTo(
              px + Math.cos(b - 0.25) * l * 0.6,
              py + Math.sin(b - 0.25) * l * 0.6,
              px + Math.cos(b) * l,
              py + Math.sin(b) * l,
            );
            c.quadraticCurveTo(px + Math.cos(b + 0.25) * l * 0.5, py + Math.sin(b + 0.25) * l * 0.5, px, py);
            c.fill();
          }
      }
      c.restore();
      screen.drawImage(room, 0, 0);
    },
    layouts: {
      chat(b, _cue, K, sc) {
        const s = K.el('scene full'),
          people = [...new Set(sc.lines.map((l) => l.beat.who || 'you'))],
          mine = people.includes('me') ? 'me' : people[1] && people[0],
          other = people.find((p) => p !== mine) || people[0],
          app = K.el(
            'app',
            `<div class="top">${ico('back')}${avatar(other, TONES[0])}<div class="who"><b>${K.esc(title(other))}</b><span></span></div>${ico('video')}${ico('call')}</div>
<div class="view"><div class="chat-log"><div class="day">Today <b>${K.esc(b.time || '18:42')}</b></div></div></div>
<div class="write">${ico('plus')}<div class="field"></div><div class="go">${ico('send')}</div></div>`,
          );
        s.append(app);
        const log = K.$('.chat-log', app),
          view = K.$('.view', app),
          field = K.$('.field', app),
          state = K.$('.who span', app),
          go = K.$('.go', app),
          msgs = [];
        sc.lines.forEach((l, i) => {
          const who = l.beat.who || 'you',
            me = who === mine,
            wait = sc.lines[i - 1] ? Math.min(1.1, l.start - sc.lines[i - 1].end + 0.35) : 0;
          const add = (html, from, art) => {
            const m = K.el(
              `msg${me ? ' me' : ''}`,
              `${people.length > 2 && !me ? avatar(who, TONES[people.indexOf(who) % TONES.length]) : ''}<div class="bub${art ? ' art' : ''}">${html}</div>`,
            );
            log.append(m);
            const text = l.beat.show || l.beat.say || '';
            msgs.push({
              m,
              from,
              talk: art ? null : l,
              typed: art ? 0 : wait,
              html,
              bub: K.$('.bub', m),
              who,
              me,
              text,
              art,
            });
            if (from > 0.1) K.events.push({ t: from, name: me ? 'send' : 'receive', gain: 0.8 });
            if (me && wait > 0.4)
              for (let k = 0; k < 7; k++) K.events.push({ t: from - wait + (k * wait) / 7, name: 'key', gain: 0.3 });
          };
          if (l.beat.say) add(K.rich(l.beat.show || l.beat.say), l.start - 0.12, false);
          const pic = l.beat.html || (l.beat.image && `<img src="/file/${encodeURIComponent(l.beat.image)}">`);
          if (pic) {
            const at = l.beat.cue ? K.findCue(l.words, l.beat.cue, 0) : null;
            add(
              pic + (l.beat.caption ? `<div class="cap">${K.rich(l.beat.caption)}</div>` : ''),
              at ?? l.start + (l.end - l.start) * 0.45,
              true,
            );
          }
          if (l.beat.react) {
            // The other person taps a reaction once this message has been read out.
            const d = msgs.at(-1),
              e = K.el('react', K.esc(l.beat.react));
            d.bub.append(e);
            d.react = e;
            d.reactAt = l.end + 0.25;
            d.html = d.bub.innerHTML;
            K.events.push({ t: d.reactAt, name: 'pop', gain: 0.5 });
          }
        });
        const read = K.el('read', 'Read');
        log.append(read);
        sc.draw = (_, t) => {
          let push = 0,
            compose = '',
            typing = false,
            lastMine = null;
          msgs.forEach((d, i) => {
            const show = d.me ? d.from : d.from - d.typed,
              u = K.clamp((t - show) / 0.34, 0, 1),
              pop = 1 - (1 - u) ** 4,
              waiting = !d.me && t < d.from && d.typed > 0.2;
            d.m.style.display = u > 0 || i === 0 ? '' : 'none';
            // My text is written in the field first, then sent.
            if (d.me && t < d.from && t > d.from - d.typed && d.typed > 0.4)
              compose = d.text.slice(0, Math.ceil(((t - d.from + d.typed) / d.typed) * 1.15 * d.text.length));
            if (d.state !== waiting) {
              d.state = waiting;
              d.bub.innerHTML = waiting ? '<div class="dots"><i></i><i></i><i></i></div>' : d.html;
              d.react = d.bub.querySelector('.react');
            }
            if (waiting && u) {
              typing = true;
              [...d.bub.querySelectorAll('i')].forEach((x, k) => {
                x.style.opacity = String(0.3 + 0.6 * Math.max(0, Math.sin(t * 8 - k * 0.9)));
                x.style.transform = `translateY(${-3 * Math.max(0, Math.sin(t * 8 - k * 0.9))}px)`;
              });
            }
            const next = msgs[i + 1];
            d.m.classList.toggle('tail', !(next && next.who === d.who && t >= next.from - next.typed));
            d.m.style.transform = `translateY(${(1 - pop) * 1.4}rem) scale(${0.94 + 0.06 * pop})`;
            d.m.style.opacity = String(i === 0 ? 1 : pop);
            if (u > 0 && u < 1) push = (d.m.offsetHeight + Number.parseFloat(getComputedStyle(log).rowGap)) * (1 - pop);
            if (d.react) {
              const q = K.clamp((t - d.reactAt) / 0.3, 0, 1);
              d.react.style.transform = `scale(${q ? 0.3 + 0.7 * (1 - (1 - q) ** 3) + 0.18 * Math.sin(q * Math.PI) : 0})`;
            }
            // The message being read aloud lifts a little.
            const said = d.talk && t >= d.from && t < d.talk.end + 0.2;
            d.bub.classList.toggle('aloud', Boolean(said));
            if (d.me && t >= d.from + 0.7) lastMine = d;
          });
          read.style.display =
            lastMine && msgs.filter((d) => t >= d.from - (d.me ? 0 : d.typed)).at(-1) === lastMine ? '' : 'none';
          state.textContent = typing ? 'typing…' : 'online';
          field.textContent = compose || 'Message';
          field.classList.toggle('empty', !compose);
          field.classList.toggle('caret', Boolean(compose) || (t * 1.6) % 1 < 0.5);
          go.classList.toggle('on', Boolean(compose));
          const spill = Math.min(0, view.clientHeight - log.offsetHeight);
          log.style.transform = `translateY(${spill + push}px)`;
          // A slow move closer.
          app.style.transform = `scale(${1 + 0.035 * (t / K.T.total)})`;
        };
        return s;
      },
    },
  };
})();
