/* HSK AI tutor: a draggable robot button (bottom right) that opens a chat panel.
   Answers stream from a Claude proxy (see ENDPOINTS). The API key lives only on the server (Vercel env CLAUDE_API_KEY), never in this file.
   Uses app.js globals (currentLang, tri, L, el) — load this after app.js. */
(()=>{
'use strict';
// Tried in order: this site's own proxy (api/claude/chat/completions.js, answers once Vercel has CLAUDE_API_KEY),
// then the AllMyExam TOEFL site's proxy (the same Claude server as its TPO review tutor; it allows calls from other sites, checked 2026-12-25).
const ENDPOINTS=['/api/claude/chat/completions','https://toefl.allmyexam.com/api/claude/chat/completions'];
const MODEL='claude-opus-5-6';
const CHAT_KEY='hsk-tutor-chat',POS_KEY='hsk-tutor-pos',DOCK_KEY='hsk-tutor-dock',ENDPOINT_KEY='hsk-tutor-endpoint';
const MAX_SENT=20; // messages of history sent with each question
const T=(ko,en,zh)=>L(tri(ko,en,zh));
const store={get(k,f,s=localStorage){try{const v=s.getItem(k);return v==null?f:JSON.parse(v);}catch{return f;}},set(k,v,s=localStorage){try{s.setItem(k,JSON.stringify(v));}catch{}}};

/* ---------- 3D robot (CSS boxes, ported from AllMyExam's AiTutorRobot) ---------- */
function span(cls,style){const n=document.createElement('span');if(cls)n.className=cls;if(style)Object.assign(n.style,style);return n;}
function cube(v,w,h,d,ft,tp){const c=span('aibot-cube aibot-'+v,{width:w+'px',height:h+'px',left:-w/2+'px',top:-h/2+'px'});
 const face=(cls,fw,fh,tf,child)=>{const f=span('aibot-f '+cls,{width:fw+'px',height:fh+'px',left:(w-fw)/2+'px',top:(h-fh)/2+'px',transform:tf});if(child)f.append(child);return f;};
 c.append(face('aibot-ft',w,h,`translateZ(${d/2}px)`,ft),face('aibot-bk',w,h,`rotateY(180deg) translateZ(${d/2}px)`),face('aibot-rt',d,h,`rotateY(90deg) translateZ(${w/2}px)`),face('aibot-lf',d,h,`rotateY(-90deg) translateZ(${w/2}px)`),face('aibot-tp',w,d,`rotateX(90deg) translateZ(${h/2}px)`,tp),face('aibot-bt',w,d,`rotateX(-90deg) translateZ(${h/2}px)`));return c;}
function part([x,y,z],child,{rot='',anim='',origin}={}){const p=span('aibot-part',{transform:`translate3d(${x}px,${y}px,${z}px) ${rot}`});const a=span('aibot-anim '+anim);if(origin)a.style.transformOrigin=origin;a.append(child);p.append(a);return p;}
function arm(from,to,anim){const [dx,dy,dz]=[to[0]-from[0],to[1]-from[1],to[2]-from[2]],len=Math.hypot(dx,dy,dz),yaw=Math.atan2(dx,dz)*180/Math.PI,pitch=Math.atan2(-dy,Math.hypot(dx,dz))*180/Math.PI;
 return part([(from[0]+to[0])/2,(from[1]+to[1])/2,(from[2]+to[2])/2],cube('gray',8,8,len),{rot:`rotateY(${yaw}deg) rotateX(${pitch}deg)`,anim,origin:`50% 50% ${-len/2}px`});}
function robot(size=62,still=false){
 const root=span('aibot'+(still?' aibot-still':''),{width:size+'px',height:size+'px'});root.setAttribute('aria-hidden','true');
 const scene=span('aibot-scene');scene.style.setProperty('--aibot-scale',size/112);
 const face=span('aibot-screen');face.append(span('aibot-eye'),span('aibot-eye'));
 const logo=span('aibot-brand');logo.textContent='HSK';
 const keys=span('aibot-keys');for(let i=0;i<18;i++)keys.append(document.createElement('i'));
 const LAPTOP=[0,10,28],BASE={w:42,h:3,d:26},LID={w:42,h:28,d:3},KEY_Y=LAPTOP[1]-BASE.h/2,SX=22,ELBOW=[SX,4,6],HL=[-9,KEY_Y-4,LAPTOP[2]-3],HR=[9,KEY_Y-4,LAPTOP[2]-3];
 const look=span('aibot-look');look.append(cube('gray',54,42,44,face));
 scene.append(part([-8,24,1],cube('gray',15,12,16)),part([8,24,1],cube('gray',15,12,16)),part([0,3,0],cube('gray',36,30,26)),part([0,-15,0],cube('dark',14,6,14)),part([0,-38,0],look,{anim:'aibot-head'}),
  arm([-SX,-8,2],[-ELBOW[0],ELBOW[1],ELBOW[2]]),arm([SX,-8,2],ELBOW),
  part(LAPTOP,cube('laptop',BASE.w,BASE.h,BASE.d,null,keys)),part([LAPTOP[0],KEY_Y-LID.h/2,LAPTOP[2]+BASE.d/2-LID.d/2],cube('laptop',LID.w,LID.h,LID.d,logo),{anim:'aibot-lid',origin:`0 ${LID.h/2}px`}),
  arm([-ELBOW[0],ELBOW[1],ELBOW[2]],HL,'aibot-armL'),arm(ELBOW,HR,'aibot-armR'),part(HL,cube('hand',11,7,11),{anim:'aibot-handL'}),part(HR,cube('hand',11,7,11),{anim:'aibot-handR'}));
 root.append(scene);
 // The head turns toward the pointer, then settles back.
 if(!still&&window.matchMedia?.('(hover: hover)').matches){let timer=0;const reset=()=>{clearTimeout(timer);root.style.removeProperty('--aibot-yaw');root.style.removeProperty('--aibot-pitch');};
  root.addEventListener('pointermove',e=>{const r=root.getBoundingClientRect(),nx=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1)),ny=Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1));root.style.setProperty('--aibot-yaw',(-15+nx*45)+'deg');root.style.setProperty('--aibot-pitch',(8-ny*22)+'deg');clearTimeout(timer);timer=setTimeout(reset,1200);});
  root.addEventListener('pointerleave',reset);}
 return root;
}

