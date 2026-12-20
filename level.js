/* Level finder (나의 목표 급수 찾기, #find-level): a short listening and reading test that moves up or down a level
   after each block and suggests a target level. An estimate only, not an official placement.
   There are two sets (세트 1 and 2); a new run takes the set that was not used last time.
   Questions: leveltest/questions.csv, one row each (지문 of a 듣기 row is the script, "남: … / 여: …").
   To use a recording, write its mp3 in the 음성 column: a name alone is looked up in leveltest/audio/. Without one
   the browser's Chinese voice reads the script. 질문 may be given in three languages as "한국어|English|中文".
   Words of levels 1–2 are separated by spaces and get their pinyin from leveltest/pinyin.csv. Uses app.js globals at call time. */
(()=>{
'use strict';
const LEVELS=['1','2','3','4','5','6','7-9'],PLAYS=2,RUN='hsk-level-run',LAST='hsk-level-last',SET='hsk-level-set';
const UP=.75,DOWN=.4; // share of correct answers: move up from 6 of 8, down at 3 of 8
const get=(s,k)=>{try{return JSON.parse(s.getItem(k));}catch{return null;}},set=(s,k,v)=>{try{if(v==null)s.removeItem(k);else s.setItem(k,JSON.stringify(v));}catch{}};
const name=l=>tx(`${l.replace('-','~')}급`,`Level ${l}`,`${l}级`);
let bank=null,pinyin={},failed=false,box=null,st=get(sessionStorage,RUN)||{phase:'intro'},last=get(localStorage,LAST);

/* ---------- data ---------- */
function csv(text){
 const rows=[];let row=[],cell='',quoted=false;text=text.replace(/^\ufeff/,'');
 for(let i=0;i<text.length;i++){const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else quoted=false;}else cell+=c;}
  else if(c==='"'&&!cell)quoted=true;else if(c===','){row.push(cell);cell='';}
  else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell='';}else if(c!=='\r')cell+=c;}
 if(cell||row.length){row.push(cell);rows.push(row);}
 const head=(rows.shift()||[]).map(h=>h.trim());return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,(r[i]||'').trim()])));
}
const file=f=>fetch(f,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(f+' '+r.status);return r.text();}).then(csv);
async function load(){
 failed=false;
 try{const [rows,py]=await Promise.all([file('leveltest/questions.csv'),file('leveltest/pinyin.csv')]);
  for(const r of py)pinyin[r['단어']]=r['병음'];
  bank=rows.map(r=>({id:r['번호'],set:r['세트']||'1',level:r['급수'].replace('~','-'),listen:r['영역']==='듣기',text:r['지문'],q:r['질문'],opts:[1,2,3,4].map(n=>r['보기'+n]).filter(Boolean),a:Number(r['정답'])-1,audio:audioUrl(r['음성']),ko:r['해설'],en:r['해설(영어)']}))
   .filter(q=>q.id&&LEVELS.includes(q.level)&&q.text&&q.opts[q.a]);
  if(!bank.length)throw new Error('no questions');
  if(st.phase!=='intro'&&!Object.keys(st.ans).concat(st.block||[]).every(find))st={phase:'intro'}; // the question file changed meanwhile
 }catch(e){console.error('[level test]',e);bank=null;failed=true;}
 draw();
}
const audioUrl=a=>!a?'':mediaUrl(/[/]/.test(a)?a:'leveltest/audio/'+encodeURIComponent(a));
const find=id=>bank.find(q=>q.id===id);

/* ---------- sound ---------- */
const voices=()=>('speechSynthesis' in window?speechSynthesis.getVoices():[]).filter(v=>/^(zh[-_]CN|cmn)/i.test(v.lang));
const isMale=v=>/kangkang|yunyang|yunxi|yunjian|yunxia|\bmale\b/i.test(v.name);
const lines=q=>q.text.split(/\s+\/\s+/).map(s=>{const m=/^(남|여)\s*[:：]\s*/.exec(s);return {who:m?.[1]==='남'?'m':'f',text:(m?s.slice(m[0].length):s).replace(/ /g,'')};});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let token=0,player=null,keep=null;
function hush(){token++;player?.pause();player=null;HSKVoice.stop();if(keep)speechSynthesis.cancel();keep=null;}
function say({who,text},pace){return new Promise(done=>{
 const all=voices(),v=all.find(x=>isMale(x)===(who==='m'))||all[0],u=keep=new SpeechSynthesisUtterance(text);
 u.lang='zh-CN';if(v)u.voice=v;u.pitch=who==='m'&&!(v&&isMale(v))?.7:1;u.rate=pace;
 const guard=setTimeout(done,4000+text.length*700);u.onend=u.onerror=()=>{clearTimeout(guard);done();};speechSynthesis.speak(u);});}
