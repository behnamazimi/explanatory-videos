# Making a new style

A style is a kind of video, not a palette. Decide first: What is the viewer looking at (a stage, a page, a screen, a place)? How do things appear, and how does one scene become the next? Who is speaking, and how? What does it sound like? If the user shares a reference, take its principles and don't copy artwork, characters or logos.

Put up to three files next to `video.json` and use `"style": "my-style"`. Begin with a copy of the built-in style that moves most like it, from `assets/styles/`.

## my-style.json: voice and sound

```json
{
  "gap": 0.4,
  "subtitles": "bottom",
  "voice": {
    "about": "tired detective, low and close",
    "kokoro": "am_onyx",
    "murf": { "id": "en-US-daniel", "tone": "Storytelling" },
    "speed": 0.95,
    "fx": "lowpass=f=5000"
  },
  "sounds": { "item": "tap", "hit": "boom", "scene": "whoosh", "open": null },
  "music": {
    "bpm": 90,
    "gain": 0.12,
    "ambience": "vinyl",
    "chords": ["Am7", "Dm7", "E7", "Am7"],
    "parts": [["bass", "0...2...4...2...", 0.7], ["brush", "x...x...x...x...", 0.4]]
  }
}
```

- `gap` is the pause between beats; `about` tells which narrator to look for in Murf or ElevenLabs; `murf` and `kokoro` are its narrators there; `fx` is an ffmpeg audio filter. Keep echo out of it: it makes a voice sound like a machine.
- `sounds` are played when something appears, on the key moment, on a cut and at the start.
- Voice, music and sounds are balanced for you. `gain` only sets the tune against its ambience.
- A music part is an instrument, 16 steps per bar and a volume. Digits are notes of the bar's chord, `x` a hit, `.` a rest, `|` the next bar. Instruments: `pluck marimba bells piano felt honky square lead bass upright synth pad drone kick snare clap hat brush tock`. Ambience: `projector hum wind vinyl`, or with a volume `["wind", 0.5]`.
- `"human": 0.02` in the music lets players drift up to 0.02 seconds off the beat, for a played feel.
- `"fps": 24` saves the video at that speed, for a style that moves in steps. `"carries": true` says that scenes show something of earlier ones, so a rebuild renders those after a change again too.

## my-style.css: the look

Variables on `:root`; what you skip keeps a default. Color: `--bg --fg --dim --accent --accent2 --good --bad --card --line`. Type: `--font-h --font-b --h-weight --h-track --h-case`. Shape: `--radius --border --shadow --ico-w`. Motion: `--enter` is `rise fade pop stamp drop wipe blink-in bloom` or your own `@keyframes`, with `--enter-d --ease`. Subtitles: `--sub-fg --sub-dim --sub-hot --sub-hot-bg --sub-bg --sub-font --sub-size`.

Bundled fonts: Inter, "JetBrains Mono", Anton, Fraunces, Lora, "Architects Daughter", Excalifont, "Geist Mono", "Courier Prime", VT323, "Oleo Script", "Josefin Sans", Jost. Others: `@font-face` with `src:url(/file/my-font.woff2)`.

## my-style.js: the staging (optional)

```js
window.NVSTYLE = {
  fps: 12, // move in steps, for handmade looks
  paint(ctx, W, H, t, K) {}, // behind the scenes
  over(ctx, W, H, t, scene, K) {}, // in front: grain, frames, a tool that draws
  swap: { d: 0.8, draw(u, from, to, K) {} }, // the cut: move both scene elements, u goes 0 to 1
  ready(scene, K, cues) {}, // after a scene is built; set scene.draw = (t) => {} to animate it
  layouts: { page(beat, cue, K, scene) {} }, // own scenes: return an element with class "scene full"
};
```

Name an own scene with `"layout": "page"`. `cue(element, text, word, sound)` ties an element to the voice. `K` has `W H tall el esc clamp ease random(seed) behind trace traced`. Everything must depend only on `t`; no `Math.random()`.

Draft three beats, look at the sheet, then write the rest. If the user will reuse the style, offer to add it to the skill with a short `references/styles/<name>.md`.
