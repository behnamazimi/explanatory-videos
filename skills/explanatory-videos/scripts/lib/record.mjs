import fs from 'node:fs';
import path from 'node:path';
import { fail, ffmpeg, findCue, hash, launch, readJson, sleep, UserError } from './util.mjs';

const VIEW = { landscape: [1280, 720], vertical: [430, 720], square: [800, 760] };

export async function open(spec, dir, opts = {}) {
  const [width, height] = spec.viewport || VIEW[spec.size || 'landscape'];
  const browser = await launch(opts);
  const auth = spec.auth && path.resolve(dir, spec.auth);
  if (auth && !fs.existsSync(auth)) fail(`${spec.auth} not found. Run: nv login <url>`);
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme: spec.colorScheme,
    storageState: auth || undefined,
  });
  return { browser, ctx, page: await ctx.newPage(), width, height };
}

// A short list of what can be clicked or typed into, with selectors that work in "do".
export async function look(page) {
  const rows = await page.evaluate(() => {
    const out = [],
      seen = new Set();
    /** @type {NodeListOf<any>} */
    const found = document.querySelectorAll(
      'a,button,input,select,textarea,summary,[role],[contenteditable],[onclick]',
    );
    for (const e of found) {
      const r = e.getBoundingClientRect(),
        st = getComputedStyle(e);
      if (r.width < 4 || r.height < 4 || st.visibility === 'hidden') continue;
      const text = (e.getAttribute('aria-label') || e.innerText || '')
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 50)
        .replace(/"/g, '\\"');
      const tag = e.tagName.toLowerCase(),
        q = (v) => JSON.stringify(v);
      const testid = e.getAttribute('data-testid');
      const field = /^(input|textarea|select)$/.test(tag);
      const sel = testid
        ? `[data-testid=${q(testid)}]`
        : e.id && /^[A-Za-z][\w-]*$/.test(e.id)
          ? `#${e.id}`
          : field && e.placeholder
            ? `[placeholder=${q(e.placeholder)}]`
            : field && e.name
              ? `${tag}[name=${q(e.name)}]`
              : text
                ? `${tag}:has-text("${text}")`
                : null;
      if (!sel || seen.has(sel)) continue;
      seen.add(sel);
      out.push(
        `${sel}${text && !sel.includes(text) ? `  "${text}"` : ''}${r.top > innerHeight ? '  (below fold)' : ''}`,
      );
    }
    return out;
  });
  return `${await page.title()} | ${page.url()}\n${rows.slice(0, 45).join('\n')}${rows.length > 45 ? `\n(+${rows.length - 45} more)` : ''}`;
}

