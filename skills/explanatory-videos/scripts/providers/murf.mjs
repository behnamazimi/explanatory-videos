const API = 'https://api.murf.ai/v1/speech';
const headers = () => ({ 'api-key': process.env.MURF_API_KEY, 'content-type': 'application/json' });

async function ok(r) {
  if (!r.ok) throw new Error(`Murf ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r;
}

// `variation` (0 to 5) is how freely the voice moves in pitch, pace and pauses. Murf's own default is 1.
export async function synth(text, voice) {
  const { id = 'en-US-natalie', speed = 1, tone, lang, pitch, variation = 3 } = voice;
  const send = (style) =>
    fetch(`${API}/generate`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        text,
        voiceId: id,
        format: 'WAV',
        sampleRate: 48000,
        channelType: 'MONO',
        rate: Math.max(-50, Math.min(50, Math.round((speed - 1) * 100))),
        wordTimestamps: true,
        ...(!lang || /^en/i.test(lang) ? { wordDurationsAsOriginalText: true } : {}),
        variation,
        ...(pitch && { pitch }),
        ...(style && { style }),
        ...(lang && { locale: lang }),
      }),
    });
  let r = await send(tone);
  // Not every voice has every tone. Its usual one is better than no video.
  if (r.status === 400 && tone) {
    const plain = await send();
    if (plain.ok) console.log(`${id} can't speak in the tone "${tone}", so it used its usual one.`);
    r = plain.ok ? plain : r;
  }
  if (r.status === 400 && /voice_?id/i.test(await r.clone().text()))
    throw new Error(
      `Murf has no voice "${id}" for this key. Pick one with nv voices murf, and set its "id" in "voice".`,
    );
  await ok(r);
  const j = await r.json();
  const audio = j.encodedAudio
    ? Buffer.from(j.encodedAudio, 'base64')
    : Buffer.from(await (await ok(await fetch(j.audioFile))).arrayBuffer());
  const words = j.wordDurations?.map((w) => ({ word: w.word, start: w.startMs / 1000, end: w.endMs / 1000 }));
  return { audio, words };
}

const tones = (v) => (v.supportedLocales?.[v.locale]?.availableStyles || v.availableStyles || []).join(', ');

export async function voices() {
  const list = await (await ok(await fetch(`${API}/voices?model=gen3`, { headers: headers() }))).json();
  return list.map((v) => ({
    id: v.voiceId,
    about: [v.displayName, v.gender, v.accent || v.locale, v.description, tones(v) && `tones: ${tones(v)}`]
      .filter(Boolean)
      .join(' '),
  }));
}
