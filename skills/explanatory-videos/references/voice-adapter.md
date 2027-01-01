# Adding a voice service

1. Look up the service's current text-to-speech API. Prefer an endpoint that returns word or character timings.
2. Write an adapter next to `video.json`, for example `my-voice.mjs`:

```js
export async function synth(text, { id, speed = 1 }) {
  const r = await fetch('https://api.example.com/tts', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.EXAMPLE_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ text, voice: id, speed }),
  });
  if (!r.ok) throw new Error(`Example ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return { audio: Buffer.from(await r.arrayBuffer()), words: null };
}
```

3. Set `"voice": {"provider": "./my-voice.mjs", "id": "voice-id"}`.

- `audio` is a Buffer in any format ffmpeg reads.
- `words` is `[{word, start, end}]` in seconds, or `null` to estimate from word length. Estimates are close for short lines. If the subtitles drift, get real timings by transcribing the audio, for example with Whisper.
- Any extra field in `voice` is passed to `synth`. `before` and `after` hold the same speaker's lines around this one, for services that use them to keep the delivery connected.
- Optional: `export async function voices(filter)` returning `[{id, about}]`, for the `voices` command.
- The key goes in `.env`. Ask the user to add it themselves.

Test with a one-beat file before voicing the whole script.
