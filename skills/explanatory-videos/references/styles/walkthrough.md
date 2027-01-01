# walkthrough

One thing goes through named steps, on flat color. Its code stays on screen and is edited in place, while a bar below shows how far we are. For screen recordings of a product, use `do` instead.

- **Speak:** a colleague at your desk, warm and quick. Say what each step does and why, never read the code aloud.
- **Open** with the name of the whole thing. At the `split`, the second color slides in:

  `{"say": "...", "name": "json-to-csv", "split": "csv", "splitCue": "table", "from": "{ \"id\": 7 }", "fromCue": "JSON", "to": "id\n7", "toCue": "table"}`
- **Steps:** `"step"` is its name, one or two words; two beats with the same name are one step. `path` is a file or place, `note` up to six words. Then one picture:
  - `"code"`: up to 14 lines of 50 characters. Lines it shares with the last step stay and move, new ones type themselves. Without `code`, the last one goes on.
  - `"marks": [{"text": "\"white\"", "to": "\"blue\"", "cue": "blue"}]` lights up a part when the voice says so; `to` rewrites it. This is the heart of the style: use one in every code step.
  - `"tree": {"text": "ORDER", "note": "#7", "kids": [{"text": "ITEMS", "cue": "items", "kids": [...]}]}`: what something is made of or splits into. Up to 3 levels and 4 boxes side by side; `"hot": true` on the one that matters.
  - `"html"`: your own drawing, in `viewBox="0 0 1100 740"`, flat shapes and `var(--fg)` lines.
- **Ground:** `"ground"` tells where we are: `yellow` for what goes in, `pale` for the work on it, `blue` for what comes out. It stays until you change it. Twice a video is enough.
- **3 to 7 steps.** Show the same small, real example in all of them, so the viewer sees it change.
- No code in the topic? Write the thing as data: a recipe, an order, a beam of light. For a real project, use its real files and code.
- **Sound:** keys only when new text is written, marimba and bass. Don't put a sound on every mark.
- **Avoid:** other colors, icons, shadows, a new example in every step, more than 2 marks at a time.
