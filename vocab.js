/* HSK vocabulary tab (#vocab, #vocab-1 … #vocab-7-9): pick DAYs → make a test → study online or print it.
   Modelled on the SAT Vocabulary page of Satapsite. Words come from CSV files listed in LISTS.vocab
   (default vocab/hsk1.csv; more levels are added from the site editor). Uses app.js globals at call time.
   Each level is the HSK 3.0 list with the old HSK 2.0 words of that level merged in, one row per word: the 공식 column
   holds the HSK 3.0 level, 기존 the old HSK level; rows placed below their 공식 level, or not in HSK 3.0 at all, get a small "기존 HSK" tag. */
(()=>{
'use strict';
const PER_DAY=30,KNOWN_KEY='hsk-vocab-known',LEVELS=['1','2','3','4','5','6','7-9'];
const KINDS=['zh2ko','ko2zh','zh2py','cloze']; // written-test question types
const QTYPES=['zh2ko','ko2zh','zh2py','cloze','listen']; // online question types
const kindText=k=>({
 zh2ko:[tx('중국어 → 뜻','Chinese → meaning','中文 → 释义'),tx('단어의 뜻을 쓰세요.','Write the meaning of each word.','写出词语的意思。'),tx('이 단어의 뜻은?','What does this word mean?','这个词是什么意思？')],
 ko2zh:[tx('뜻 → 중국어','Meaning → Chinese','释义 → 中文'),tx('뜻에 맞는 중국어 단어를 한자로 쓰세요.','Write the Chinese word for each meaning.','根据意思写出汉字。'),tx('뜻에 맞는 단어는?','Which word has this meaning?','哪个词是这个意思？')],
 zh2py:[tx('한자 → 병음','Characters → pinyin','汉字 → 拼音'),tx('성조를 포함해 병음을 쓰세요.','Write the pinyin with tone marks.','写出拼音和声调。'),tx('이 단어의 병음은?','What is the pinyin?','这个词的拼音是？')],
 cloze:[tx('예문 빈칸 채우기','Fill in the blank','选词填空'),tx('빈칸에 알맞은 중국어 단어를 쓰세요.','Write the missing Chinese word.','在空格处写出合适的词语。'),tx('빈칸에 들어갈 단어는?','Which word fits the blank?','空格处应填哪个词？')],
 listen:[tx('듣고 단어 고르기','Listen and choose','听音选词'),'',tx('들리는 단어는?','Which word do you hear?','你听到的是哪个词？')]}[k]);

/* ---------- Data ---------- */
const COLS={zh:['단어','중국어','한자','词语','word','chinese','vocabulary'],py:['병음','拼音','pinyin'],ko:['한국어뜻','한국어','뜻','korean'],en:['영어뜻','영어','english','explain(en)'],ex:['예문','例句','example','examplesentence'],exko:['예문뜻','예문해석','translation'],day:['day','일차'],off:['공식','official'],old:['기존','oldhsk']};
function parseCsv(text){
 text=text.replace(/^﻿/,'');const sep=text.split('\n',1)[0].includes('\t')?'\t':',';
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else quoted=false;}else cell+=c;}
  else if(c==='"'&&!cell)quoted=true;
  else if(c===sep){row.push(cell);cell='';}
  else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell='';}
  else if(c!=='\r')cell+=c;}
 if(cell||row.length){row.push(cell);rows.push(row);}
 const head=(rows[0]||[]).map(h=>h.toLowerCase().replace(/\s/g,'')),at={};
 for(const [key,names] of Object.entries(COLS))at[key]=head.findIndex(h=>names.includes(h));
 const hasHead=at.zh>=0;if(!hasHead)['zh','py','ko','en','ex','exko'].forEach((k,i)=>{at[k]=i;});
 return rows.slice(hasHead?1:0).map(r=>{const w={};for(const k of Object.keys(COLS))w[k]=(at[k]>=0?r[at[k]]||'':'').trim();return w;}).filter(w=>w.zh&&(w.ko||w.en));
}
const cache=new Map(); // level → {sig, words | error | loading}
const filesOf=level=>LISTS.vocab.filter(v=>String(v.level)===level&&mediaUrl(v.file)).map(v=>v.file);
function load(level){
 const files=filesOf(level),sig=files.join('|');let c=cache.get(level);
 if(c&&c.sig===sig)return c;
 c={sig,loading:true};cache.set(level,c);
 c.ready=Promise.all(files.map(async f=>{const r=await fetch(mediaUrl(f));if(!r.ok)throw new Error('HTTP '+r.status);return parseCsv(await r.text());}))
  .then(parts=>{c.words=parts.flat().map((w,i)=>({...w,id:i,level,day:Number(w.day)||Math.floor(i/PER_DAY)+1}));
   const n={};c.words.forEach(w=>{n[w.zh]=(n[w.zh]||0)+1;});c.words.forEach(w=>{w.twin=n[w.zh]>1;});}) // same word, two meanings
  .catch(e=>{console.error('[vocab]',e);c.error=true;c.sig=null;})
  .finally(()=>{c.loading=false;if(st.level===level)draw();});
 return c;
}
// Every word of every level by spelling, for the word lists of the mock tests.
let dict=null;
function dictionary(){return dict||=Promise.all(LEVELS.map(async l=>{const c=load(l);await c.ready;if(c.error)throw new Error('vocab '+l);return c.words.map(w=>({...w,level:l}));})).then(all=>{const map=new Map();
 all.flat().forEach(w=>{for(const v of variants(w.zh))if(v)(map.get(v)||map.set(v,[]).get(v)).push(w);});return map;}).catch(e=>{dict=null;throw e;});}
const allWords=()=>cache.get(st.level)?.words||[];
const meaning=w=>currentLang==='ko'?w.ko||w.en:w.en||w.ko;
const variants=s=>[...new Set(s.split('/').flatMap(v=>[v.replace(/\(.*?\)/g,''),v.replace(/[()]/g,'')]).map(v=>v.trim()))]; // 没(有) → 没, 没有
const inExample=w=>variants(w.zh).sort((a,b)=>b.length-a.length).find(v=>w.ex.includes(v));
const blanked=w=>w.ex.split(inExample(w)).join('____');
const glossCache=new Map(); // meaning text → its separate glosses (levels 6 and 7–9 have over 3,000 words each)
const glosses=w=>{const m=meaning(w);let g=glossCache.get(m);if(!g){g=m.replace(/\(.*?\)/g,'').split(/[,;]/).map(s=>s.trim()).filter(Boolean);glossCache.set(m,g);}return g;};
const near=(a,b)=>{const g=glosses(b);return glosses(a).some(x=>g.includes(x));}; // 那里/那儿, 星期日/星期天 …
// Words of the old HSK 2.0 lists placed below their HSK 3.0 level (or missing from it) say so, with the new level.
const lvText=l=>l==='7-9'?tx('7~9급','7–9','七至九级'):tx(l+'급',l,l+'级');
const fromOld=w=>!!w.old&&w.off!==(w.level||st.level);
function oldTag(w){if(!fromOld(w))return null;
 return el('span',{class:'voc-tag',title:tx('예전 HSK(2.0) 단어책의 단어라 이 급수에 함께 넣었습니다.','A word from the old HSK (2.0) word books, placed at this level.','旧版HSK（2.0）词汇，并入本级。')},
  tx(`기존 HSK ${w.old}급`,`Old HSK ${w.old}`,`旧HSK ${w.old}级`)+' · '+(w.off?tx(`새 기준 ${lvText(w.off)}`,`New HSK ${lvText(w.off)}`,`新标准${lvText(w.off)}`):tx('새 기준에 없음','Not in new HSK','新标准未收录')));}
const supports=(w,t)=>t==='zh2py'?!!w.py:t==='cloze'?!!w.ex&&!!inExample(w):t==='listen'?'speechSynthesis' in window||HSKVoice.on:true;

