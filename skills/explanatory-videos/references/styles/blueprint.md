# blueprint

A plotter drafts a real engineering drawing line by line, on numbered sheets with a title block. `title` in `video.json` is printed there.

- **Speak:** a dry engineering report. "Subject:", "Input:", "Result:". Exact names, real measurements.
- **Scenes:** `html` drawings with `full`, `viewBox="0 0 1920 1080"`, one sheet each: general arrangement, input, section or detail, result. Everything draws itself in order; group by word with `data-cue`.
- **Draw:** strokes only; white is set for you. Outlines 3 to 4 wide, hidden and center lines 1.5 with `opacity`, dimension lines 1.5 in `#ffd166` with arrowheads and units. Cut parts: a closed shape with `fill="url(#cut)"` (also `#cut2`, `#fine`) and `stroke="none"`. One color per thing you follow, such as `#ff9d8f` and `#7cc4ff`.
- **Craft:** a sheet should reward a pause. Add centers with crosses, angle marks, a scale with ticks, numbered callouts with a parts list, a round detail view at a larger scale, a small table of values. Text in capitals, 22 to 30, headings 40 to 60; units stay as they are (`nm`, `km`). Compute positions with a script; put sets of ticks or hatching in one path.
- Leave 90 at the edges and 190 at the bottom for the title block.
- **Sound:** plotter motor, relay clicks, a stamp for the result.
- **Avoid:** invented dimensions, adjectives, a single simple icon on an empty sheet.