/* ---------- Answer formatting: a small, safe subset of Markdown ---------- */
function esc(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function inline(s){return esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>');}
function markdown(text){const out=[];let list=null;
 const close=()=>{if(list){out.push(`</${list}>`);list=null;}};
 for(const raw of text.split('\n')){const line=raw.trimEnd();let m;
  if((m=/^\s*[-*•]\s+(.*)/.exec(line))){if(list!=='ul'){close();out.push('<ul>');list='ul';}out.push('<li>'+inline(m[1])+'</li>');}
  else if((m=/^\s*\d+[.)]\s+(.*)/.exec(line))){if(list!=='ol'){close();out.push('<ol>');list='ol';}out.push('<li>'+inline(m[1])+'</li>');}
  else if((m=/^#{1,4}\s+(.*)/.exec(line))){close();out.push('<p class="tutor-h">'+inline(m[1])+'</p>');}
  else if(!line.trim()){close();}
  else{close();out.push('<p>'+inline(line)+'</p>');}}
 close();return out.join('');}

/* ---------- Chat ---------- */
let messages=store.get(CHAT_KEY,[],sessionStorage).filter(m=>m&&(m.role==='user'||m.role==='assistant')&&typeof m.content==='string');
let busy=null; // AbortController while an answer is streaming
let isOpen=false,dock=store.get(DOCK_KEY,'right');
const save=()=>store.set(CHAT_KEY,messages.slice(-40),sessionStorage);

function context(){try{return window.hskTutorContext?.()||{};}catch{return {};}}
function systemPrompt(){
 const c=context();
 let p=`당신은 HSK(중국어 능력 시험)와 YCT를 준비하는 학생을 돕는 친절한 중국어 AI 튜터입니다.
- 학생이 쓴 언어(한국어·중국어·영어)로 답하세요. 학생이 보고 있는 사이트 언어: ${({ko:'한국어',en:'English',zh:'中文'})[c.lang]||'한국어'}.
- 중국어 단어와 예문에는 병음(성조 표시)과 뜻을 함께 적으세요. 예: 你好 (nǐ hǎo) 안녕하세요.
- 학생의 급수에 맞는 쉬운 어휘로 예문을 들고, 답은 짧고 실용적으로 쓰세요. 목록은 '-'로 쓰고 표는 쓰지 마세요.
- 시험 날짜·응시료·접수·성적 발표·시험 구성처럼 바뀔 수 있는 시험 정보는 추측하지 말고, 공식 사이트(www.chinesetest.cn)에서 확인하라고 안내하세요.
- 확인 문제를 낼 때는 문제만 먼저 내고, 학생이 답하면 채점하고 해설하세요.`;
 if(c.page)p+=`\n\n학생이 보고 있는 화면: ${c.page}`;
 if(c.lecture){const x=c.lecture;p+=`\n학생이 보고 있는 강의: ${x.level} · ${x.title}`;if(x.description)p+=`\n강의 소개: ${x.description}`;if(x.points)p+=`\n강의 핵심 정리:\n${x.points}`;if(x.words)p+=`\n강의 주요 단어:\n${x.words}`;}
 if(c.question){const x=c.question;p+=`\n\n학생이 모의고사를 복습하며 보고 있는 문제: ${x.where}\n${x.text}`;
  p+=x.answer?`\n정답: ${x.answer}${x.pick?`\n학생이 고른 답: ${x.pick}`:''}`:'\n학생은 아직 이 문제를 풀지 않았습니다. 정답을 먼저 말하지 말고, 스스로 풀 수 있게 힌트를 주세요. 학생이 정답을 알려 달라고 하면 알려 주세요.';}
 return p;
}
function suggestions(){
 if(context().question)return [tri('이 문제 해설해 줘','Explain this question','讲解这道题'),tri('다른 보기는 왜 틀렸어?','Why are the other choices wrong?','其他选项为什么不对？'),tri('이 문제의 문법을 정리해 줘','Explain the grammar here','讲一讲这道题的语法'),tri('비슷한 문제 하나 내 줘','Give me a similar question','出一道类似的题')];
 return context().lecture?[tri('이 강의 핵심을 정리해 줘','Sum up this lecture','总结这节课的重点'),tri('이 강의 단어로 예문을 만들어 줘','Make example sentences with this lecture’s words','用这节课的词语造句'),tri('확인 문제 3개 내 줘','Give me 3 check questions','出3道检测题'),tri('이 강의에서 헷갈리기 쉬운 점 알려 줘','What’s easy to confuse here?','这节课容易混淆的地方')]
  :[tri('내 수준에 맞는 급수를 추천해 줘','Which HSK level suits me?','我适合考哪个等级？'),tri('성조 연습하는 방법 알려 줘','How should I practice tones?','怎么练习声调？'),tri('了는 언제 써?','When do I use 了?','“了”什么时候用？'),tri('HSK 듣기 점수 올리는 방법','How to raise my HSK listening score','怎样提高HSK听力成绩')];
}

async function stream(url,body,signal,onToken){
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
 if(!res.ok){const text=await res.text().catch(()=>'');const e=new Error(`HTTP ${res.status} ${text.slice(0,200)}`);e.status=res.status;e.body=text;throw e;}
 const reader=res.body?.getReader();if(!reader)throw new Error('No response body');
 const dec=new TextDecoder();let buf='';
 for(;;){const {done,value}=await reader.read();if(done)break;buf+=dec.decode(value,{stream:true});const lines=buf.split('\n');buf=lines.pop()||'';
  for(const line of lines){const t=line.trim();if(!t.startsWith('data: ')||t==='data: [DONE]')continue;
   try{const j=JSON.parse(t.slice(6));if(j.error)throw Object.assign(new Error(j.error.message||'API error'),{body:j.error.message});const d=j.choices?.[0]?.delta?.content;if(d)onToken(d);}catch(e){if(e.body!=null)throw e;}}}
}
// Tries each proxy in turn until one streams an answer. Also used for marking mock-test writing (window.HSKTutor.complete).
async function callAI(body,signal,onToken){
 const list=ENDPOINTS.filter(u=>!(u.startsWith('/')&&location.protocol==='file:'));
 const start=Math.min(store.get(ENDPOINT_KEY,0,sessionStorage),list.length-1);
 let got=false,lastErr=null;const tok=t=>{got=true;onToken(t);};
 for(let i=start;i<list.length;i++){
  try{await stream(list[i],body,signal,tok);store.set(ENDPOINT_KEY,i,sessionStorage);return;}
  catch(e){if(e.name==='AbortError')throw e;lastErr=e;
   // Move on while nothing has arrived yet: no proxy here (404/405/501, or no answer), a proxy without a key (500), or one that failed.
   if(got)break;}
 }
 throw lastErr||new Error('No AI endpoint');
}
const notConfigured=e=>/not configured|API key/i.test(e?.body||e?.message||'');
// One answer as a whole, for other parts of the site (mock-test marking in mock.js).
async function complete(messages,{max_tokens=900,signal}={}){let out='';await callAI({model:MODEL,messages,max_tokens,temperature:0.3,stream:true},signal,t=>{out+=t;});return out;}
async function ask(text){
 text=String(text||'').trim();if(!text)return;
 open();if(busy)return;
 messages.push({role:'user',content:text},{role:'assistant',content:''});save();render();
 const answer=messages[messages.length-1];busy=new AbortController();updateInput();
 // History without failed turns (the notice and the question it answered), so the model never sees our error text.
 const history=messages.slice(0,-1).filter((m,i,all)=>!m.error&&!all[i+1]?.error).map(({role,content})=>({role,content}));
 const body={model:MODEL,messages:[{role:'system',content:systemPrompt()},...history.slice(-MAX_SENT)],max_tokens:900,temperature:0.6,stream:true};
 const onToken=t=>{answer.content+=t;paintLast();};
 try{await callAI(body,busy.signal,onToken);}
 catch(e){
  if(e.name!=='AbortError'&&!answer.content){console.warn('[HSK tutor]',e);
   answer.content=notConfigured(e)?T('AI 튜터가 아직 연결되지 않았어요. 사이트 관리자가 서버에 API 키(CLAUDE_API_KEY)를 등록하면 바로 쓸 수 있어요.','The AI tutor is not connected yet. It will work once the site administrator adds the API key (CLAUDE_API_KEY) on the server.','AI辅导尚未连接。网站管理员在服务器上设置API密钥（CLAUDE_API_KEY）后即可使用。')
    :T('지금은 답을 받아 오지 못했어요. 잠시 후 다시 시도해 주세요.','Couldn’t get an answer right now. Please try again in a moment.','暂时无法获取回答，请稍后再试。');answer.error=true;}
 }finally{
  busy=null;if(!answer.content)messages.splice(-2,2);save();render();updateInput();
 }
}

/* ---------- UI ---------- */
let fab,panel,log,input,sendBtn,titleEl,subEl,dockBtn,resetBtn,closeBtn;
function build(){
 fab=document.createElement('button');fab.type='button';fab.className='aibot-btn tutor-fab';fab.append(robot(62));
 panel=document.createElement('section');panel.className='tutor-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');panel.setAttribute('aria-labelledby','tutorTitle');
 const head=document.createElement('div');head.className='tutor-head';
 const avatar=span('tutor-avatar');avatar.append(robot(40,true));
 titleEl=document.createElement('h2');titleEl.id='tutorTitle';
 dockBtn=document.createElement('button');dockBtn.type='button';dockBtn.className='tutor-icon-btn tutor-dock';dockBtn.addEventListener('click',()=>{dock=dock==='right'?'left':'right';store.set(DOCK_KEY,dock);applyDock();});
 resetBtn=document.createElement('button');resetBtn.type='button';resetBtn.className='tutor-icon-btn';resetBtn.textContent='↺';resetBtn.addEventListener('click',()=>{busy?.abort();messages=[];save();render();input.focus();});
 closeBtn=document.createElement('button');closeBtn.type='button';closeBtn.className='tutor-icon-btn';closeBtn.textContent='✕';closeBtn.addEventListener('click',close);
 head.append(avatar,titleEl,dockBtn,resetBtn,closeBtn);
 log=document.createElement('div');log.className='tutor-log';log.setAttribute('aria-live','polite');
 const form=document.createElement('form');form.className='tutor-input';
 input=document.createElement('textarea');input.rows=1;input.id='tutorInput';
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit();}});
 input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px';});
 sendBtn=document.createElement('button');sendBtn.type='submit';sendBtn.className='tutor-send';
 form.addEventListener('submit',e=>{e.preventDefault();if(busy){busy.abort();return;}const v=input.value;input.value='';input.style.height='auto';ask(v);});
 form.append(input,sendBtn);
 panel.append(head,log,form);
 document.body.append(panel,fab);
 makeDraggable();
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen&&!document.querySelector('.exam dialog[open]'))close();});
 applyDock();refresh();
}
function applyDock(){panel.classList.toggle('dock-left',dock==='left');if(dockBtn){dockBtn.textContent=dock==='right'?'⇤':'⇥';const l=dock==='right'?T('왼쪽으로 옮기기','Move to the left','移到左侧'):T('오른쪽으로 옮기기','Move to the right','移到右侧');dockBtn.title=l;dockBtn.setAttribute('aria-label',l);}}
function updateInput(){if(!sendBtn)return;sendBtn.textContent=busy?'■':'↑';const l=busy?T('답변 멈추기','Stop','停止'):T('보내기','Send','发送');sendBtn.title=l;sendBtn.setAttribute('aria-label',l);}
function refresh(){
 if(!fab)return;
 const name=T('HSK AI 튜터','HSK AI tutor','HSK AI 辅导');
 fab.title=T('AI 튜터 (끌어서 옮길 수 있어요)','AI tutor (drag to move)','AI辅导（可拖动）');fab.setAttribute('aria-label',name);
 titleEl.textContent=name;
 resetBtn.title=T('새 대화','New chat','新对话');resetBtn.setAttribute('aria-label',resetBtn.title);
 closeBtn.title=T('닫기','Close','关闭');closeBtn.setAttribute('aria-label',closeBtn.title);
 input.placeholder=T('질문을 입력하세요 (Enter로 보내기)','Ask a question (Enter to send)','输入问题（按Enter发送）');input.setAttribute('aria-label',T('질문','Question','问题'));
 applyDock();updateInput();render();
}
function welcome(){
 const box=document.createElement('div');box.className='tutor-welcome';
 const hi=document.createElement('p');hi.className='tutor-hi';hi.textContent='你好~';
 const h=document.createElement('p');h.className='tutor-hello';h.textContent=T('HSK AI 튜터예요','I’m your HSK AI tutor','我是HSK AI辅导');
 const sub=document.createElement('p');sub.className='tutor-sub';sub.textContent=T('단어·문법·발음, 급수별 공부 방법을 편하게 물어보세요. (한국어·中文·English)','Ask about words, grammar, pronunciation or how to study for each level. (한국어·中文·English)','词汇、语法、发音、各等级备考方法，都可以问我。（한국어·中文·English）');
 const c=context().lecture;
 const now=context().question,where=now?Object.assign(document.createElement('p'),{className:'tutor-where',textContent:T(`지금 보는 문제: ${now.where}`,`Current question: ${now.where}`,`当前题目：${now.where}`)}):c?Object.assign(document.createElement('p'),{className:'tutor-where',textContent:T(`지금 보는 강의: ${c.level} · ${c.title}`,`Current lecture: ${c.level} · ${c.title}`,`当前课程：${c.level} · ${c.title}`)}):null;
 const list=document.createElement('div');list.className='tutor-suggest';
 suggestions().forEach(s=>{const b=document.createElement('button');b.type='button';b.textContent=L(s);b.addEventListener('click',()=>ask(L(s)));list.append(b);});
 box.append(hi,h,sub);if(where)box.append(where);box.append(list);return box;
}
function bubble(m){const d=document.createElement('div');d.className='tutor-msg '+m.role+(m.error?' error':'');
 if(m.role==='assistant'){if(m.content)d.innerHTML=markdown(m.content);else d.append(Object.assign(span('tutor-typing'),{innerHTML:'<i></i><i></i><i></i>'}));}else d.textContent=m.content;return d;}