/* ---------- State ---------- */
const st={level:'1',days:new Set(),range:'',counts:{zh2ko:10,ko2zh:10,zh2py:0,cloze:0},screen:'pick',sel:[],name:'',tab:'list',
 show:{zh:true,py:true,mean:true,ex:true},open:new Set(),unknownOnly:false,order:null,card:0,flipped:false,front:'zh',word:0,char:0,recall:false,
 set:null,run:null};
let host=null;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const pool=()=>allWords().filter(w=>st.days.has(w.day));
const levelName=()=>st.level==='7-9'?tx('HSK 7~9급','HSK Levels 7–9','HSK 七至九级'):levelLabel(st.level);
const total=()=>KINDS.reduce((n,k)=>n+st.counts[k],0);
const maxFor=k=>Math.max(0,Math.min(pool().filter(w=>supports(w,k)).length,pool().length-(total()-st.counts[k])));
function clampCounts(){if(!st.days.size)return; // keep the chosen counts until a DAY is picked
 [...KINDS].reverse().forEach(k=>{st.counts[k]=Math.min(st.counts[k],maxFor(k));});}
function pickWords(){const left=new Set(shuffle(pool())),out=[];
 for(const k of [...KINDS].reverse()){let n=st.counts[k];for(const w of left){if(!n)break;if(supports(w,k)){out.push({w,kind:k});left.delete(w);n--;}}}
 return KINDS.flatMap(k=>out.filter(x=>x.kind===k));}
const knownKey=w=>[w.level||st.level,w.zh,w.ko||w.en].join('|');
let known=null;const isKnown=w=>!!(known??=readStore(KNOWN_KEY,{}))[knownKey(w)];
function toggleKnown(w){known=readStore(KNOWN_KEY,{});const k=knownKey(w);if(known[k])delete known[k];else known[k]=1;writeStore(KNOWN_KEY,known);}
function startStudy(tab){Object.assign(st,{screen:'study',tab,open:new Set(),unknownOnly:false,order:null,card:0,flipped:false,word:0,char:0,run:null,set:null});draw(true);}

/* ---------- Sound ---------- */
function speak(text){if(text)HSKVoice.say('vocab','f',text).then(ok=>ok||deviceVoice(text));}
function deviceVoice(text){if(!('speechSynthesis' in window))return;const s=window.speechSynthesis;s.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=.85;const v=s.getVoices().find(x=>/^zh[-_]CN/i.test(x.lang));if(v)u.voice=v;s.speak(u);}
const say=w=>variants(w.zh).pop();
const hush=()=>{window.speechSynthesis?.cancel();HSKVoice.stop();};
// Answer sounds, made in the browser (no files): three rising chimes when right, a low buzz when wrong.
const QUIET='hsk-vocab-quiet';let chime=null,quiet=false;try{quiet=localStorage.getItem(QUIET)==='1';}catch{}
function setQuiet(on){quiet=on;try{localStorage.setItem(QUIET,on?'1':'0');}catch{}}
function ding(ok){
 const Ctx=window.AudioContext||window.webkitAudioContext;if(quiet||!Ctx)return;
 try{
  chime||=new Ctx();if(chime.state!=='running')chime.resume().catch(()=>{});
  const tone=(hz,at,len,vol,type)=>{const o=chime.createOscillator(),g=chime.createGain(),t=chime.currentTime+.02+at;o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);
   if(ok)g.gain.exponentialRampToValueAtTime(.001,t+len);else{g.gain.setValueAtTime(vol,t+len-.04);g.gain.linearRampToValueAtTime(0,t+len);}
   o.connect(g).connect(chime.destination);o.start(t);o.stop(t+len+.02);};
  if(ok)[[523.25,0,.45],[659.25,.16,.45],[783.99,.32,.9]].forEach(([hz,at,len])=>{tone(hz,at,len,.22,'sine');tone(hz*2,at,len*.6,.06,'sine');});
  else tone(311,0,.42,.11,'square');
 }catch(e){console.warn('[vocab] sound',e);}
}
const speakBtn=(text,cls='')=>el('button',{type:'button',class:'voc-speak '+cls,'aria-label':tx('발음 듣기','Listen','听发音'),title:tx('발음 듣기','Listen','听发音'),onclick:e=>{e.stopPropagation();speak(text);}},icon('speaker'));

/* ---------- Drawing ---------- */
// Redraws in place, keeping inner scroll positions and keyboard focus.
function draw(top=false){
 if(!host)return;
 const scroll={};host.querySelectorAll('[data-scroll]').forEach(n=>{scroll[n.dataset.scroll]=n.scrollTop;});
 const focus=host.contains(document.activeElement)?document.activeElement.dataset.k:null;
 host.replaceChildren(...[st.embed?null:levelBar(),...(st.screen==='pick'?pickScreen():st.screen==='ready'?readyScreen():studyScreen())].filter(Boolean));
 host.querySelectorAll('[data-scroll]').forEach(n=>{n.scrollTop=scroll[n.dataset.scroll]||0;});
 if(focus)host.querySelector(`[data-k="${focus}"]`)?.focus({preventScroll:true});
 if(top){const y=host.getBoundingClientRect().top;if(y<0)host.scrollIntoView({block:'start'});}
}
const btn=(label,onclick,cls='button outline',attrs={})=>el('button',{type:'button',class:cls,onclick,...attrs},label);
function setLevel(level,route=true){if(level===st.level&&st.screen==='pick')return;Object.assign(st,{level,days:new Set(),range:'',screen:'pick',sel:[],run:null});if(route){try{history.replaceState(null,'','#vocab-'+level);}catch{}}}
function levelBar(){return el('div',{class:'voc-levels',role:'group','aria-label':tx('급수 선택','Level','选择等级')},LEVELS.map(l=>{const ready=filesOf(l).length>0,name=l==='7-9'?tx('7~9급','Levels 7–9','七至九级'):tx(`${l}급`,`Level ${l}`,`${l}级`);
 return btn([name,ready?null:el('span',{},tx('준비 중','Soon','即将上线'))],()=>{setLevel(l);draw();},'voc-level',{'aria-pressed':String(l===st.level),'data-k':'lv'+l,...(ready?{}:{disabled:''})});}));}
function message(title,text){return [el('div',{class:'lecture-empty'},el('h2',{},title),text?el('p',{},text):null)];}

