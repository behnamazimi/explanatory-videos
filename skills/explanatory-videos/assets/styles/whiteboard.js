// One big whiteboard. A marker draws every line in order, and the camera travels from sketch to sketch.
(() => {
  const WAY = [
    [1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];
  const pen = { x: 0, y: 0, color: '#23262b' };

  const hop = (i) => {
    let x = 0,
      y = 0;
    for (let k = 0; k < i; k++) {
      x += WAY[k % 4][0];
      y += WAY[k % 4][1];
    }
    return [x, y];
  };

  window.NVSTYLE = {
    ready(sc, K, cues) {
      K.trace(sc, cues, { line: 'marker', text: 'scribble' });
    },
    swap: {
      d: 1,
      draw(u, a, b, K, cut) {
        const e = K.ease(u),
          [dx, dy] = WAY[(cut - 1) % 4],
          z = 1 - 0.16 * Math.sin(Math.PI * u);
        const o = `${K.W / 2 - a.offsetLeft}px ${K.H / 2 - a.offsetTop}px`;
        a.style.transformOrigin = o;
        b.style.transformOrigin = `${K.W / 2 - b.offsetLeft}px ${K.H / 2 - b.offsetTop}px`;
        a.style.transform = `scale(${z}) translate(${-dx * K.W * e}px,${-dy * K.H * e}px)`;
        b.style.transform = `scale(${z}) translate(${dx * K.W * (1 - e)}px,${dy * K.H * (1 - e)}px)`;
      },
    },
    paint(c, W, H, t, K) {
      const list = K.T.scenes;
      let i = list.findIndex((s) => t < s.end);
      if (i < 0) i = list.length - 1;
      let [x, y] = hop(i);
      const blend = (k, u) => {
        const a = hop(k - 1),
          b = hop(k),
          e = K.ease(u);
        x = a[0] + (b[0] - a[0]) * e;
        y = a[1] + (b[1] - a[1]) * e;
      };
      if (i && t < list[i].start + 0.5) blend(i, t - list[i].start + 0.5);
      else if (i < list.length - 1 && t > list[i].end - 0.5) blend(i + 1, t - list[i].end + 0.5);
      // Enamel under a window: a soft sheen that stays put while the board moves.
      const sheen = c.createLinearGradient(0, 0, W, H);
      for (const [k, v] of [
        [0, '#f4f6f7'],
        [0.35, '#fdfdfd'],
        [0.5, '#f7f9fa'],
        [0.62, '#fefefe'],
        [1, '#e9edf0'],
      ])
        sheen.addColorStop(k, v);
      c.fillStyle = sheen;
      c.fillRect(0, 0, W, H);
      // Old, half-wiped marks give the board something to move past.
      const r = K.random(9);
      c.lineCap = 'round';
      for (let k = 0; k < 34; k++) {
        const px = (((r() * 3.2 - x) * W + 9.6 * W) % (3.2 * W)) - W * 0.4,
          py = (((r() * 3.2 - y) * H + 9.6 * H) % (3.2 * H)) - H * 0.4;
        c.strokeStyle = ['#1c5fc40a', '#23262b0a', '#d9432f08'][k % 3];
        c.lineWidth = 30 + r() * 80;
        const len = 120 + r() * 380;
        c.beginPath();
        c.moveTo(px, py);
        c.quadraticCurveTo(px + len / 2, py - 70 * r(), px + len, py + 40 * r());
        c.stroke();
      }
    },
    over(c, W, H, t, sc, K) {
      const { now, last, next, tip } = K.traced(t, sc);
      const rest = [W * 0.93, H * 1.28];
      let p;
      if (now) {
        p = tip(now.x, now.u);
        pen.color = now.x.color;
      } else {
        // Travel to the next line, or leave the picture when there is a pause.
        const a = last ? tip(last, 1) : rest,
          b = next && next.from - t < 0.5 ? tip(next, 0) : rest;
        const t0 = last ? last.to : sc.start,
          t1 = next && next.from - t < 0.5 ? next.from : t0 + 0.7;
        const u = K.ease(K.clamp((t - Math.max(t0, t1 - 0.5)) / Math.max(0.05, Math.min(0.5, t1 - t0)), 0, 1));
        const from = next && next.from - t < 0.5 && t1 - t0 > 1.2 ? rest : a;
        p = [from[0] + (b[0] - from[0]) * u, from[1] + (b[1] - from[1]) * u];
        if (next) pen.color = next.color;
      }
      const z = Math.min(W, H) / 1080;
      c.save();
      c.translate(p[0], p[1]);
      c.rotate(-0.62 + (now ? Math.sin(t * 23) * 0.03 : 0));
      c.scale(z * 1.1, z * 1.1);
      c.shadowColor = '#0004';
      c.shadowBlur = 16;
      c.shadowOffsetX = 14;
      c.shadowOffsetY = 12;
      // The marker: a bullet tip, a tapered collar and a round barrel with a band in the ink's color.
      const round = (a, b, d) => {
        const m = c.createLinearGradient(-18, 0, 18, 0);
        m.addColorStop(0, d);
        m.addColorStop(0.28, a);
        m.addColorStop(0.45, b);
        m.addColorStop(1, d);
        return m;
      };
      c.fillStyle = round('#f4f5f6', '#ffffff', '#b3b9c0');
      c.beginPath();
      c.moveTo(-9, 34);
      c.lineTo(9, 34);
      c.lineTo(18, 74);
      c.lineTo(18, 330);
      c.lineTo(-18, 330);
      c.lineTo(-18, 74);
      c.fill();
      c.shadowColor = 'transparent';
      c.fillStyle = round('#3b4048', '#5a616b', '#16181c');
      c.beginPath();
      c.moveTo(-7, 14);
      c.lineTo(7, 14);
      c.lineTo(11, 44);
      c.lineTo(-11, 44);
      c.fill();
      c.fillStyle = pen.color;
      c.beginPath();
      c.moveTo(-2, 0);
      c.quadraticCurveTo(4, 0, 7, 16);
      c.lineTo(-7, 16);
      c.quadraticCurveTo(-6, 2, -2, 0);
      c.fill();
      c.fillRect(-18, 128, 36, 86);
      c.fillStyle = round('#ffffff00', '#ffffff55', '#00000055');
      c.fillRect(-18, 128, 36, 86);
      c.restore();
    },
  };
})();
