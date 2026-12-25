/* Study version of the mock exams (#review-hsk1-1): one question at a time, marked at once, with pen, explanation, analysis,
   word list and AI tutor at hand. Screen layout modelled on the review page of Satapsite; questions come from mock/<id>.json.
   Drawn by mock.js (route, loading, sound and item helpers arrive as `kit`). Progress and handwriting stay in this browser. */
(()=>{
'use strict';
const SAVE=id=>'hsk-review:'+id,INK=id=>'hsk-review-ink:'+id,DARK='hsk-review-dark',PACE='hsk-review-pace';
const PACES=[[.6,['느리게','Slow','慢速']],[.8,['보통','Normal','正常']],[1,['빠르게','Fast','快速']]];
let k=null,st=null,id=null,speaking=null,words=null,embedded=null;
const read=(key,d)=>k?.store.get(localStorage,key)??d,write=(key,v)=>k.store.set(localStorage,key,v);

/* ---------- state ---------- */
const items=()=>k.exam.items,now=()=>items()[st.i],rec=q=>st.p[q.n]||{};
const keep=()=>write(SAVE(id),{i:st.i,p:st.p});
const set=(q,v)=>{if(v)st.p[q.n]=v;else delete st.p[q.n];keep();};
// A question is done once it has been checked: right, wrong, or (writing and speaking) looked up.
const typedKind=q=>['hanzi','fill','short'].includes(k.kind(q)),open=q=>['sent','essay','speak'].includes(k.kind(q));
const right=q=>{const r=rec(q);if(!r.done)return null;if(open(q))return r.self??null;if(r.pick==null)return 0;
 return typeof q.a==='string'?+[q.a,...(q.ok||[])].some(x=>k.norm(x)===k.norm(r.pick)):+(r.pick===q.a);};
const tally=list=>({done:list.filter(q=>rec(q).done).length,ok:list.filter(q=>right(q)===1).length});
const groupOf=q=>q.group?q.group.items:[q];

/* ---------- moving about ---------- */
function go(i){if(!items()[i])return;stop();st.i=i;keep();render();k.root.scrollTop=0;}
function stop(){speaking=null;k.hush();}
async function speak(key,job){if(speaking===key){stop();paintSound();return;}speaking=key;paintSound();if(await job()&&speaking===key){speaking=null;paintSound();}}
function paintSound(){k.stage.querySelectorAll('[data-say]').forEach(b=>{const on=b.dataset.say===speaking;b.classList.toggle('on',on);b.querySelector('i').textContent=on?'■':'▶';});}
const sayBtn=(key,label,job,cls='')=>el('button',{type:'button',class:'rv-say '+cls,'data-say':key,'aria-label':label||tx('듣기','Listen','播放'),onclick:()=>speak(key,job)},el('i',{},'▶'),label);

/* ---------- left side: what to read or hear ---------- */
const cuts=/[^。！？；]+[。！？；]*[”’]?/g;
const blanks=(t,x,q)=>t.split(/(\{\d\})/).map(s=>{const m=/^\{(\d)\}$/.exec(s);if(!m)return s;const y=x.items[+m[1]],r=rec(y),shown=r.done&&typeof y.a==='number'&&y.opts;
 return el('b',{class:'rv-blank'+(y===q?' now':'')},shown?y.opts[y.a]:y.n);});
const order=q=>q.part.type==='order';
function slots(x,q){return el('ol',{class:'ex-slots'},x.slots.map(s=>{const y=typeof s==='number'?x.items[s]:null,r=y&&rec(y);return el('li',{class:y?(y===q?'now':''):'fixed'},el('b',{},y?(r.done?k.LET[y.a]:r.pick!=null?k.LET[r.pick]:' '):s),el('small',{},y?y.n:tx('고정','fixed','固定')));}));}
function player(q){const said=k.spoken(q),shared=q.group?.said?groupOf(q):null;
 return el('div',{class:'rv-player'},sayBtn('q'+q.n,q.part.section==='listening'?tx('문제 듣기','Play the recording','播放录音'):tx('자료 듣기','Play the material','播放材料'),()=>k.play(q),'main'),
  el('div',{class:'rv-pace',role:'group','aria-label':tx('말하기 속도','Speed','语速')},PACES.map(([v,l])=>el('button',{type:'button','aria-pressed':String(read(PACE,.8)===v),onclick:e=>{write(PACE,v);k.setPace(v);e.target.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===e.target)));}},tx(...l)))),
  shared&&shared.length>1?el('p',{class:'rv-note'},tx(`${shared[0].n}~${shared.at(-1).n}번이 함께 쓰는 녹음입니다.`,`One recording for questions ${shared[0].n}–${shared.at(-1).n}.`,`第${shared[0].n}-${shared.at(-1).n}题共用一段录音。`)):null,
  k.hasVoice()?null:el('p',{class:'rv-note bad rv-novoice'},tx('이 브라우저에는 중국어 음성이 없습니다. Chrome이나 Edge로 열어 보세요.','This browser has no Chinese voice. Try Chrome or Edge.','此浏览器没有中文语音，请使用Chrome或Edge。')));
}
// The script of a recording, one tap per sentence to hear it again.
function transcript(q){const said=k.spoken(q);return el('div',{class:'rv-script'},el('h3',{},tx('듣기 원문','Script','听力原文')),said.map(([who,t],i)=>el('p',{},sayBtn('s'+q.n+'-'+i,'',()=>k.read(t,who)),el('span',{},said.length>1?el('span',{class:'rv-who'},who==='m'?'男：':'女：'):null,k.han(t)))),
 q.q?el('p',{},el('span',{class:'rv-asked'},'问：',k.han(q.q))):null);}
function material(q){
 const p=q.part,x=q.group;
 if(p.section==='listening')return [player(q),rec(q).done?transcript(q):el('p',{class:'rv-note'},tx('답을 고르면 듣기 원문이 나옵니다.','The script appears after you answer.','作答后显示听力原文。'))];
 if(x)return [x.said?[player(q),rec(q).done?transcript(q):null]:null,x.title?el('h2',{class:'ex-title',lang:'zh-CN'},x.title):null,
  x.text?.map(t=>el('p',{class:'ex-zh rv-para',lang:'zh-CN'},blanks(t,x,q))),
  order(q)?[slots(x,q),el('div',{class:'ex-paras'},x.pool.map((o,a)=>el('div',{},el('b',{},k.LET[a]),el('span',{class:'ex-zh',lang:'zh-CN'},o))))]:null];
 return [q.said?[player(q),rec(q).done?transcript(q):null]:null,q.cells?k.tiles(q):null,q.shots?el('div',{class:'ex-shots'+(q.shots.length>1?' many':'')},q.shots.map((s,i)=>el('div',{},k.picture(s),q.shots.length>1?el('small',{},i+1):null))):null,q.chart?k.chart(q.chart):null,
  q.src?el('p',{class:'rv-source'},currentLang==='ko'?q.src.ko:q.src.en):null,q.word&&!q.cells?el('p',{class:'ex-word',lang:'zh-CN'},q.word):null,
  q.text?.map(t=>el('p',{class:'rv-para'},k.han(t,q.py))),asks(q)?null:q.q?el('p',{class:'rv-para'},k.han(q.q)):null];
}
// The question is printed on the right, except when it is the only thing there is to read.
const asks=q=>q.q&&(q.part.section==='listening'?rec(q).done:q.text||q.group||q.shots||q.chart||q.src);