function parseRange(text,max){const out=new Set();for(const part of text.split(/[,\s]+/)){const m=/^(\d+)(?:[-~](\d+))?$/.exec(part);if(!m)continue;const a=Math.max(1,+m[1]),b=Math.min(max,+(m[2]||m[1]));for(let i=a;i<=b;i++)out.add(i);}return out;}
function pickScreen(){
 if(!filesOf(st.level).length)return message(tx('아직 올린 단어가 없습니다','No words yet','暂无词汇'));
 const data=load(st.level);
 if(data.loading)return message(tx('단어를 불러오는 중입니다…','Loading words…','正在加载词汇…'));
 if(data.error||!data.words.length)return message(tx('단어를 불러오지 못했습니다','Could not load the words','无法加载词汇'),tx('잠시 후 다시 시도해 주세요.','Please try again in a moment.','请稍后再试。'));
 clampCounts();
 const counts=new Map();data.words.forEach(w=>counts.set(w.day,(counts.get(w.day)||0)+1));
 const days=[...counts.keys()].sort((a,b)=>a-b),all=st.days.size===days.length,n=pool().length;
 const applyRange=()=>{const picked=parseRange(st.range,days[days.length-1]);st.days=new Set(days.filter(d=>picked.has(d)));draw();};
 const noKo=currentLang==='ko'&&!data.words.some(w=>w.ko),old=data.words.filter(fromOld).length;
 const input=el('input',{type:'text',value:st.range,'data-k':'range',placeholder:tx('예) 1-3, 5','e.g. 1-3, 5','例）1-3, 5'),'aria-label':tx('DAY 직접 입력','Enter DAYs','输入DAY'),oninput:e=>{st.range=e.target.value;},onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing)applyRange();}});
 const stepper=k=>{const v=st.counts[k],max=maxFor(k),set=x=>{st.counts[k]=Math.max(0,Math.min(max,x));draw();},label=kindText(k)[0];
  return el('div',{class:'voc-kind'+(v?' on':'')},el('span',{class:'voc-kind-name'},label),el('div',{class:'voc-step'},
   btn('−',()=>set(v-1),'',{'aria-label':label+' −','data-k':k+'-',...(v&&n?{}:{disabled:''})}),
   el('input',{type:'text',inputmode:'numeric',value:v,'aria-label':label,'data-k':k,onfocus:e=>e.target.select(),onchange:e=>set(parseInt(e.target.value.replace(/\D/g,''),10)||0)}),
   btn('+',()=>set(v+1),'',{'aria-label':label+' +','data-k':k+'+',...(v<max?{}:{disabled:''})})));};
 const none={disabled:''};
 return [el('div',{class:'voc-head'},el('div',{},el('h2',{},tx(`${levelName()} 단어`,`${levelName()} words`,`${levelName()}词汇`)),el('p',{},tx(`단어 ${data.words.length}개${old?` (기존 HSK 단어 ${old}개 포함)`:''} · DAY를 고르면 바로 공부하거나 시험지를 만들 수 있어요.`,`${data.words.length} words${old?` (incl. ${old} from the old HSK)`:''} · Pick DAYs to study or make a test.`,`共${data.words.length}个词${old?`（含旧HSK词汇${old}个）`:''} · 选择DAY即可学习或出题。`)),noKo?el('p',{},'이 급수의 한국어 뜻은 준비 중이라 지금은 영어 뜻으로 나옵니다.'):null),btn([icon('download'),'CSV'],downloadCsv,'button outline voc-small')),
  el('div',{class:'voc-cols'},
   el('section',{},el('h3',{},tx('출제 범위','Range','出题范围')),
    el('div',{class:'voc-range'},input,btn(tx('선택','Select','选择'),applyRange,'button primary'),btn(all?tx('전체 해제','Clear all','全部取消'):tx('전체 선택','Select all','全选'),()=>{st.days=all?new Set():new Set(days);draw();},'button outline',{'data-k':'all'})),
    el('div',{class:'voc-days','data-scroll':'days'},days.map(d=>{const on=st.days.has(d);return btn([el('strong',{},'DAY '+d),el('span',{},tx(`${counts.get(d)}개`,`${counts.get(d)} words`,`${counts.get(d)}个`)),el('span',{class:'voc-check'},icon('checkMark'))],()=>{on?st.days.delete(d):st.days.add(d);draw();},'voc-day',{'aria-pressed':String(on),'data-k':'d'+d});}))),
   el('section',{},el('h3',{},tx('출제 문항 수','Number of questions','题目数量')),
    el('div',{class:'voc-avail'},el('span',{},tx('고른 단어','Words selected','已选词汇')),el('strong',{},tx(`${n}개`,String(n),`${n}个`))),
    KINDS.map(stepper),
    el('div',{class:'voc-total'},el('span',{},tx('총 출제 문항','Total','总题数')),el('strong',{},tx(`${total()}문제`,String(total()),`${total()}题`))))),
  el('div',{class:'voc-go'},btn(tx('고른 단어 공부하기','Study these words','学习所选词汇'),()=>{st.sel=pool().map(w=>({w,kind:null}));st.from='pick';startStudy('list');},'button outline',n?{}:none),
   btn(n?tx('단어 시험 만들기','Make a test','生成词汇测试'):tx('DAY를 먼저 골라 주세요','Pick a DAY first','请先选择DAY'),()=>{st.sel=pickWords();st.screen='ready';draw(true);},'button primary',n&&total()?{}:none))];
}
function wordMeta(){if(st.embed)return st.embed.title;const days=[...new Set(st.sel.map(x=>x.w.day))].sort((a,b)=>a-b),runs=[];for(const d of days){const r=runs[runs.length-1];if(r&&d===r[1]+1)r[1]=d;else runs.push([d,d]);}return 'DAY '+runs.map(([a,b])=>a===b?a:`${a}–${b}`).join(', ');}
function readyScreen(){
 const act=(ico,title,desc,fn,cls='')=>btn([el('span',{class:'voc-act-icon'},icon(ico)),el('span',{},el('strong',{},title),el('small',{},desc))],fn,'voc-act '+cls);
 const none=!st.sel.length;
 return [el('div',{class:'voc-head'},el('div',{},btn('‹ '+tx('범위 다시 고르기','Change range','重新选择范围'),()=>{st.screen='pick';draw(true);},'voc-back'),el('h2',{},tx(`단어 시험 · ${st.sel.length}문제`,`Word test · ${st.sel.length} questions`,`词汇测试 · ${st.sel.length}题`)),el('p',{},`${levelName()} · ${none?'':wordMeta()}`))),
  el('div',{class:'voc-cols'},
   el('section',{},el('div',{class:'voc-sub'},el('h3',{},tx('출제 단어','Words in this test','出题词汇')),btn([icon('shuffle'),tx('다시 뽑기','Redraw','重新抽取')],()=>{st.sel=pickWords();draw();},'voc-text',{'data-k':'redraw'})),
    el('ul',{class:'voc-preview','data-scroll':'preview'},st.sel.map((x,i)=>el('li',{},el('span',{class:'voc-no'},i+1),el('strong',{lang:'zh-CN'},x.w.zh),el('span',{class:'voc-py'},x.w.py),el('span',{class:'voc-mean'},meaning(x.w)),btn('✕',()=>{st.sel.splice(i,1);draw();},'voc-x',{'aria-label':tx(`${x.w.zh} 빼기`,`Remove ${x.w.zh}`,`移除${x.w.zh}`)}))))),
   el('section',{},el('h3',{},tx('온라인으로 풀기','Online','在线练习')),
    act('play',tx('온라인 시험 보기','Take the test online','在线测试'),tx('문제 유형과 문항 수를 골라 바로 풀고 채점','Choose question types, then get instant marking','选择题型与题数，即时批改'),()=>none||startStudy('test'),'main'),
    el('div',{class:'voc-acts'},act('list',tx('단어 목록','Word list','词汇表'),tx('가리고 외우기','Hide and recall','遮挡记忆'),()=>none||startStudy('list')),act('book',tx('플래시카드','Flashcards','闪卡'),tx('카드를 뒤집으며 암기','Flip to check','翻卡记忆'),()=>none||startStudy('cards'))),
    el('h3',{},tx('시험지로 뽑기','Print a test','打印试卷')),
    el('input',{type:'text',class:'voc-name',value:st.name,maxlength:60,'data-k':'name',placeholder:tx('시험 이름 (선택) 예: 화목반 1주차 단어 시험','Test title (optional)','试卷名称（选填）'),'aria-label':tx('시험 이름','Test title','试卷名称'),oninput:e=>{st.name=e.target.value;}}),
    el('div',{class:'voc-acts three'},act('document',tx('시험지 PDF','Test PDF','试卷PDF'),tx('문제만','Questions only','仅题目'),()=>none||printDoc(testDoc(false))),act('checkCircle',tx('PDF + 정답','PDF + answers','PDF + 答案'),tx('문제와 정답지','With answer key','含答案'),()=>none||printDoc(testDoc(true))),act('download',tx('워드 파일','Word file','Word文件'),tx('문제와 정답지','With answer key','含答案'),()=>none||saveFile(testDoc(true),'application/msword',`${docName()}.doc`))),
    el('p',{class:'table-note'},tx('PDF는 인쇄 창에서 대상을 [PDF로 저장]으로 고르면 파일로 저장됩니다.','To save a PDF, choose “Save as PDF” in the print window.','在打印窗口中选择“另存为PDF”即可保存。'))))];
}

