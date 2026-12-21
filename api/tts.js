// Chinese voices for Vercel (GET /api/tts?src=hsk5-1&who=f&text=…, answers with an mp3). voice.js calls it; when it cannot
// answer, the page reads with the device's own voice.
// Keys are read only from the environment (Vercel → Project Settings → Environment Variables):
//   BYTEPLUS_API_KEY (Seed Speech TTS 3.0) · AZURE_SPEECH_KEY, AZURE_SPEECH_REGION (e.g. koreacentral) · ELEVENLABS_API_KEY
// The services are tried in the order byteplus → azure → elevenlabs, skipping those without a key. TTS_FIRST moves one to the front.
// Optional: BYTEPLUS_VOICE_F, BYTEPLUS_VOICE_M (a teacher's voice set in the admin screen wins over these), BYTEPLUS_MODEL,
//   BYTEPLUS_BASE_URL, AZURE_VOICE_F, AZURE_VOICE_M, ELEVENLABS_VOICE_F, ELEVENLABS_VOICE_M (voice ids), ELEVENLABS_MODEL
// It only reads lines that are on this site, so nobody can use the keys to voice something else.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { env, BYTEPLUS, byteplusVoice, cloned } = require('./_voice');
const squeeze = s => s.replace(/\s/g, '');
const MAX = 1200;

// src → everything that may be read aloud from it (vercel.json bundles these files with this function)
const texts = new Map();
function allowed(src) {
  if (texts.has(src)) return texts.get(src);
  const root = process.cwd(), csv = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/""/g, '"');
  let all;
  if (src === 'vocab') all = fs.readdirSync(path.join(root, 'vocab')).filter(f => f.endsWith('.csv')).map(f => csv('vocab/' + f)).join('\n');
  else if (src === 'leveltest') all = csv('leveltest/questions.csv');
  else {
    const out = [], walk = x => { if (typeof x === 'string') out.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
    walk(JSON.parse(fs.readFileSync(path.join(root, 'mock', src + '.json'), 'utf8')));
    all = out.join('\n');
  }
  all = all.split('\n').map(squeeze).join('\n');
  texts.set(src, all);
  return all;
}
const said = /^(第\d{1,3}(到\d{1,3})?题|你好！我们现在开始。)$/; // what the test itself announces
const speed = src => src === 'vocab' ? .85 : src === 'leveltest' ? .9 : /^hsk[12]/.test(src) ? .8 : /^hsk3/.test(src) ? .88 : /^hsk4/.test(src) ? .94 : 1;
const fail = async (name, r) => { throw new Error(`${name} ${r.status} ${(await r.text()).slice(0, 200)}`); };

