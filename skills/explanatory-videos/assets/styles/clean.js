// Studio motion graphics: solid, softly lit forms and fine labels in a bright room, under one slow camera.
(() => {
  // Backdrops: wall, floor light, and the tint in the shadows.
  const ROOMS = {
    white: ['#f7f8fa', '#dfe4ec', '#b9c4d6'],
    sky: ['#eaf3fc', '#bcd8f2', '#7fabd8'],
    warm: ['#fbf6ee', '#efdfc9', '#d3b48e'],
    dusk: ['#1c2740', '#0f1729', '#060a15'],
  };
  // Materials for any drawing. Each ball and bar is lit from the upper left.
  const INKS = {
    blue: ['#a9d0ff', '#2f74f5', '#0b2f93'],
    sky: ['#e6f4ff', '#7dbdf3', '#2a6fb5'],
    red: ['#ffc2b5', '#e5493a', '#7d1511'],
    amber: ['#fff0c2', '#f5ac2e', '#a65508'],
    green: ['#c9f5dc', '#2fae78', '#0b5a3d'],
    violet: ['#dccdff', '#7a55e0', '#35188a'],
    white: ['#ffffff', '#e9edf4', '#9dabc2'],
    ink: ['#5d6c8a', '#1b2742', '#050a16'],
  };
  const DEFS = `<defs>${Object.entries(INKS)
    .map(
      ([n, [a, b, c]]) =>
        `<radialGradient id="ball-${n}" cx=".5" cy=".5" r=".56" fx=".33" fy=".25"><stop offset="0" stop-color="${a}"/><stop offset=".42" stop-color="${b}"/><stop offset=".88" stop-color="${c}"/><stop offset="1" stop-color="${b}"/></radialGradient><linearGradient id="bar-${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".3" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`,
    )
    .join(
      '',
    )}<radialGradient id="ball-sun"><stop offset="0" stop-color="#fffdf2"/><stop offset=".55" stop-color="#ffe9a6"/><stop offset=".9" stop-color="#ffc94f"/><stop offset="1" stop-color="#f7a92c"/></radialGradient><radialGradient id="halo"><stop offset="0" stop-color="#ffd36b" stop-opacity=".85"/><stop offset=".35" stop-color="#ffdc8c" stop-opacity=".42"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient><linearGradient id="spectrum"><stop offset="0" stop-color="#6a3fd0"/><stop offset=".18" stop-color="#2f62ea"/><stop offset=".36" stop-color="#22a7d6"/><stop offset=".52" stop-color="#3bb273"/><stop offset=".68" stop-color="#f1c232"/><stop offset=".82" stop-color="#ee7f2d"/><stop offset="1" stop-color="#d63a30"/></linearGradient><linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#dbe8f8" stop-opacity=".45"/><stop offset="1" stop-color="#9fb8d8" stop-opacity=".65"/></linearGradient><filter id="lift" filterUnits="userSpaceOnUse" x="-300" y="-300" width="2600" height="2600"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0e1a33" flood-opacity=".2"/><feDropShadow dx="0" dy="34" stdDeviation="30" flood-color="#0e1a33" flood-opacity=".24"/></filter><filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="16" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><filter id="near" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="15"/></filter><filter id="far" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4.5"/></filter></defs>`;
  const room = (K, name) => {
    const [a, b, c] = ROOMS[name] || [name, name, name],
      e = K.el('room', '', 'canvas'),
      w = Math.round(K.W / 2),
      h = Math.round(K.H / 2),
      x = e.getContext('2d'),
      r = K.random(3);
    e.width = w;
    e.height = h;
    const wash = (X, Y, R, from, to) => {
      const g = x.createRadialGradient(X * w, Y * h, 0, X * w, Y * h, R * Math.hypot(w, h));
      g.addColorStop(0, from);
      g.addColorStop(1, to);
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    };
    wash(0.36, 0.2, 0.95, a, b);
    wash(0.95, 1.15, 0.7, `${c}66`, `${c}00`);
    wash(0.3, 0.1, 0.45, name === 'dusk' ? '#3a5a9a44' : '#ffffffcc', '#ffffff00');
    // A little grain, so the soft light does not band.
    const d = x.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) {
      const n = (r() - 0.5) * 5;
      for (let k = 0; k < 3; k++) d.data[i + k] += n;
    }
    x.putImageData(d, 0, 0);
    return e;
  };
  window.NVSTYLE = {
    ready(sc, K) {
      if (sc.layout === 'screen') return;
      const name = sc.beat.room || (sc.beat.color ?? 'white');
      if (name === 'dusk') sc.el.classList.add('dusk');
      const back = K.behind(sc, room(K, name)),
        art = sc.el.classList.contains('full') && sc.el.querySelector(':scope > svg'),
        len = sc.end - sc.start;
      if (!art) return;
      art.insertAdjacentHTML('afterbegin', DEFS);
      const { list } = K.sheets(sc, art, null, { pad: 0.08 });
      sc.draw = (t) => {
        back.style.transform = `scale(1.06) translate(${(t / len - 0.5) * -1.2}%,0)`;
        K.glide(list, t, len, { x: -34, zoom: 0.016 });
      };
    },
    // One setup clears out, the next one settles in.
    swap: {
      d: 0.8,
      draw(u, a, b, K) {
        const out = K.ease(K.clamp(u * 2, 0, 1)),
          come = 1 - (1 - K.clamp(u * 2 - 1, 0, 1)) ** 3;
        b.style.zIndex = '1';
        a.style.setProperty('--art', String(1 - out));
        b.style.setProperty('--art', String(come));
        b.style.setProperty('--room', String(K.ease(u)));
        b.style.background = 'none';
      },
    },
  };
})();