/* ---------- Study: list · flashcards · test · writing ---------- */
function studyScreen(){
 const tabs=[['list',tx('단어 목록','Word list','词汇表')],['cards',tx('플래시카드','Flashcards','闪卡')],['test',tx('시험','Test','测试')],['write',tx('따라 쓰기','Writing','写字')]];
 return [el('div',{class:'voc-head'},el('div',{},st.embed?(st.sel===st.embed.sel?null:btn('‹ '+tx('전체 단어','All words','全部词汇'),()=>{st.sel=st.embed.sel;startStudy('list');},'voc-back')):btn('‹ '+tx('돌아가기','Back','返回'),()=>{hush();st.screen=st.sel.some(x=>x.kind)?'ready':'pick';st.run=null;draw(true);},'voc-back'),el('h2',{},st.embed?tx(`단어 ${st.sel.length}개`,`${st.sel.length} words`,`${st.sel.length}个词`):tx(`${levelName()} 단어 ${st.sel.length}개`,`${levelName()} · ${st.sel.length} words`,`${levelName()} · ${st.sel.length}个词`)),el('p',{},wordMeta())),
   el('div',{class:'track-switch',role:'group','aria-label':tx('공부 방법','Study mode','学习方式')},tabs.map(([id,label])=>btn(label,()=>{st.tab=id;draw();},'',{'aria-pressed':String(st.tab===id),'data-k':'tab-'+id})))),
  ...(st.tab==='list'?listTab():st.tab==='cards'?cardsTab():st.tab==='write'?writeTab():!st.run?setupTab():st.run.done?resultTab():runTab())];
}
const FIELDS=()=>[['zh',tx('중국어','Chinese','中文')],['py',tx('병음','Pinyin','拼音')],['mean',tx('뜻','Meaning','释义')],['ex',tx('예문','Example','例句')]];
function listTab(){
 const words=st.sel.map(x=>x.w),order=st.order&&st.order.length===words.length?st.order:words.map((_,i)=>i),nKnown=words.filter(isKnown).length;
 const list=order.map(i=>words[i]).filter(w=>!st.unknownOnly||!isKnown(w));
 const cover=(w,f,node,cls='')=>{const key=w.id+':'+f;return st.show[f]||st.open.has(key)?el('div',{class:cls},node):btn(node,()=>{st.open.add(key);draw();},'voc-cover '+cls,{'aria-label':tx('눌러서 보기','Tap to show','点击显示'),title:tx('눌러서 보기','Tap to show','点击显示')});};
 return [el('div',{class:'voc-tools'},el('span',{class:'small muted'},tx('보이기','Show','显示')),
   FIELDS().map(([f,label])=>btn(label,()=>{st.show[f]=!st.show[f];st.open.clear();draw();},'voc-chip',{'aria-pressed':String(st.show[f]),'data-k':'show-'+f})),
   el('span',{class:'voc-tools-right'},btn(st.unknownOnly?tx('전체 보기','Show all','显示全部'):tx(`외울 단어만 (${words.length-nKnown})`,`Not learned (${words.length-nKnown})`,`未掌握（${words.length-nKnown}）`),()=>{st.unknownOnly=!st.unknownOnly;draw();},'voc-text',{'data-k':'unk'}),btn([icon('shuffle'),tx('섞기','Shuffle','打乱')],()=>{st.order=shuffle(order);draw();},'voc-text',{'data-k':'shuf'}),btn([icon('document'),tx('학습지 PDF','Worksheet PDF','练习单PDF')],()=>printDoc(sheetDoc(list)),'voc-text'))),
  el('div',{class:'voc-progress'},el('div',{class:'voc-bar'},el('span',{style:`width:${nKnown/Math.max(1,words.length)*100}%`})),tx(`외운 단어 ${nKnown} / ${words.length}`,`Learned ${nKnown} / ${words.length}`,`已掌握 ${nKnown} / ${words.length}`)),
  list.length?el('ol',{class:'voc-list'},list.map((w,n)=>{const k=isKnown(w);return el('li',{class:k?'known':''},el('span',{class:'voc-no'},n+1),
    el('div',{class:'voc-word'},el('div',{class:'voc-line'},cover(w,'zh',el('strong',{lang:'zh-CN'},w.zh)),speakBtn(say(w)),w.py?cover(w,'py',el('span',{class:'voc-py'},w.py)):null,cover(w,'mean',el('span',{class:'voc-mean'},meaning(w))),oldTag(w)),
     w.ex?cover(w,'ex',[el('span',{lang:'zh-CN'},w.ex),currentLang==='ko'&&w.exko?el('span',{class:'voc-exko'},w.exko):null],'voc-ex'):null),
    btn(icon('checkMark'),()=>{toggleKnown(w);draw();},'voc-known',{'aria-pressed':String(k),'aria-label':tx(`${w.zh} 외웠어요`,`${w.zh} learned`,`${w.zh} 已掌握`),title:tx('외웠어요','Learned','已掌握'),'data-k':'kn'+w.id}));}))
   :el('p',{class:'empty-state'},tx('모든 단어를 외웠어요.','All words learned.','已掌握全部词汇。'))];
}
function moveCard(d){st.card=Math.max(0,Math.min(st.sel.length-1,st.card+d));st.flipped=false;draw();}
function cardsTab(){
 const n=st.sel.length;st.card=Math.min(st.card,n-1);const w=st.sel[st.card].w,zhSide=(st.front==='zh')!==st.flipped;
 const flip=()=>{st.flipped=!st.flipped;draw();};
 return [el('div',{class:'voc-tools'},el('div',{class:'track-switch'},[['zh',tx('중국어 먼저','Chinese first','先看中文')],['mean',tx('뜻 먼저','Meaning first','先看释义')]].map(([f,l])=>btn(l,()=>{st.front=f;st.flipped=false;draw();},'',{'aria-pressed':String(st.front===f),'data-k':'front-'+f}))),el('span',{class:'voc-tools-right'},`${st.card+1} / ${n}`)),
  el('div',{class:'voc-card'+(st.flipped?' back':''),role:'button',tabindex:'0','data-k':'card','aria-label':tx('카드 뒤집기','Flip card','翻卡'),onclick:flip},zhSide?[el('p',{class:'voc-card-zh',lang:'zh-CN'},w.zh),speakBtn(say(w),'big')]:[st.front==='zh'?el('p',{class:'voc-card-py'},w.py):null,el('p',{class:'voc-card-mean'},meaning(w)),w.ex&&st.front==='zh'?el('p',{class:'voc-card-ex',lang:'zh-CN'},w.ex):null,w.ex&&st.front==='zh'&&currentLang==='ko'&&w.exko?el('p',{class:'voc-card-exko'},w.exko):null]),
  el('div',{class:'voc-go'},btn('‹ '+tx('이전','Previous','上一个'),()=>moveCard(-1),'button outline',{'data-k':'prev',...(st.card?{}:{disabled:''})}),btn(tx('외웠어요','Learned','已掌握'),()=>{toggleKnown(w);draw();},'button outline voc-knownbtn',{'aria-pressed':String(isKnown(w)),'data-k':'ck'}),btn(tx('다음','Next','下一个')+' ›',()=>moveCard(1),'button primary',{'data-k':'next',...(st.card<n-1?{}:{disabled:''})})),
  el('p',{class:'table-note voc-center'},tx('카드를 누르거나 Space로 뒤집고, ← → 로 넘깁니다.','Click or press Space to flip, ← → to move.','点击或按空格键翻卡，← → 切换。'))];
}

/* Writing practice. Stroke order comes from Hanzi Writer (MIT) and its character data (Arphic Public License),
   loaded from jsDelivr when the tab is first opened. Nothing the learner draws is saved or sent. */