// Each maker returns the mp3 as a Buffer, or throws.
const makers = {
  byteplus: {
    on: () => env('BYTEPLUS_API_KEY'),
    voice: who => byteplusVoice(who),
    async make(text, who, rate, signal) {
      const voice = byteplusVoice(who);
      const r = await fetch(`${BYTEPLUS()}/api/v3/text-to-speech/${encodeURIComponent(voice)}/streaming`, {
        method: 'POST', signal,
        headers: { 'X-Api-Key': env('BYTEPLUS_API_KEY'), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
        body: JSON.stringify({
          text, model_id: env('BYTEPLUS_MODEL', 'dola-seed-tts-3.0'), language_code: 'zh',
          output_format: { format: 'mp3', sample_rate: 24000, bit_rate: 64000 },
          voice_settings: { speed: rate, ...(cloned(voice) ? { similarity_boost: true } : {}) },
        }),
      });
      if (!r.ok) await fail('byteplus', r);
      // The answer is one JSON event per line: ready, audio (base64 pieces in order), final; error when it fails.
      const parts = [];
      for (const line of (await r.text()).split('\n')) {
        if (!line.trim()) continue;
        const e = JSON.parse(line);
        if (e.event === 'audio' && e.audio) parts.push(Buffer.from(e.audio, 'base64'));
        else if (e.event === 'error') throw new Error('byteplus ' + JSON.stringify(e.error).slice(0, 200));
      }
      return Buffer.concat(parts);
    },
  },
  azure: {
    on: () => env('AZURE_SPEECH_KEY') && /^[a-z0-9]+$/.test(env('AZURE_SPEECH_REGION')),
    voice: who => who === 'm' ? env('AZURE_VOICE_M', 'zh-CN-YunxiNeural') : env('AZURE_VOICE_F', 'zh-CN-XiaoxiaoNeural'),
    async make(text, who, rate, signal) {
      const safe = text.replace(/[<>&"']/g, c => `&#${c.charCodeAt(0)};`);
      const r = await fetch(`https://${env('AZURE_SPEECH_REGION')}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST', signal,
        headers: { 'Ocp-Apim-Subscription-Key': env('AZURE_SPEECH_KEY'), 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'tts' },
        body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-CN"><voice name="${this.voice(who)}"><prosody rate="${Math.round((rate - 1) * 100)}%">${safe}</prosody></voice></speak>`,
      });
      if (!r.ok) await fail('azure', r);
      return Buffer.from(await r.arrayBuffer());
    },
  },
  elevenlabs: {
    on: () => env('ELEVENLABS_API_KEY'),
    voice: who => who === 'm' ? env('ELEVENLABS_VOICE_M', 'JBFqnCBsd6RMkjVDRZzb') : env('ELEVENLABS_VOICE_F', 'EXAVITQu4vr4xnSDxMaL'),
    async make(text, who, rate, signal) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(this.voice(who))}?output_format=mp3_44100_64`, {
        method: 'POST', signal,
        headers: { 'xi-api-key': env('ELEVENLABS_API_KEY'), 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: env('ELEVENLABS_MODEL', 'eleven_multilingual_v2'), voice_settings: { stability: .5, similarity_boost: .75, speed: rate } }),
      });
      if (!r.ok) await fail('elevenlabs', r);
      return Buffer.from(await r.arrayBuffer());
    },
  },
};
const order = () => { const all = Object.keys(makers), f = env('TTS_FIRST'); return all.includes(f) ? [f, ...all.filter(m => m !== f)] : all; };

module.exports = async function handler(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
  if (req.method !== 'GET') return send(405, { error: 'GET only' });
  const q = new URL(req.url, 'http://x').searchParams;
  let use = order().filter(m => makers[m].on());
  // v changes whenever the voices change, so browsers do not keep playing the old voice from their cache.
  const voices = Object.fromEntries(use.map(m => [m, { f: makers[m].voice('f'), m: makers[m].voice('m') }]));
  if (q.has('check')) return send(200, { on: use.length > 0, use, voices, v: crypto.createHash('sha1').update(JSON.stringify(voices)).digest('hex').slice(0, 8) });
  if (!use.length) return send(503, { error: 'No voice key is set.' });
  const src = q.get('src') || '', who = q.get('who') === 'm' ? 'm' : 'f', text = squeeze(q.get('text') || ''), by = q.get('by');
  if (by) use = use.filter(m => m === by); // to compare the services by ear
  if (!/^(vocab|leveltest|hsk[\w-]{1,20})$/.test(src) || !text || text.length > MAX) return send(400, { error: 'Bad request' });
  try {
    if (!said.test(text) && !allowed(src).includes(text.replace(/^问：/, ''))) return send(403, { error: 'This line is not on the site.' });
  } catch { return send(404, { error: 'No such file' }); }
  for (const m of use) {
    try {
      const mp3 = await makers[m].make(text, who, speed(src), AbortSignal.timeout(25000));
      if (!mp3.length) continue;
      res.statusCode = 200;
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('X-Voice', m);
      // The browser keeps it for a month; Vercel keeps it for everyone until the next deployment, so a line is not paid for at every play.
      res.setHeader('Cache-Control', 'public, max-age=2592000, s-maxage=31536000');
      return res.end(mp3);
    } catch (error) { console.error('tts', m, error.message); }
  }
  send(502, { error: 'The voice service did not answer.' });
};
