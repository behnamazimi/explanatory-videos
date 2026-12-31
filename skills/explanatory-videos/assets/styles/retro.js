// A 1960s science documentary: screen-printed shapes with sprayed shading, on a 4:3 print running through a projector.
(() => {
  let gate = 0,
    fw = 0,
    tooth;
  const INK = '#1b1a1a',
    LIGHT = '#f4e8cd';
  // Shading for drawings: gradients that the spray filter breaks into fine dots, like an airbrush over a stencil.
  const DEFS = `<defs>${[
    ['shade', INK],
    ['light', LIGHT],
  ]
    .map(
      ([n, c]) =>
        `<radialGradient id="${n}-ball" cx=".32" cy=".28" r=".95"><stop offset=".25" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity=".95"/></radialGradient>${[
          ['down', 0, 0, 0, 1],
          ['up', 0, 1, 0, 0],
          ['right', 0, 0, 1, 0],
          ['left', 1, 0, 0, 0],
        ]
          .map(
            ([d, x1, y1, x2, y2]) =>
              `<linearGradient id="${n}-${d}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset=".1" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity=".85"/></linearGradient>`,
          )
          .join('')}`,
    )
    .join(
      '',
    )}<filter id="spray" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.9 1.9 0 0 -1.4" result="n"/><feComposite in="SourceGraphic" in2="n" operator="arithmetic" k2="1" k3="1" k4="-1"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 0" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/><feComponentTransfer><feFuncA type="linear" slope="3"/></feComponentTransfer></filter></defs>`;
  // Dry ink on paper: tiny gaps, a little uneven.
  const print = (K) => (c, w, h) => {
    if (!tooth) {
      tooth = document.createElement('canvas');
      tooth.width = tooth.height = 512;
      const g = tooth.getContext('2d'),
        r = K.random(12);
      for (let i = 0; i < 5200; i++) {
        g.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.5})`;
        g.fillRect(r() * 512, r() * 512, 0.6 + r() * 1.5, 0.6 + r() * 1.5);
      }
    }
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = c.createPattern(tooth, 'repeat');
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
  };
  window.NVSTYLE = {
    fps: 24,
    start(K) {
      fw = K.tall ? K.W : Math.min(K.W, (K.H * 4) / 3);
      gate = (K.W - fw) / 2;
      document.documentElement.style.setProperty('--gate', `${gate}px`);
      const first = K.T.scenes[0].lines?.[0]?.start ?? 0;
      for (let i = 0; i < 3 && first > 1.8; i++)
        K.events.push({ t: (i * (first - 0.25)) / 3 + 0.02, name: i === 2 ? 'beep' : 'tick', gain: 0.8 });
    },
    ready(sc, K) {
      const art = sc.el.classList.contains('full') && sc.el.querySelector(':scope > svg');
      if (!art) return;
      art.insertAdjacentHTML('afterbegin', DEFS);
      const { list } = K.sheets(sc, art, print(K), { box: [fw, K.H], pad: 0.05 });
      sc.draw = (t) => {
        K.glide(list, t, sc.end - sc.start, { x: -30, zoom: 0.02, rise: 40, dur: 0.8 });
        for (const x of list) if (x.data.spin) x.e.style.transform += ` rotate(${(t * +x.data.spin).toFixed(3)}deg)`;
      };
    },
    swap: {
      d: 0.9,
      draw(u, a, b, K) {
        const r = Math.hypot(fw, K.H) / 2,
          shut = (e, k) => {
            const x = fw / 2 - e.offsetLeft,
              y = K.H / 2 - e.offsetTop;
            e.style.clipPath = `circle(${Math.max(0, k) * r}px at ${x}px ${y}px)`;
          };
        shut(a, 1 - u * 2.1);
        shut(b, u * 2.1 - 1.1);
        a.style.visibility = u < 0.48 ? '' : 'hidden';
      },
    },
    paint(c, W, H, t, K) {
      c.fillStyle = '#0c0a08';
      c.fillRect(0, 0, W, H);
      const sc = K.T.scenes.find((s) => t < s.end) || K.T.scenes.at(-1),
        i = K.T.scenes.indexOf(sc);
      const cut = Math.min(i ? t - sc.start : 9, i < K.T.scenes.length - 1 ? sc.end - t : 9);
      const r = K.clamp(cut / 0.45, 0, 1) * Math.hypot(fw, H) * 0.5;
      c.save();
      c.beginPath();
      if (cut < 0.45) c.arc(W / 2, H / 2, r, 0, 7);
      else c.rect(0, 0, W, H);
      c.clip();
      c.fillStyle = '#efe2c4';
      c.fillRect(gate, 0, fw, H);
      c.restore();
    },
    over(c, W, H, t, _sc, K) {
      const n = Math.floor(t * 24),
        r = K.random(n + 3),
        s = Math.min(W, H) / 1080;
      // The picture weaves in the gate.
      K.$('#stage').style.transform =
        `translate(${(r() - 0.5) * 1.6 * s}px,${(r() - 0.5) * 2.6 * s + (n % 97 === 40 ? 9 * s : 0)}px)`;
      const first = K.T.scenes[0].lines?.[0]?.start ?? 0,
        end = first - 0.25;
      if (first > 1.8 && t < end) {
        c.save();
        c.beginPath();
        c.rect(gate, 0, fw, H);
        c.clip();
        const u = (t / end) * 3,
          k = u % 1,
          x = W / 2,
          y = H / 2,
          big = H * 0.36;
        c.fillStyle = '#cbbd9c';
        c.fillRect(gate, 0, fw, H);
        c.fillStyle = '#a3967a';
        c.beginPath();
        c.moveTo(x, y);
        c.arc(x, y, W, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
        c.fill();
        c.strokeStyle = '#2b2320';
        c.lineWidth = 5 * s;
        c.beginPath();
        c.moveTo(gate, y);
        c.lineTo(W - gate, y);
        c.moveTo(x, 0);
        c.lineTo(x, H);
        c.stroke();
        c.strokeStyle = '#efe2c4';
        c.lineWidth = 9 * s;
        for (const q of [1, 0.86]) {
          c.beginPath();
          c.arc(x, y, big * q, 0, 7);
          c.stroke();
        }
        c.fillStyle = '#2b2320';
        c.font = `700 ${460 * s}px "Josefin Sans"`;
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.fillText(String(3 - Math.floor(u)), x, y + 165 * s);
        c.restore();
      }
      // Warm, faded stock, then dirt, scratches, grain and flicker.
      c.save();
      c.beginPath();
      c.roundRect(gate, 0, fw, H, 26 * s);
      c.clip();
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = `rgba(150,95,30,${0.07 + r() * 0.03})`;
      c.fillRect(gate, 0, fw, H);
      const v = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.86);
      v.addColorStop(0, '#0000');
      v.addColorStop(1, '#2a1305aa');
      c.fillStyle = v;
      c.fillRect(gate, 0, fw, H);
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = i % 2 ? '#fff2' : '#0002';
        c.fillRect(gate + r() * fw, r() * H, 2 * s, 2 * s);
      }
      for (let i = 0; i < 3; i++) {
        const slow = K.random(Math.floor(n / 9) * 5 + i);
        const x = gate + slow() * fw + (r() - 0.5) * 5 * s;
        if (slow() < 0.5) continue;
        c.fillStyle = slow() < 0.6 ? '#fffbe866' : '#2b232044';
        c.fillRect(x, 0, (1 + slow() * 1.5) * s, H);
      }
      for (let i = 0; i < 3; i++) {
        if (r() < 0.75) continue;
        c.strokeStyle = c.fillStyle = r() < 0.5 ? '#2b2320bb' : '#fffbe8cc';
        const x = gate + r() * fw,
          y = r() * H;
        c.lineWidth = 2 * s;
        c.beginPath();
        if (r() < 0.35) {
          c.moveTo(x, y);
          c.bezierCurveTo(x + 40 * s * r(), y - 30 * s, x + 20 * s, y + 50 * s * r(), x + 60 * s * r(), y + 30 * s);
          c.stroke();
        } else {
          c.arc(x, y, (1.5 + r() * 5) * s, 0, 7);
          c.fill();
        }
      }
      c.fillStyle = r() < 0.5 ? `rgba(255,244,214,${r() * 0.07})` : `rgba(20,10,0,${r() * 0.07})`;
      c.fillRect(gate, 0, fw, H);
      c.restore();
      // Rounded corners of the film gate.
      c.fillStyle = '#0c0a08';
      c.beginPath();
      c.rect(gate - 2, 0, fw + 4, H);
      c.roundRect(gate, 0, fw, H, 26 * s);
      c.fill('evenodd');
    },
  };
})();