const HW='https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.3/dist/hanzi-writer.min.js',HW_DATA='https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/';
let library=null;const glyphs=new Map();
const loadWriter=()=>library||=new Promise((ok,fail)=>{const x=el('script',{src:HW,crossorigin:'anonymous',integrity:'sha384-xd6VpwMU5AxPFzG/nyhXrW70SSR2usiUNV8RrA0wlOjYlCrZyzZC6JiR/mT51pm2'});x.onload=()=>ok(window.HanziWriter);x.onerror=()=>{library=null;x.remove();fail(new Error('Hanzi Writer did not load'));};document.head.append(x);});
const loadGlyph=c=>{if(!glyphs.has(c))glyphs.set(c,fetch(HW_DATA+encodeURIComponent(c)+'.json').then(x=>{if(!x.ok)throw new Error('HTTP '+x.status);return x.json();}).catch(e=>{glyphs.delete(c);throw e;}));return glyphs.get(c);};
const hanOf=w=>[...say(w)].filter(c=>/\p{Script=Han}/u.test(c));
const GRID='<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M0 50H100M50 0V100M0 0L100 100M100 0L0 100" fill="none" stroke="#cfdcd5" stroke-width=".6" stroke-dasharray="3 3"/></svg>';
function moveWord(d){const n=Math.max(0,Math.min(st.sel.length-1,st.word+d));if(n===st.word)return;st.word=n;st.char=0;draw();}
function writeTab(){
 const n=st.sel.length;st.word=Math.min(st.word,n-1);const w=st.sel[st.word].w,chars=hanOf(w);st.char=Math.min(st.char,chars.length);
 const finished=st.char>=chars.length,c=chars[Math.min(st.char,chars.length-1)],hide=st.recall&&!finished;
 const pad=el('div',{class:'voc-pad',role:'img','aria-label':hide?tx('한자 쓰는 칸','Writing area','写字格'):tx(c+' 쓰는 칸','Writing area for '+c,c+' 写字格')}),note=el('p',{class:'voc-pad-note','aria-live':'polite'},tx('획순을 불러오는 중입니다…','Loading strokes…','正在加载笔顺…'));
 pad.innerHTML=GRID;let writer=null,strokes=0;
 const tell=(text,bad=false)=>{note.textContent=text;note.classList.toggle('bad',bad);};
 const quiz=()=>{tell(st.recall?tx('획순대로 '+strokes+'획을 써 보세요.','Write all '+strokes+' strokes in order.','请按笔顺写出'+strokes+'画。'):tx('흐린 글자를 따라 '+strokes+'획을 써 보세요.','Trace the '+strokes+' strokes.','请描写'+strokes+'画。'));
  writer.quiz({showHintAfterMisses:st.recall?3:2,
   onMistake:()=>tell(tx('획의 순서나 방향이 달라요. 다시 써 보세요.','Check the stroke order or direction and try again.','笔顺或方向不对，请再写一次。'),true),
   onCorrectStroke:d=>{if(d.strokesRemaining)tell(tx(strokes-d.strokesRemaining+' / '+strokes+'획',strokes-d.strokesRemaining+' / '+strokes+' strokes',strokes-d.strokesRemaining+' / '+strokes+'画'));},
   onComplete:()=>setTimeout(()=>{if(!pad.isConnected)return;st.char++;draw();},700)});};
 const ready=()=>{if(finished){writer.showCharacter();tell(tx('다 썼습니다.','Well done.','写完了。'));}else quiz();};
 const show=async()=>{if(!writer)return;writer.cancelQuiz();await writer.hideCharacter({duration:0});tell(tx('획순을 보여 드리고 있어요.','Showing the stroke order.','正在演示笔顺。'));await writer.animateCharacter();if(!pad.isConnected)return;if(!finished){await writer.hideCharacter({duration:200});if(pad.isConnected)ready();}else ready();};
 (async()=>{try{const [Lib,data]=await Promise.all([loadWriter(),loadGlyph(c)]);if(!pad.isConnected)return;strokes=data.strokes.length;const size=pad.clientWidth;
   writer=Lib.create(pad,c,{width:size,height:size,padding:size*.06,showCharacter:false,showOutline:!st.recall||finished,strokeColor:'#1f2d27',outlineColor:'#d5ddd9',drawingColor:'#087a55',drawingWidth:Math.max(14,size/18),highlightColor:'#8cc4a6',strokeAnimationSpeed:1.2,delayBetweenStrokes:250,charDataLoader:()=>data});ready();}
  catch(e){console.error('[writing]',e);if(pad.isConnected)tell(tx('이 글자의 획순을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.','Could not load the strokes. Please check your connection.','无法加载笔顺，请检查网络。'),true);}})();
 const again=()=>{if(finished)st.char=0;draw();};
 return [el('div',{class:'voc-tools'},el('div',{class:'track-switch'},[[false,tx('보고 쓰기','Trace','描写')],[true,tx('외워서 쓰기','From memory','默写')]].map(([v,l])=>btn(l,()=>{st.recall=v;st.char=0;draw();},'',{'aria-pressed':String(st.recall===v),'data-k':'recall-'+v}))),
   el('span',{class:'voc-tools-right'},btn([icon('document'),tx('쓰기 연습지 PDF','Writing sheet PDF','写字练习PDF')],()=>printDoc(writeDoc(st.sel.map(x=>x.w))),'voc-text'),el('span',{class:'voc-count'},(st.word+1)+' / '+n))),
  el('div',{class:'voc-write'},
   el('div',{class:'voc-write-word'},el('p',{class:'voc-card-py'},w.py),el('p',{class:'voc-write-mean'},meaning(w)),speakBtn(say(w)),
    el('div',{class:'voc-chars',role:'group','aria-label':tx('글자 고르기','Characters','选择汉字')},chars.map((x,i)=>{const seen=!st.recall||i<st.char;return btn(seen?x:String(i+1),()=>{st.char=i;draw();},seen?'':'hid',{lang:'zh-CN','aria-pressed':String(!finished&&i===st.char),'data-k':'ch'+i,...(seen?{}:{'aria-label':tx((i+1)+'번째 글자','Character '+(i+1),'第'+(i+1)+'个字')})});}))),
   el('div',{},pad,note,el('div',{class:'voc-go'},btn(tx('획순 보기','Show strokes','看笔顺'),show,'button outline',{'data-k':'strokes'}),btn(tx('다시 쓰기','Write again','重写'),again,'button outline',{'data-k':'again'})))),
  el('div',{class:'voc-go'},btn('‹ '+tx('이전','Previous','上一个'),()=>moveWord(-1),'button outline',{'data-k':'wprev',...(st.word?{}:{disabled:''})}),btn(tx('외웠어요','Learned','已掌握'),()=>{toggleKnown(w);draw();},'button outline voc-knownbtn',{'aria-pressed':String(isKnown(w)),'data-k':'wk'}),btn(tx('다음','Next','下一个')+' ›',()=>moveWord(1),'button primary',{'data-k':'wnext',...(st.word<n-1?{}:{disabled:''})}))];
}

