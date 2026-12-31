# math

A quiet lecture in the dark: equations whose parts travel into the next line, graphs that plot themselves, and turning 3D surfaces.

- **Speak:** curious and unhurried. Ask, pause, then show. Use `hold` after a new idea.
- **Scenes:**
  - Equation: `{"steps": [{"eq": "area = ?"}, {"eq": "area = π r^2", "cue": "radius"}], "colors": {"r": "yellow"}}`. Spaces separate the parts; a part that stays the same glides to its new place. `frac(a,b)` is a fraction, `~` is a space inside a part, `^{..}` and `_{..}` raise and lower. `"notes": {"λ": "wavelength"}` writes the meaning under a part.
  - Graph: `{"x": [0, 10], "y": [0, 100], "xLabel": "hours", "yLabel": "memory (%)", "curves": [{"f": "100 * 0.5 ** (x / 5)", "color": "blue", "label": "no review", "cue": "forget"}], "points": [{"x": 5, "label": "half gone", "cue": "half", "color": "red"}]}`. `f` is JavaScript in `x`.
  - Surface: `{"surface": "sin(x * 2 - t * 2) * exp(-y * y / 8)", "x": [-6, 6], "y": [-6, 6], "z": [-1, 1], "title": "A wave", "points": [{"x": 0, "y": 0, "label": "crest", "cue": "crest"}]}` draws a lit 3D plot that turns slowly; `t` is seconds. Good for waves, fields, probabilities, anything with two inputs. `depth` below 1 makes it a strip.
  - `html` for figures: thin light strokes on dark, `class="draw"` on lines, `class="in"` on labels.
- Colors `red blue yellow green teal purple`: one per quantity, the same in the whole video.
- **Sound:** soft pads, single piano notes, glass.
- **Avoid:** cards, icons, two new things at once. Check every formula.
