// Shared by api/tts.js and api/voice-clone.js (Vercel does not serve files whose name starts with _).
// BytePlus Seed Speech (TTS 3.0), checked 2026-12-21:
//   https://docs.byteplus.com/en/docs/byteplusvoice/seed-tts-3-0-http-streaming
//   https://docs.byteplus.com/en/docs/byteplusvoice/seed-tts-3-0-voice-cloning-register
const fs = require('fs'), path = require('path');
const env = (k, d = '') => (process.env[k] || d).trim();
const BYTEPLUS = () => env('BYTEPLUS_BASE_URL', 'https://voice.ap-southeast-1.bytepluses.com').replace(/\/+$/, '');
// Preset voices close to the calm, clear reading of HSK listening: Lin Zhiya (female) and Liu Fei (male)
const PRESET = { f: 'multi_female_zhixingnv_v3_uranus_bigtts', m: 'multi_male_liufei2_v3_uranus_bigtts' };
const VOICE_ID = /^[A-Za-z][\w-]{2,120}$/;

// A teacher's voice chosen in the admin screen is kept in content.json as {"voice":{"f":"…","m":"…"}}.
let site = null;
function siteVoices() {
  if (site) return site;
  try {
    const v = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content.json'), 'utf8')).voice || {};
    site = { f: VOICE_ID.test(v.f || '') ? v.f : '', m: VOICE_ID.test(v.m || '') ? v.m : '' };
  } catch { site = { f: '', m: '' }; }
  return site;
}
// content.json first, then the environment, then the preset
const byteplusVoice = who => siteVoices()[who] || env(who === 'm' ? 'BYTEPLUS_VOICE_M' : 'BYTEPLUS_VOICE_F') || PRESET[who];
const cloned = id => !/_bigtts$/.test(id);

module.exports = { env, BYTEPLUS, PRESET, VOICE_ID, siteVoices, byteplusVoice, cloned };
