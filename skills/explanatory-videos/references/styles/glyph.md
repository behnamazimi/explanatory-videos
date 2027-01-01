# glyph

Every picture is typed: thousands of small characters, shaded like a print, on pale paper or in the night. At a cut they all fly off and land as the next picture, while one solid orange disc stays and moves along.

- **Speak:** quiet and curious, as if watching it happen. Lines that lean into the next with "so", "but" or "till", because one picture becomes the other.
- **Scenes:** `html` drawings with `full`. Draw plain SVG shapes; the style types them. Dark fills become dense characters, light ones sparse, so **shade everything with gradients from near white to near black**, lit from the disc. Greys turn into blue ink. Use a real color only where the subject has one: red light, a coat. A later shape hides what is behind it, also when it is white.
- **Big and simple:** one subject, its ground, something far behind. A shape under 60 pixels doesn't read. `stroke` up to 9 wide is an outline of slashes and dashes; `data-size="8"` on a group types small things finer (13 by itself, up to 22 for what is near).
- **The disc:** one `<circle class="orb" r="74">` per scene, the sun or whatever the story follows: a ball, a pill, a coin. Keep it in every scene, in another place. `fill` gives it another color.
- **Movement** is what makes it live, so have some in each scene:
  - `<path class="stream" stroke="#d9351c" stroke-width="40" fill="none">`: characters run along the path, from its start, as wide as the stroke. Light, wind, water, traffic, money. `data-speed="130"` is pixels a second.
  - `data-move="wave"` for water and hills, `sway` for what grows, `drift` for clouds and birds.
  - `class="rows"` on a shape lays its characters in lines that follow its top edge: fields, sea, ground.
- **Colors mingle** by themselves: shades wander from character to character, and blend in flight. Help them with soft edges: a light on water is a shape filled with a gradient whose `stop-opacity` runs out, so its characters thin out between the ink ones. `data-to="#62b4ea"` on a stream changes its color along the way.
- **Characters:** `data-chars="/|i"` picks them for a group: `/|\\i` grass, `~-=` water, `/*+x%o` leaves. Otherwise shading picks.
- **Words:** `<text class="head" x="118" y="180">`, 2 lines of up to 20 letters, 96 apart (vertical: `x="80" y="240"`). Labels 38 high. Characters make room around them.
- **Cues:** `data-cue` on a group or stream lets it fly in. Have most of the picture there from the start, and let one part come with the voice.
- **Night:** `"ground": "night"` on a beat, or on all of them; each beat is day without it. The disc becomes a moon. Dense is bright there, so darken the side that faces the light. Turning from day to night once is a strong moment.
- **Sound:** at each change a soft rustle while the characters fly and a few dry clicks as they land, like metal type being set down, over felt piano and a little wind. Add nothing else to the characters: more or ringing sounds soon turn into running water.
- **Avoid:** flat single-tone fills, faces, icons, cards, more than 6 words of label, a scene with nothing moving.