class Recorder {
  constructor(rig, out, dir, fast) {
    this.ctx = rig.ctx;
    this.page = rig.page;
    this.width = rig.width;
    this.height = rig.height;
    this.out = out;
    this.dir = dir;
    this.fast = fast;
    this.t0 = Date.now() / 1000;
    this.cuts = [];
    this.frames = [];
    this.cursor = [];
    this.clicks = [];
    this.keys = [];
    this.focus = [];
    this.at = { x: this.width * 0.55, y: this.height * 0.75 };
  }
  // Recording time with loading waits removed.
  clock(wall = Date.now() / 1000) {
    let t = wall - this.t0;
    for (const [a, b] of this.cuts) if (wall > a) t -= Math.min(wall, b) - a;
    return Math.max(0, t);
  }
  async capture() {
    this.cdp = await this.ctx.newCDPSession(this.page);
    let n = 0;
    this.cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      const file = path.join(this.out, `f${String(n++).padStart(5, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      this.frames.push({ wall: metadata.timestamp, file });
      this.cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    await this.cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 92,
      maxWidth: this.width * 2,
      maxHeight: this.height * 2,
    });
  }
  pause(s) {
    return sleep(this.fast ? 20 : s * 1000);
  }
  mark() {
    this.cursor.push({ t: this.clock(), x: this.at.x / this.width, y: this.at.y / this.height });
  }
  find(sel) {
    return this.page.locator(sel).filter({ visible: true }).first();
  }
  async box(sel) {
    const l = this.find(sel);
    await l.waitFor({ timeout: 10000 });
    await l.scrollIntoViewIfNeeded();
    return l.boundingBox();
  }
  async move(x, y) {
    const from = { ...this.at },
      d = Math.hypot(x - from.x, y - from.y),
      steps = this.fast ? 1 : Math.max(8, Math.round(20 + d / 25));
    this.mark();
    for (let i = 1; i <= steps; i++) {
      const u = i / steps,
        e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      this.at = { x: from.x + (x - from.x) * e, y: from.y + (y - from.y) * e };
      await this.page.mouse.move(this.at.x, this.at.y);
      this.mark();
      await this.pause(0.012);
    }
  }
  async to(sel) {
    const b = await this.box(sel);
    await this.move(b.x + Math.min(b.width / 2, 260), b.y + b.height / 2);
    await this.pause(0.12);
  }
  async press(sel, opts) {
    await this.to(sel);
    this.clicks.push({ t: this.clock(), x: this.at.x / this.width, y: this.at.y / this.height });
    await this.page.mouse.click(this.at.x, this.at.y, opts);
    await this.pause(0.45);
  }
  // Run something slow and cut the wait out of the video.
  async cut(fn, keep = 0.35) {
    const a = Date.now() / 1000;
    await fn();
    const b = Date.now() / 1000;
    if (b - a > keep) this.cuts.push([a + keep, b]);
  }
  async act([name, ...a]) {
    const p = this.page;
    const first = !this.frames.length || !this.cursor.length;
    switch (name) {
      case 'goto': {
        const url = /^\w+:/.test(a[0]) ? a[0] : `file://${path.resolve(this.dir, a[0])}`;
        this.focus.push({ t: this.clock(), s: 1, x: 0.5, y: 0.5 });
        await this.cut(
          async () => {
            await p.goto(url, { waitUntil: 'load', timeout: 45000 });
            await p.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
            await sleep(200);
          },
          first ? 0 : 0.35,
        );
        this.mark();
        return this.pause(0.4);
      }
      case 'click':
        return this.press(a[0]);
      case 'dblclick':
        return this.press(a[0], { clickCount: 2, delay: 40 });
      case 'rightclick':
        return this.press(a[0], { button: 'right' });
      case 'hover':
        await this.to(a[0]);
        return this.pause(0.4);
      case 'type':
        await this.press(a[0]);
        for (const ch of String(a[1])) {
          this.keys.push(this.clock());
          await p.keyboard.type(ch);
          await this.pause(Math.min(0.055, 2.2 / a[1].length));
        }
        return this.pause(0.35);
      case 'press':
        this.keys.push(this.clock());
        await p.keyboard.press(a[0]);
        return this.pause(0.4);
      case 'select':
        await this.to(a[0]);
        await this.find(a[0]).selectOption(a[1]);
        return this.pause(0.5);
      case 'upload':
        await this.to(a[0]);
        await this.find(a[0]).setInputFiles(path.resolve(this.dir, a[1]));
        return this.pause(0.6);
      case 'drag':
        await this.to(a[0]);
        await p.mouse.down();
        await this.to(a[1]);
        await p.mouse.up();
        return this.pause(0.5);
      case 'scroll': {
        const by = typeof a[0] === 'number' ? a[0] : (await this.find(a[0]).boundingBox()).y - this.height * 0.3;
        const n = this.fast ? 1 : Math.max(12, Math.round(Math.abs(by) / 22));
        for (let i = 0; i < n; i++) {
          await p.mouse.wheel(0, by / n);
          await this.pause(0.016);
        }
        return this.pause(0.35);
      }
      case 'wait':
        return this.cut(() =>
          typeof a[0] === 'number' ? sleep(a[0] * 1000) : this.find(a[0]).waitFor({ timeout: 60000 }),
        );
      case 'hold':
        return this.pause(a[0]);
      case 'focus': {
        if (!a[0]) this.focus.push({ t: this.clock(), s: 1, x: 0.5, y: 0.5 });
        else {
          const b = await this.box(a[0]),
            s = Math.max(1, Math.min(2.2, 0.75 / Math.max(b.width / this.width, b.height / this.height)));
          this.focus.push({
            t: this.clock(),
            s,
            x: (b.x + b.width / 2) / this.width,
            y: (b.y + b.height / 2) / this.height,
          });
        }
        return this.pause(0.3);
      }
      default:
        throw new Error(`Unknown action "${name}"`);
    }
  }
}