// Pinyin compare: "nǐ hǎo", "ni3 hao3" and "nihao" (tones left out) all count.
const MARK={'̄':1,'́':2,'̌':3,'̀':4};
function pinyinKey(s){let letters='',tones='';for(const c of s.toLowerCase().normalize('NFD').replace(/ü|u:|ü/g,'v')){if(MARK[c])tones+=MARK[c];else if(/[1-4]/.test(c))tones+=c;else if(/[a-z]/.test(c))letters+=c;}return [letters,tones];}
// ü with a tone mark decomposes to u + ¨ + tone, so "nǚ" and "nv3" meet at the same key.
function samePinyin(input,answer){const [l,t]=pinyinKey(input);return variants(answer).some(a=>{const [al,at]=pinyinKey(a);return l===al&&(t===at||t==='');});}
const bare=s=>String(s).replace(/[\s.,。，、!?！？()]/g,'');
function isRight(q,a){
 if(!a)return false;const w=q.w;
 if(q.choices)return a===q.answer;
 if(q.type==='zh2py')return samePinyin(a,w.py);
 const typed=bare(a),hit=x=>typed===bare(x.zh)||variants(x.zh).includes(typed);
 return hit(w)||allWords().some(x=>near(x,w)&&hit(x)); // synonyms are fine
}
function makeQuestion(w,type,typing){
 const field=x=>type==='zh2ko'?meaning(x):type==='zh2py'?x.py:x.zh,answer=field(w);let choices=null;
 if(!typing){
  const clash=x=>x.zh===w.zh||field(x)===answer||near(x,w)||(type==='cloze'&&(x.zh.includes(w.zh)||w.zh.includes(x.zh)))||(type==='listen'&&pinyinKey(x.py).join()===pinyinKey(w.py).join());
  let others=shuffle(allWords().filter(x=>!clash(x)));
  if(type!=='zh2ko')others.sort((a,b)=>Math.abs(a.zh.length-w.zh.length)-Math.abs(b.zh.length-w.zh.length)); // similar length, so length gives nothing away
  const seen=new Set([answer]);choices=shuffle([answer,...others.map(field).filter(v=>v&&!seen.has(v)&&seen.add(v)).slice(0,3)]);}
 return {w,type,answer,choices};
}
function buildTest(){
 const s=st.set,words=s.random?shuffle(st.sel.map(x=>x.w)):st.sel.map(x=>x.w),qs=[];let turn=0;
 for(const w of words){if(qs.length>=s.count)break;const ok=s.types.filter(t=>supports(w,t));if(!ok.length)continue;const type=ok[turn++%ok.length];
  const typing=!['zh2ko','listen'].includes(type)&&(s.mode==='typing'||(s.mode==='mix'&&qs.length%2===1));qs.push(makeQuestion(w,type,typing));}
 begin(qs);
}
function begin(qs){st.run={qs,i:0,answers:[],picked:null,hint:false,done:false};draw(true);enter();}
function enter(){const q=st.run.qs[st.run.i];if(q.type==='listen')speak(say(q.w));if(!q.choices)host.querySelector('.voc-answer')?.focus();}
function setupTab(){
 const words=st.sel.map(x=>x.w),avail=t=>words.filter(w=>supports(w,t)).length;
 if(!st.set){const used=KINDS.filter(k=>st.sel.some(x=>x.kind===k));st.set={types:used.length?used:['zh2ko','ko2zh'],mode:'choice',count:used.length?words.length:Math.min(20,words.length),random:true};}
 const s=st.set,max=words.filter(w=>s.types.some(t=>supports(w,t))).length,n=Math.min(s.count,max);
 const radio=(v,on,label,fn,k)=>btn(label,fn,'voc-chip',{'aria-pressed':String(on),'data-k':k});
 return [el('div',{class:'voc-setup'},
  el('section',{},el('h3',{},tx('문제 유형','Question types','题型'),el('small',{},tx('여러 개 고르면 섞여 나와요','Pick several to mix','可多选，混合出题'))),el('div',{class:'voc-types'},QTYPES.map(t=>{const on=s.types.includes(t),a=avail(t);return btn([el('span',{},el('strong',{},kindText(t)[0]),el('small',{},tx(`${a}개 가능`,`${a} available`,`可出${a}题`))),el('span',{class:'voc-check'},icon('checkMark'))],()=>{s.types=on?s.types.filter(x=>x!==t):[...s.types,t];draw();},'voc-type',{'aria-pressed':String(on),'data-k':'t-'+t,...(a?{}:{disabled:''})});}))),
  el('section',{},el('h3',{},tx('답하는 방식','Answer format','作答方式')),el('div',{class:'voc-chips'},[['choice',tx('객관식 (4지선다)','Multiple choice','选择题')],['typing',tx('직접 쓰기','Typing','填写')],['mix',tx('섞어서','Mixed','混合')]].map(([m,l])=>radio(m,s.mode===m,l,()=>{s.mode=m;draw();},'m-'+m))),
   s.mode==='choice'?null:el('p',{class:'table-note'},tx('뜻 고르기와 듣기는 항상 객관식입니다. 한자 쓰기는 중국어 자판이 필요하고, 병음은 ni3hao3처럼 숫자로 써도 됩니다.','Meaning and listening questions stay multiple choice. Typing characters needs a Chinese keyboard; pinyin can be typed as ni3hao3.','释义题和听力题始终为选择题。填写汉字需要中文输入法；拼音可输入ni3hao3。'))),
  el('section',{},el('h3',{},tx('문항 수','Number of questions','题目数量'),el('small',{},`${n} / ${max}`)),el('input',{type:'range',min:1,max:Math.max(1,max),value:Math.max(1,n),'data-k':'range-n','aria-label':tx('문항 수','Number of questions','题目数量'),onchange:e=>{s.count=+e.target.value;draw();}}),
   el('div',{class:'voc-chips'},[10,20,30,50].filter(v=>v<max).map(v=>radio(v,n===v,String(v),()=>{s.count=v;draw();},'n-'+v)),radio(max,n===max,tx('전부','All','全部'),()=>{s.count=max;draw();},'n-all'),radio(1,s.random,tx('랜덤 순서','Random order','随机顺序'),()=>{s.random=!s.random;draw();},'rnd'))),
  btn(s.types.length?tx(`${n}문제 시작하기`,`Start (${n} questions)`,`开始（${n}题）`):tx('문제 유형을 골라 주세요','Pick a question type','请选择题型'),()=>{s.count=n;buildTest();},'button primary voc-start',n?{}:{disabled:''}))];
}
function submit(a){const r=st.run;if(r.picked!==null)return;r.picked=a;if(r.qs[r.i].type==='listen')hush();ding(isRight(r.qs[r.i],a));draw();host.querySelector('[data-k="nextq"]')?.focus({preventScroll:true});}
function nextQ(){const r=st.run;if(!r||r.picked===null)return;r.answers.push(r.picked);r.picked=null;r.hint=false;if(r.i===r.qs.length-1){r.done=true;draw(true);}else{r.i++;draw(true);enter();}}
function exampleLine(w,ko=true){return w.ex?el('p',{class:'voc-ex'},el('span',{lang:'zh-CN'},w.ex),ko&&currentLang==='ko'&&w.exko?el('span',{class:'voc-exko'},w.exko):null):null;}
function runTab(){
 const r=st.run,q=r.qs[r.i],w=q.w,checked=r.picked!==null,ok=checked&&isRight(q,r.picked),score=r.answers.filter((a,i)=>isRight(r.qs[i],a)).length;
 const prompt=q.type==='listen'?speakBtn(say(w),'big'):q.type==='ko2zh'?el('p',{class:'voc-q'},meaning(w)):q.type==='cloze'?[el('p',{class:'voc-q mid',lang:'zh-CN'},blanked(w)),el('p',{class:'voc-exko'},currentLang==='ko'&&w.exko?w.exko:meaning(w))]:[el('p',{class:'voc-q zh',lang:'zh-CN'},w.zh),q.type==='zh2ko'&&w.twin?exampleLine(w,false):null];
 let answer;
 if(q.choices)answer=el('div',{class:'voc-choices'},q.choices.map((c,i)=>{const right=c===q.answer,mine=c===r.picked;return btn([el('span',{class:'voc-key'},checked&&right?'✓':checked&&mine?'✕':i+1),el('span',q.type==='zh2py'?{class:'voc-pinyin'}:q.type==='zh2ko'?{}:{lang:'zh-CN'},c)],()=>submit(c),'voc-choice'+(checked&&right?' right':checked&&mine?' wrong':''),checked?{disabled:''}:{});}));
 else{const input=el('input',{type:'text',class:'voc-answer'+(checked?ok?' right':' wrong':''),value:checked?r.picked:'',autocomplete:'off',autocapitalize:'off',spellcheck:'false',placeholder:q.type==='zh2py'?tx('병음 (예: nǐ hǎo, ni3hao3)','Pinyin (e.g. nǐ hǎo, ni3hao3)','拼音（如 nǐ hǎo、ni3hao3）'):tx('중국어로 쓰세요','Type in Chinese','请输入中文'),'aria-label':tx('답','Answer','答案'),...(checked?{disabled:''}:{})});
  const hint=q.type==='zh2py'?w.py.slice(0,1)+'…':w.py;
  answer=el('form',{onsubmit:e=>{e.preventDefault();if(input.value.trim())submit(input.value.trim());}},input,checked?null:el('div',{class:'voc-go between'},el('span',{class:'voc-hint'},btn(tx('힌트','Hint','提示'),e=>{e.currentTarget.replaceWith(tx('힌트: ','Hint: ','提示：')+hint);},'voc-text')),btn(tx('모르겠어요','I don’t know','不知道'),()=>submit(''),'button outline'),el('button',{type:'submit',class:'button primary'},tx('확인','Check','确认'))));}
 return [el('div',{class:'voc-progress'},el('div',{class:'voc-bar'},el('span',{style:`width:${(r.i+(checked?1:0))/r.qs.length*100}%`})),`${r.i+1} / ${r.qs.length} · `+tx(`정답 ${score+(ok?1:0)}`,`Correct ${score+(ok?1:0)}`,`答对 ${score+(ok?1:0)}`),btn(quiet?tx('효과음 꺼짐','Sounds off','音效关'):tx('효과음 켜짐','Sounds on','音效开'),()=>{setQuiet(!quiet);draw();},'voc-text',{'aria-pressed':String(!quiet),'data-k':'quiet'})),
  el('div',{class:'voc-run'},el('p',{class:'voc-ask'},kindText(q.type)[2]),prompt,answer,
   checked?el('div',{class:'voc-feedback '+(ok?'right':'wrong'),role:'status'},el('p',{},el('b',{},ok?tx('정답이에요','Correct','回答正确'):tx('아쉬워요','Not quite','回答错误'))),el('div',{class:'voc-line'},el('strong',{lang:'zh-CN'},w.zh),speakBtn(say(w)),el('span',{class:'voc-py'},w.py),el('span',{class:'voc-mean'},meaning(w))),exampleLine(w)):null),
  el('div',{class:'voc-go between'},btn(tx('시험 그만두기','Quit','退出测试'),()=>{st.run=null;draw(true);},'voc-text'),checked?btn(r.i===r.qs.length-1?tx('결과 보기','See results','查看结果'):tx('다음 문제','Next','下一题')+' ›',nextQ,'button primary',{'data-k':'nextq'}):null)];
}
function resultTab(){
 const r=st.run,res=r.qs.map((q,i)=>({q,a:r.answers[i],ok:isRight(q,r.answers[i])})),score=res.filter(x=>x.ok).length,wrong=res.filter(x=>!x.ok),pct=Math.round(score/res.length*100);
 return [el('div',{class:'voc-score'},el('strong',{},pct+'%'),el('div',{},el('h3',{},tx(`${res.length}문제 중 ${score}개 정답`,`${score} of ${res.length} correct`,`${res.length}题答对${score}题`)),el('div',{class:'voc-go left'},wrong.length?btn(tx(`틀린 단어 ${wrong.length}개 다시 풀기`,`Retry ${wrong.length} missed`,`重做错题（${wrong.length}）`),()=>begin(shuffle(wrong.map(x=>makeQuestion(x.q.w,x.q.type,!x.q.choices)))),'button primary'):null,wrong.length?btn(tx('틀린 단어 공부하기','Study missed words','学习错词'),()=>{st.sel=[...new Set(wrong.map(x=>x.q.w))].map(w=>({w,kind:null}));startStudy('list');},'button outline'):null,btn(tx('새 시험','New test','新测试'),()=>{st.run=null;draw(true);},'button outline')))),
  el('ol',{class:'voc-list'},res.map(({q,a,ok},i)=>el('li',{},el('span',{class:'voc-mark '+(ok?'right':'wrong')},ok?'✓':'✕'),el('div',{class:'voc-word'},el('div',{class:'voc-line'},el('strong',{lang:'zh-CN'},q.w.zh),speakBtn(say(q.w)),el('span',{class:'voc-py'},q.w.py),el('span',{class:'voc-mean'},meaning(q.w))),ok?null:el('p',{class:'voc-mine'},tx('내 답: ','Your answer: ','我的答案：')+(a||tx('(모름)','(blank)','（未作答）')))))))];
}
document.addEventListener('keydown',e=>{
 if(!host?.isConnected||st.screen!=='study'||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.closest('.tutor-panel,.line-tabs'))return;
 if(st.tab==='cards'){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();moveCard(e.key==='ArrowRight'?1:-1);}else if((e.key===' '||e.key==='Enter')&&(e.target.tagName!=='BUTTON')){e.preventDefault();st.flipped=!st.flipped;draw();}}
 else if(st.tab==='write'){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();moveWord(e.key==='ArrowRight'?1:-1);}}
 else if(st.tab==='test'&&st.run&&!st.run.done){const q=st.run.qs[st.run.i];if(st.run.picked!==null){if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();nextQ();}}else if(q.choices&&/^[1-4]$/.test(e.key)&&q.choices[e.key-1]!=null)submit(q.choices[e.key-1]);}
});

