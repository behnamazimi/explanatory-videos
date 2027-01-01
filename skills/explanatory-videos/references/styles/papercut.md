# papercut

A sculpture of layered paper in a lit box: deep sets, real shadows, a slow camera. Think museum window or title sequence, not picture book.

- **Speak:** a calm documentary narrator. Short, concrete, a little poetic. "Red slips through the air, almost untouched."
- **Set:** drawn for you on every beat. `"set"`: `mountains city sea forest hills none`. `"light"`: `dawn day dusk night`. `"sun":[x,y]` places the glow, `"seed"` gives another version of the set. Change light and set with the story.
- **Draw:** `html` with `full`, only the subject. Each direct child `<g>` becomes one sheet with grain, a lit edge and shadows, so use many (10 to 30). `data-depth`: 0 far to 4 near; the set fills 0 to 3 and its near sheets cover what is behind them, so give the subject 3 or more, and less only to what may be partly hidden.
- **Craft:** build things from facets: two tones of a color along a fold, stacked rings, repeated strips with small differences. One long shape in one flat color looks cheap. Muted inks: `#b8433a #d8762f #e2b04c #5c9468 #3b74b4 #6b5199 #f4ead6`, dark `#1c1830`. People are small silhouettes with real proportions.
- **Move:** `class="in" data-cue="word"` lifts a sheet in. Add `data-grow="0.9"` to pull a strip out over that many seconds (`data-from`: `left right top bottom center`). `data-sway="0.5"` for things that hang.
- **Keep free:** the bottom 150, for subtitles.
- **Sound:** soft plucks, paper sliding.
- **Avoid:** faces on objects, outlines, bright primaries, text on the paper, except a short name, number or address the viewer needs.
