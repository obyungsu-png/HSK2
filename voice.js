// AI voices through /api/tts (Azure or ElevenLabs; the keys stay on the server). Without keys, or when the server does not
// answer, get() gives '' and say() gives false, and the caller reads with the device's own voice.
window.HSKVoice=(()=>{
const kept=new Map(),SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
let on=false,ver='',turn=0,player=null,done=null;
const ready=fetch('api/tts?check=1').then(r=>r.ok?r.json():{}).then(d=>{on=!!d.on;ver=d.v||'';}).catch(()=>{});
// The mp3 of a line as a blob address. The whole file is fetched first: <audio> asks in pieces, which Vercel does not cache.
function get(src,who,text){
 if(!on||!text)return Promise.resolve('');const key=`api/tts?v=${ver}&src=${src}&who=${who}&text=${encodeURIComponent(text.replace(/\s/g,''))}`;
 if(!kept.has(key)){const p=fetch(key).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.blob();}).then(b=>URL.createObjectURL(b)).catch(e=>{console.warn('[voice]',e.message);kept.delete(key);return '';});kept.set(key,p);
  if(kept.size>120){const old=kept.keys().next().value,u=kept.get(old);kept.delete(old);u.then(x=>x&&URL.revokeObjectURL(x));}}
 return kept.get(key);
}
// Phones let a player make sound later only if it was started during the tap.
function unlock(a){if(a.unlocked)return;a.unlocked=true;a.src=SILENT;a.play().catch(e=>{if(e.name==='NotAllowedError')a.unlocked=false;});}
function stop(){turn++;player?.pause();done?.(true);}
// true when it was played (or stopped), false when the device's voice should read instead
async function say(src,who,text){
 stop();if(!on)return false;const mine=turn;unlock(player||=new Audio());const url=await get(src,who,text);if(mine!==turn)return true;if(!url)return false;
 return new Promise(resolve=>{const end=ok=>{if(done===end)done=null;player.onended=player.onerror=null;resolve(ok);};done=end;player.onended=()=>end(true);player.onerror=()=>end(false);player.src=url;player.play().catch(()=>{if(done===end)end(false);});});
}
return {get on(){return on;},ready,get,unlock,stop,say};
})();
