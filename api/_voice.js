// Shared by api/tts.js and api/voice-clone.js (Vercel does not serve files whose name starts with _).
// BytePlus Seed Speech, checked 2026-12-21 (TTS 3.0 needs a company account; TTS 1.0·2.0 and Voice Replication do not):
//   https://docs.byteplus.com/en/docs/byteplusvoice/seed-tts-3-0-http-streaming
//   https://docs.byteplus.com/en/docs/byteplusvoice/seed-tts-3-0-voice-cloning-register
//   https://docs.byteplus.com/en/docs/byteplusvoice/unidirectional_tts_http (TTS 1.0·2.0, Voice Replication 1.0·2.0)
//   https://docs.byteplus.com/en/docs/byteplusvoice/voicelist (TTS 1.0 voices)
// Volcengine 豆包语音 (the Chinese edition, same request): https://docs.volcengine.com/docs/6561/1598757, checked 2026-12-21.
//   POST https://openspeech.bytedance.com/api/v3/tts/unidirectional with X-Api-Key (new console API Key) and
//   X-Api-Resource-Id seed-icl-2.0 (声音复刻2.0) / seed-tts-2.0 / seed-tts-1.0. Voice ids belong to one account, so the
//   ids in content.json are those of the service whose key is set.
const fs = require('fs'), path = require('path');
const env = (k, d = '') => (process.env[k] || d).trim();
const VOLC = () => env('VOLC_BASE_URL', 'https://openspeech.bytedance.com').replace(/\/+$/, '');
const BYTEPLUS = () => env('BYTEPLUS_BASE_URL', 'https://voice.ap-southeast-1.bytepluses.com').replace(/\/+$/, '');
// Three readers: a = the announcer (第1题, 问：…, instructions), f = woman, m = man in the recordings.
const WHO = ['a', 'f', 'm'];
const role = who => who === 'm' ? 'm' : 'f'; // the announcer falls back to the female voice
// TTS 3.0 presets: Lin Zhiya (female), Liu Fei (male). TTS 1.0 presets: Luna (female), 阳光青年 (male).
const PRESET = { f: 'multi_female_zhixingnv_v3_uranus_bigtts', m: 'multi_male_liufei2_v3_uranus_bigtts' };
const PRESET1 = { f: 'zh_female_cancan_mars_bigtts', m: 'zh_male_yangguangqingnian_moon_bigtts' };
const VOICE_ID = /^[A-Za-z][\w-]{2,120}$/;

// Voices chosen in the admin screen are kept in content.json as {"voice":{"a":"…","f":"…","m":"…"}}.
let site = null;
function siteVoices() {
  if (site) return site;
  site = {};
  try {
    const v = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content.json'), 'utf8')).voice || {};
    for (const w of WHO) if (VOICE_ID.test(v[w] || '')) site[w] = v[w];
  } catch { /* no content.json */ }
  return site;
}
const envVoice = who => env('BYTEPLUS_VOICE_' + who.toUpperCase());
// The voices to try for a reader, best first: content.json, the environment, then the presets.
const byteplusVoices = who => [...new Set([siteVoices()[who], envVoice(who), who === 'a' && (siteVoices().f || envVoice('f')),
  PRESET[role(who)], PRESET1[role(who)]].filter(Boolean))];
// Which BytePlus model reads a voice: the voice id tells.
//   S_… / ICL_… made in the console → Voice Replication 2.0, else 1.0
//   …_bigtts → TTS 2.0 (uranus, not v3) or TTS 1.0; anything else (multi_…_v3_…, clones made through the TTS 3.0 API) → TTS 3.0
function models(id) {
  if (/^(S_|ICL_)/.test(id)) return ['seed-icl-2.0', 'seed-icl-1.0'];
  if (/_v3_/.test(id) || !/_bigtts$/.test(id)) return ['dola-seed-tts-3.0'];
  if (/_uranus_bigtts$/.test(id)) return ['seed-tts-2.0'];
  return ['seed-tts-1.0'];
}
const cloned = id => !/_bigtts$/.test(id);

module.exports = { env, VOLC, BYTEPLUS, WHO, role, PRESET, PRESET1, VOICE_ID, siteVoices, byteplusVoices, models, cloned };
