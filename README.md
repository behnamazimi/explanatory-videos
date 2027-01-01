# Explanatory Videos Skill

This free skill shows your coding agent how to make explainer videos. You say what you want explained. The agent writes the script and makes a narrated video with music and subtitles.

[![One frame from each of the 12 styles. Opens the website with all 12 videos.](website/public/media/styles.jpg)](https://explanatory-videos.pages.dev)

There are 12 styles: clean, bold, cinema, whiteboard, papercut, comic, retro, pixel, blueprint, math, terminal and chat. Each has its own scenes, narrator, music and sound effects.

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

For example: "Make a video about how vaccines work."

The agent can also record a web app. Give it the web address and say what to show.

### 3. Check the script, if you like

The agent asks about style, length, size and voice, and if you want to check the script and hear the voice first. If you do, ask for any changes before it draws the video. Otherwise it goes straight on.

## Good to know

- **Cost.** The skill is free. Making a video counts toward your agent's normal usage. Murf and ElevenLabs voices also use your credits with those services.
- **Voice.** Kokoro is free and runs on your computer. Murf and ElevenLabs need your own API key.
- **Keys.** Ask the agent to open `~/.explanatory-videos/.env`. Paste your key there as `MURF_API_KEY=...` or `ELEVENLABS_API_KEY=...`. Never paste a key in the chat.
- **Downloads.** The first video needs a browser and ffmpeg. Kokoro adds about 600 MB. The agent asks before it downloads anything.
- **Files.** You get an MP4 in landscape, vertical or square, and a separate subtitle file. The agent saves both in the folder you are in, or in Downloads.

## Change the skill

The skill is in `skills/explanatory-videos/`. People install only that folder. The website is in `website/`, and the tests for both are in `tests/`. Read `AGENTS.md` before you change anything.

## License

[MIT](LICENSE). The fonts and icons have their own open licenses, listed in [LICENSES.md](skills/explanatory-videos/assets/LICENSES.md).