/**
 * Perform the "do" steps of consecutive beats in one browser session.
 * @param {{ fast?: boolean, keepOpen?: (page: any) => any }} [options]
 */
export async function record(spec, beats, voices, dir, cache, options = {}) {
  const { fast, keepOpen } = options;
  const cues = beats.map((b, i) =>
    b.do.map((a) => {
      const o = a.at(-1);
      return o?.cue ? (findCue(voices[i].words, o.cue) ?? fail(`The voice never says "${o.cue}"`)) : null;
    }),
  );
  const id = hash([beats.map((b) => b.do), cues, spec.viewport, spec.size, spec.auth, spec.colorScheme]);
  const out = path.join(cache, `rec-${id}`),
    meta = path.join(out, 'meta.json');
  if (!fast && fs.existsSync(meta)) return readJson(meta);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const rig = await open(spec, dir),
    r = new Recorder(rig, out, dir, fast),
    spans = [];
  if (!fast) await r.capture();
  let step = '';
  try {
    for (const [i, b] of beats.entries()) {
      const start = r.clock();
      for (const [k, a] of b.do.entries()) {
        step = JSON.stringify(a);
        const lag = cues[i][k] == null ? 0 : cues[i][k] - 0.4 - (r.clock() - start);
        if (lag > 0) await r.pause(lag);
        await r.act(a.at(-1)?.cue ? a.slice(0, -1) : a);
      }
      spans.push([start, r.clock()]);
    }
    if (keepOpen) return await keepOpen(r.page);
    await sleep(300);
  } catch (e) {
    if (e instanceof UserError) throw e;
    const shot = path.join(cache, 'fail.jpg');
    await r.page.screenshot({ path: shot, type: 'jpeg', scale: 'css' }).catch(() => {});
    fail(
      `Step ${step} failed: ${e.message.split('\n')[0]}\nScreenshot: ${shot}\nOn the page now:\n${await look(r.page).catch(() => '(page closed)')}`,
    );
  } finally {
    await rig.browser.close();
  }
  if (!r.frames.length) fail('Nothing was recorded. Start the first "do" with ["goto", url].');
  const m = {
    ratio: r.width / r.height,
    spans,
    cued: cues.flat().some((c) => c != null),
    frames: r.frames.map((f) => ({ t: r.clock(f.wall), file: f.file })),
    cursor: r.cursor,
    clicks: r.clicks,
    keys: r.keys,
    focus: r.focus,
  };
  fs.writeFileSync(meta, JSON.stringify(m));
  return m;
}

// Use an existing video file as the screen.
export function clip(b, dir, cache) {
  const src = path.resolve(dir, b.clip);
  if (!fs.existsSync(src)) fail(`${b.clip} not found`);
  const out = path.join(cache, `clip-${hash([src, fs.statSync(src).mtimeMs, b.from, b.to])}`),
    meta = path.join(out, 'meta.json');
  if (fs.existsSync(meta)) return readJson(meta);
  fs.mkdirSync(out, { recursive: true });
  ffmpeg([
    ...(b.from ? ['-ss', String(b.from)] : []),
    ...(b.to ? ['-to', String(b.to)] : []),
    '-i',
    src,
    '-vf',
    "fps=30,scale='min(1920,iw)':-2",
    '-q:v',
    '3',
    path.join(out, 'f%05d.jpg'),
  ]);
  const files = fs
    .readdirSync(out)
    .filter((f) => f.endsWith('.jpg'))
    .sort();
  if (!files.length) fail(`No frames in ${b.clip} between ${b.from || 0} and ${b.to || 'the end'}`);
  const d = fs.readFileSync(path.join(out, files[0]));
  let i = 2;
  while (!(d[i] === 0xff && d[i + 1] >= 0xc0 && d[i + 1] <= 0xc2)) i += 2 + d.readUInt16BE(i + 2);
  const m = {
    ratio: d.readUInt16BE(i + 7) / d.readUInt16BE(i + 5),
    spans: [[0, files.length / 30]],
    frames: files.map((f, k) => ({ t: k / 30, file: path.join(out, f) })),
    cursor: [],
    clicks: [],
    keys: [],
    focus: [],
  };
  fs.writeFileSync(meta, JSON.stringify(m));
  return m;
}
