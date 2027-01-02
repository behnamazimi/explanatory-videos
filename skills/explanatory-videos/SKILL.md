---
name: explanatory-videos
description: Turns one idea into a finished explanatory video with narration, music, sound effects and subtitles, in 15 kinds of video (whiteboard, step-by-step code walkthrough, hand-drawn sketch, motion graphics, film trailer, graphic novel, layered paper, blueprint, documentary, chat, moving type, pictures made of typed characters and more). Also records real products in use. Use for an explainer, animated video, demo, walkthrough, screen recording, tutorial, bug or feature video, social clip, or to add narration or subtitles to an existing recording.
compatibility: Any agent that can run shell commands. Works on macOS, Windows and Linux with internet access. Asks before downloading what it needs.
license: MIT
metadata:
  version: "0.4.1"
---

# Explanatory Videos

The user brings one idea. You find the facts, ask a few questions, write the narration and deliver the video. You write one JSON file; `nv` does the voice, music, sound, drawing and rendering, so don't write your own code for those or read the scripts.

## Steps

1. **Start** with `nv new`. It prints a temporary folder to work in, so the user doesn't need one, which voice services have a key, and what to download on first use. If your file tools can't read or write there, use a new folder inside the user's own instead, add `.` after the `nv build` command so the video lands beside it, and delete that folder at the end.
2. **Ask first.** Ask only what the user hasn't told you, each with a suggested answer, so "yes" is enough. With a question tool, ask in two batches: first style, where, length and narrator, then the rest, which depends on those answers. Use one batch if everything left fits, and more only if the tool's limit needs it. Never merge two questions or drop one. Without such a tool, send one short message.
   - **Style:** the 3 that suit this idea best, one line each on how it would look and sound.
   - **Where it will be shown:** YouTube or a website (`landscape`), phone (`vertical`), feed (`square`).
   - **Length:** 15, 30 or 60 seconds.
   - **Narrator:** the style's own kind of voice, another tone or language, or none. Name the service you would use from the list you got. If neither Murf nor ElevenLabs has a key, say so and let them choose: add a key (`nv key murf` opens a file for them to paste it in) or the free voice. Never switch service without telling them.
   - **Subtitles in the picture:** bottom, top or off. Suggest what the style does by itself (see "Voice, music and sound"). Viewers can't turn these off; the separate `.srt` file comes either way.
   - **Checking first:** do they want to read the script and hear the voice before you draw, or leave it to you? Suggest leaving it to you.
   - **Download**, only if `nv new` lists one: what and how big. After their yes, run `nv setup`, or `nv setup kokoro` for the free voice.

   If they said to just make it, or can't answer, choose yourself and say what you chose.
3. **Get the facts right.** Look up what you aren't sure of. Don't invent numbers.
4. **Read the style's guide**, `references/styles/<name>.md`, and only that one. A style is a different kind of video, not a color theme: it has its own scenes, way of speaking, narrator, sounds and music.
5. **Write the narration.** Read `references/script.md` first: what makes a script worth watching, and an order for each kind of topic. Use that style's way of speaking, about 2.3 words a second. Write it to be spoken: contractions, long and short sentences mixed, commas where a person would breathe. Flat sentences sound robotic in any voice.
6. **Record it:** save the lines as `video.json` in the temporary folder and run `nv voice <folder>/video.json`. It gives the real timing and a sound file, and the build won't voice those lines again. If they asked to check first, give them that file and every line with a few words on what is on screen, and change it until they agree. Otherwise go on. Skip this without narration.
7. **Add the pictures** to `video.json`, with your drawings beside it. If the video shows a product, site or work that exists, use a recording, clip or image of it, in any style, and draw only what surrounds it. Write them all in one go, and run the draft in the same command. Draw what returns in several scenes once, and reuse it (`"parts"`, in `references/custom-scenes.md`). Plan only sounds that exist (see below). If they want to keep the working files, use a folder of theirs instead.
8. **Draft:** `nv draft <folder>/video.json`. It is free and gives a sheet with an early and a late frame of every beat, and a list of problems. Look, fix everything you see in one go, and draft again. Check a beat that moves with `nv strip <folder>/video.json <beat>`. If you can't view images, rely on the list and ask the user to look.
9. **Build:** `nv build <folder>/video.json` saves the `.mp4` and `.srt` in the folder you run it from, or in Downloads if that is no real place to work. Run it from the user's folder, not the temporary one; to save elsewhere, add that folder at the end. It finishes even if small things could be better, and lists them; build again only for what the viewer would notice. A new build renders only the scenes that changed.
10. **Hand it over:** give the paths of the video and, if there is narration, its `.srt`, with one line on the style and voice, and offer a change of style, length, narrator or subtitles. If the subtitles are in the picture, say that uploading the `.srt` too can show the words twice.

