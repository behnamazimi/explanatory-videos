const API = 'https://api.murf.ai/v1/speech';
const headers = () => ({ 'api-key': process.env.MURF_API_KEY, 'content-type': 'application/json' });

async function ok(r) {
  if (!r.ok) throw new Error(`Murf ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r;
}

export async function synth(text, { id = 'en-US-natalie', speed = 1, tone, lang }) {
  const r = await ok(
    await fetch(`${API}/generate`, {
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
        ...(tone && { style: tone }),
        ...(lang && { locale: lang }),
      }),
    }),
  );
  const j = await r.json();
  const audio = j.encodedAudio
    ? Buffer.from(j.encodedAudio, 'base64')
    : Buffer.from(await (await ok(await fetch(j.audioFile))).arrayBuffer());
  const words = j.wordDurations?.map((w) => ({ word: w.word, start: w.startMs / 1000, end: w.endMs / 1000 }));
  return { audio, words };
}

export async function voices() {
  const list = await (await ok(await fetch(`${API}/voices`, { headers: headers() }))).json();
  return list.map((v) => ({
    id: v.voiceId,
    about: [v.displayName, v.gender, v.accent, v.availableStyles?.length && `tones: ${v.availableStyles.join(', ')}`]
      .filter(Boolean)
      .join(' '),
  }));
}