/* ---------- right side: question and answer ---------- */
function pick(q,a){const r=rec(q);if(r.done)return;set(q,{...r,pick:a,first:r.first??a,done:1});render();}
function reveal(q){const r=rec(q);set(q,{...r,done:1});render();}
function answerBox(q){
 const r=rec(q),kind=k.kind(q);
 if(kind==='speak')return [k.tape(q),k.stt.can?el('label',{class:'ex-check rv-stt'},el('input',{type:'checkbox',checked:k.stt.on()?'':null,onchange:e=>k.stt.set(e.target.checked)}),
   tx('녹음하면서 받아 적기','Write it out while recording','录音时转写'),el('small',{class:'ex-sub'},tx(' (켜면 소리가 브라우저 회사 서버로 갑니다)',' (your voice then goes to the browser maker’s servers)','（开启后声音会发送到浏览器公司的服务器）'))):null,heardBox(q)];
 if(typedKind(q)||open(q)){
  const big=kind==='essay',count=q.min?el('p',{class:'ex-size'}):null,size=()=>{if(count){const n=String(rec(q).pick||'').replace(/\s/g,'').length;count.textContent=tx(`${n}자 / ${q.min}자 이상`,`${n} / at least ${q.min} characters`,`${n}字 / 不少于${q.min}字`);}};size();
  const box=el(big?'textarea':'input',{class:big?'ex-essay':kind==='hanzi'?'ex-hanzi':'ex-line-in',type:big?null:'text',rows:big?'9':null,lang:'zh-CN',autocomplete:'off',spellcheck:'false',maxlength:big?'3000':'80',readonly:r.done&&typedKind(q)?'':null,'aria-label':tx(`${q.n}번 답`,`Answer to question ${q.n}`,`第${q.n}题答案`),
   oninput:e=>{const v=e.target.value,old=rec(q);if(v.trim())set(q,{...old,pick:big?v:v.trim()});else{const {pick:_,...rest}=old;set(q,Object.keys(rest).length?rest:null);}size();const b=k.stage.querySelector('.rv-check');if(b)b.disabled=!v.trim();aiReady(q);},
   onkeydown:e=>{if(!big&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&rec(q).pick!=null&&typedKind(q))reveal(q);}});box.value=r.pick??'';
  return [box,count,typedKind(q)&&!r.done?el('button',{type:'button',class:'rv-btn primary rv-check',disabled:r.pick==null?'':null,onclick:()=>reveal(q)},tx('답 확인','Check','核对答案')):null];
 }
 const list=k.choices(q),pics=!!(q.pics||(!q.opts&&q.part.pics)),letters=order(q),tf=kind==='tf';
 return el('div',{class:'rv-opts'+(pics?' pics':letters||tf?' letters':''),role:'group','aria-label':tx('보기','Choices','选项')},list.map((o,a)=>{
  const cls=!r.done?'':a===q.a?' correct':a===r.pick?' wrong':'';
  return el('button',{type:'button',class:'rv-opt'+cls,'aria-disabled':r.done?'true':null,'aria-label':cls===' correct'?tx(`${k.LET[a]}, 정답`,`${k.LET[a]}, correct answer`,`${k.LET[a]}，正确答案`):null,onclick:()=>pick(q,a)},
   tf?el('span',{class:'t'},o):[el('span',{class:'l'},k.LET[a]),letters?null:el('span',{class:'t'},pics?k.picture(o):q.opts||q.group?k.han(o):k.poolText(q.part,o))]);}));
}
/* ---------- AI marking of writing and speaking (the mock test's marker, through kit.aiMark) ----------
   The mark (0–10), feedback and corrected answer are kept with the question's record; 7 and up counts as done well. */
