# retro

A 1960s science documentary: screen-printed geometric shapes, sprayed shading, circle cuts, a 4:3 print running through a projector.

- **Speak:** a measured narrator, sure of the facts, a little grand. "Red travels in long waves, and passes through the air undisturbed."
- **Scenes:** `html` with `full` and `viewBox="0 0 1440 1080"`, in `<g data-depth="1">` layers (0 far to 3 near). Write the layers from far to near; later ones cover earlier ones. `class="in" data-cue="word"` slides one in, `data-grow="1"` pulls it out (`data-from`: `left right top bottom center`), `data-spin="2"` turns it slowly around its lower middle.
- **Draw:** mid-century modern. Circles, wedges, arcs, triangles, thin orbits, repeated with precision; compute them with a script. No outlines. Colors: teal `#1f5f66`, deep teal `#12343b`, sky `#7fabaa`, mustard `#d99a2b`, brick `#b9482f`, cream `#efe2c4`, ink `#1b1a1a`.
- **Shade everything:** repeat a shape on top with `fill="url(#shade-ball)" filter="url(#spray)"`, or `#shade-down up left right`, and `#light-...` for a highlight. The filter turns it into fine airbrush dots.
- People small and stylized, seen from behind, in coats and hats. Titles in capitals, up to 5 words, 60 to 120.
- **Sound:** vibraphone, upright bass, brushes, projector.
- **Avoid:** faces on things, cute characters, script lettering, modern objects.