`nv` means `sh <skill>/scripts/nv`, or `<skill>\scripts\nv.cmd` on Windows without a Unix shell; `<skill>` is the folder this file is in. `setup` and `build` can take minutes, so run them in the background if your commands have a time limit. If one is cut off, run it again: it goes on from there.

**If your commands run in a sandbox**, run every `nv` command outside it, and ask for that permission once, at the start. `nv` needs the internet, a browser and `~/.explanatory-videos`, which sandboxes block.

**Don't assume the user has developer tools**, or knows what they are. When something is missing or fails, the message says what to do; `references/setup.md` has the rest. Ask in plain words before you install anything.

## Styles

|              | The video is                                     | Good for                      |
| ------------ | ------------------------------------------------ | ----------------------------- |
| `clean`      | studio motion graphics with depth and soft light | products, business, any topic |
| `bold`       | modernist posters set in type, on the voice      | opinions, hooks, social clips |
| `cinema`     | a film trailer with real-looking shots           | big ideas, space, nature      |
| `whiteboard` | an expert working it out on a real board         | teaching, processes           |
| `sketch`     | hand-drawn boxes in the dark that keep changing  | comparisons, shares, ideas    |
| `papercut`   | layered paper sets under a studio lamp           | stories, nature, wellbeing    |
| `comic`      | an inked graphic novel, panel by panel           | conflicts, drama, history     |
| `retro`      | a 1960s science documentary on film              | history, science, dry humor   |
| `pixel`      | atmospheric pixel art, like an indie game        | journeys, systems, progress   |
| `blueprint`  | engineering drawings that draft themselves       | how things are built, specs   |
| `math`       | equations, graphs and 3D surfaces                | numbers, science, algorithms  |
| `terminal`   | a modern command line at work                    | code, tools, debugging        |
| `walkthrough` | one example changing step by step, on flat color | how code or a process works |
| `glyph`      | scenes made of typed characters that fly into the next | nature, journeys, flows, light |
| `chat`       | a conversation in a real messaging app           | questions, doubts, everyday   |

For another look, read `references/new-style.md`.

## video.json

```json
{
  "title": "Why bread rises",
  "style": "whiteboard",
  "voice": "murf",
  "size": "landscape",
  "beats": [
    { "say": "Why does bread rise?", "html": "art/1.svg", "full": true },
    { "say": "Yeast eats the sugar, and breathes out gas.", "html": "art/2.svg", "full": true, "hold": 0.5 }
  ]
}
```

A beat is one spoken line and what is on screen meanwhile. A beat with only `say` keeps the last scene, unless the style draws it by itself. `hold` adds seconds at the end.

**The style's own scenes**, described in its guide, carry the video. These general ones work in every style, for the odd number, list or recording:

| Show      | Fields                                                                           |
| --------- | -------------------------------------------------------------------------------- |
| `title`   | `title`, `sub`, `icon`                                                           |
| `list`    | `title`, `items`, `numbered`                                                     |
| `flow`    | `title`, `items` (2 to 5)                                                        |
| `compare` | `left` and `right`: `{title, items}`; `neutral: true` when neither side is worse |
| `stat`    | `value`, `label`, `sub`                                                          |
| `bars`    | `title`, `items`: `{text, value, label, dim}`                                    |
| `code`    | `title`, `code`, `marks` (line numbers)                                          |
| `image`   | `image` (path), `sub`                                                            |
| `do`      | steps in a real browser. Read `references/recording.md`                          |
| `clip`    | an existing video file, with `from` and `to` in seconds                          |
| `html`    | your own drawing                                                                 |