const marking=new Set(),markErr={};
const mineText=q=>String((k.kind(q)==='speak'?rec(q).heard:rec(q).pick)||'').trim();
function aiReady(q){const b=k.stage.querySelector('.rv-ai-btn');if(b&&!marking.has(q.n))b.disabled=!mineText(q);}
function heardBox(q){
 const box=el('textarea',{rows:'3',lang:'zh-CN',class:'rv-heard',maxlength:'2000',placeholder:tx('말한 내용을 중국어로 적어 주세요. 받아 적기를 켜고 녹음하면 자동으로 채워집니다.','Type what you said, in Chinese. With writing it out turned on, recording fills it in.','请用中文写下你说的内容。开启转写后录音会自动填入。'),
  oninput:e=>{set(q,{...rec(q),heard:e.target.value});aiReady(q);}});box.value=rec(q).heard||'';
 return el('label',{class:'ex-heard'},el('span',{class:'ex-sub'},tx('말한 내용 (AI 채점용)','What you said (for AI marking)','说的内容（用于AI评分）')),box);
}
async function aiGrade(q){
 const text=mineText(q),mine=st;if(!text||marking.has(q.n))return;
 marking.add(q.n);delete markErr[q.n];render();
 try{const m=await k.aiMark(q,text);if(st!==mine)return;set(q,{...rec(q),ai:{...m,for:text},done:1,self:m.score>=7?1:0});}
 catch(e){console.warn('[review AI marking]',e);if(st!==mine)return;
  markErr[q.n]=e.off?tx('AI 채점이 아직 연결되지 않았습니다.','AI marking is not connected yet.','AI评分尚未连接。'):tx('지금은 AI 채점을 받지 못했습니다. 잠시 후 다시 시도해 주세요.','Could not get an AI mark right now. Please try again in a moment.','暂时无法获取AI评分，请稍后再试。');}
 finally{marking.delete(q.n);if(st===mine)render();}
}
function aiRow(q){
 if(!open(q))return null;
 const r=rec(q),text=mineText(q),busy=marking.has(q.n),err=markErr[q.n];
 return el('div',{class:'rv-ai'},
  el('div',{class:'rv-ai-go'},el('button',{type:'button',class:'rv-btn primary rv-ai-btn',disabled:busy||!text?'':null,onclick:()=>aiGrade(q)},busy?tx('AI 채점 중…','Marking…','AI评分中…'):r.ai&&r.ai.for===text?tx('AI 다시 채점','Mark again with AI','AI重新评分'):tx('AI 채점','Mark with AI','AI评分')),
   el('span',{class:'ex-sub'},k.kind(q)==='speak'?tx('적은 내용이 AI 서버로 보내집니다. 점수는 참고용입니다.','What you wrote goes to the AI server. The mark is a guide.','所写内容会发送到AI服务器，分数仅供参考。'):tx('답이 AI 서버로 보내집니다. 점수는 참고용입니다.','Your answer goes to the AI server. The mark is a guide.','答案会发送到AI服务器，分数仅供参考。'))),
  err?el('p',{class:'ex-ai-err'},err):null,
  r.ai?el('div',{class:'ex-ai','aria-live':'polite'},k.markResult(r.ai,q),r.ai.for!==text?el('p',{class:'ex-sub'},tx('(고치기 전 답의 점수입니다)','(This is the mark for your answer before you changed it.)','（这是修改前答案的分数）')):null):null,
  r.ai?k.rubricView(q):null);
}
const answerText=q=>typeof q.a==='number'?(k.kind(q)==='tf'?'√×〇'[q.a]:k.LET[q.a]):[].concat(q.a)[0];
function verdict(q){
 const r=rec(q);if(!r.done)return el('div',{class:'rv-result','aria-live':'polite'});
 if(open(q))return el('div',{class:'rv-result','aria-live':'polite'},el('h3',{},tx('예시 답안','Sample answer','参考答案')),[].concat(q.a).map(t=>el('p',{class:'ex-zh rv-para',lang:'zh-CN'},t)),
  el('div',{class:'rv-self',role:'group','aria-label':tx('직접 채점','Mark yourself','自行评分')},[[1,tx('잘했어요','Good','很好')],[0,tx('다시 볼래요','Review again','需要再练')]].map(([v,l])=>el('button',{type:'button',class:'rv-btn','aria-pressed':String(r.self===v),onclick:()=>{set(q,{...r,self:v});render();}},l))));
 const ok=right(q);return el('div',{class:'rv-result '+(ok?'ok':'bad'),'aria-live':'polite'},ok?tx('정답입니다.','Correct.','回答正确。'):[r.pick==null?tx('정답은 ','The answer is ','正确答案是 '):tx('아쉬워요. 정답은 ','Not quite. The answer is ','不对。正确答案是 '),el('b',{lang:'zh-CN'},answerText(q)),tx('입니다.','.','。')]);
}
function question(q){
 const r=rec(q),p=q.part,last=st.i===items().length-1,next=items()[st.i+1],turn=next&&next.part.section!==p.section;
 return el('section',{class:'rv-pane rv-qpane'},
  el('div',{class:'rv-qhead'},el('span',{class:'rv-qnum'},q.n),el('span',{class:'rv-tag'},k.secName(p.section)+' '+k.partName(p))),
  el('p',{class:'rv-guide'},L(k.guide(p))),
  (q.group||p.section==='listening')&&q.text?q.text.map(t=>el('p',{class:'rv-stem'},k.han(t))):null,asks(q)&&p.section!=='listening'?el('p',{class:'rv-stem'},k.han(q.q)):null,
  answerBox(q),aiRow(q),verdict(q),
  el('div',{class:'rv-row'},el('button',{type:'button',class:'rv-btn',disabled:st.i?null:'',onclick:()=>go(st.i-1)},'← ',tx('이전','Previous','上一题')),
   el('button',{type:'button',class:'rv-btn',disabled:r.done?'':null,onclick:()=>reveal(q)},open(q)?tx('예시 답안 보기','Sample answer','参考答案'):tx('정답 보기','Show answer','查看答案')),
   el('button',{type:'button',class:'rv-btn',disabled:r.done?null:'',onclick:()=>{set(q,r.first!=null?{first:r.first}:null);render();}},tx('다시 풀기','Try again','重做')),
   el('button',{type:'button',class:'rv-btn primary',onclick:()=>go(last?0:st.i+1)},last?tx('처음으로','Back to 1','回到第1题'):turn?tx(`${k.secName(next.part.section)}로 →`,`${k.secName(next.part.section)} →`,`进入${k.secName(next.part.section)} →`):tx('다음 →','Next →','下一题 →'))));
}

