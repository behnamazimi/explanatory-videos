import { REPO } from './repo.ts';
import { STYLES, type Style } from './styles.ts';

function find<T extends HTMLElement>(selector: string, type: new () => T, root: ParentNode = document): T {
  const el = root.querySelector(selector);
  if (!(el instanceof type)) throw new Error(`Missing ${selector}`);
  return el;
}
const button = (selector: string) => find(selector, HTMLButtonElement);
const text = (selector: string, value: string) => {
  find(selector, HTMLElement).textContent = value;
};

const video = find('#video', HTMLVideoElement);
const stage = find('#stage', HTMLElement);
const picker = find('#picker', HTMLElement);
const topic = find('#topic', HTMLInputElement);

// Videos: the big play button gives way to the browser's own controls.
function play(v: HTMLVideoElement) {
  v.parentElement?.toggleAttribute('data-playing', true);
  v.controls = true;
  v.scrollIntoView({ block: 'nearest' });
  v.play().catch(() => {}); // the browser may refuse; the controls still work
}
const videos = [...document.querySelectorAll('video')];
for (const v of videos) {
  v.addEventListener('play', () => {
    for (const other of videos) if (other !== v) other.pause();
  });
  v.parentElement?.querySelector('button')?.addEventListener('click', () => {
    play(v);
    v.focus({ preventScroll: true });
  });
}

// Samples
const promptFor = (idea: string) => `Use the explanatory-videos skill to make a video about this: ${idea}.`;
function writePrompt() {
  text('#prompt', promptFor(topic.value.trim() || topic.placeholder));
}
topic.addEventListener('input', writePrompt);
writePrompt();

function select(style: Style) {
  stage.style.setProperty('--tint', style.tint);
  text('#styleName', style.name);
  text('#styleFor', style.about);
  text('#stylePrompt', `${promptFor('why the sky is blue')} Use the ${style.id} style.`);
  video.poster = `media/${style.id}.jpg`;
  video.src = `media/${style.id}.mp4`;
  for (const b of picker.querySelectorAll('button')) {
    const on = b.dataset.id === style.id;
    b.setAttribute('aria-pressed', String(on));
    if (on) picker.scrollLeft = b.offsetLeft - (picker.clientWidth - b.offsetWidth) / 2; // shows there are more on both sides
  }
}
// Each style has its own address, such as /?style=comic, to share.
function share(style: Style) {
  const url = new URL(location.href);
  url.searchParams.set('style', style.id);
  url.hash = '';
  history.replaceState(null, '', url);
}

const option = find('#option', HTMLTemplateElement);
for (const style of STYLES) {
  const b = find('button', HTMLButtonElement, option.content.cloneNode(true) as DocumentFragment);
  b.dataset.id = style.id;
  b.removeAttribute('aria-label'); // the visible name takes over
  find('img', HTMLImageElement, b).src = `media/${style.id}-small.jpg`;
  find('span', HTMLElement, b).textContent = style.name;
  b.addEventListener('click', () => {
    select(style);
    share(style);
    play(video);
  });
  picker.append(b);
}
const asked = new URLSearchParams(location.search).get('style');
const opening = STYLES.find((s) => s.id === asked) ?? STYLES[0];
if (opening) select(opening);

for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-repo]')) a.href = `https://github.com/${REPO}`;

// GitHub allows 60 of these an hour for each visitor. Without an answer the button stays as it is.
async function showStars() {
  const answer = await fetch(`https://api.github.com/repos/${REPO}`);
  if (!answer.ok) return;
  const { stargazers_count: count } = (await answer.json()) as { stargazers_count?: unknown };
  if (typeof count !== 'number') return;
  text('#stars > span', new Intl.NumberFormat('en', { notation: 'compact' }).format(count));
  find('#stars', HTMLElement).hidden = false;
}
showStars().catch(() => {});

// Install
const command = `npx skills add ${REPO} -g`;
const install: Record<string, string> = {
  shellCmd: command,
  agentCmd: `Install the explanatory-videos skill for me by running "${command} -y". If that isn't possible, download https://github.com/${REPO} and copy its skills/explanatory-videos folder into your skills folder. Tell me when it's ready.`,
};
for (const [id, value] of Object.entries(install)) text(`#${id}`, value);

let shown = 'shellCmd';
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-tab]')];
for (const tab of tabs)
  tab.addEventListener('click', () => {
    shown = tab.dataset.tab ?? shown;
    for (const t of tabs) {
      t.setAttribute('aria-pressed', String(t === tab));
      find(`#${t.dataset.tab}`, HTMLElement).hidden = t !== tab;
    }
  });

// Copying
const said = find('#said', HTMLElement);
let timer: number | undefined;
async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    said.textContent = 'Copied';
  } catch {
    said.textContent = 'Copying is blocked here. Select the text instead.';
  }
  said.toggleAttribute('data-on', true);
  clearTimeout(timer);
  timer = window.setTimeout(() => said.toggleAttribute('data-on', false), 1800);
}
for (const [from, id] of [
  ['#copyPrompt', '#prompt'],
  ['#copyStylePrompt', '#stylePrompt'],
] as const)
  button(from).addEventListener('click', () => copy(find(id, HTMLElement).textContent ?? ''));
button('#copyInstall').addEventListener('click', () => copy(install[shown] ?? ''));
