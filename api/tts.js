// Chinese voices for Vercel (GET /api/tts?src=hsk5-1&who=f&text=…, answers with an mp3). voice.js calls it; when it cannot
// answer, the page reads with the device's own voice.
// Keys are read only from the environment (Vercel → Project Settings → Environment Variables):
//   AZURE_SPEECH_KEY, AZURE_SPEECH_REGION (e.g. koreacentral) · ELEVENLABS_API_KEY
// Optional: TTS_FIRST (azure or elevenlabs, azure if empty; the other one is the backup),
//   AZURE_VOICE_F, AZURE_VOICE_M, ELEVENLABS_VOICE_F, ELEVENLABS_VOICE_M (voice ids), ELEVENLABS_MODEL
// It only reads lines that are on this site, so nobody can use the keys to voice something else.
const fs = require('fs'), path = require('path');
const env = (k, d = '') => (process.env[k] || d).trim();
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

const makers = {
  azure: {
    on: () => env('AZURE_SPEECH_KEY') && /^[a-z0-9]+$/.test(env('AZURE_SPEECH_REGION')),
    make(text, who, rate, signal) {
      const voice = who === 'm' ? env('AZURE_VOICE_M', 'zh-CN-YunxiNeural') : env('AZURE_VOICE_F', 'zh-CN-XiaoxiaoNeural');
      const safe = text.replace(/[<>&"']/g, c => `&#${c.charCodeAt(0)};`);
      return fetch(`https://${env('AZURE_SPEECH_REGION')}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST', signal,
        headers: { 'Ocp-Apim-Subscription-Key': env('AZURE_SPEECH_KEY'), 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'tts' },
        body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-CN"><voice name="${voice}"><prosody rate="${Math.round((rate - 1) * 100)}%">${safe}</prosody></voice></speak>`,
      });
    },
  },
  elevenlabs: {
    on: () => env('ELEVENLABS_API_KEY'),
    make(text, who, rate, signal) {
      const voice = who === 'm' ? env('ELEVENLABS_VOICE_M', 'JBFqnCBsd6RMkjVDRZzb') : env('ELEVENLABS_VOICE_F', 'EXAVITQu4vr4xnSDxMaL');
      return fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, {
        method: 'POST', signal,
        headers: { 'xi-api-key': env('ELEVENLABS_API_KEY'), 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: env('ELEVENLABS_MODEL', 'eleven_multilingual_v2'), voice_settings: { stability: .5, similarity_boost: .75, speed: rate } }),
      });
    },
  },
};

module.exports = async function handler(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
  if (req.method !== 'GET') return send(405, { error: 'GET only' });
  const q = new URL(req.url, 'http://x').searchParams, first = env('TTS_FIRST') === 'elevenlabs' ? ['elevenlabs', 'azure'] : ['azure', 'elevenlabs'];
  let use = first.filter(m => makers[m].on());
  if (q.has('check')) return send(200, { on: use.length > 0, use });
  if (!use.length) return send(503, { error: 'No voice key is set.' });
  const src = q.get('src') || '', who = q.get('who') === 'm' ? 'm' : 'f', text = squeeze(q.get('text') || ''), by = q.get('by');
  if (by) use = use.filter(m => m === by); // to compare the two by ear
  if (!/^(vocab|leveltest|hsk[\w-]{1,20})$/.test(src) || !text || text.length > MAX) return send(400, { error: 'Bad request' });
  try {
    if (!said.test(text) && !allowed(src).includes(text.replace(/^问：/, ''))) return send(403, { error: 'This line is not on the site.' });
  } catch { return send(404, { error: 'No such file' }); }
  for (const m of use) {
    try {
      const r = await makers[m].make(text, who, speed(src), AbortSignal.timeout(25000));
      if (!r.ok) { console.error('tts', m, r.status, (await r.text()).slice(0, 200)); continue; }
      const mp3 = Buffer.from(await r.arrayBuffer());
      if (!mp3.length) continue;
      res.statusCode = 200;
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('X-Voice', m);
      // The browser keeps it for a month; Vercel keeps it for everyone until the next deployment, so a line is not paid for at every play.
      res.setHeader('Cache-Control', 'public, max-age=2592000, s-maxage=31536000');
      return res.end(mp3);
    } catch (error) { console.error('tts', m, error.name); }
  }
  send(502, { error: 'The voice service did not answer.' });
};