/* ---------- pen ---------- */
const COLORS=['#d32f2f','#1d6fd1','#1f2d27','#f2b705'],WIDTHS=[2,4,8];
const pen={show:false,tool:'none',color:COLORS[0],width:4};
let ink={},undo=[],redo=[];
const strokes=q=>ink[q.n]?.s||[];
function saveInk(q,s,w){if(s.length)ink[q.n]={w,s};else delete ink[q.n];try{const raw=JSON.stringify(ink);if(raw.length<2e6)localStorage.setItem(INK(id),raw);}catch{}}
const line=p=>{let d='M'+p[0]+' '+p[1];if(p.length===2)return d+'l.1 0';for(let i=2;i<p.length-2;i+=2)d+='Q'+p[i]+' '+p[i+1]+' '+(p[i]+p[i+2])/2+' '+(p[i+1]+p[i+3])/2;return d+'L'+p.at(-2)+' '+p.at(-1);};
const NS='http://www.w3.org/2000/svg';
function path(s){const n=document.createElementNS(NS,'path');for(const [a,v] of Object.entries({d:line(s.p),fill:'none',stroke:s.c,'stroke-width':s.w,'stroke-linecap':'round','stroke-linejoin':'round',opacity:s.m==='mark'?.35:1}))n.setAttribute(a,v);return n;}
// Strokes keep the width of the board they were drawn on, so they are scaled when the window size changes.
function inkLayer(q,board){
 const svg=document.createElementNS(NS,'svg'),g=document.createElementNS(NS,'g');svg.setAttribute('class','rv-ink');svg.setAttribute('aria-hidden','true');svg.append(g);
 const base=()=>ink[q.n]?.w||board.clientWidth,scale=()=>board.clientWidth/base();
 const paint=()=>{g.setAttribute('transform',`scale(${scale()})`);g.replaceChildren(...strokes(q).map(path));};
 const point=e=>{const r=svg.getBoundingClientRect(),f=scale();return [Math.round((e.clientX-r.left)/f*10)/10,Math.round((e.clientY-r.top)/f*10)/10];};
 const change=s=>{undo.push(strokes(q));redo=[];saveInk(q,s,base());paint();paintPen();};
 let live=null,node=null,gone=null;
 const rub=e=>{const [x,y]=point(e),left=gone.filter(s=>{for(let i=0;i<s.p.length;i+=2)if(Math.hypot(s.p[i]-x,s.p[i+1]-y)<12+s.w/2)return false;return true;});if(left.length!==gone.length){gone=left;g.replaceChildren(...gone.map(path));}};
 svg.addEventListener('pointerdown',e=>{if(pen.tool==='none'||e.button)return;e.preventDefault();svg.setPointerCapture(e.pointerId);
  if(pen.tool==='erase'){gone=strokes(q);rub(e);return;}
  live={c:pen.color,w:pen.tool==='mark'?pen.width*4+6:pen.width,m:pen.tool,p:point(e)};node=path(live);g.append(node);});
 svg.addEventListener('pointermove',e=>{if(gone){rub(e);return;}if(!live)return;for(const x of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const [a,b]=point(x);if(Math.hypot(a-live.p.at(-2),b-live.p.at(-1))>1.5)live.p.push(a,b);}node.setAttribute('d',line(live.p));});
 const end=()=>{if(gone){if(gone.length!==strokes(q).length)change(gone);gone=null;}else if(live){const s=live;live=null;change([...strokes(q),s]);}};
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.step=(from,to)=>{if(!from.length)return;to.push(strokes(q));saveInk(q,from.pop(),base());paint();paintPen();};svg.clear=()=>{if(strokes(q).length)change([]);};svg.paint=paint;
 return svg;
}
function penBar(){
 const layer=()=>k.stage.querySelector('.rv-ink'),q=now(),tool=(t,label,glyph)=>el('button',{type:'button','aria-pressed':String(pen.tool===t),title:label,'aria-label':label,onclick:()=>{pen.tool=t;paintPen();}},draw(glyph),el('span',{},label));
 const act=(label,glyph,fn,off)=>el('button',{type:'button',title:label,'aria-label':label,disabled:off?'':null,onclick:fn},draw(glyph));
 return el('div',{class:'rv-penbar',role:'toolbar','aria-label':tx('펜 도구','Pen tools','画笔工具')},
  el('div',{},tool('none',tx('선택','Select','选择'),'hand'),tool('pen',tx('펜','Pen','画笔'),'pen'),tool('mark',tx('형광펜','Marker','荧光笔'),'mark'),tool('erase',tx('지우개','Eraser','橡皮'),'erase')),
  el('div',{},COLORS.map((c,i)=>el('button',{type:'button',class:'rv-color',style:'--c:'+c,'aria-pressed':String(pen.color===c),'aria-label':[tx('빨강','Red','红色'),tx('파랑','Blue','蓝色'),tx('검정','Black','黑色'),tx('노랑','Yellow','黄色')][i],onclick:()=>{pen.color=c;if(pen.tool==='none'||pen.tool==='erase')pen.tool='pen';paintPen();}})),
   WIDTHS.map((w,i)=>el('button',{type:'button',class:'rv-width',style:`--w:${w+2}px`,'aria-pressed':String(pen.width===w),'aria-label':[tx('가늘게','Thin','细'),tx('보통 굵기','Medium','中'),tx('굵게','Thick','粗')][i],onclick:()=>{pen.width=w;paintPen();}}))),
  el('div',{},act(tx('되돌리기','Undo','撤销'),'undo',()=>layer().step(undo,redo),!undo.length),act(tx('다시 하기','Redo','重做'),'redo',()=>layer().step(redo,undo),!redo.length),act(tx('이 문제 필기 모두 지우기','Clear this question','清除本题笔迹'),'trash',()=>layer().clear(),!strokes(q).length),
   act(tx('펜 닫기','Close','关闭'),'close',()=>{pen.show=false;pen.tool='none';paintPen();})));
}
function paintPen(){const s=k.stage,old=s.querySelector('.rv-penbar');old?.remove();if(pen.show)s.querySelector('.rv').append(penBar());const b=s.querySelector('[data-tool=pen]');b.setAttribute('aria-pressed',String(pen.show));s.querySelector('.rv-ink').setAttribute('data-pen',pen.tool);
 s.querySelector('.rv-board').classList.toggle('inked',pen.show||strokes(now()).length>0);}

/* ---------- words ---------- */
// Split Chinese text into dictionary words: the browser's word breaks first, longest dictionary match inside them.
const cutter=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('zh',{granularity:'word'}):null;
function split(text){
 const out=[];for(const run of String(text).replace(/ /g,'').match(/\p{Script=Han}+/gu)||[]){
  const ends=new Set(cutter?[...cutter.segment(run)].map(x=>x.index+x.segment.length):[...run].map((_,i)=>i+1));
  for(let i=0;i<run.length;){let n=0;for(let len=Math.min(8,run.length-i);len>0&&!n;len--)if((len>3||ends.has(i+len))&&words.has(run.substr(i,len)))n=len;
   for(let len=3;len>0&&!n;len--)if(words.has(run.substr(i,len)))n=len;
   if(n)out.push(run.substr(i,n));i+=n||1;}}
 return [...new Set(out)];
}
// Exam difficulty follows the HSK 3.0 level (공식); words only in the old HSK lists use the level they are filed under.
const rank=l=>l==='7-9'?7:Number(l),first=w=>words.get(w)[0],lvOf=x=>x.off||x.level,levelTag=l=>l==='7-9'?tx('7~9급','L7–9','7–9级'):tx(l+'급','L'+l,l+'级');
async function needWords(){return words||=await window.HSKVocab.dictionary();}
const linesOf=q=>[...(k.spoken(q)||[]).map(x=>x[1]),...(q.group?.text||[]).map(t=>t.replace(/\{(\d)\}/g,(m,i)=>{const y=q.group.items[+i];return y.opts?y.opts[y.a]:y.part.type==='insert'?q.group.pool[y.a]:'';})),...(q.text||[]),q.q||'',...(q.group?.said||q.part.type!=='order'?[]:q.group.pool)].filter(Boolean);
const optionTexts=q=>k.kind(q)==='tf'||open(q)||typedKind(q)||order(q)||q.pics||(!q.opts&&q.part.pics)?[]:k.choices(q);
const pinyinOf=w=>k.exam.pinyin[w]||[...new Set(words.get(w).map(x=>x.py))].join(' / ');
const meaningOf=w=>[...new Set(words.get(w).map(window.HSKVocab.meaning))].join('; ');
function wordTable(list){return el('table',{class:'rv-words'},el('tbody',{},list.map(w=>el('tr',{},el('td',{lang:'zh-CN'},sayBtn('w'+w,'',()=>k.read(w)),w),el('td',{class:'py'},pinyinOf(w)),el('td',{},meaningOf(w)),el('td',{class:'lv'},levelTag(lvOf(first(w))))))));}