Name one with `"layout"` if its fields don't make it clear. Items are strings or `{icon, text, note, cue}`; icons are Lucide names.

**Drawing.** `"html"` is SVG or HTML, inline or a file. With `"full": true` it fills the frame, so use `viewBox="0 0 1920 1080"` (vertical `1080 1920`, square `1080 1080`). Put `class="in" data-cue="sugar"` on a group and it enters the style's way when the voice says "sugar". For lines that draw themselves, sounds, code-driven motion, 3D and charts, read `references/custom-scenes.md`.

## Make it good

- **Show the thing itself.** Draw yeast, bubbles and dough, not cards with those words. Most beats should be the style's own scene or a drawing.
- **Make it look professional.** The style brings the light, materials and sets; your drawing brings the detail. Give each full drawing something near, the subject, and something behind it. Build shapes from several tones lit from one side, not one flat fill. Compute repeated or curved parts with a short script. Label with real names and numbers. No faces on things, no stick figures, no clip art, no half-empty frames: they make it look like it is for children. If it is for children, say so in the words and keep the craft.
- **Something happens every 2 seconds**, on the word that names it.
- **Say less.** One idea per beat.
- **On-screen text is a few words**, never the script.
- **Never fake a product.** Record the real one. If a login or CAPTCHA blocks you, don't work around it: read `references/recording.md`, or stop and tell the user.

## Voice, music and sound

All three are on and match the style. To change them:

- `"voice"`: `"murf"`, `"elevenlabs"` or `"kokoro"` (free, local), as the user chose; a video with narration doesn't build without it. Keys (`MURF_API_KEY`, `ELEVENLABS_API_KEY`) go in `~/.explanatory-videos/.env`, or in a `.env` in the user's folder; never ask for them in chat. Every style brings its own narrator for Murf and the free voice; for ElevenLabs the build report says who fits. To cast another, find one with `nv voices murf british`, then set `{"provider": "murf", "id": "...", "speed": 1.05}`. Murf voices have tones, such as Sad or Conversational, listed with each voice: set `"tone"` there for all lines, or on a beat where the feeling changes. Once or twice a video is enough. Several speakers: `"who": "dad"` on a beat and `"cast": {"dad": "voice-id"}`. Other services: `references/voice-adapter.md`.
- `"music"`: `false`, or a path to a file the user may use.
- `"sfx"`: `false`, or on a beat `[["ding", "gas"]]` to play one on a word. `hit` is the style's sound for the key moment; the end of the video gets it if nothing else did. Kit: `click key pop tick glass whoosh air success error ding thud slam boom riser shimmer pow zip marker pencil paper page scatter settle tap stamp type beep plot reel gong coin jump win blip bump send receive snap scribble wipe boot lever fire wind rain waves heartbeat`, or a file. `"snap#2"` is the second time the voice says "snap", here and in any cue.
- `"subtitles"`: `top`, `bottom` or `off`, as the user chose. By themselves `clean`, `cinema`, `math`, `papercut`, `sketch` and `whiteboard` put them at the bottom, and the others leave them off. `blueprint`, `glyph`, `retro`, `terminal` and `walkthrough` have room at the bottom, not at the top. `bold`, `chat`, `comic` and `pixel` already show words where subtitles would go: suggest off and say why. If the user still wants them, look for overlaps in the draft; the problem list doesn't catch them. The `.srt` is written either way.
- No narration: leave out `say`, give each beat a `"time"` in seconds, and use seconds as cues: `"cue": "1.5"`.

For trimming, joining, GIFs or smaller files, read `references/ffmpeg.md`.