// true when it was played to the end
async function play(q){
 hush();const mine=token;
 if(q.audio){const ok=await new Promise(done=>{player=new Audio(q.audio);player.onended=()=>done(true);player.onpause=()=>{if(mine!==token)done(true);};player.onerror=()=>done(false);player.play().catch(()=>done(false));});
  if(mine!==token)return false;if(ok)return true;}
 if(!voices().length&&!HSKVoice.on)return false;
 const pace=LEVELS.indexOf(q.level)<2?.75:LEVELS.indexOf(q.level)<4?.85:.95;
 for(const l of lines(q))if(await HSKVoice.say('leveltest',l.who,l.text)){if(mine!==token)return false;await wait(300);if(mine!==token)return false;}else for(const s of l.text.match(/[^。！？；]+[。！？；]*[”’]?/g)||[]){await say({...l,text:s},pace);if(mine!==token)return false;await wait(200);if(mine!==token)return false;} // long utterances get cut off
 return true;
}
const canHear=q=>!!q.audio||HSKVoice.on||voices().length>0;

/* ---------- run ---------- */
const save=()=>set(sessionStorage,RUN,st.phase==='intro'?null:st);
function start(i){const sets=[...new Set(bank.map(q=>q.set))].sort(),used=sets.indexOf(get(localStorage,SET)),pick=sets[(used+1)%sets.length];set(localStorage,SET,pick);
 st={phase:'run',set:pick,ans:{},plays:{},path:[],mute:false};open(i);}
function open(i){
 const here=bank.filter(q=>q.level===LEVELS[i]),mine=here.filter(q=>q.set===st.set),all=mine.length?mine:here,list=all.filter(q=>!q.listen||canHear(q));if(list.length<all.length)st.mute=true;
 st.level=i;st.block=list.map(q=>q.id);st.i=0;if(!list.length){finish();return;}save();draw(true);
}
const rate=p=>p.ids.filter(id=>st.ans[id]===find(id).a).length/p.ids.length;
function next(){
 hush();if(st.i<st.block.length-1){st.i++;save();draw(true);return;}
 const p={level:st.level,ids:st.block},r=rate(p);p.r=r;st.path.push(p);
 const to=r>=UP?st.level+1:r<=DOWN?st.level-1:-1;
 if(to>=0&&to<LEVELS.length&&!st.path.some(x=>x.level===to)){open(to);return;}
 finish();
}
function finish(){
 const passed=st.path.filter(p=>p.r>=UP).map(p=>p.level),failedAt=st.path.filter(p=>p.r<UP).map(p=>p.level);
 st.target=failedAt.length?Math.min(...failedAt):Math.min(LEVELS.length-1,Math.max(...passed,-1)+1);
 st.top=passed.includes(LEVELS.length-1);st.phase='done';last={target:st.target,top:st.top,at:Date.now()};set(localStorage,LAST,last);save();draw(true);
}
function reset(){hush();st={phase:'intro'};save();draw(true);}

/* ---------- drawing ---------- */
const btn=(label,on,cls='button primary',attrs={})=>el('button',{type:'button',class:cls,onclick:on,...attrs},label);
const isPic=o=>/\.(jpe?g|png|webp|svg)$/i.test(o);
function zh(text,q){const py=LEVELS.indexOf(q.level)<2;
 return el('span',{lang:'zh-CN'},text.replace(/（\s*）/g,'（　　）').split(' ').map(w=>py&&pinyin[w]?el('ruby',{},w,el('rt',{},pinyin[w])):w));}
