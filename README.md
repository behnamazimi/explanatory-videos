# Explanatory Videos Skill

This free skill shows your coding agent how to make explainer videos. You say what you want explained. The agent writes the script and makes a narrated video with music and subtitles.

[![One frame from each of the 15 styles. Opens the website with all the videos.](website/public/media/styles.jpg)](https://explanatory-videos.pages.dev)

There are 15 styles: clean, bold, cinema, whiteboard, sketch, papercut, comic, retro, pixel, blueprint, math, terminal, walkthrough, glyph and chat. Each has its own scenes, narrator, music and sound effects.

## How to use it

### 1. Install the skill

You do this once. It works with Claude Code, Codex, Cursor, Gemini CLI and other agents that can run commands.

```
npx skills add behnamazimi/explanatory-videos -g
```

Leave out `-g` to add it to one project only. To update it later, run `npx skills update explanatory-videos`.

The command needs Node.js 22.20 or later. If you don't have it, ask your agent:

> Download https://github.com/behnamazimi/explanatory-videos and copy its skills/explanatory-videos folder into your skills folder.

### 2. Ask for a video

For example: "Make a video about how vaccines work." The agent asks a few questions first, such as style, length and voice.

It can also record a web app. Give it the web address and say what to show.

## Good to know

- **Cost.** The skill is free. Making a video counts toward your agent's normal usage. Murf and ElevenLabs voices also use your credits with those services.
- **Voice.** Kokoro is free and runs on your computer. Murf and ElevenLabs need your own API key, and the agent asks you to set it when it's needed.
- **Downloads.** The first video needs a browser and ffmpeg. Kokoro adds about 600 MB. The agent asks before it downloads anything.
- **Files.** You get an MP4 in landscape, vertical or square, and a separate subtitle file. The agent saves both in the folder you are in, or in Downloads.

## License

[MIT](LICENSE). The fonts and icons have their own open licenses, listed in [LICENSES.md](skills/explanatory-videos/assets/LICENSES.md).