/* ---------- panels: explanation, analysis, words ---------- */
const askTutor=text=>el('button',{type:'button',class:'rv-btn',onclick:()=>{st.tab=null;closeTab();window.HSKTutor?.ask(text);}},draw('chat'),text);
const gate=q=>rec(q).done?null:el('div',{class:'rv-empty'},el('p',{},tx('아직 풀지 않은 문제입니다.','You have not answered this question yet.','这道题还没有作答。')),el('button',{type:'button',class:'rv-btn primary',onclick:()=>{reveal(q);}},tx('정답 보고 열기','Show the answer','查看答案')));
const block=(head,...body)=>el('section',{class:'rv-block'},el('h3',{},head),...body);
const gloss=q=>q.tr&&currentLang!=='zh'?el('p',{},L(q.tr)):null;
const reason=q=>q.note||(typeof q.a==='number'&&q.why?.[q.a])||null; // "note" for picture, true/false and shared-choice questions, else the answer's own "why"
const Lx=o=>currentLang==='zh'?(o.zh||o.en||o.ko):L(o); // explanations are written in Korean and English; Chinese readers get the English
function explain(q){
 const closed=gate(q);if(closed)return closed;const list=k.choices(q),num=typeof q.a==='number',pics=q.pics||(!q.opts&&q.part.pics);
 return [block(open(q)?tx('예시 답안','Sample answer','参考答案'):tx('정답','Answer','正确答案'),num&&k.kind(q)!=='tf'?el('div',{class:'rv-ans'},el('span',{class:'l'},k.LET[q.a]),order(q)?el('span',{class:'ex-zh'},list[q.a]):pics?k.picture(list[q.a]):k.han(list[q.a])):num?el('p',{class:'rv-big'},answerText(q)):[].concat(q.a).map(t=>el('p',{class:'ex-zh rv-para',lang:'zh-CN'},t))),
  reason(q)?block(tx('정답 이유','Why this answer','答案理由'),el('p',{},Lx(reason(q)))):null,
  gloss(q)?block(tx('풀이','Explanation','解析'),gloss(q)):null,
  k.spoken(q)?block(tx('듣기 원문','Script','听力原文'),k.script({...q,text:null})):null,
  q.q&&q.group?.said?block(tx('질문','Question','问题'),el('p',{},k.han(q.q))):null,
  el('div',{class:'rv-asktutor'},askTutor(tx('이 문제를 더 자세히 설명해 줘','Explain this question in more detail','请更详细地讲解这道题')))];
}
function analyse(q){
 const closed=gate(q);if(closed)return closed;if(!words)return waiting();
 const opts=optionTexts(q),easy=Math.max(1,rank(k.meta.level)-1),chips=t=>{const l=split(t);return l.length?el('ul',{class:'rv-chiplist'},l.map(w=>el('li',{},el('b',{lang:'zh-CN'},w),el('span',{class:'py'},pinyinOf(w)),meaningOf(w)))):null;};
 const lines=linesOf(q).filter(t=>t!==q.q).flatMap(t=>k.plain(t).match(cuts)||[]);
 return [opts.length?block(tx('보기 뜯어보기','The choices','选项分析'),el('ul',{class:'rv-why'},opts.map((o,a)=>el('li',{class:a===q.a?'is-ans':''},el('span',{class:'l'},k.LET[a]),el('div',{},el('p',{class:'ct'},k.han(o),a===q.a?el('em',{},tx('정답','answer','答案')):null),q.why?.[a]?el('p',{},Lx(q.why[a])):null,chips(o)))))):null,
  lines.length?block(tx('문장별로 보기','Sentence by sentence','逐句分析'),el('ol',{class:'rv-lines'},lines.map((t,i)=>{const hard=split(t).filter(w=>rank(lvOf(first(w)))>=easy);return el('li',{},el('p',{class:'ct'},sayBtn('l'+i,'',()=>k.read(t)),el('span',{class:'ex-zh',lang:'zh-CN'},t)),hard.length?el('ul',{class:'rv-chiplist'},hard.map(w=>el('li',{},el('b',{lang:'zh-CN'},w),el('span',{class:'py'},pinyinOf(w)),meaningOf(w)))):null);}))):null,
  el('div',{class:'rv-asktutor'},askTutor(tx('보기마다 왜 맞고 틀린지 분석해 줘','Explain why each choice is right or wrong','请分析每个选项对错的原因')))];
}
function vocabulary(q){
 if(!words)return waiting();
 const easy=Math.max(1,rank(k.meta.level)-1),cut=l=>st.easy?l:l.filter(w=>rank(lvOf(first(w)))>=easy),a=[...new Set(optionTexts(q).flatMap(split))],b=[...new Set(linesOf(q).flatMap(split))].filter(w=>!a.includes(w)),hidden=[...a,...b].length-cut(a).length-cut(b).length;
 const part=(head,l)=>cut(l).length?block([head,el('small',{},tx(`${cut(l).length}개`,String(cut(l).length),`${cut(l).length}个`))],wordTable(cut(l))):null;
 return [part(tx('보기 단어','Words in the choices','选项词汇'),a),part(q.part.section==='listening'?tx('듣기 단어','Words in the recording','听力词汇'):tx('본문 단어','Words in the text','文中词汇'),b),
  !cut(a).length&&!cut(b).length?el('p',{class:'rv-empty'},tx('이 급수에서 새로 볼 단어가 없습니다.','No new words at this level.','没有本级别的生词。')):null,
  hidden||st.easy&&easy>1?el('button',{type:'button',class:'rv-btn',onclick:()=>{st.easy=!st.easy;showTab();}},st.easy?tx('쉬운 단어 숨기기','Hide easier words','隐藏简单词汇'):tx(`쉬운 단어 ${hidden}개도 보기`,`Show ${hidden} easier words`,`显示${hidden}个简单词汇`)):null];
}
function waiting(){needWords().then(()=>{if(st?.tab)showTab();}).catch(e=>{console.error('[review]',e);const b=k?.stage?.querySelector('.rv-modalbody');if(b)b.replaceChildren(el('p',{class:'rv-empty'},tx('단어를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.','Could not load the words. Please try again.','无法加载词汇，请稍后重试。')));});return el('p',{class:'rv-empty'},tx('단어를 불러오는 중입니다…','Loading words…','正在加载词汇…'));}
const TABS=()=>({exp:[tx('해설','Explain','解析'),'bulb',explain],ana:[tx('분석','Analyse','分析'),'search',analyse],voc:[tx('단어','Words','词汇'),'book',vocabulary]});
function closeTab(){k.stage.querySelector('.rv-modal')?.remove();k.stage.querySelectorAll('[data-tool]:not([data-tool=pen])').forEach(b=>b.setAttribute('aria-pressed','false'));}
function modal(head,body,onclose,nav){
 const d=el('dialog',{class:'rv-modal','aria-label':typeof head==='string'?head:null},el('header',{},el('h2',{},head),el('div',{},nav,el('button',{type:'button',class:'rv-btn icon','aria-label':tx('닫기','Close','关闭'),onclick:()=>done()},draw('close')))),el('div',{class:'rv-modalbody'},body));
 const done=()=>{if(!d.isConnected)return;d.close();d.remove();onclose();};d.addEventListener('close',done);d.addEventListener('click',e=>{if(e.target===d)done();});
 k.stage.querySelector('.rv').append(d);d.showModal();return d;
}
function showTab(){
 const q=now(),[label,,make]=TABS()[st.tab],top=k.stage.querySelector('.rv-modalbody')?.scrollTop||0,same=st.shown===st.tab+q.n;closeTab();stop();
 const step=(d,l,g)=>el('button',{type:'button',class:'rv-btn icon','aria-label':l,title:l,disabled:items()[st.i+d]?null:'',onclick:()=>go(st.i+d)},g);
 const d=modal(tx(`${label} · ${q.n}번`,`${label} · Question ${q.n}`,`${label} · 第${q.n}题`),make(q),()=>{stop();st.tab=null;closeTab();},[step(-1,tx('이전 문제','Previous question','上一题'),'←'),step(1,tx('다음 문제','Next question','下一题'),'→')]);
 if(same)d.querySelector('.rv-modalbody').scrollTop=top;st.shown=st.tab+q.n;k.stage.querySelector(`[data-tool=${st.tab}]`).setAttribute('aria-pressed','true');
}
// All words of this paper from its own level up, in the word list / flashcard / test / writing screens of the vocabulary tab.
async function wholeVocabulary(){
 stop();const mine=id,wait=modal(tx('단어장','Vocabulary','词汇表'),el('p',{class:'rv-empty'},tx('단어를 불러오는 중입니다…','Loading words…','正在加载词汇…')),()=>{embedded?.close();embedded=null;});
 try{await needWords();}catch(e){console.error('[review]',e);wait.querySelector('.rv-empty').textContent=tx('단어를 불러오지 못했습니다.','Could not load the words.','无法加载词汇。');return;}
 if(mine!==id||!wait.isConnected)return;
 const low=rank(k.meta.level),seen=[...new Set(items().flatMap(q=>[...linesOf(q),...optionTexts(q)]).flatMap(split))].flatMap(w=>words.get(w).filter(x=>rank(lvOf(x))>=low).slice(0,1));
 embedded=window.HSKVocab.embed([...new Set(seen)],k.meta.level,tx(`${k.title(k.meta)}에 나온 단어`,`Words in ${k.title(k.meta)}`,`${k.title(k.meta)}词汇`));
 wait.querySelector('.rv-modalbody').replaceChildren(embedded.node);
}

