# terminal

A modern command line at work: commands type themselves, tables and meters print, plots appear in fine dots. Output stays and scrolls up.

- **Speak:** a senior engineer thinking aloud, dry. "Let's trace it." "There's the cause."
- **Scenes:** `"lines"`, each a string or `{text, cue}`:
  - `"$ trace sunlight --visible"` types like a command, with its parts colored; `# note` is dim; a line starting with `ok`, `warn` or `error` gets a colored tag.
  - `{"table": [["color", "wavelength"], ["red", "650 nm"]], "colors": {"red": "#f0776d"}, "cue": "red"}` prints a table; the first row is the header.
  - `{"text": "blue", "bar": 63, "value": "4.4x", "color": "#7aa7ff"}` fills a meter; `value` replaces the percentage.
  - `{"text": "", "art": "art/plot.svg"}` draws an image in dots. Bright shapes with gradients on nothing, wide (about 1180 by 300). Plots, waves, maps and particle fields look best; compute them with a script. `cols` below 118 makes it smaller.
- `"path"` on a beat sets the folder in the prompt.
- Fill the screen like a real session: a command, its table, its plot, its verdict. Real numbers.
- Made-up commands are fine as a metaphor, never for a real tool: use its real commands and output, or record it.
- Colors: blue `#7aa7ff`, cyan `#6fd0d8`, green `#8fd08a`, yellow `#e5c07b`, red `#f0776d`, violet `#b99af0`.
- **Sound:** keys, quiet ticks, a low synth.
- **Avoid:** lines over 75 characters, green-on-black hacker looks, marketing words.
