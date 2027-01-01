# comic

A printed graphic novel: heavy inks, halftone, five colors per page, a camera that travels between panels. Noir, not superheroes.

- **Speak:** a dry noir narrator. Short sentences, one hook. "Red never stops. But blue hits everything."
- **Scenes:** `"panels"`, 1 to 4 per beat, each with a `cue` (the first needs none):

  `{"say": "But blue hits everything.", "panels": [{"html": "art/3.svg", "set": "burst", "tone": "night", "sun": [800, 450], "caption": "But blue...", "bang": {"text": "Krak", "cue": "hits", "x": 70, "y": 76}, "bubble": {"text": "Did you see that?", "x": 70, "y": 25}}]}`

- **Set:** drawn for you behind your drawing: `city` rooftops, `street` straight up between towers, `sky`, `burst` lines to a point, `speed` lines, or leave it out and draw your own. `sun` is the bright point. `seed` varies it. A panel can be only a set.
- **Tone:** `night dawn day grey`. In a drawing use its inks: `var(--k)` black, `--d` dark, `--m` mid, `--l` light, `--p` paper, `--a` red, `--w` warm light.
- **Draw:** `viewBox="0 0 1600 900"`, in `<g data-depth="1">` layers (0 far to 3 near). Write the layers from far to near; later ones cover earlier ones. Think in shadows: big black shapes first, a thin rim of light on one side, then `fill="url(#hatch)"`, `#hatch2` (denser), `#hatch3` (crossed), `#light` (on black), `#dots`, `#dots2`. Panels crop the sides, so keep the action in the middle half.
- **Shots:** change them like a film: wide, close-up, from behind, from below. People have real proportions; from behind or as an extreme close-up they are easiest to draw well.
- **Move:** `class="in" data-cue="word"` on a layer, with `data-grow="0.5"` to pull it out (`data-from`: `left right top bottom center`).
- `x` and `y` are percent of the panel. `at: "bottom"` moves the caption. One `bang` per video, small captions, never over a head.
- **Sound:** brushed jazz drums and bass.
- **Avoid:** known heroes, smiling objects, starbursts, more colors than the tone has.
