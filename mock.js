/* In-site mock exams (모의시험 > 실전 모의고사, #mock) and the full-screen exam page (#exam-hsk1-1).
   Exam content is one JSON file per paper in mock/. The screen follows the flow of the official HSK 3.0 online
   demo; the design, questions and pictures are our own. Uses app.js globals at call time. */
(()=>{
'use strict';
// Papers on the picker. To add one: put mock/<id>.json in place and add a line here.
const EXAMS=[{id:'hsk1-1',level:'1',no:1}];
// Level 1: listening 20 (about 12 min), reading 20 (20 min), 200 points, 120 to pass — chinesetest.cn/HSK/1, checked 2026-12-13.
const RESULTS='hsk-mock-results',RUN='hsk-mock-run',NAME='hsk-mock-name',SIZE='hsk-mock-size',PINYIN='hsk-mock-pinyin',GAP=8;
const store={get(s,k){try{return JSON.parse(s.getItem(k));}catch{return null;}},set(s,k,v){try{if(v==null)s.removeItem(k);else s.setItem(k,JSON.stringify(v));}catch{}}};
const LET='ABCDEF',ZHN=['一','二','三','四'];
let root=null,stage=null,exam=null,meta=null,run=null,screen='intro',token=0,timer=null,playing=null,heard=false,reviewAll=false;
const cache={};

/* ---------- data ---------- */
async function load(id){
 if(cache[id])return cache[id];
 const res=await fetch(`mock/${id}.json`,{cache:'no-cache'});if(!res.ok)throw new Error('Mock exam HTTP '+res.status);
 const d=await res.json();let n=0;
 d.parts.forEach((p,i)=>{p.no=d.parts.slice(0,i).filter(x=>x.section===p.section).length;p.from=n+1;p.items.forEach(q=>{q.n=++n;q.part=p;});p.to=n;});
 d.items=d.parts.flatMap(p=>p.items);return cache[id]=d;
}
const title=m=>tx(`HSK ${m.level}급 모의고사 ${m.no}회`,`HSK Level ${m.level} mock test ${m.no}`,`HSK ${m.level}级模拟考试（${m.no}）`);
const secName=s=>s==='listening'?tx('듣기','Listening','听力'):tx('독해','Reading','阅读');
const partName=p=>tx(`제${p.no+1}부분`,`Part ${p.no+1}`,`第${ZHN[p.no]}部分`);
const g=(ko,en,zh)=>({ko,en,zh}); // app.js (tri) loads after this file
const GUIDE={
 listening:{pic3:g('듣고 내용에 맞는 그림을 고르세요.','Listen and choose the matching picture.','听录音，选择正确的图片。'),
  txt3:g('질문을 듣고 알맞은 대답을 고르세요.','Listen to the question and choose the right reply.','听问题，选择正确的回答。'),
  pool:g('대화를 듣고 A~F 중 알맞은 그림을 고르세요.','Listen to the dialogue and choose the matching picture from A–F.','听对话，从A–F中选择正确的图片。'),
  ask3:g('내용과 질문을 듣고 알맞은 답을 고르세요.','Listen to the passage and the question, then choose the answer.','听录音和问题，选择正确的答案。')},
 reading:{pool:g('문장을 읽고 A~F 중 알맞은 그림을 고르세요.','Read the sentence and choose the matching picture from A–F.','读句子，从A–F中选择正确的图片。'),
  reply:g('A~F 중 알맞은 대답을 고르세요.','Choose the right reply from A–F.','从A–F中选择正确的回答。'),
  blank:g('빈칸에 들어갈 단어를 A~F 중에서 고르세요.','Choose the word for the blank from A–F.','从A–F中选择合适的词语填空。'),
  ask3:g('글을 읽고 질문에 알맞은 답을 고르세요.','Read the passage and answer the question.','读短文，选择正确的答案。')}};

/* ---------- text with pinyin, pictures ---------- */
const plain=t=>t.replace(/ /g,'');
const han=t=>el('span',{class:'ex-zh',lang:'zh-CN'},t.split(' ').map((w,i,a)=>{if(w==='（'&&a[i+1]==='）')return '（　　';const p=exam.pinyin[w];return p?el('ruby',{},w,el('rt',{},p)):w;}));
const pic=x=>el('span',{class:'ex-pic'+([...x.replace(/️/g,'')].length>1?' many':'')},x); // emoji for now; readable by screen readers
const picture=(src)=>/\.(png|jpe?g|webp|svg)$/i.test(src)?el('img',{class:'ex-img',src,alt:''}):pic(src);

/* ---------- sound ---------- */
const voices=()=>('speechSynthesis' in window?speechSynthesis.getVoices():[]).filter(v=>/^(zh[-_]CN|cmn)/i.test(v.lang));
const isMale=v=>/kangkang|yunyang|yunxi|yunjian|yunxia|\bmale\b/i.test(v.name);
function pick(who){const all=voices(),male=all.find(isMale),female=all.find(v=>!isMale(v));
 return who==='m'?(male?{voice:male,pitch:1}:{voice:female,pitch:.7}):(female?{voice:female,pitch:1.05}:{voice:male,pitch:1.35});}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let keep=null,file=null; // keep: Chrome may drop an utterance nothing refers to
function say(text,who){return new Promise(resolve=>{
 if(!voices().length){setTimeout(resolve,600);return;}
 const u=keep=new SpeechSynthesisUtterance(text),{voice,pitch}=pick(who);u.lang='zh-CN';if(voice)u.voice=voice;u.pitch=pitch;u.rate=.8;
 const guard=setTimeout(resolve,4000+text.length*700);u.onend=u.onerror=()=>{clearTimeout(guard);resolve();};speechSynthesis.speak(u);});}
const playFile=src=>new Promise(resolve=>{file=new Audio(src);file.onended=file.onpause=file.onerror=()=>resolve();file.play().catch(()=>resolve());});
function hush(){token++;if('speechSynthesis' in window)speechSynthesis.cancel();file?.pause();file=null;playing=null;}
async function once(q,t){
 if(q.audio){await playFile(q.audio);return;} // a recorded file replaces the browser voice
 for(const [who,text] of q.said){await say(plain(text),who);if(t!==token)return;await wait(350);if(t!==token)return;}
 if(q.q){await wait(400);if(t!==token)return;await say('问：'+plain(q.q),q.said[0][0]==='m'?'f':'m');}
}
async function replay(q){hush();const t=token;playing={n:q.n,pass:1};sound();await once(q,t);if(t===token){playing=null;sound();}}
// Exam mode: the recording runs by itself — each item twice, then a pause to answer.
async function runListening(){
 hush();const t=token,list=exam.items.filter(q=>q.part.section==='listening');
 for(;run.ai<list.length;run.ai++){
  const q=list[run.ai];if(run.follow!==false&&run.i!==q.n-1){run.i=q.n-1;draw();}save();
  playing={n:q.n,pass:1};sound();await say(`第${q.n}题`,'f');if(t!==token)return;await wait(500);
  for(const pass of [1,2]){if(t!==token)return;playing={n:q.n,pass};sound();await once(q,t);if(t!==token)return;await wait(900);}
  for(let s=GAP;s>0;s--){if(t!==token)return;playing={n:q.n,gap:s};sound();await wait(1000);}
  if(t!==token)return;run.follow=run.i===q.n-1;
 }
 playing=null;startPhase('check');
}

/* ---------- run ---------- */
const left=()=>run.end?Math.max(0,Math.round((run.end-Date.now())/1000)):0;
const save=()=>{if(run&&screen==='exam')store.set(sessionStorage,RUN,{...run,left:left()});};
const clock=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
function begin(mode){
 hush();const old=store.get(sessionStorage,RUN),resume=mode==='resume'&&old?.id===exam.id;
 run=resume?old:{id:exam.id,mode,phase:mode==='exam'?'listen':'free',i:0,ai:0,ans:{},star:{},end:0,total:0};screen='exam';root.scrollTop=0;
 if(run.phase==='check'||run.phase==='read')startPhase(run.phase,run.left);else{draw();if(run.phase==='listen')runListening();}
 clearInterval(timer);timer=setInterval(tick,500);
}
function startPhase(phase,secs){
 run.phase=phase;run.total=(phase==='check'?exam.checkMinutes:exam.readMinutes)*60;run.end=Date.now()+(secs??run.total)*1000;
 if(phase==='read'&&secs==null)run.i=exam.items.findIndex(q=>q.part.section==='reading');
 save();draw();
}
function tick(){
 if(screen!=='exam'||!run.end)return;const s=left(),node=stage.querySelector('.ex-clock');
 if(node){node.textContent=clock(s);node.classList.toggle('low',s<=60);stage.querySelector('.ex-bar i').style.width=(100-100*s/run.total)+'%';}
 if(s<=0){if(run.phase==='check')startPhase('read');else submit();}
}
const locked=q=>run.mode==='exam'&&q.part.section===(run.phase==='read'?'listening':'reading');
function go(i){const q=exam.items[i];if(!q||locked(q))return;if(run.mode==='free')hush();run.i=i;if(run.phase==='listen')run.follow=q.n===playing?.n;save();draw();stage.querySelector('.ex-main').scrollTop=0;}
function answer(q,a){run.ans[q.n]=a;save();draw();stage.querySelector(`.ex-opts [data-a="${a}"]`)?.focus({preventScroll:true});}
function submit(){
 hush();clearInterval(timer);closeDialog();
 const right=s=>exam.items.filter(q=>q.part.section===s&&run.ans[q.n]===q.a).length;
 run.l=right('listening')*5;run.r=right('reading')*5;
 const all=store.get(localStorage,RESULTS)||{};all[exam.id]=[{l:run.l,r:run.r,date:new Date().toISOString(),mode:run.mode},...(all[exam.id]||[])].slice(0,10);
 store.set(localStorage,RESULTS,all);store.set(sessionStorage,RUN,null);screen='result';reviewAll=false;draw();root.scrollTop=0;
}

/* ---------- dialogs ---------- */
const btn=(label,fn,cls='')=>el('button',{type:'button',class:'ex-btn '+cls,onclick:fn},label);
function closeDialog(){root?.querySelector('dialog')?.remove();}
function dialog(head,body,...buttons){closeDialog();const d=el('dialog',{class:'ex-dialog','aria-label':head},el('h2',{},head),body,el('div',{class:'ex-dialog-foot'},...buttons));d.addEventListener('close',()=>d.remove());root.append(d);d.showModal();}
const shut=()=>btn(tx('닫기','Close','关闭'),closeDialog);
function notes(free=false){return el('ul',{class:'ex-notes'},[
 free?tx('듣기는 원하는 만큼 다시 들을 수 있습니다.','You can replay the listening items as often as you like.','听力可以反复播放。'):tx('듣기는 문항마다 두 번 자동으로 재생되고, 다시 들을 수 없습니다.','Each listening item plays twice automatically and cannot be replayed.','听力每题自动播放两遍，不能重听。'),
 free?tx('시간 제한이 없고, 듣기와 독해를 자유롭게 오갈 수 있습니다.','There is no time limit, and you can move freely between listening and reading.','没有时间限制，可以在听力和阅读之间自由切换。'):tx(`듣기가 끝나면 ${exam.checkMinutes}분 동안 답을 확인하고, 독해는 ${exam.readMinutes}분입니다. 독해로 넘어가면 듣기로 돌아갈 수 없습니다.`,`After listening you have ${exam.checkMinutes} minutes to check your answers, then ${exam.readMinutes} minutes for reading. You cannot go back to listening from reading.`,`听力结束后有${exam.checkMinutes}分钟检查答案，阅读时间为${exam.readMinutes}分钟。进入阅读后不能返回听力。`),
 tx('별표를 누르면 다시 볼 문제로 표시됩니다.','Use the star to mark a question for review.','点击星号可标记需要复查的题目。'),
 tx('답안과 점수는 이 기기의 브라우저에만 저장됩니다.','Answers and scores are stored only in this browser.','答案和分数仅保存在本浏览器中。')].map(t=>el('li',{},t)));}
function sheet(){dialog(tx('답안지','Answer sheet','答题卡'),el('div',{},exam.parts.map(p=>el('div',{class:'ex-sheet'},el('b',{},`${secName(p.section)} ${partName(p)}`),el('div',{},p.items.map(q=>el('button',{type:'button',disabled:locked(q)?'':null,class:run.ans[q.n]!=null?'on':'',onclick:()=>{closeDialog();go(q.n-1);}},el('small',{},q.n),run.ans[q.n]!=null?LET[run.ans[q.n]]:'–',run.star[q.n]?el('i',{},'★'):null)))))),shut());}
function askSubmit(){const miss=exam.items.filter(q=>run.ans[q.n]==null).length;
 dialog(tx('제출할까요?','Submit your answers?','确定交卷吗？'),el('p',{},miss?tx(`아직 풀지 않은 문제가 ${miss}개 있습니다.`,`${miss} question(s) are still unanswered.`,`还有${miss}道题未作答。`):tx('모든 문제에 답했습니다.','You have answered every question.','所有题目均已作答。')),btn(tx('계속 풀기','Keep going','继续答题'),closeDialog),btn(tx('제출하기','Submit','交卷'),submit,'submit'));}
function leave(){if(screen!=='exam'){location.hash='mock';return;}
 dialog(tx('시험을 나갈까요?','Leave the test?','确定退出考试吗？'),el('p',{},tx('지금까지의 답은 이 탭을 닫기 전까지 남아 있어 이어서 풀 수 있습니다.','Your answers are kept until you close this tab, so you can resume.','关闭本标签页之前答案会保留，可以继续作答。')),btn(tx('계속 풀기','Keep going','继续答题'),closeDialog),btn(tx('나가기','Leave','退出'),()=>{location.hash='mock';},'submit'));}

/* ---------- screens ---------- */
function intro(){
 const old=store.get(sessionStorage,RUN),resume=old?.id===exam.id,check=el('p',{class:'ex-sound','aria-live':'polite'});
 const tell=()=>{const ok=voices().length>0;check.classList.toggle('bad',!ok);check.textContent=!ok?tx('이 브라우저에는 중국어 음성이 없어 듣기 문제가 재생되지 않습니다. 컴퓨터에서는 Chrome이나 Edge로 열어 보세요.','This browser has no Chinese voice, so listening items will not play. On a computer, try Chrome or Edge.','此浏览器没有中文语音，听力题无法播放。电脑请使用Chrome或Edge。'):heard?tx('소리가 잘 들리면 시작하세요.','If you can hear it clearly, you can start.','如果声音清楚，就可以开始。'):tx('시작하기 전에 소리를 확인하세요.','Check your sound before you start.','开始前请检查声音。');};
 tell();if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=()=>{if(check.isConnected)tell();};
 const name=el('input',{type:'text',maxlength:'30',autocomplete:'off',value:store.get(localStorage,NAME)||'',placeholder:tx('비워 두어도 됩니다','Optional','可不填'),oninput:e=>store.set(localStorage,NAME,e.target.value.trim()||null)});
 return el('div',{class:'ex-page'},el('h1',{},title(meta)),el('p',{class:'ex-sub'},tx('HSK 3.0 · 듣기 20문항, 독해 20문항 · 200점 만점, 120점 이상 합격','HSK 3.0 · 20 listening and 20 reading items · 200 points, 120 to pass','HSK 3.0 · 听力20题，阅读20题 · 满分200分，120分合格')),
  el('section',{},el('h2',{},tx('소리 확인','Sound check','声音检查')),check,btn(tx('소리 들어 보기','Play a test sound','试听'),async()=>{hush();await say('你好！我们现在开始。','f');heard=true;tell();})),
  el('section',{},el('label',{},el('h2',{},tx('이름 (선택)','Name (optional)','姓名（选填）')),name)),
  el('section',{},el('h2',{},tx('유의 사항','Before you start','注意事项')),notes()),
  el('div',{class:'ex-start'},resume?btn(tx('풀던 시험 이어서 하기','Resume your test','继续上次的考试'),()=>begin('resume'),'go'):null,btn(tx('실전처럼 풀기','Take it as a real test','模拟实考'),()=>begin('exam'),resume?'':'go'),btn(tx('시간 제한 없이 연습','Practise without a timer','不限时练习'),()=>begin('free'))));
}
function options(q,p,mark){
 const list=q.opts||q.pics||p.pics||p.pool,pics=!!(q.pics||p.pics),pool=!q.opts&&!q.pics;
 return el('div',{class:'ex-opts'+(pool?' letters':pics?' pics':''),role:mark?null:'radiogroup','aria-label':mark?null:tx(`${q.n}번 답`,`Answer to question ${q.n}`,`第${q.n}题答案`)},list.map((o,a)=>{
  const on=mark?q.a===a:run.ans[q.n]===a,body=[el('b',{},LET[a]),pool?null:pics?picture(o):han(o),mark&&on?el('em',{},'✓'):null],cls='ex-opt'+(on?' on':'');
  return mark?el('div',{class:cls},body):el('button',{type:'button',role:'radio','aria-checked':String(on),'data-a':a,class:cls,onclick:()=>answer(q,a)},body);}));
}
const poolBox=p=>p.pics||p.pool?el('div',{class:'ex-pool'+(p.pics?' pics':p.type==='blank'?' words':'')},(p.pics||p.pool).map((o,a)=>el('div',{},el('b',{},LET[a]),p.pics?picture(o):han(o)))):null;
const stem=q=>q.text?el('div',{class:'ex-text'},q.text.map(t=>el('p',{},han(t))),q.q?el('p',{class:'ex-ask'},'★ ',han(q.q)):null):null;
const script=q=>el('div',{class:'ex-text'},q.said.map(([who,t])=>el('p',{},q.said.length>1?el('span',{class:'ex-who'},who==='m'?'男':'女'):null,han(t))),q.q?el('p',{class:'ex-ask'},'问：',han(q.q)):null);
const example=p=>el('div',{class:'ex-card ex-example'},el('span',{class:'ex-tag'},tx('예시','Example','例')),p.ex.said?script(p.ex):stem(p.ex),options(p.ex,p,true));
function status(){
 if(run.mode==='free')return el('span',{class:'ex-state'},tx('연습 · 시간 제한 없음','Practice · no time limit','练习 · 不限时'));
 if(run.phase==='listen')return el('div',{class:'ex-state'},el('span',{class:'ex-now'}),el('div',{class:'ex-bar'},el('i')));
 return el('div',{class:'ex-state'},el('span',{},run.phase==='check'?tx('듣기 답 확인','Check listening','检查听力'):tx('독해 남은 시간','Reading time left','阅读剩余时间'),' ',el('b',{class:'ex-clock'},clock(left()))),el('div',{class:'ex-bar'},el('i',{style:`width:${100-100*left()/run.total}%`})));
}
function sound(){ // reflect what is playing without redrawing the page
 if(!stage)return;const now=stage.querySelector('.ex-now');
 if(now&&playing){now.replaceChildren(playing.gap?tx(`${playing.n}번 답할 시간 `,`Answer question ${playing.n} `,`第${playing.n}题作答 `):tx(`${playing.n}번 듣는 중 (${playing.pass}/2)`,`Playing question ${playing.n} (${playing.pass}/2)`,`正在播放第${playing.n}题（${playing.pass}/2）`),playing.gap?el('b',{class:'ex-clock'},clock(playing.gap)):'');
  stage.querySelector('.ex-bar i').style.width=100*(playing.n-(playing.gap?0:1))/20+'%';}
 stage.querySelectorAll('.ex-q,[data-replay]').forEach(b=>b.classList.toggle('playing',!!playing&&Number(b.dataset.n||b.dataset.replay)===playing.n));
}
const replayBtn=q=>el('button',{type:'button',class:'ex-btn ex-replay','data-replay':q.n,onclick:()=>replay(q)},'▶ ',tx('듣기','Play','播放'));
const starBtn=q=>el('button',{type:'button',class:'ex-star'+(run.star[q.n]?' on':''),'aria-pressed':String(!!run.star[q.n]),'aria-label':tx('다시 볼 문제로 표시','Mark for review','标记复查'),onclick:()=>{run.star[q.n]=!run.star[q.n];save();draw();}},run.star[q.n]?'★':'☆');
const pinyin=()=>store.get(localStorage,PINYIN)!==false;
function test(){
 const q=exam.items[run.i],p=q.part,prev=exam.items[run.i-1],next=exam.items[run.i+1],name=store.get(localStorage,NAME);
 const side=el('div',{class:'ex-side',role:'navigation','aria-label':tx('문제 목록','Questions','题目列表')},['listening','reading'].map(s=>el('div',{class:'ex-sec'+(locked(exam.items.find(x=>x.part.section===s))?' off':'')},el('h2',{},secName(s)),exam.parts.filter(x=>x.section===s).map(x=>{const open=x===p;return [
  el('button',{type:'button',class:'ex-part'+(open?' open':''),'aria-expanded':String(open),disabled:locked(x.items[0])?'':null,onclick:()=>go(x.from-1)},partName(x),el('small',{},`${x.from}–${x.to}`)),
  open?el('div',{class:'ex-qs'},x.items.map(y=>el('button',{type:'button',class:'ex-q'+(y===q?' now':''),'data-n':y.n,'aria-current':y===q?'true':null,onclick:()=>go(y.n-1)},y.n,el('span',{class:'ex-mark'},run.ans[y.n]!=null?LET[run.ans[y.n]]:'',run.star[y.n]?' ★':'')))):null];}))));
 const main=el('section',{class:'ex-main'},el('header',{class:'ex-head'},el('h1',{},`${secName(p.section)} ${partName(p)}`,el('small',{},tx(`${p.from}–${p.to}번`,`Questions ${p.from}–${p.to}`,`第${p.from}–${p.to}题`))),status()),
  el('p',{class:'ex-guide'},L(GUIDE[p.section][p.type])),poolBox(p),q===p.items[0]?example(p):null,
  el('div',{class:'ex-card'},el('div',{class:'ex-card-head'},el('span',{class:'ex-no'},q.n),q.said&&run.mode==='free'?replayBtn(q):null,starBtn(q)),stem(q),options(q,p)));
 const foot=el('div',{class:'ex-foot'},prev&&!locked(prev)?btn(tx('이전','Previous','上一题'),()=>go(run.i-1)):null,
  next&&!locked(next)?btn(tx('다음','Next','下一题'),()=>go(run.i+1),'go'):run.phase==='check'?btn(tx('독해 시작','Start reading','开始阅读'),()=>startPhase('read'),'go'):p.section==='reading'?btn(tx('제출하기','Submit','交卷'),askSubmit,'submit'):null);
 const info=el('aside',{class:'ex-info'},
  el('dl',{},name?[el('dt',{},tx('이름','Name','姓名')),el('dd',{},name)]:null,el('dt',{},tx('답한 문제','Answered','已答')),el('dd',{},`${Object.keys(run.ans).length} / ${exam.items.length}`)),
  el('div',{class:'ex-tools'},btn(tx('유의 사항','Notes','注意事项'),()=>dialog(tx('유의 사항','Notes','注意事项'),notes(run.mode==='free'),shut())),btn(tx('답안지','Answer sheet','答题卡'),sheet),btn(tx('글자 크기','Font size','字号'),()=>{store.set(localStorage,SIZE,((store.get(localStorage,SIZE)||0)+1)%3);draw();}),btn(pinyin()?tx('병음 끄기','Hide pinyin','隐藏拼音'):tx('병음 켜기','Show pinyin','显示拼音'),()=>{store.set(localStorage,PINYIN,!pinyin());draw();})),
  run.phase==='check'?btn(tx('독해 시작','Start reading','开始阅读'),()=>startPhase('read'),'go'):null,btn(tx('제출하기','Submit','交卷'),askSubmit,'submit'));
 return el('div',{class:'ex-grid'},side,el('div',{class:'ex-mid'},main,foot),info);
}
function result(){
 const total=run.l+run.r,pass=total>=exam.pass,list=exam.items.filter(q=>reviewAll||run.ans[q.n]!==q.a);
 const choice=(q,a)=>{if(a==null)return tx('답하지 않음','No answer','未作答');const o=(q.opts||q.pics||q.part.pics||q.part.pool)[a];return [el('b',{},LET[a]),q.pics||(!q.opts&&q.part.pics)?picture(o):han(o)];};
 return el('div',{class:'ex-page wide'},el('h1',{},tx('시험 결과','Your result','考试结果')),
  el('div',{class:'ex-score'},el('div',{},el('strong',{},total),` / ${exam.total}`,el('p',{class:pass?'pass':''},pass?tx('합격 기준을 넘었습니다','Above the pass mark','达到合格线'):tx(`합격 기준 ${exam.pass}점까지 ${exam.pass-total}점 남았습니다`,`${exam.pass-total} points short of the pass mark (${exam.pass})`,`距离合格线${exam.pass}分还差${exam.pass-total}分`))),
   el('table',{},el('tbody',{},['listening','reading'].map(s=>[el('tr',{class:'sum'},el('th',{scope:'row'},secName(s)),el('td',{},`${s==='listening'?run.l:run.r} / 100`)),exam.parts.filter(p=>p.section===s).map(p=>el('tr',{},el('th',{scope:'row'},partName(p)),el('td',{},`${p.items.filter(q=>run.ans[q.n]===q.a).length} / ${p.items.length}`)))])))),
  el('p',{class:'ex-sub'},tx('문항당 5점으로 계산한 연습용 점수이며 공식 성적과는 다를 수 있습니다.','A practice score at 5 points per item. Official scoring may differ.','按每题5分计算的练习分数，可能与正式成绩不同。')),
  el('div',{class:'ex-review-head'},el('h2',{},reviewAll?tx('전체 문제','All questions','全部题目'):list.length?tx(`틀린 문제 ${list.length}개`,`${list.length} to review`,`错题${list.length}道`):tx('틀린 문제가 없습니다','No mistakes','没有错题')),btn(reviewAll?tx('틀린 문제만 보기','Show mistakes only','只看错题'):tx('전체 보기','Show all','查看全部'),()=>{reviewAll=!reviewAll;hush();const y=root.scrollTop;draw();root.scrollTop=y;})),
  list.map(q=>{const ok=run.ans[q.n]===q.a;return el('div',{class:'ex-card ex-rev'},el('div',{class:'ex-card-head'},el('span',{class:'ex-no'+(ok?'':' no')},q.n),el('span',{class:'ex-sub'},`${secName(q.part.section)} ${partName(q.part)}`),q.said?replayBtn(q):null),q.said?script(q):stem(q),currentLang!=='zh'?el('p',{class:'ex-tr'},L(q.tr)):null,
   el('p',{class:'ex-line'},el('span',{},tx('정답','Answer','正确答案')),choice(q,q.a)),ok?null:el('p',{class:'ex-line mine'},el('span',{},tx('내 답','Yours','你的答案')),choice(q,run.ans[q.n])));}),
  el('div',{class:'ex-start'},btn(tx('다시 풀기','Try again','再做一次'),()=>{hush();run=null;screen='intro';draw();root.scrollTop=0;},'go'),btn(tx('모의고사 목록','All mock tests','模拟考试列表'),()=>{location.hash='mock';})));
}
let drawn=-1;
function draw(){
 const top=stage.querySelector('.ex-main')?.scrollTop||0;
 root.className=`exam size-${store.get(localStorage,SIZE)||0}${pinyin()?'':' nopy'}`;
 stage.replaceChildren(el('header',{class:'ex-top'},el('span',{class:'brand-mark'},'HSK',el('span',{class:'brand-dot'})),el('span',{},title(meta)),btn(tx('나가기','Exit','退出'),leave)),screen==='intro'?intro():screen==='exam'?test():result());
 if(screen!=='exam')return;
 if(drawn===run.i)stage.querySelector('.ex-main').scrollTop=top;drawn=run.i;sound();
 const now=stage.querySelector('.ex-q.now'),side=stage.querySelector('.ex-side');if(side.scrollWidth>side.clientWidth)side.scrollLeft=now.offsetLeft-side.offsetLeft-side.clientWidth/2;
}

/* ---------- entry points used by app.js ---------- */
function close(){
 if(!root)return;save();hush();clearInterval(timer);if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=null;
 root.remove();root=stage=run=null;screen='intro';document.body.classList.remove('exam-open');document.querySelectorAll('body>[inert]').forEach(n=>{n.inert=false;});
}
async function route(page){
 const m=EXAMS.find(x=>'exam-'+x.id===page);if(!m){close();return;}
 if(root&&meta===m){if(exam)draw();document.title=title(m)+' | HSK';return;} // language change
 close();meta=m;exam=null;stage=el('div',{class:'ex-stage'},el('p',{class:'ex-page'},tx('문제를 불러오는 중입니다.','Loading the test.','正在加载试题。')));
 const mine=root=el('div',{class:'exam'},stage);[...document.body.children].forEach(n=>{if(n.tagName!=='SCRIPT')n.inert=true;});document.body.append(root);document.body.classList.add('exam-open');
 try{const d=await load(m.id);if(root!==mine)return;exam=d;draw();document.title=title(m)+' | HSK';}
 catch(error){console.error(error);if(root===mine)stage.replaceChildren(el('div',{class:'ex-page'},el('p',{},tx('문제를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.','Could not load the test. Please try again.','无法加载试题，请稍后重试。')),link('#mock',tx('돌아가기','Back','返回'),'ex-btn')));}
}
function panel(){const all=store.get(localStorage,RESULTS)||{};return [
 el('div',{class:'mock-panel-head'},el('h2',{},tx('실전 모의고사','Mock tests','模拟考试')),el('p',{},tx('HSK 3.0 시험 순서대로 풀고 바로 채점합니다. 2급부터는 준비되는 대로 추가합니다.','Follow the HSK 3.0 test order and get your score right away. Level 2 and up will be added.','按HSK 3.0考试顺序作答，即时评分。二级及以上将陆续添加。'))),
 el('div',{class:'mock-grid'},EXAMS.map(m=>{const r=all[m.id]?.[0];return link('#exam-'+m.id,[el('strong',{class:'mock-card-title'},tx(`${m.level}급 ${m.no}회`,`Level ${m.level} · Test ${m.no}`,`${m.level}级 第${m.no}套`)),el('span',{class:'mock-card-meta'},icon('list'),tx('40문항','40 questions','40题')),el('span',{class:'mock-card-meta'},icon('clock'),tx('35분 안팎','About 35 min','约35分钟')),el('span',{class:'mock-card-result'},icon('checkCircle'),r?tx(`최근 점수 ${r.l+r.r} / 200`,`Last score ${r.l+r.r} / 200`,`最近成绩 ${r.l+r.r} / 200`):tx('결과 즉시 확인 가능','Instant results','即时查看结果'))],'mock-card');}))];}
addEventListener('pagehide',save);
window.HSKMock={route,panel,isExam:page=>EXAMS.some(x=>'exam-'+x.id===page)};
})();