function render(){if(!log)return;log.replaceChildren(...(messages.length?messages.map(bubble):[welcome()]));log.scrollTop=log.scrollHeight;}
function paintLast(){const last=log.lastElementChild,m=messages[messages.length-1];if(!last||!m)return;const near=log.scrollHeight-log.scrollTop-log.clientHeight<80;last.innerHTML=markdown(m.content);if(near)log.scrollTop=log.scrollHeight;}
function open(){if(isOpen)return;isOpen=true;panel.hidden=false;fab.hidden=true;document.body.classList.add('tutor-open');render();setTimeout(()=>input.focus(),50);}
function close(){isOpen=false;panel.hidden=true;fab.hidden=false;document.body.classList.remove('tutor-open');fab.focus();}

/* ---------- Drag the button anywhere; the spot is remembered on this device ---------- */
function makeDraggable(){
 const M=6,clamp=p=>({right:Math.round(Math.min(Math.max(p.right,M),Math.max(M,innerWidth-fab.offsetWidth-M))),bottom:Math.round(Math.min(Math.max(p.bottom,M),Math.max(M,innerHeight-fab.offsetHeight-M)))});
 const place=p=>{fab.style.right=p.right+'px';fab.style.bottom=p.bottom+'px';};
 let pos=store.get(POS_KEY,null);if(pos&&Number.isFinite(pos.right)&&Number.isFinite(pos.bottom))place(pos=clamp(pos));else pos=null;
 addEventListener('resize',()=>{if(pos)place(pos=clamp(pos));});
 let drag=null,moved=false;
 fab.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=fab.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,right:innerWidth-r.right,bottom:innerHeight-r.bottom};moved=false;fab.setPointerCapture?.(e.pointerId);});
 fab.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!moved){if(Math.hypot(dx,dy)<5)return;moved=true;fab.classList.add('aibot-dragging');}place(pos=clamp({right:drag.right-dx,bottom:drag.bottom-dy}));});
 const end=()=>{if(!drag)return;drag=null;if(moved){fab.classList.remove('aibot-dragging');store.set(POS_KEY,pos);}};
 fab.addEventListener('pointerup',end);fab.addEventListener('pointercancel',end);
 fab.addEventListener('click',e=>{if(moved){moved=false;e.preventDefault();return;}open();});
}

window.HSKTutor={ask,open,close,refresh,complete,notConfigured};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();