/* ---------- Printing and files ---------- */
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>localDay().replace(/-/g,'.');
const docName=()=>`HSK_${st.level}_${tx('단어시험','word_test','词汇测试')}_${localDay().replace(/-/g,'')}`;
function saveFile(content,type,name){const url=URL.createObjectURL(new Blob(['﻿',content],{type}));const a=el('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function printDoc(html){const w=window.open('','_blank');if(!w){alert(tx('팝업이 차단되어 시험지를 열 수 없습니다. 이 사이트의 팝업을 허용해 주세요.','The pop-up was blocked. Please allow pop-ups for this site.','弹出窗口被拦截，请允许本站弹出窗口。'));return;}w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),400);}
const DOC_CSS=`@page{size:A4;margin:14mm 13mm}*{box-sizing:border-box}body{font-family:'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo','Noto Sans SC','Microsoft YaHei',sans-serif;margin:0;color:#1f2d27;font-size:10pt;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}table{border-collapse:collapse;width:100%}.zh{font-family:'Noto Sans SC','Microsoft YaHei','PingFang SC',SimSun,sans-serif}.py{font-family:'Segoe UI',Arial,'Helvetica Neue',sans-serif}.answers{page-break-before:always}h1{font-size:18pt;margin:0 0 3px}.meta{font-size:9pt;color:#5b7069;margin:0 0 10px;padding-bottom:8px;border-bottom:2.5px solid #087a55}.student td{padding:4px 0 12px;font-size:9pt;color:#5b7069}.ln{display:inline-block;width:120px;border-bottom:1px solid #8a9993}.ln.s{width:44px}h2{font-size:11pt;color:#087a55;margin:12px 0 2px}h2 small{font-weight:400;color:#5b7069;font-size:8.5pt;margin-left:6px}.q{table-layout:fixed}.q td{padding:8px 4px;border-bottom:1px solid #dfe7e3;vertical-align:bottom}.q tr{page-break-inside:avoid}.q td.gap{width:16px;border:0}.no{width:24px;color:#8a9993;font-size:8.5pt;font-weight:700}.p{font-weight:600;width:24%}.p.zh{font-size:13pt}.p.wide{width:66%;font-size:12pt;font-weight:500}.cue{display:block;font-size:8pt;font-weight:400;color:#5b7069}.a{color:#b3261e;font-weight:700}.answers .q td{padding:5px 4px}th{text-align:left;font-size:9pt;color:#087a55;padding:6px 4px;border-bottom:1.5px solid #087a55}.sheet td{padding:8px 4px;border-bottom:1px solid #dfe7e3;vertical-align:top}.sheet tr{page-break-inside:avoid}.blank{display:block;height:18px;border-bottom:1px solid #8a9993}`;
const page=(title,body)=>`<!DOCTYPE html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${DOC_CSS}</style></head><body>${body}</body></html>`;
function testDoc(withAnswers){
 const items=KINDS.flatMap(k=>st.sel.filter(x=>x.kind===k)).map((x,i)=>({...x,no:i+1})),title=st.name.trim()||tx(`${levelName()} 단어 시험`,`${levelName()} word test`,`${levelName()}词汇测试`);
 const cell=(x,key)=>{if(!x)return '<td></td><td></td><td></td>';const {w,kind}=x;
  const prompt=kind==='ko2zh'?`<td class="p">${esc(meaning(w))}</td>`:kind==='cloze'?`<td class="p wide zh">${esc(blanked(w))}<span class="cue">${esc(currentLang==='ko'&&w.exko?w.exko:meaning(w))}</span></td>`:`<td class="p zh">${esc(w.zh)}${kind==='zh2ko'&&w.twin&&w.ex?`<span class="cue zh">${esc(w.ex)}</span>`:''}</td>`;
  const ans=kind==='zh2ko'?esc(meaning(w)):kind==='zh2py'?`<span class="py">${esc(w.py)}</span>`:`<span class="zh">${esc(w.zh)}</span>`;
  return `<td class="no">${x.no}</td>${prompt}<td>${key?`<span class="a">${ans}</span>`:'&nbsp;'}</td>`;};
 const sections=key=>KINDS.map(k=>{const list=items.filter(x=>x.kind===k);if(!list.length)return '';const [name,guide]=kindText(k);let rows='';
  if(k==='cloze')rows=list.map(x=>`<tr>${cell(x,key)}</tr>`).join('');else{const half=Math.ceil(list.length/2);for(let i=0;i<half;i++)rows+=`<tr>${cell(list[i],key)}<td class="gap"></td>${cell(list[half+i],key)}</tr>`;}
  return `<h2>${esc(name)}<small>${esc(guide)}</small></h2><table class="q">${rows}</table>`;}).join('');
 const meta=`${esc(levelName())} · ${esc(wordMeta())} · ${esc(tx(`${items.length}문항`,`${items.length} questions`,`${items.length}题`))} · ${today()}`;
 const student=`<table class="student"><tr><td>${tx('반','Class','班级')} <span class="ln"></span></td><td>${tx('이름','Name','姓名')} <span class="ln"></span></td><td style="text-align:right">${tx('점수','Score','分数')} <span class="ln s"></span> / ${items.length}</td></tr></table>`;
 return page(docName(),`<div><h1>${esc(title)}</h1><p class="meta">${meta}</p>${student}${sections(false)}</div>`+(withAnswers?`<div class="answers"><h1>${esc(title)} — ${tx('정답','Answers','答案')}</h1><p class="meta">${meta}</p>${sections(true)}</div>`:''));
}
// Worksheet: columns hidden on screen print as blank lines to write on.
function sheetDoc(words){
 const val=(w,f)=>!st.show[f]?'<span class="blank"></span>':f==='zh'?`<b class="zh" style="font-size:13pt">${esc(w.zh)}</b>`:f==='py'?`<span class="py">${esc(w.py)}</span>`:f==='mean'?esc(meaning(w)):`<span class="zh">${esc(w.ex)}</span>${currentLang==='ko'&&w.exko?`<span class="cue">${esc(w.exko)}</span>`:''}`;
 const width={zh:'16%',py:'18%',mean:'26%',ex:'36%'},title=tx(`${levelName()} 단어 학습지`,`${levelName()} worksheet`,`${levelName()}词汇练习单`);
 return page(title,`<h1>${esc(title)}</h1><p class="meta">${esc(wordMeta())} · ${esc(tx(`단어 ${words.length}개`,`${words.length} words`,`${words.length}个词`))}</p><table class="sheet"><thead><tr><th class="no">#</th>${FIELDS().map(([f,l])=>`<th style="width:${width[f]}">${esc(l)}</th>`).join('')}</tr></thead><tbody>${words.map((w,i)=>`<tr><td class="no">${i+1}</td>${FIELDS().map(([f])=>`<td>${val(w,f)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
}
// Writing sheet: one line of squares per character — a model, four to trace, then empty ones.
function writeDoc(words){
 const title=tx(levelName()+' 쓰기 연습',levelName()+' writing practice',levelName()+'写字练习'),grid='<svg viewBox="0 0 100 100"><use href="#g"/></svg>';
 const line=c=>'<div class="row">'+Array.from({length:12},(_,i)=>'<span class="sq'+(i?' dim':'')+'">'+grid+(i<5?'<b>'+esc(c)+'</b>':'')+'</span>').join('')+'</div>';
 const css='.w{break-inside:avoid;margin:0 0 5mm}.w p{margin:0 0 1.5mm;font-size:10.5pt}.w p .py{color:#087a55;margin:0 3mm}.row{display:flex}.sq{position:relative;width:15mm;height:15mm;border:.3mm solid #8a9993;margin-right:-.3mm;margin-bottom:-.3mm}.sq svg{position:absolute;inset:0;width:100%;height:100%}.sq b{position:absolute;inset:0;font:400 11.5mm/14.4mm KaiTi,STKaiti,\'Kaiti SC\',\'Noto Sans SC\',serif;text-align:center}.dim b{color:#c4cdc8}';
 return page(title,'<style>'+css+'</style><svg width="0" height="0" style="position:absolute"><symbol id="g" viewBox="0 0 100 100"><path d="M0 50H100M50 0V100M0 0L100 100M100 0L0 100" fill="none" stroke="#cfd8d3" stroke-width=".8" stroke-dasharray="3 3"/></symbol></svg><h1>'+esc(title)+'</h1><p class="meta">'+esc(wordMeta())+' · '+esc(tx('단어 '+words.length+'개',words.length+' words',words.length+'个词'))+'</p>'+words.map((w,i)=>'<div class="w"><p>'+(i+1)+'. <b class="zh">'+esc(w.zh)+'</b><span class="py">'+esc(w.py)+'</span>'+esc(meaning(w))+'</p>'+hanOf(w).map(line).join('')+'</div>').join(''));
}
function downloadCsv(){const q=v=>`"${String(v??'').replace(/"/g,'""')}"`;saveFile(['단어,병음,한국어 뜻,영어 뜻,예문,예문 뜻,DAY,공식,기존',...allWords().map(w=>[w.zh,w.py,w.ko,w.en,w.ex,w.exko,w.day,w.off,w.old].map(q).join(','))].join('\r\n')+'\r\n','text/csv;charset=utf-8',`HSK_${st.level}_vocabulary.csv`);}

// The study screen (list, flashcards, test, writing) for any set of words, shown inside another page.
function embed(words,level,title){
 const before={...st},oldHost=host,sel=words.map((w,i)=>({w:{...w,id:'e'+i},kind:null}));
 Object.assign(st,{level,embed:{title,sel},sel,order:null,run:null,set:null,recall:false});host=el('div',{class:'voc'});startStudy('list');
 return {node:host,close(){hush();Object.assign(st,before,{embed:null});host=oldHost;}};
}

window.HSKVocab={
 dictionary,embed,meaning,
 view(){host=el('div',{class:'voc'});draw();return [host];},
 openLevel(level){if(LEVELS.includes(level)&&level!==st.level)setLevel(level,false);},
 route:()=>'#vocab-'+st.level,
 samePinyin
};
})();
