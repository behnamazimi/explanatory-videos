# clean

Studio motion graphics, like a product film: solid, softly lit forms, fine labels, one slow camera.

- **Speak:** a composed presenter. Plain words, one idea per sentence.
- **Scenes:** `html` drawings with `full`. `stat`, `flow`, `bars` and recordings also fit. `"room"` on a beat: `white sky warm dusk`.
- **Draw:** `viewBox="0 0 1920 1080"`, in `<g data-depth="1">` layers (0 far to 3 near) that slide against each other. Write the layers from far to near; later ones cover earlier ones. Materials are ready to use:
  - `fill="url(#ball-blue)"` for spheres, `url(#bar-blue)` for blocks: `blue sky red amber green violet white ink`. Also `#ball-sun` with `#halo` behind it, `#glass`, `#spectrum`.
  - `filter="url(#lift)"` for a shadow, `#far` and `#near` to throw things out of focus, `#glow`.
- **Labels:** real facts and units next to the thing: `<path class="hair" d="M.. L.."/>` from a dot to `<text class="label">Red, 650 nm</text><text class="note">passes through</text>`. Two or three per scene. Scales with ticks look expert.
- **Move:** `class="in" data-cue="word"` on a layer, with `data-grow="0.9"` to pull it out (`data-from`: `left right top bottom center`).
- **Craft:** one hero object, 30 to 100 small parts around it, blurred ones in front and behind. Cross-sections, prisms, fields of particles, waves computed with a script. Real proportions.
- **Keep free:** the bottom 150, for subtitles.
- **Sound:** soft pads and plucks, air.
- **Avoid:** faces, stick legs, flat icons on empty backgrounds, card after card.
