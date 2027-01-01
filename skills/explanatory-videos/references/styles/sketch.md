# sketch

A few hand-drawn boxes in the dark, and one diagram that keeps changing: a box splits, stacks or slides, and is the next scene.

- **Speak:** a calm, dry friend late at night, talking and not reading out captions. Let one sentence lead into the next with "so", "but" or "then", and mix long with short: at most one clipped line in a row. "Cut that light open, and it's every color at once."
- **Scenes:** `html` drawings with `full`. Write plain, exact SVG: `rect`, `circle`, `path`, `text`. The pen makes it hand-drawn and draws it in order, so no wobble, hatching or arrowheads of your own, and no `class="in"`.
- **Boxes:** everything is a box, sized by its real share, amount or place. Lines are muted red by themselves, 5 wide, and carry the picture; white is for the words. `class="dim"` for minor lines, `class="white"` only for a thing that is white or bright itself. Text 38 to 62 high, one number up to 120 with `class="big"`.
- **The one that matters:** `class="hot"` hatches a closed shape and colors a line or text. Red like the lines; add `blue`, `green` or `amber` only where the subject has that color. One color besides red. `data-fill="word"` on the shape hatches it when that word is said; it is an empty box until then. Words inside stay clear.
- **Carry on:** give a shape `data-same="name"` in two scenes in a row, and it travels from one to the other. One shape and six with the same name: it splits into six. Two names, `data-same="light blue"`, link it both ways. Do this in every scene change; it is the heart of the style.
- **Arrows:** `class="tip"` on an open path puts a head at its end.
- **Side notes:** `<g class="aside" data-cue="word">` with a few words and a curved arrow. Its red sets it apart; never add `opacity`, which makes it too dark to read on a phone. It fades by itself after 3 seconds (`data-stay`).
- **Craft:** real values, units and labels on every box; compute positions and waves with a script. Start with two or three things and let the voice add the rest. Black space is part of it, but fill the width.
- Keep the bottom 130 free for subtitles.
- **Sound:** only a pencil when something fills in, paper when the picture changes, a slow felt piano and upright bass.
- **Avoid:** pictures of things, icons, people, white boxes and arrows, a second color besides red, scenes that share nothing with the last one.
