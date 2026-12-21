// Chinese voices for Vercel (GET /api/tts?src=hsk5-1&who=f&text=…, answers with an mp3). voice.js calls it; when it cannot
// answer, the page reads with the device's own voice. who: a = announcer, f = woman, m = man.
// Keys are read only from the environment (Vercel → Project Settings → Environment Variables):
//   VOLC_API_KEY (Volcengine 豆包语音, new console API Key) · BYTEPLUS_API_KEY (Seed Speech) · AZURE_SPEECH_KEY, AZURE_SPEECH_REGION (e.g. koreacentral) · ELEVENLABS_API_KEY
//   Vercel → Storage → Blob (public store) connected to the project: every mp3 made is kept there and read back next time,
//   so a line is paid for only once, also after a new deployment. New stores give BLOB_STORE_ID (with Vercel's OIDC token),
//   older ones BLOB_READ_WRITE_TOKEN; either works.
// The services are tried in the order volc → byteplus → azure → elevenlabs, skipping those without a key. TTS_FIRST moves one to the front.
// Voices: content.json "voice" {a,f,m} (set in the admin screen), else BYTEPLUS_VOICE_A/F/M, else presets (api/_voice.js).
// Optional: VOLC_BASE_URL, BYTEPLUS_BASE_URL, AZURE_VOICE_F, AZURE_VOICE_M, ELEVENLABS_VOICE_F, ELEVENLABS_VOICE_M (voice ids), ELEVENLABS_MODEL
// It only reads lines that are on this site, so nobody can use the keys to voice something else.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { env, VOLC, BYTEPLUS, role, byteplusVoices, models, cloned } = require('./_voice');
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
const refused = e => /not granted|forbidden|45000030|enterprise|access denied|45000000/i.test(e.message);

