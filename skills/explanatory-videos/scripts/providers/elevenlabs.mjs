const API = 'https://api.elevenlabs.io';
const headers = () => ({ 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' });

async function ok(r) {
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r;
}

export async function synth(text, { id, speed = 1, model = 'eleven_multilingual_v2', stability = 0.4, before, after }) {
  const r = await ok(
    await fetch(`${API}/v1/text-to-speech/${encodeURIComponent(id)}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        text,
        model_id: model,
        // A lower stability lets the voice move more; the lines around this one keep the delivery connected.
        voice_settings: { speed: Math.max(0.7, Math.min(1.2, speed)), stability },
        ...(before && { previous_text: before }),
        ...(after && { next_text: after }),
      }),
    }),
  );
  const j = await r.json();
  return { audio: Buffer.from(j.audio_base64, 'base64'), words: group(j.alignment) };
}

// Character timings -> word timings.
export function group(a) {
  if (!a) return null;
  const words = [];
  let cur = null;
  a.characters.forEach((c, i) => {
    if (/\s/.test(c)) {
      cur = null;
      return;
    }
    if (!cur) words.push((cur = { word: '', start: a.character_start_times_seconds[i], end: 0 }));
    cur.word += c;
    cur.end = a.character_end_times_seconds[i];
  });
  return words;
}

export async function voices(search = '') {
  const r = await ok(
    await fetch(`${API}/v2/voices?page_size=100&search=${encodeURIComponent(search)}`, { headers: headers() }),
  );
  return (await r.json()).voices.map((v) => ({
    id: v.voice_id,
    about: [v.name, ...Object.values(v.labels || {})].join(' '),
  }));
}

// Voice ids differ per account, so use the first voice this account has.
export async function defaultVoice() {
  const [v] = await voices();
  if (!v) throw new Error('This ElevenLabs account has no voices. Add one from its Voice Library first.');
  return v;
}