/* ---------- PDF (through the browser's print window) ---------- */
function printOut(title,body,wide){
 const w=window.open('','_blank');if(!w){k.dialog(tx('창을 열 수 없습니다','The window was blocked','无法打开窗口'),el('p',{},tx('이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요.','Allow pop-ups for this site and try again.','请允许本站弹出窗口后重试。')),k.btn(tx('닫기','Close','关闭'),k.closeDialog));return;}
 const base=location.href.split('#')[0].replace(/[^/]*$/,''),head=document.createElement('title');head.textContent=title;
 w.document.write(`<!DOCTYPE html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8"><base href="${base}">${head.outerHTML}<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="mock.css"><link rel="stylesheet" href="review.css"><style>@page{size:A4 ${wide?'landscape':'portrait'};margin:12mm}</style></head><body class="rv-print${k.pinyin()?'':' nopy'}">${body.outerHTML}</body></html>`);w.document.close();
 const ready=()=>Promise.all([...w.document.images].map(i=>i.decode().catch(()=>{}))).then(()=>w.document.fonts?.ready).then(()=>{w.focus();w.print();});
 if(w.document.readyState==='complete')ready();else w.addEventListener('load',ready);
}
function paper(answers){
 const done=new Set(),blank=q=>k.kind(q)==='essay'?el('div',{class:'pr-lines'},Array.from({length:Math.min(14,Math.ceil(q.min/24)+1)},()=>el('i'))):el('div',{class:'pr-lines'},el('i'));
 const poolOf=p=>el('div',{class:'pr-pool'+(p.pics?' pics':'')},(p.pics||p.pool).map((o,a)=>el('div',{},el('b',{},k.LET[a]),p.pics?k.picture(o):k.poolText(p,o))));
 const shared=q=>{const x=q.group,key=x||(q.part.pics||q.part.pool?q.part:null);if(!key||done.has(key))return null;done.add(key);if(!x)return poolOf(key);
  if(q.part.section==='listening'||!x.text&&!x.pool)return x.said&&answers?k.script({...q,q:null,text:null}):null;
  return el('div',{class:'pr-passage'},x.title?el('h4',{},x.title):null,x.text?.map(t=>el('p',{class:'ex-zh'},t.replace(/\{(\d)\}/g,(m,i)=>`（ ${x.items[+i].n} ）`))),x.pool?.map((o,a)=>el('p',{class:'ex-zh'},k.LET[a]+'  '+o)));};
 const one=q=>{const own=q.opts||q.pics,kind=k.kind(q);return el('div',{class:'pr-q'},el('b',{class:'pr-no'},q.n),el('div',{},
   answers&&q.said&&!q.group?k.script({...q,text:null}):null,q.group?null:[q.cells?k.tiles(q):null,q.shots?el('div',{class:'pr-shots'},q.shots.map(k.picture)):null,q.chart?k.chart(q.chart):null,q.src?el('p',{class:'rv-source'},currentLang==='ko'?q.src.ko:q.src.en):null,q.word&&!q.cells?el('p',{class:'ex-word'},q.word):null],
   q.text?.map(t=>el('p',{},k.han(t,q.py))),q.q&&(q.part.section!=='listening'||answers&&q.group)?el('p',{},k.han(q.q)):null,
   own?el('div',{class:'pr-opts'+(q.pics?' pics':'')},own.map((o,a)=>el('span',{class:answers&&a===q.a?'hit':''},el('b',{},k.LET[a]),q.pics?k.picture(o):k.han(o)))):kind==='tf'?el('p',{},'√　×　〇'):typeof q.a!=='number'?kind!=='speak'&&!answers?blank(q):null:answers?null:el('p',{},'（　　　）'),
   answers?el('div',{class:'pr-ans'},el('p',{},el('b',{},open(q)?tx('예시 답안 ','Sample ','参考答案 '):tx('정답 ','Answer ','答案 ')),[].concat(q.a).length>1?q.a.map(t=>el('span',{class:'ex-zh'},t)):el('span',{class:'ex-zh'},answerText(q))),gloss(q)):null));};
 return el('div',{},el('h1',{},k.title(k.meta)+(answers?' · '+tx('정답 및 해설','Answers','答案与解析'):'')),k.exam.heads.map(h=>el('section',{},el('h2',{},`${k.secName(h.section)} ${k.partName(h)}`,el('small',{},L(k.guide(h.items[0].part)))),h.items.map(q=>[shared(q),one(q)]))));
}
function notesPaper(){
 const list=items().filter(q=>strokes(q).length),back=st.i;if(!list.length)return null;
 const pages=list.map(q=>{const w=ink[q.n].w,board=el('div',{class:'rv-board',style:`width:${w}px`},el('section',{class:'rv-pane'},material(q)),question(q)),svg=document.createElementNS(NS,'svg');svg.setAttribute('class','rv-ink');strokes(q).forEach(s=>svg.append(path(s)));board.append(svg);
  board.querySelectorAll('input').forEach(n=>n.setAttribute('value',n.value));board.querySelectorAll('textarea').forEach(n=>{n.textContent=n.value;});
  return el('div',{class:'pr-note',style:`zoom:${Math.min(1,1030/w).toFixed(3)}`},el('h2',{},tx(`${q.n}번 필기`,`Question ${q.n}`,`第${q.n}题笔记`)),board);});
 st.i=back;return el('div',{class:'rv rv-notes'},el('h1',{},k.title(k.meta)+' · '+tx('필기','Notes','笔记')),pages);
}
function pdfMenu(){
 const row=(glyph,head,sub,fn)=>el('button',{type:'button',role:'menuitem',onclick:()=>{st.menu=false;k.stage.querySelector('.rv-menu')?.remove();fn();}},draw(glyph),el('span',{},el('b',{},head),el('small',{},sub)));
 return el('div',{class:'rv-menu',role:'menu'},row('file',tx('문제','Questions','试题'),tx('지문 · 질문 · 보기','Texts, questions and choices','短文 · 问题 · 选项'),()=>printOut(k.title(k.meta),paper(false))),
  row('check',tx('문제 + 정답 및 해설','Questions + answers','试题 + 答案解析'),tx('정답 · 풀이 · 듣기 원문 포함','With answers, notes and scripts','含答案、解析和听力原文'),()=>printOut(k.title(k.meta)+' '+tx('정답','answers','答案'),paper(true))),
  row('pen',tx('필기 저장','My handwriting','保存笔记'),tx('펜으로 쓴 문제만 모아서','Only questions you wrote on','仅包含有笔迹的题目'),()=>{const p=notesPaper();if(p)printOut(k.title(k.meta)+' '+tx('필기','notes','笔记'),p,true);else k.dialog(tx('저장할 필기가 없습니다','No handwriting yet','没有可保存的笔记'),el('p',{},tx('오른쪽 아래 [펜]으로 문제 위에 쓴 뒤 저장해 주세요.','Write on a question with the pen first.','请先用右下角的画笔在题目上书写。')),k.btn(tx('닫기','Close','关闭'),k.closeDialog));}),
  el('p',{},tx('인쇄 창에서 대상을 [PDF로 저장]으로 고르세요.','Choose “Save as PDF” in the print window.','在打印窗口中选择“另存为PDF”。')));
}