const option=(o,q,alt)=>isPic(o)?el('img',{src:mediaUrl(o),alt}):zh(o,q);
function ask(q){
 if(q.q.includes('|')){const [ko,en,cn]=q.q.split('|');return tx(ko,en||ko,cn||en||ko);}
 if(q.q)return zh(q.q,q);
 if(isPic(q.opts[0]))return q.listen?tx('들은 내용과 맞는 사진을 고르세요.','Choose the picture that matches what you hear.','请选择与录音内容相符的图片。'):tx('문장과 맞는 사진을 고르세요.','Choose the picture that matches the sentence.','请选择与句子相符的图片。');
 return tx('빈칸에 알맞은 말을 고르세요.','Choose the word that fits the blank.','请选择合适的词语填空。');
}
const targetName=r=>r.top?tx('7~9급 도전','Ready for Level 7–9','可以挑战7—9级'):tx(`${LEVELS[r.target].replace('-','~')}급`,`Level ${LEVELS[r.target]}`,`${LEVELS[r.target]}级`);
function intro(){
 const starts=[[0,tx('처음이거나 막 시작했어요','I am new to Chinese','刚开始学'),tx('1급 문제부터','Starts at Level 1','从1级开始')],[1,tx('기초 회화를 조금 해요','I know some basics','会一点儿基础会话'),tx('2급 문제부터','Starts at Level 2','从2级开始')],
  [2,tx('일상 대화를 할 수 있어요','I can hold everyday conversations','能进行日常交流'),tx('3급 문제부터','Starts at Level 3','从3级开始')],[4,tx('글을 읽고 의견을 말해요','I can read articles and give opinions','能阅读文章并表达看法'),tx('5급 문제부터','Starts at Level 5','从5级开始')]];
 return [el('p',{},tx('듣기와 독해를 풀면 도전할 급수를 추천해 드립니다. 한 번에 8문제씩 나오고, 결과에 따라 다음 문제의 급수가 바뀝니다. 보통 16~24문제, 10~15분 걸립니다.','Answer listening and reading questions to see which level to aim for. Questions come in sets of eight, and the next set moves up or down with your answers. It usually takes 16–24 questions, or 10–15 minutes.','完成听力和阅读题，即可获得目标等级建议。每组8题，系统会根据结果调整下一组的等级。通常需要做16至24题，约10至15分钟。')),
  last&&LEVELS[last.target]?el('p',{class:'lt-last'},tx('지난 결과: ','Last result: ','上次结果：'),el('b',{},targetName(last)),` (${new Date(last.at).toLocaleDateString(currentLang==='zh'?'zh-CN':currentLang)})`):null,
  el('h2',{},tx('지금 중국어 실력은 어느 정도인가요?','How much Chinese do you know?','你现在的中文水平如何？')),
  el('div',{class:'lt-starts'},starts.map(([i,a,b])=>btn([el('b',{},a),el('span',{},b)],()=>start(i),'lt-start'))),
  el('p',{class:'lt-note'},tx('시작 급수가 맞지 않아도 푸는 동안 조정됩니다. 듣기 문제가 있으니 소리를 켜 주세요.','The test adjusts even if you start at the wrong level. Turn your sound on for the listening questions.','即使起点不合适，测试过程中也会自动调整。测试包含听力题，请打开声音。'))];
}
function question(){
 const q=find(st.block[st.i]),picked=st.ans[q.id],n=st.block.length,done=st.path.reduce((a,p)=>a+p.ids.length,0)+st.i+1,used=st.plays[q.id]||0;
 const go=btn(st.i<n-1?tx('다음','Next','下一题'):tx('이 단계 마치기','Finish this set','完成本组'),next,'button primary',picked==null?{disabled:''}:{});
 const opts=el('div',{class:'lt-opts'+(isPic(q.opts[0])?' pics':''),role:'group','aria-labelledby':'ltAsk'},q.opts.map((o,i)=>el('button',{type:'button',class:'lt-opt','aria-pressed':String(picked===i),onclick:()=>choose(i)},el('b',{class:'lt-let'},'ABCD'[i]),option(o,q,tx('사진 ','Picture ','图片 ')+'ABCD'[i]))));
 const unknown=el('button',{type:'button',class:'lt-unknown','aria-pressed':String(picked===-1),onclick:()=>choose(-1)},tx('모르겠어요','I don’t know','不知道'));
 function choose(i){st.ans[q.id]=i;save();[...opts.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));unknown.setAttribute('aria-pressed',String(i===-1));go.disabled=false;}
 let body;
 if(q.listen){
  const b=btn('',async()=>{if((st.plays[q.id]||0)>=PLAYS)return;st.plays[q.id]=(st.plays[q.id]||0)+1;save();b.disabled=true;b.replaceChildren(tx('재생 중…','Playing…','播放中…'));const mine=token+1,ok=await play(q);if(token!==mine||!b.isConnected)return;if(!ok){st.plays[q.id]--;save();note.textContent=tx('소리를 재생하지 못했습니다. 다시 누르거나 “모르겠어요”를 골라 주세요.','The sound could not be played. Try again, or choose “I don’t know”.','无法播放声音。请重试，或选择“不知道”。');}label();},'button primary lt-play');
  const note=el('span',{class:'lt-left',role:'status'});
  const label=()=>{const left=PLAYS-(st.plays[q.id]||0);b.disabled=left<1;b.replaceChildren(left===PLAYS?tx('▶ 듣기','▶ Listen','▶ 播放'):left?tx('▶ 다시 듣기','▶ Listen again','▶ 再听一遍'):tx('듣기 끝','No plays left','播放次数已用完'));if(left===PLAYS&&!note.textContent)note.textContent=tx(`${PLAYS}번까지 들을 수 있습니다.`,`You can listen up to ${PLAYS} times.`,`最多可以听${PLAYS}遍。`);else if(left<PLAYS)note.textContent='';};
  label();body=el('div',{class:'lt-sound'},b,note);
 }else body=el('p',{class:'lt-text'},zh(q.text,q));
 return [el('div',{class:'lt-top'},el('span',{},q.listen?tx('듣기','Listening','听力'):tx('독해','Reading','阅读')),el('span',{},tx(`${done}번째 문제 · 이번 단계 ${st.i+1}/${n}`,`Question ${done} · this set ${st.i+1}/${n}`,`第${done}题 · 本组 ${st.i+1}/${n}`))),
  el('div',{class:'lt-bar','aria-hidden':'true'},el('i',{style:`width:${(st.i+1)/n*100}%`})),
  st.mute?el('p',{class:'lt-note'},tx('이 기기에 중국어 음성이 없어 듣기 문제를 빼고 진행합니다.','This device has no Chinese voice, so listening questions are skipped.','此设备没有中文语音，因此跳过听力题。')):null,
  body,el('p',{class:'lt-ask',id:'ltAsk',tabindex:'-1'},ask(q)),opts,
  el('div',{class:'lt-foot'},unknown,el('span',{class:'lt-foot-right'},btn(tx('그만하기','Quit','退出'),reset,'button outline'),go))];
}
function result(){
 const t=LEVELS[st.target],sure=st.path.filter(p=>p.r>=UP).map(p=>p.level),best=sure.length?LEVELS[Math.max(...sure)]:null,table=[...st.path].sort((a,b)=>a.level-b.level);
 const score=(p,listen)=>{const ids=p.ids.map(find).filter(q=>q.listen===listen);return ids.length?`${ids.filter(q=>st.ans[q.id]===q.a).length}/${ids.length}`:'–';};
 const sum=listen=>{const all=table.flatMap(p=>p.ids).map(find).filter(q=>q.listen===listen);return all.length?all.filter(q=>st.ans[q.id]===q.a).length/all.length:null;},gap=sum(true)!=null&&sum(false)!=null?sum(true)-sum(false):0;
 const line=st.top?tx('7~9급 문제까지 잘 풀었습니다. 7~9급 시험에 도전해 보세요.','You did well even at Level 7–9. Try the Level 7–9 test.','你在7—9级题目中也表现出色，可以挑战7—9级考试。')
  :best?tx(`${name(best)} 문제는 잘 풀었습니다. 다음 목표로 ${name(t)}을 추천합니다.`,`You did well at ${name(best)}. ${name(t)} is a good next goal.`,`你已较好地掌握${name(best)}题目，建议以${name(t)}为下一个目标。`)
  :tx(`${name(t)}부터 차근차근 준비해 보세요.`,`${name(t)} is a good place to start.`,`建议从${name(t)}开始准备。`);
 const tip=Math.abs(gap)<.25?null:gap<0?tx('듣기가 독해보다 약했습니다. 듣기 연습을 먼저 늘려 보세요.','Listening was weaker than reading. Give listening more practice.','听力比阅读弱一些，建议多做听力练习。'):tx('독해가 듣기보다 약했습니다. 단어와 짧은 글 읽기를 늘려 보세요.','Reading was weaker than listening. Work on words and short texts.','阅读比听力弱一些，建议多背单词、多读短文。');
 const guide=LISTS.levels.findIndex(l=>String(l.number)===t);
 return [el('div',{class:'lt-result'},el('span',{},tx('추천 목표 급수','Suggested target level','建议目标等级')),el('strong',{},'HSK '+targetName(st)),el('p',{},line),tip?el('p',{},tip):null),
  el('div',{class:'actions lt-next'},link('#vocab-'+t,tx(`${name(t)} 단어 공부`,`${name(t)} words`,`${name(t)}词汇`),'button primary'),link('#mock-hsk',tx('모의고사 풀기','Take a mock test','做模拟考试'),'button outline'),guide>=0?link('#level-'+guide,tx('급수 안내','Level guide','等级介绍'),'button outline'):null,btn(tx('다시 풀기','Start again','重新测试'),reset,'button outline')),
  el('h2',{},tx('단계별 결과','Results by level','各等级结果')),
  el('table',{class:'lt-table'},el('thead',{},el('tr',{},[tx('급수','Level','等级'),tx('듣기','Listening','听力'),tx('독해','Reading','阅读')].map(h=>el('th',{scope:'col'},h)))),el('tbody',{},table.map(p=>el('tr',{},el('th',{scope:'row'},name(LEVELS[p.level])),el('td',{},score(p,true)),el('td',{},score(p,false)))))),
  el('p',{class:'lt-note'},(st.mute?tx('중국어 음성이 없는 기기라 듣기 일부 또는 전부를 재지 못했습니다. ','This device has no Chinese voice, so some or all listening was not measured. ','此设备没有中文语音，部分或全部听力未测。'):'')+tx('문제 수가 적은 대략적인 추천이며 공식 급수 판정이 아닙니다. 쓰기와 말하기는 재지 않습니다.','This is a rough estimate from a small number of questions, not an official placement. Writing and speaking are not tested.','本结果仅根据少量题目估算，并非官方等级认定，也不包含写作和口语。')),
  el('h2',{},tx('푼 문제 다시 보기','Review your answers','回顾答题')),
  ...table.map(p=>el('details',{class:'lt-review'},el('summary',{},`${name(LEVELS[p.level])} · ${Math.round(p.r*p.ids.length)}/${p.ids.length}`),p.ids.map(find).map((q,i)=>reviewed(q,i+1))))];
}
function reviewed(q,n){
 const mine=st.ans[q.id],ok=mine===q.a,show=i=>option(q.opts[i],q,'ABCD'[i]);
 return el('div',{class:'lt-item'},el('p',{class:'lt-item-top'},el('b',{},`${n}. ${q.listen?tx('듣기','Listening','听力'):tx('독해','Reading','阅读')}`),el('span',{class:ok?'ok':'no'},ok?tx('정답','Correct','正确'):tx('오답','Incorrect','错误')),q.listen&&canHear(q)?btn(tx('▶ 다시 듣기','▶ Listen','▶ 播放'),()=>play(q),'lt-again'):null),
  q.listen?lines(q).map((l,_,a)=>el('p',{lang:'zh-CN'},(a.length>1?(l.who==='m'?'男：':'女：'):'')+l.text)):el('p',{},zh(q.text,q)),q.q&&!q.q.includes('|')?el('p',{},zh(q.q,q)):null,
  el('p',{class:'lt-answer'},tx('정답: ','Answer: ','答案：'),show(q.a)),ok?null:el('p',{class:'lt-answer'},tx('내 답: ','Yours: ','你的答案：'),mine>=0?show(mine):tx('모르겠어요','I don’t know','不知道')),
  currentLang!=='zh'&&(q.ko||q.en)?el('p',{class:'lt-why'},currentLang==='ko'?q.ko||q.en:q.en||q.ko):null);
}
function draw(move){
 if(!box)return;document.body.classList.toggle('lt-run',st.phase==='run'&&location.hash==='#find-level'); // no AI tutor while answering
 box.replaceChildren(...(failed?[el('p',{},tx('문제를 불러오지 못했습니다.','The questions could not be loaded.','无法加载题目。')),btn(tx('다시 시도','Try again','重试'),()=>{failed=false;draw();load();})]
  :!bank?[el('p',{},tx('문제를 불러오는 중입니다.','Loading questions.','正在加载题目。'))]:st.phase==='run'?question():st.phase==='done'?result():intro()).filter(Boolean));
 if(move){const top=document.getElementById('detailTitle');top.scrollIntoView({block:'start',behavior:'instant'});if(st.phase==='run')document.getElementById('ltAsk').focus({preventScroll:true});else top.focus({preventScroll:true});}
}
function view(){hush();box=el('div',{class:'lt'});queueMicrotask(()=>{if(!bank&&!failed)load();draw();});draw();return [box];}
addEventListener('hashchange',()=>{if(location.hash!=='#find-level'){hush();document.body.classList.remove('lt-run');}});
addEventListener('pagehide',hush);
if('speechSynthesis' in window)speechSynthesis.getVoices(); // voices arrive late in Chrome
window.HSKLevelTest={view};
})();