// BytePlus: TTS 3.0 has its own address; TTS 1.0·2.0 and Voice Replication share /api/v3/tts/unidirectional.
const granted = new Map(), denied = new Map(); // service+voice → the model that worked; → when every model refused it
async function v3(voice, text, rate, signal) {
  const r = await fetch(`${BYTEPLUS()}/api/v3/text-to-speech/${encodeURIComponent(voice)}/streaming`, {
    method: 'POST', signal,
    headers: { 'X-Api-Key': env('BYTEPLUS_API_KEY'), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
    body: JSON.stringify({
      text, model_id: 'dola-seed-tts-3.0', language_code: 'zh',
      output_format: { format: 'mp3', sample_rate: 24000, bit_rate: 64000 },
      voice_settings: { speed: rate, ...(cloned(voice) ? { similarity_boost: true } : {}) },
    }),
  });
  if (!r.ok) await fail('byteplus', r);
  // One JSON event per line: ready, audio (base64 pieces in order), final; error when it fails.
  const parts = [];
  for (const line of (await r.text()).split('\n')) {
    if (!line.trim()) continue;
    const e = JSON.parse(line);
    if (e.event === 'audio' && e.audio) parts.push(Buffer.from(e.audio, 'base64'));
    else if (e.event === 'error') throw new Error('byteplus ' + JSON.stringify(e.error).slice(0, 200));
  }
  return Buffer.concat(parts);
}
// Volcengine takes the same request at its own address, without the fixed App-Key.
async function v1(model, voice, text, rate, signal, volc) {
  const r = await fetch(`${volc ? VOLC() : BYTEPLUS()}/api/v3/tts/unidirectional`, {
    method: 'POST', signal,
    headers: { 'X-Api-Key': env(volc ? 'VOLC_API_KEY' : 'BYTEPLUS_API_KEY'), 'X-Api-Resource-Id': model, ...(volc ? {} : { 'X-Api-App-Key': 'aGjiRDfUWi' }),
      'X-Api-Request-Id': crypto.randomUUID(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ user: { uid: 'hsk-site' }, req_params: { text, speaker: voice,
      audio_params: { format: 'mp3', sample_rate: 24000, bit_rate: 64000, speech_rate: Math.round((rate - 1) * 100) } } }),
  });
  if (!r.ok) await fail(volc ? 'volc' : 'byteplus', r);
  // One JSON object after another: {code:0,data:base64} pieces, then code 20000000 at the end.
  const parts = [];
  for (const line of (await r.text()).split(/\n|(?<=\})(?=\{)/)) {
    if (!line.trim()) continue;
    const e = JSON.parse(line), code = e.code ?? e.header?.code;
    if (code === 0 && e.data) parts.push(Buffer.from(e.data, 'base64'));
    else if (code && code !== 20000000) throw new Error((volc ? 'volc ' : 'byteplus ') + code + ' ' + (e.message || e.header?.message || '').slice(0, 200));
  }
  return Buffer.concat(parts);
}

// Each maker lists its voices for a reader (best first) and turns text into an mp3 Buffer, or throws.
// Tries the models for a voice in turn, moving on only when one is not turned on for the key.
async function seed(name, voice, list, call) {
  const k = name + ':' + voice;
  if (Date.now() - (denied.get(k) || 0) < 600000) throw new Error(name + ': ' + voice + ' was refused a moment ago');
  let last;
  for (const model of [...new Set([granted.get(k), ...list].filter(Boolean))]) {
    try {
      const mp3 = await call(model);
      granted.set(k, model);
      return mp3;
    } catch (e) { last = e; if (!refused(e)) throw e; }
  }
  denied.set(k, Date.now());
  throw last;
}
const makers = {
  volc: {
    on: () => env('VOLC_API_KEY'),
    // TTS 3.0 has another address on Volcengine, so only clones and TTS 1.0·2.0 voices are read here.
    voices: who => byteplusVoices(who).filter(v => !models(v).includes('dola-seed-tts-3.0')),
    make: (voice, text, rate, signal) => seed('volc', voice, models(voice), model => v1(model, voice, text, rate, signal, true)),
  },
  byteplus: {
    on: () => env('BYTEPLUS_API_KEY'),
    voices: who => byteplusVoices(who),
    make: (voice, text, rate, signal) => seed('byteplus', voice, models(voice),
      model => model === 'dola-seed-tts-3.0' ? v3(voice, text, rate, signal) : v1(model, voice, text, rate, signal)),
  },
  azure: {
    on: () => env('AZURE_SPEECH_KEY') && /^[a-z0-9]+$/.test(env('AZURE_SPEECH_REGION')),
    voices: who => [role(who) === 'm' ? env('AZURE_VOICE_M', 'zh-CN-YunxiNeural') : env('AZURE_VOICE_F', 'zh-CN-XiaoxiaoNeural')],
    async make(voice, text, rate, signal) {
      const safe = text.replace(/[<>&"']/g, c => `&#${c.charCodeAt(0)};`);
      const r = await fetch(`https://${env('AZURE_SPEECH_REGION')}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST', signal,
        headers: { 'Ocp-Apim-Subscription-Key': env('AZURE_SPEECH_KEY'), 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'tts' },
        body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-CN"><voice name="${voice}"><prosody rate="${Math.round((rate - 1) * 100)}%">${safe}</prosody></voice></speak>`,
      });
      if (!r.ok) await fail('azure', r);
      return Buffer.from(await r.arrayBuffer());
    },
  },
  elevenlabs: {
    on: () => env('ELEVENLABS_API_KEY'),
    voices: who => [role(who) === 'm' ? env('ELEVENLABS_VOICE_M', 'JBFqnCBsd6RMkjVDRZzb') : env('ELEVENLABS_VOICE_F', 'EXAVITQu4vr4xnSDxMaL')],
    async make(voice, text, rate, signal) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, {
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

// Kept mp3s (Vercel Blob, REST API as used by @vercel/blob 3.0.1, checked 2026-12-21). The name comes from the
// service, voice, speed and text, so a changed voice or line makes a new file and an old one is never played by mistake.
// Sign-in: a read-write token (its 4th part is the store), or the OIDC token Vercel sends with each request
// (header x-vercel-oidc-token, else VERCEL_OIDC_TOKEN) together with BLOB_STORE_ID.
function blobAuth(req) {
  const rw = env('BLOB_READ_WRITE_TOKEN');
  if (rw) return { bearer: rw, store: rw.split('_')[3] || '' };
  const store = env('BLOB_STORE_ID').replace(/^store_/, ''), oidc = String((req.headers || {})['x-vercel-oidc-token'] || env('VERCEL_OIDC_TOKEN')).trim();
  return store && oidc ? { bearer: oidc, store, oidc: true } : null;
}
const blobName = (maker, voice, rate, text) => 'tts/' + crypto.createHash('sha1').update(JSON.stringify([maker, voice, rate, text])).digest('hex') + '.mp3';
const blobUrl = (auth, name) => `https://${auth.store}.public.blob.vercel-storage.com/${name}`;
async function kept(auth, name) {
  try {
    const r = await fetch(blobUrl(auth, name), { signal: AbortSignal.timeout(5000) });
    return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  } catch { return null; }
}
async function keep(auth, name, mp3) {
  try {
    const r = await fetch(`https://vercel.com/api/blob/?pathname=${encodeURIComponent(name)}`, {
      method: 'PUT', body: mp3, signal: AbortSignal.timeout(10000),
      headers: { authorization: 'Bearer ' + auth.bearer, ...(auth.oidc ? { 'x-vercel-blob-store-id': auth.store } : {}), 'x-api-version': '13', 'x-vercel-blob-access': 'public', 'x-content-type': 'audio/mpeg',
        'x-add-random-suffix': '0', 'x-allow-overwrite': '1', 'x-cache-control-max-age': '31536000' },
    });
    if (!r.ok) console.error('blob', r.status, (await r.text()).slice(0, 200));
  } catch (e) { console.error('blob', e.message); }
}

module.exports = async function handler(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
  if (req.method !== 'GET') return send(405, { error: 'GET only' });
  const q = new URL(req.url, 'http://x').searchParams;
  let use = order().filter(m => makers[m].on());
  const blob = blobAuth(req);
  // v changes whenever the voices change, so browsers do not keep playing the old voice from their cache.
  const voices = Object.fromEntries(use.map(m => [m, { a: makers[m].voices('a')[0], f: makers[m].voices('f')[0], m: makers[m].voices('m')[0] }]));
  if (q.has('check')) return send(200, { on: use.length > 0, use, voices, kept: !!blob, v: crypto.createHash('sha1').update(JSON.stringify(voices)).digest('hex').slice(0, 8) });
  if (!use.length) return send(503, { error: 'No voice key is set.' });
  const src = q.get('src') || '', who = ['a', 'm'].includes(q.get('who')) ? q.get('who') : 'f', text = squeeze(q.get('text') || ''), by = q.get('by');
  if (by) use = use.filter(m => m === by); // to compare the services by ear
  if (!/^(vocab|leveltest|hsk[\w-]{1,20})$/.test(src) || !text || text.length > MAX) return send(400, { error: 'Bad request' });
  try {
    if (!said.test(text) && !allowed(src).includes(text.replace(/^问：/, ''))) return send(403, { error: 'This line is not on the site.' });
  } catch { return send(404, { error: 'No such file' }); }
  const rate = speed(src), tries = use.flatMap(m => makers[m].voices(who).map(voice => ({ m, voice, name: blobName(m, voice, rate, text) })));
  const answer = (mp3, m, how) => {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('X-Voice', m);
    res.setHeader('X-Kept', how);
    // The browser keeps it for a month and Vercel's cache until the next deployment; the kept copy stays after that.
    res.setHeader('Cache-Control', 'public, max-age=2592000, s-maxage=31536000');
    res.end(mp3);
  };
  if (blob) {
    const found = await Promise.all(tries.map(t => kept(blob, t.name)));
    const i = found.findIndex(Boolean);
    if (i >= 0) return answer(found[i], tries[i].m, 'yes');
  }
  for (const t of tries) {
    try {
      const mp3 = await makers[t.m].make(t.voice, text, rate, AbortSignal.timeout(25000));
      if (!mp3.length) continue;
      if (blob) await keep(blob, t.name, mp3);
      return answer(mp3, t.m, blob ? 'new' : 'no');
    } catch (error) { console.error('tts', t.m, t.voice, error.message); }
  }
  send(502, { error: 'The voice service did not answer.' });
};
