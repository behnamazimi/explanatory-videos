# Custom scenes

## Drawing with HTML and SVG

`{"say": "...", "html": "art/1.svg", "full": true}`. Without `full` it sits inside the margins, below an optional `title`.

- Colors that fit the style: `var(--fg) --dim --accent --accent2 --good --bad --card --line`. Fonts: `--font-h`, `--font-b`.
- `class="in"` enters with the style's motion. `class="draw"` on a path, line, circle or rect draws its line. In `whiteboard`, `sketch` and `blueprint` everything draws itself, without classes.
- `data-cue="word"` with `class="in"`, `draw` or your own animation waits for that spoken word and plays the style's sound. `word#2` is the second time it is said. `data-sfx="zip"` picks another one, `none` silences it, and `hit` is the style's own sound for the key moment: use it once, on the answer. When many things share a cue, silence all but the first.
- An arrow is one unbroken path, so the head comes last: `d="M10 50H200L180 35L200 50L180 65"`.
- Own motion: a `<style>` with `@keyframes`, started by the cue with `animation: fly 1s var(--at, 0s) both`. It is rendered frame by frame. CSS transitions don't run.
- Transforms in SVG turn around `0 0` unless you add `transform-box: fill-box; transform-origin: center`.
- Start your class names with `my-`, so they don't meet the built-in ones (`ring`, `bar`, `card`, `item`...).
- Text at least 34 high on a 1920-wide drawing, and clear of the subtitles.

## Drawing something once

For a character or object in several scenes, put `"parts": "art/parts.svg"` at the top of `video.json`. In that one SVG, give each thing a `<g id="ship">`, drawn around `0 0`, with its gradients in `<defs>`. Then place it in any drawing:

`<use href="#ship" transform="translate(900 400) scale(.6)" class="in" data-cue="sails"/>`

It becomes a real copy, so cues, `draw` and animations inside it work. A part can use other parts, such as a wheel.

## Drawing with code

For anything computed per frame, put a script next to `video.json` and use `{"say": "...", "js": "scene.js", "use": ["three"]}`:

```js
window.SCENES = window.SCENES || {};
SCENES['scene.js'] = {
  setup(el, { width, height, duration, cue }) {
    /* add a canvas or SVG to el */
  },
  draw(t, el) {
    /* draw the moment t, in seconds; cue('word') gives the time a word is spoken */
  },
};
```

`draw(t)` must depend only on `t`: no `Math.random()`, timers or frame counting, because frames render in parallel.

`use` loads a library, installed on first use. Pick one only if it earns its place:

- `three`: 3D objects and scenes (`THREE`)
- `d3`: real charts, maps, networks
- `rough`: hand-drawn shapes
- `gsap`: complex choreography; make a paused timeline and call `tl.seek(t)` in `draw`
- `lottie`: play a Lottie file; `goToAndStop(t * 1000)` in `draw`

## Footage from other tools

Anything that outputs a video or image can be a `clip` or `image` beat. If it is installed or the user agrees to install it: Manim for formal math animation, Blender (`blender -b -P script.py`) for realistic materials and light. Both are slow and costly to iterate, so use them only when the shot needs them.