/* ---------- screen ---------- */
const GLYPH={back:'M19 12H5m7-7-7 7 7 7',file:'M14 2H6a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7zM14 2v5h5M9 13h6M9 17h6',moon:'M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2m0 16v2M4.900 4.900l1.400 1.400m11.400 11.400 1.400 1.400M2 12h2m16 0h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400',again:'M4 4v6h6M4.500 10a8 8 0 1 1-.5 4',book:'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1m0-14c3-2 6-2 9-1v14c-3-1-6-1-9 1V6',pen:'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',bulb:'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1.500 2 1.500 3h5c0-1 .5-2 1.500-3a6 6 0 0 0-4-10',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5',down:'M6 9l6 6 6-6',close:'M6 6l12 12M18 6L6 18',check:'M5 12l5 5 9-10',undo:'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6',redo:'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6',trash:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',hand:'M5 3l14 8-6 2-3 6z',mark:'M4 20h7M6 15l9-11 5 4-9 10-5 1z',erase:'M8 20h12M4 14L14 4l6 6-9 10H8z',chat:'M4 5h16v11H9l-5 4z',pin:'M4 6h16M4 12h10M4 18h7'};
function draw(name){const s=document.createElementNS(NS,'svg'),p=document.createElementNS(NS,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','rv-i');p.setAttribute('d',GLYPH[name]);s.append(p);return s;}
function render(){
 const q=now(),sec=q.part.section,list=items().filter(x=>x.part.section===sec),s=tally(list),dark=read(DARK,false),tabs=TABS(),menu=st.menu;
 undo=st.undoFor===q.n?undo:[];redo=st.undoFor===q.n?redo:[];st.undoFor=q.n;
 k.root.className=`exam rv-root${dark?' rv-dark':''}${k.pinyin()?'':' nopy'}`;k.setPace(read(PACE,.8));
 const icon=(g,label,fn,attrs={})=>el('button',{type:'button',class:'rv-btn icon',title:label,'aria-label':label,onclick:fn,...attrs},draw(g));
 const top=el('header',{class:'rv-top'},el('div',{class:'rv-head'},el('button',{type:'button',class:'rv-btn',onclick:()=>{location.hash='mock';}},draw('back'),tx('나가기','Exit','退出')),el('h1',{},k.title(k.meta))),
  el('div',{class:'rv-actions'},el('span',{class:'rv-score'},k.secName(sec)+' · '+tx('맞힌 문제 ','Correct ','答对 '),el('b',{},s.ok),` / ${list.length} `,tx(`(푼 문제 ${s.done})`,`(${s.done} done)`,`（已做${s.done}）`)),
   Object.keys(k.exam.pinyin).length?el('button',{type:'button',class:'rv-btn','aria-pressed':String(k.pinyin()),onclick:()=>{k.setPinyin(!k.pinyin());render();}},tx('병음','Pinyin','拼音')):null,
   el('div',{class:'rv-pdf'},el('button',{type:'button',class:'rv-btn','aria-haspopup':'menu','aria-expanded':String(!!menu),onclick:()=>{st.menu=!st.menu;render();}},draw('file'),'PDF',draw('down')),menu?pdfMenu():null),
   icon(dark?'sun':'moon',dark?tx('밝은 화면','Light mode','浅色模式'):tx('어두운 화면','Dark mode','深色模式'),()=>{write(DARK,!dark);render();}),
   icon('again',tx('처음부터 다시','Start over','重新开始'),()=>k.dialog(tx('처음부터 다시 풀까요?','Start over?','重新开始吗？'),el('p',{},tx('이 시험의 복습 기록이 모두 지워집니다. 펜으로 쓴 필기는 남습니다.','Your study record for this test is erased. Handwriting is kept.','本套题的复习记录将被清除，笔迹会保留。')),k.btn(tx('취소','Cancel','取消'),k.closeDialog),k.btn(tx('지우고 다시 풀기','Erase and restart','清除并重做'),()=>{k.closeDialog();st.p={};go(0);},'go'))),
   el('button',{type:'button',class:'rv-btn primary',onclick:wholeVocabulary},draw('book'),tx('단어장','Vocabulary','词汇表'))));
 const sets=el('nav',{class:'rv-sets','aria-label':tx('영역 선택','Sections','选择部分')},k.exam.sections.map(x=>{const l=items().filter(y=>y.part.section===x),t=tally(l);return el('button',{type:'button',class:'rv-set','aria-pressed':String(x===sec),onclick:()=>{if(x!==sec)go(l[0].n-1);}},el('b',{},k.secName(x),currentLang==='zh'?null:el('span',{lang:'zh-CN'},k.secZh(x))),el('small',{},tx(`${l.length}문항 · 맞힌 문제 ${t.ok} · 푼 문제 ${t.done}`,`${l.length} questions · ${t.ok} correct · ${t.done} done`,`${l.length}题 · 答对${t.ok} · 已做${t.done}`)));}));
 // Many numbers in several parts: buttons choose the part and only its numbers show. Short tests keep every row.
 const heads=k.exam.heads.filter(h=>h.section===sec),split=heads.length>1&&heads.reduce((a,h)=>a+h.items.length,0)>10,mine=h=>h===q.part.head;
 const parts=split?el('nav',{class:'rv-parts','aria-label':tx('부분 선택','Parts','选择题型部分')},heads.map(h=>{const t=tally(h.items);return el('button',{type:'button',class:'rv-part','aria-pressed':String(mine(h)),onclick:()=>{if(!mine(h))go((h.items.find(x=>!rec(x).done)||h.items[0]).n-1);}},el('b',{},k.partName(h)),el('span',{},`${h.from}–${h.to}`),el('small',{},tx(`푼 문제 ${t.done}/${h.items.length}`,`${t.done}/${h.items.length} done`,`已做${t.done}/${h.items.length}`)));})):null;
 const chips=el('nav',{class:'rv-chips','aria-label':tx('문제 번호','Questions','题号')},heads.filter(h=>!split||mine(h)).map(h=>el('div',{},split?null:el('span',{lang:'zh-CN'},'第'+k.ZHN[h.no]+'部分'),h.items.map(x=>{const r=right(x),d=rec(x).done;return el('button',{type:'button',class:'rv-chip'+(r===1?' ok':r===0?' bad':d?' seen':''),'aria-current':x===q?'true':null,'aria-label':tx(`${x.n}번`,`Question ${x.n}`,`第${x.n}题`)+(r===1?tx(', 정답',', correct','，正确'):r===0?tx(', 오답',', wrong','，错误'):''),onclick:()=>go(x.n-1)},x.n);}))));
 const board=el('main',{class:'rv-board'},el('section',{class:'rv-pane rv-left'},material(q)),question(q)),layer=inkLayer(q,board);board.append(layer);
 const tools=el('nav',{class:'rv-tools','aria-label':tx('학습 도구','Study tools','学习工具')},el('button',{type:'button','data-tool':'pen','aria-pressed':'false',onclick:()=>{pen.show=!pen.show;pen.tool=pen.show?'pen':'none';paintPen();}},draw('pen'),el('span',{},tx('펜','Pen','画笔'))),
  Object.entries(tabs).map(([key,[label,g]])=>el('button',{type:'button','data-tool':key,'aria-pressed':'false',onclick:()=>{st.tab=key;showTab();}},draw(g),el('span',{},label))));
 embedded?.close();embedded=null;k.stage.replaceChildren(el('div',{class:'rv'},el('div',{class:'rv-wrap'},top,k.exam.sections.length>1?sets:null,parts,chips,board),tools));
 k.stage.querySelectorAll('.rv-chip[aria-current],.rv-set[aria-pressed=true],.rv-part[aria-pressed=true]').forEach(n=>{const row=n.closest('nav');if(row.scrollWidth>row.clientWidth){const a=n.getBoundingClientRect(),b=row.getBoundingClientRect();row.scrollLeft+=a.left+a.width/2-b.left-b.width/2;}}); // phones scroll these rows sideways
 layer.paint();paintPen();paintSound();if(st.tab)showTab();
}
window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{if(k?.root&&k.hasVoice())k.stage.querySelectorAll('.rv-novoice').forEach(n=>n.remove());}); // voices arrive late in Chrome
addEventListener('resize',()=>{if(k?.root)k.stage.querySelector('.rv-ink')?.paint?.();});
document.addEventListener('pointerdown',e=>{if(st?.menu&&!e.target.closest?.('.rv-pdf')){st.menu=false;k.stage.querySelector('.rv-menu')?.remove();}});
document.addEventListener('keydown',e=>{
 if(!st||!k.root||e.target.closest?.('input,textarea,.tutor-panel,.ex-dialog,.voc'))return;
 if((e.ctrlKey||e.metaKey)&&pen.show&&/^[zy]$/i.test(e.key)){e.preventDefault();const back=e.key.toLowerCase()==='z'&&!e.shiftKey;k.stage.querySelector('.rv-ink').step(back?undo:redo,back?redo:undo);return;}
 if(e.ctrlKey||e.metaKey||e.altKey||embedded)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(st.i+(e.key==='ArrowRight'?1:-1));}
 else if(/^[1-9]$/.test(e.key)&&!st.tab){const q=now();if(typeof q.a==='number'&&k.choices(q)[e.key-1]!=null)pick(q,e.key-1);}
 else if(e.key==='Escape'&&st.menu){st.menu=false;render();}
});

