// Teacher voices for BytePlus TTS 3.0, used by the admin screen (cms.js → AI 음성).
//   POST {action:'make', who:'f'|'m', audio:<base64 wav>, denoise?:bool}  → registers a new voice, answers with its id and a preview
//   POST {action:'check', id}                                              → status and preview of a voice made before
// Only people who can write to this site's GitHub repository may use it: the admin screen sends the same GitHub token
// it publishes with (Authorization: Bearer …), and GitHub is asked whether that token may push to GITHUB_REPO.
// Keys: BYTEPLUS_API_KEY (same as api/tts.js). Optional: GITHUB_REPO (owner/name, default obyungsu-png/HSK2).
// A new voice costs nothing until the site first speaks with it; a voice that is only previewed is deleted after 7 days.
const crypto = require('crypto');
const { env, BYTEPLUS, VOICE_ID } = require('./_voice');
const DEMO = '大家好，欢迎参加汉语水平考试模拟练习。请认真听录音，然后选择正确答案。';

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = typeof req.body === 'string' ? req.body : '';
  if (!raw) for await (const c of req) { raw += c; if (raw.length > 6e6) throw new Error('too big'); }
  return JSON.parse(raw || '{}');
}
async function mayEdit(auth) {
  const token = /^Bearer\s+([\w-]{20,255})$/.exec(auth || '')?.[1];
  if (!token) return false;
  const r = await fetch('https://api.github.com/repos/' + env('GITHUB_REPO', 'obyungsu-png/HSK2'), {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'hsk-voice', 'X-GitHub-Api-Version': '2022-11-28' },
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) return false;
  const p = (await r.json()).permissions || {};
  return !!(p.push || p.admin || p.maintain);
}
const call = (endpoint, payload) => fetch(BYTEPLUS() + endpoint, {
  method: 'POST', signal: AbortSignal.timeout(50000),
  headers: { 'X-Api-Key': env('BYTEPLUS_API_KEY'), 'Content-Type': 'application/json', 'X-Api-Request-Id': crypto.randomUUID() },
  body: JSON.stringify(payload),
});
// Only what the admin screen needs; the preview link works for one hour.
const brief = d => ({
  id: d.speaker_id, status: d.status, ready: d.status === 2 || d.status === 4, left: d.available_training_times,
  preview: (d.speaker_status || []).find(s => s.demo_audio)?.demo_audio || '',
});

module.exports = async function handler(req, res) {
  const send = (code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(data)); };
  if (req.method !== 'POST') return send(405, { error: 'POST only' });
  if (!env('BYTEPLUS_API_KEY')) return send(503, { error: 'BYTEPLUS_API_KEY가 서버에 없습니다.' });
  try { if (!await mayEdit(req.headers.authorization)) return send(401, { error: 'GitHub에 연결한 관리자만 쓸 수 있습니다.' }); }
  catch { return send(502, { error: 'GitHub에서 권한을 확인하지 못했습니다.' }); }
  let q;
  try { q = await body(req); } catch { return send(400, { error: '요청을 읽지 못했습니다.' }); }
  let r;
  try {
    if (q.action === 'check') {
      if (!VOICE_ID.test(q.id || '')) return send(400, { error: '목소리 ID가 올바르지 않습니다.' });
      r = await call('/api/v3/tts/get_voice', { speaker_id: q.id });
    } else if (q.action === 'make') {
      const audio = typeof q.audio === 'string' ? q.audio : '';
      // 10–60 seconds and at most 10 MB (BytePlus); a 60-second 24 kHz mono wav is about 2.9 MB.
      if (!/^[A-Za-z0-9+/]+=*$/.test(audio) || audio.length < 2e5 || audio.length > 4e6) return send(400, { error: '녹음은 10~60초여야 합니다.' });
      const name = `HskTeacher${q.who === 'm' ? 'M' : 'F'}${Date.now().toString(36)}`;
      r = await call('/api/v3/tts/voice_clone', {
        speaker_id: 'custom_speaker_id', custom_speaker_id: name,
        audio: { data: audio, format: 'wav' }, language: 0,
        extra_params: { demo_text: DEMO, enable_audio_denoise: !!q.denoise },
      });
    } else return send(400, { error: '알 수 없는 요청입니다.' });
  } catch (e) { return send(502, { error: '음성 서비스가 답하지 않았습니다. 잠시 뒤 다시 해 주세요.' }); }
  const text = await r.text();
  let d = {};
  try { d = JSON.parse(text); } catch { /* not JSON */ }
  if (!r.ok || !d.speaker_id) {
    console.error('voice-clone', r.status, text.slice(0, 300));
    return send(r.ok ? 502 : r.status, { error: '음성 서비스 오류: ' + (d.message || d.error?.message || r.status) });
  }
  send(200, brief(d));
};
