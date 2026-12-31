# chat

A conversation in a real messaging app, read out by the people in it. They type, answer, send pictures and react, and the thread scrolls.

- **Speak:** as adults text. One asks what the viewer wonders, the other answers in a line or two. Let the first one doubt, dig deeper and get it at the end. No narrator.
- **Scenes:** `"who"` on every beat; the message is what is said. `me` is on the right and types in the field. Two people work best; the other one's name is the title of the thread, so use a real one with a voice in `cast`.

  `{"who": "me", "say": "Odd question. Why is the sky blue?", "time": "18:42"}`, `{"who": "nora", "say": "Because of how air handles light.", "html": "art/diagram.svg", "caption": "Sunlight, split by a prism"}`
  - `html` or `image` sends a picture after the message, about 800 by 400, with its own background: a photo, a real chart, or a shaded diagram with labels. `caption` goes under it.
  - `"react": "👍"` puts a reaction on a message.
  - `"time"` on the first beat sets the clock.
- **Voices:** `me`, `dad`, `mom`, `friend` and `expert` have one each. For others, add `"cast": {"nora": "bf_emma"}` to the spec.
- **Sound:** keys, send and receive sounds, a light beat.
- **Avoid:** messages over 18 words, one side doing all the talking, cartoon faces, stickers.