window.HSKReview={
 draw(kit){
  k=kit;k.onHeard((q,text)=>{if(!st||!items().includes(q))return;set(q,{...rec(q),heard:text});const b=k.stage.querySelector('.rv-heard');if(b&&now()===q)b.value=text;aiReady(q);});
  if(id!==k.exam.id||!st){id=k.exam.id;const old=read(SAVE(id),{});st={i:items()[old.i]?old.i:0,p:old.p||{},tab:null};ink=read(INK(id),{});pen.show=false;pen.tool='none';}
  render();
 },
 close(){speaking=null;embedded?.close();embedded=null;st=id=null;},
 // How many questions have been looked at, for the test cards.
 progress(exam){try{return Object.values(JSON.parse(localStorage.getItem(SAVE(exam)))?.p||{}).filter(r=>r.done).length;}catch{return 0;}},
 // What the AI tutor is told about the question on screen; the answer only once it has been shown.
 context(){if(!st||!k?.exam)return null;const q=now(),r=rec(q),list=k.kind(q)==='tf'?['√','×','〇']:optionTexts(q),shown=r.done;
  const body=[...(k.spoken(q)||[]).map(([w,t])=>(w==='m'?'男：':'女：')+k.plain(t)),q.group?.title,...(q.group?.text||[]).map(t=>t.replace(/\{(\d)\}/g,(m,i)=>`(${q.group.items[+i].n})`)),...(q.text||[]).map(k.plain),q.src?.ko,q.word,q.q&&'问题：'+k.plain(q.q),...(order(q)?q.group.pool:list).map((o,a)=>k.LET[a]+'. '+k.plain(o))].filter(Boolean).join('\n');
  return {where:`${k.title(k.meta)} · ${q.n}${tx('번','','题')}`,text:`유형: ${k.guide(q.part).ko}\n${body}`.slice(0,4000),answer:shown?answerText(q):null,pick:r.pick==null?null:typeof r.pick==='number'?(k.kind(q)==='tf'?'√×〇'[r.pick]:k.LET[r.pick]):String(r.pick).slice(0,1500)};}
};
})();
