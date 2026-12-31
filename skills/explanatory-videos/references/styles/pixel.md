# pixel

High-detail pixel art with mood: a small traveller in wide landscapes, dithered skies, drifting mist. Like the opening of an adventure game for adults.

- **Speak:** a quiet, wondering storyteller. Up to 16 words a beat. "Red travels far. Nothing stops it."
- **Scenes:** `place` and `actors`; no drawing needed:

  `{"say": "Red travels far.", "place": "dawn", "sun": [70, 40], "actors": [{"sprite": "molecule", "x": 60, "y": 30, "size": 3}, {"do": "beam", "color": "#d8434a", "x": 0, "y": 40, "toX": 104, "toY": 30, "wave": 60, "cue": "Red"}]}`
  - `place`: `dawn day night` (mountains, firs), `city`, `space`, `cave`. `sun`: its spot in percent. `"walk": false` stops the traveller, who then looks up; `heroX` (0 to 1) moves them, `"hero": false` removes them.
  - `do`: floats by default; `stand` on the ground; `beam` of light to `toX`, `toY` (`wave` is its wavelength in pixels, 0 is straight, `size` its width); `scatter` throws `count` rays in every direction; `sky` turns the place into another `place`, spreading from the sun.
  - `sprite`: `molecule ball crystal star heart chest robot server house flag key book lamp rocket`, or your own rows of letters like `"..rr..|.rwwr.|..rr.."` (k black, w white, y yellow, o orange, r red, p pink, g G greens, b B blues, c light blue, s skin, n N browns, l d greys, v violet, `.` empty). They are smoothed, shaded and outlined for you, so 8 to 14 letters wide is enough. `color` colors molecules, balls and light.
  - `x`, `y` in percent, `size` 2 to 6.
- One or two things per scene. Let the landscape breathe, and change place or hour with the story.
- **Sound:** soft chip synths, wind.
- **Avoid:** scores, levels, bouncing objects, characters from existing games, long sentences.
