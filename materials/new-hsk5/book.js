/* Study tools of the new HSK 5 teacher's book and workbook pages, like the mock review screen (review.js):
   pen (pen · marker · eraser, saved in this browser), 해설 · 분석 · 단어 for the question or part in view, 단어장 for the whole page,
   PDF (questions only / with answers, through the browser's print window), dark mode, and the site's AI tutor (tutor.js).
   Words come from the site's vocab/*.csv (column 공식 = HSK 3.0 level). Workbook pages describe their questions in #bk-data;
   on lesson pages each section is one part. ?pdf=q / ?pdf=ans opens a page as tools/textbook/pdf.js prints it: no tools, answers shown for ans. */
(()=>{
'use strict';
const ROOT=new URL('../../',document.currentScript.src).href,PAGE=location.pathname.split('/').pop().replace(/\.html$/,'')||'index';
const PDF=new URLSearchParams(location.search).get('pdf');
const DATA=(()=>{try{return JSON.parse(document.getElementById('bk-data')?.textContent||'null');}catch{return null;}})();
const main=document.querySelector('main');if(!main)return;
// Web fonts for the screen only: in a PDF they would be embedded as dozens of pieces, so PDFs use the computer's fonts.
if(!PDF)document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Sans+SC:wght@400;500;700&display=swap'}));
if(PDF){document.documentElement.classList.add('pdf-'+PDF);if(PDF==='ans')document.querySelectorAll('details').forEach(d=>d.open=true);return;}
if(PAGE==='index')return;

/* ---------- small helpers (the same names app.js gives tutor.js) ---------- */
const tri=(ko,en,zh)=>({ko,en,zh});
window.currentLang=window.currentLang||'ko';
window.tri=window.tri||tri;
window.L=window.L||(v=>v&&typeof v==='object'?v[currentLang]||v.ko||'':String(v??''));
window.tx=window.tx||((ko,en,zh)=>L(tri(ko,en,zh)));
function el(tag,attrs={},...kids){const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null)continue;if(k==='class')n.className=v;else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2),v);else n.setAttribute(k,String(v));}
 kids.flat(Infinity).forEach(c=>{if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(String(c)));});return n;}
window.el=window.el||el;
const read=(k,f)=>{try{const v=localStorage.getItem(k);return v==null?f:JSON.parse(v);}catch{return f;}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const NS='http://www.w3.org/2000/svg';
const GLYPH={pen:'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',bulb:'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1.5 2 1.5 3h5c0-1 .5-2 1.5-3a6 6 0 0 0-4-10',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5',book:'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1m0-14c3-2 6-2 9-1v14c-3-1-6-1-9 1V6',close:'M6 6l12 12M18 6L6 18',undo:'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6',redo:'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6',trash:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',hand:'M5 3l14 8-6 2-3 6z',mark:'M4 20h7M6 15l9-11 5 4-9 10-5 1z',erase:'M8 20h12M4 14L14 4l6 6-9 10H8z',chat:'M4 5h16v11H9l-5 4z',file:'M14 2H6a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7zM14 2v5h5M9 13h6M9 17h6',down:'M6 9l6 6 6-6',moon:'M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',sound:'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',print:'M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',cards:'M4 7h12v13H4zM8 4h12v13'};
function draw(name){const s=document.createElementNS(NS,'svg'),p=document.createElementNS(NS,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','bk-i');p.setAttribute('d',GLYPH[name]);s.append(p);return s;}
const btn=(label,glyph,fn,cls='bk-btn',attrs={})=>el('button',{type:'button',class:cls,onclick:fn,...attrs},glyph?draw(glyph):null,label);
const plain=s=>String(s||'').replace(/\s+/g,' ').trim();

/* ---------- sound (the browser's Chinese voice) ---------- */
function say(text){const s=window.speechSynthesis;if(!s)return;s.cancel();const u=new SpeechSynthesisUtterance(plain(text));u.lang='zh-CN';u.rate=.85;const v=s.getVoices().find(v=>/^zh(-|_)CN/i.test(v.lang))||s.getVoices().find(v=>/^zh/i.test(v.lang));if(v)u.voice=v;s.speak(u);}
const sayBtn=t=>el('button',{type:'button',class:'bk-say',title:'듣기','aria-label':'듣기',onclick:e=>{e.stopPropagation();say(t);}},draw('sound'));

/* ---------- words (vocab/*.csv) ---------- */
let words=null;
function csvRows(t){const rows=[];let row=[],cell='',q=false;t=t.replace(/^\uFEFF/,'');
 for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){cell+='"';i++;}else q=false;}else cell+=c;}
  else if(c==='"')q=true;else if(c===','){row.push(cell);cell='';}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=c;}
 if(cell||row.length){row.push(cell);rows.push(row);}const head=rows.shift().map(h=>h.trim());return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]||''])));}
const rank=l=>l==='7-9'?7:+l||9;
function needWords(){return words||=Promise.all(['1','2','3','4','5','6','7-9'].map(l=>fetch(ROOT+'vocab/hsk'+l+'.csv').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.text();}).then(t=>csvRows(t).map(r=>({zh:r['단어'],py:r['병음'],ko:r['한국어 뜻']||r['영어 뜻'],off:(r['공식']||'').trim(),file:l}))))).then(all=>{
  const map=new Map();for(const w of all.flat()){const lv=w.off||w.file;for(const part of w.zh.split('/'))for(const f of new Set([part.replace(/\(.*?\)/g,''),part.replace(/[()]/g,'')])){const k=f.replace(/[^\u4e00-\u9fff]/g,'');if(!k)continue;const l=map.get(k)||[];l.push({...w,lv});map.set(k,l);}}
  return map;});}
let dict=null;
function split(text){const out=[];for(const run of String(text).match(/[\u4e00-\u9fff]+/g)||[]){for(let i=0;i<run.length;){let n=0;for(let len=Math.min(8,run.length-i);len>1&&!n;len--)if(dict.has(run.substr(i,len)))n=len;if(!n&&dict.has(run[i]))n=1;if(n)out.push(run.substr(i,n));i+=n||1;}}return [...new Set(out)];}
const entry=w=>dict.get(w)[0],lvOf=w=>Math.min(...dict.get(w).map(x=>rank(x.lv))),levelTag=l=>l===7?'7~9급':l+'급';
const pyOf=w=>[...new Set(dict.get(w).map(x=>x.py))].join(' / '),meanOf=w=>[...new Set(dict.get(w).map(x=>x.ko))].join('; ');
const LEVEL=DATA?.level||5,EASY=LEVEL-1; // words from one level below the book's level count as words to study
const chips=list=>list.length?el('ul',{class:'bk-chips'},list.map(w=>el('li',{},el('b',{lang:'zh-CN'},w),el('span',{class:'py'},pyOf(w)),meanOf(w)))):null;
const wordTable=list=>el('table',{class:'bk-words'},el('tbody',{},list.map(w=>el('tr',{},el('td',{lang:'zh-CN',class:'zh'},sayBtn(w),w),el('td',{class:'py'},pyOf(w)),el('td',{},meanOf(w)),el('td',{class:'lv'},levelTag(lvOf(w)))))));

/* ---------- parts: workbook questions, or sections of a lesson ---------- */
const sections=[...main.querySelectorAll(':scope>section')];
const items=DATA?.items||sections.map((s,i)=>({n:String(i+1),sec:s,part:s.querySelector('h2')?.textContent.trim()||''}));
const nodeOf=it=>it.sec||main.querySelector(`[data-n="${it.n}"]`);
const nameOf=it=>DATA?`${it.n}번`:it.part.replace(/\s+/g,' ');
let cur=0;
function inView(){const y=innerHeight*.35;let best=0;items.forEach((it,i)=>{const r=nodeOf(it)?.getBoundingClientRect();if(r&&r.top<=y)best=i;});return best;}
function mark(i){cur=i;main.querySelectorAll('.bk-cur').forEach(n=>n.classList.remove('bk-cur'));if(DATA)nodeOf(items[i])?.classList.add('bk-cur');}
main.addEventListener('click',e=>{if(pen.tool!=='none')return;const n=e.target.closest(DATA?'[data-n]':'main>section');if(!n)return;const i=DATA?items.findIndex(it=>it.n===n.dataset.n):sections.indexOf(n);if(i>=0)mark(i);});
const sectionText=s=>[...s.querySelectorAll('.dialog p,.prose p,.prose h4,ol:not(.key)>li,.ex li,.retell,p.task,.chips')].filter(n=>!n.closest('details,.teacher')).map(n=>plain(n.textContent)).filter(t=>/[\u4e00-\u9fff]{2}/.test(t));
const linesOf=it=>DATA?[...(it.title?[it.title]:[]),...(it.text||[]).map(t=>t.replace(/\{(\d)\}/g,'（　）')),...(it.first?[it.first]:[]),...(it.order?it.opts:[]),...(it.said||[]).map(x=>x[1]),...(it.q?[it.q]:[]),...(it.sample?[it.sample]:[])]:sectionText(it.sec);
const cuts=/[^。！？；\n]+[。！？；]?[”"」]?/g;
const LET='ABCDEFGH';

/* ---------- panels ---------- */
const block=(head,...body)=>el('section',{class:'bk-block'},el('h3',{},head),...body);
const askTutor=text=>el('div',{class:'bk-ask'},btn(text,'chat',()=>{closeModal();openTutor(text);}));
function explain(it){
 if(!DATA){const ans=[...it.sec.querySelectorAll('details.ans')];
  return [ans.length?ans.map(d=>block(d.querySelector('summary').textContent,[...d.children].filter(c=>c.tagName!=='SUMMARY').map(c=>c.cloneNode(true)))):el('p',{class:'bk-empty'},'이 부분에는 따로 정답이 없습니다.'),askTutor('이 부분을 더 자세히 설명해 줘')];}
 const ansText=it.order?it.a:it.opts.length?`${it.a}  ${it.opts[LET.indexOf(it.a)]||''}`:'';
 return [it.open?block('예시 답안',el('p',{class:'zh pre',lang:'zh-CN'},it.sample)):block('정답',el('p',{class:'bk-big',lang:'zh-CN'},ansText)),
  it.why?block('정답 이유',el('p',{},it.why)):null,
  it.ref?.length?block('교재에서 다시 보기',el('p',{class:'bk-refs'},it.ref.map(r=>el('a',{href:r.href},r.label)))):null,
  it.said?.length?block('듣기 원문',el('div',{class:'dialog'},it.said.map(([w,t])=>el('p',{},it.said.length>1?el('span',{class:'who'},w==='m'?'男':'女'):null,el('span',{lang:'zh-CN'},sayBtn(t),t))))):null,
  askTutor('이 문제를 더 자세히 설명해 줘')];
}
function analyse(it){
 if(!dict)return waiting();
 const opts=DATA&&!it.order?it.opts:[];
 const lines=linesOf(it).flatMap(t=>t.match(cuts)||[]).map(plain).filter(t=>/[\u4e00-\u9fff]/.test(t));
 return [opts.length?block('보기 뜯어보기',el('ul',{class:'bk-why'},opts.map((o,a)=>{const ok=LET[a]===it.a;return el('li',{class:ok?'is-ans':''},el('span',{class:'l'},LET[a]),el('div',{},el('p',{class:'ct',lang:'zh-CN'},o,ok?el('em',{},'정답'):null),ok&&it.why?el('p',{},it.why):null,chips(split(o))));}))):null,
  lines.length?block('문장별로 보기',el('ol',{class:'bk-lines'},lines.map(t=>{const hard=split(t).filter(w=>lvOf(w)>=EASY);return el('li',{},el('p',{class:'ct',lang:'zh-CN'},sayBtn(t),t),chips(hard));}))):el('p',{class:'bk-empty'},'이 부분에는 분석할 중국어 문장이 없습니다.'),
  askTutor(opts.length?'보기마다 왜 맞고 틀린지 분석해 줘':'이 부분의 문장 구조와 어법을 분석해 줘')];
}
let easy=false;
function vocabulary(it){
 if(!dict)return waiting();
 const cut=l=>easy?l:l.filter(w=>lvOf(w)>=EASY);
 const a=DATA&&!it.order?[...new Set(it.opts.flatMap(split))]:[],b=[...new Set(linesOf(it).flatMap(split))].filter(w=>!a.includes(w)),hidden=a.length+b.length-cut(a).length-cut(b).length;
 const part=(head,l)=>cut(l).length?block([head,el('small',{},` ${cut(l).length}개`)],wordTable(cut(l))):null;
 return [part('보기 단어',a),part(it.said?.length&&!it.text?'듣기 단어':'본문 단어',b),
  !cut(a).length&&!cut(b).length?el('p',{class:'bk-empty'},'이 급수에서 새로 볼 단어가 없습니다.'):null,
  hidden||easy?btn(easy?'쉬운 단어 숨기기':`쉬운 단어 ${hidden}개도 보기`,null,()=>{easy=!easy;show(tab);}):null];
}
function waiting(){needWords().then(m=>{dict=m;if(tab)show(tab);}).catch(e=>{console.error('[book]',e);const b=document.querySelector('.bk-modal .bk-body');if(b)b.replaceChildren(el('p',{class:'bk-empty'},'단어를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'));});return el('p',{class:'bk-empty'},'단어를 불러오는 중입니다…');}
const TABS={exp:['해설','bulb',explain],ana:['분석','search',analyse],voc:['단어','book',vocabulary]};
let tab=null,modalNode=null;
function closeModal(){modalNode?.close();modalNode?.remove();modalNode=null;tab=null;speechSynthesis?.cancel();document.querySelectorAll('.bk-tools [data-tool]:not([data-tool=pen])').forEach(b=>b.setAttribute('aria-pressed','false'));}
function modal(head,body,nav){
 closeModal();const d=el('dialog',{class:'bk-modal'},el('header',{},el('h2',{},head),el('div',{},nav,btn('','close',closeModal,'bk-btn icon',{'aria-label':'닫기',title:'닫기'}))),el('div',{class:'bk-body'},body));
 d.addEventListener('close',()=>{if(modalNode===d)closeModal();});d.addEventListener('click',e=>{if(e.target===d)closeModal();});
 document.body.append(d);d.showModal();modalNode=d;return d;
}
function show(key,i=cur){
 const keep=tab===key&&i===cur?modalNode?.querySelector('.bk-body')?.scrollTop:0;
 mark(i);const it=items[cur],[label,,make]=TABS[key];
 const step=(dx,g,l)=>btn('',g,()=>{const j=cur+dx;if(items[j]){show(key,j);nodeOf(items[j])?.scrollIntoView({block:'center',behavior:'smooth'});}},'bk-btn icon',{'aria-label':l,title:l,disabled:items[cur+dx]?null:''});
 const d=modal(`${label} · ${nameOf(it)}`,make(it),[step(-1,'left',DATA?'이전 문제':'이전 부분'),step(1,'right',DATA?'다음 문제':'다음 부분')]);tab=key;
 if(keep)d.querySelector('.bk-body').scrollTop=keep;
 document.querySelector(`.bk-tools [data-tool=${key}]`)?.setAttribute('aria-pressed','true');
}

/* ---------- 단어장: every word on this page from the book's level up ---------- */
async function wordbook(){
 const d=modal('단어장',el('p',{class:'bk-empty'},'단어를 불러오는 중입니다…'));
 try{dict=await needWords();}catch(e){d.querySelector('.bk-empty').textContent='단어를 불러오지 못했습니다.';return;}
 if(!d.isConnected)return;
 const text=[...main.querySelectorAll('.dialog,.prose,.mcq,.order,.write>p,.ex,.words,.chips,.retell,p.task,h1')].filter(n=>!n.closest('.teacher')).map(n=>n.textContent).join('\n');
 const all=split(text).filter(w=>lvOf(w)>=LEVEL).sort((x,y)=>lvOf(x)-lvOf(y));
 let mode='list',i=0,flip=false;
 const body=d.querySelector('.bk-body');
 const paint=()=>{
  const bar=el('div',{class:'bk-seg'},btn('목록','book',()=>{mode='list';paint();},'bk-btn'+(mode==='list'?' on':'')),btn('카드','cards',()=>{mode='card';i=0;flip=false;paint();},'bk-btn'+(mode==='card'?' on':'')),btn('인쇄','print',()=>printWords(all),'bk-btn'),el('small',{},`${LEVEL}급 이상 ${all.length}개`));
  if(mode==='list')body.replaceChildren(bar,all.length?wordTable(all):el('p',{class:'bk-empty'},'단어가 없습니다.'));
  else{const w=all[i];body.replaceChildren(bar,w?el('div',{class:'bk-cardwrap'},
    el('button',{type:'button',class:'bk-card'+(flip?' back':''),onclick:()=>{flip=!flip;paint();}},flip?[el('p',{class:'py'},pyOf(w)),el('p',{},meanOf(w)),el('small',{},levelTag(lvOf(w)))]:[el('p',{class:'zh big',lang:'zh-CN'},w),el('small',{},'눌러서 뜻 보기')]),
    el('div',{class:'bk-cardnav'},btn('','left',()=>{if(i>0){i--;flip=false;paint();}},'bk-btn icon',{disabled:i?null:'','aria-label':'이전'}),sayBtn(w),el('span',{},`${i+1} / ${all.length}`),btn('','right',()=>{if(i<all.length-1){i++;flip=false;paint();}},'bk-btn icon',{disabled:i<all.length-1?null:'','aria-label':'다음'}))):el('p',{class:'bk-empty'},'단어가 없습니다.'));}
 };paint();
}
function printWords(list){const w=open('','_blank');if(!w)return;const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(document.title)} 단어장</title><style>body{font:13px/1.6 'Noto Sans KR','Noto Sans SC',sans-serif;margin:14mm;color:#223e36}h1{font-size:18px}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #e0ece5;padding:5px 8px;vertical-align:top}.zh{font-size:16px;white-space:nowrap}.py,.lv{color:#5b7069;white-space:nowrap}</style></head><body><h1>${esc(document.title)} · 단어장</h1><table>${list.map((x,j)=>`<tr><td class="lv">${j+1}</td><td class="zh">${esc(x)}</td><td class="py">${esc(pyOf(x))}</td><td>${esc(meanOf(x))}</td><td class="lv">${levelTag(lvOf(x))}</td></tr>`).join('')}</table><script>print()<\/script></body></html>`);w.document.close();}

/* ---------- pen: one layer over the page, strokes kept in this browser ---------- */
const COLORS=['#d32f2f','#1d6fd1','#1f2d27','#f2b705'],WIDTHS=[2,4,8],INK='hsk-book-ink:'+PAGE;
const pen={show:false,tool:'none',color:COLORS[0],width:4};
let ink=read(INK,{w:0,s:[]}),undo=[],redo=[];
const line=p=>{let d='M'+p[0]+' '+p[1];if(p.length===2)return d+'l.1 0';for(let i=2;i<p.length-2;i+=2)d+='Q'+p[i]+' '+p[i+1]+' '+(p[i]+p[i+2])/2+' '+(p[i+1]+p[i+3])/2;return d+'L'+p.at(-2)+' '+p.at(-1);};
function path(s){const n=document.createElementNS(NS,'path');for(const [a,v] of Object.entries({d:line(s.p),fill:'none',stroke:s.c,'stroke-width':s.w,'stroke-linecap':'round','stroke-linejoin':'round',opacity:s.m==='mark'?.35:1}))n.setAttribute(a,v);return n;}
main.classList.add('bk-sheet');
const svg=document.createElementNS(NS,'svg'),g=document.createElementNS(NS,'g');svg.setAttribute('class','bk-ink');svg.setAttribute('aria-hidden','true');svg.append(g);main.append(svg);
const base=()=>ink.w||main.clientWidth,scale=()=>main.clientWidth/base();
const paintInk=()=>{g.setAttribute('transform',`scale(${scale()})`);g.replaceChildren(...ink.s.map(path));};
const saveInk=s=>{ink={w:s.length?base():0,s};try{const raw=JSON.stringify(ink);if(raw.length<4e6)localStorage.setItem(INK,raw);}catch{}};
const point=e=>{const r=svg.getBoundingClientRect(),f=scale();return [Math.round((e.clientX-r.left)/f*10)/10,Math.round((e.clientY-r.top)/f*10)/10];};
const change=s=>{undo.push(ink.s);redo=[];saveInk(s);paintInk();paintPen();};
let live=null,node=null,gone=null;
const rub=e=>{const [x,y]=point(e),left=gone.filter(s=>{for(let i=0;i<s.p.length;i+=2)if(Math.hypot(s.p[i]-x,s.p[i+1]-y)<12+s.w/2)return false;return true;});if(left.length!==gone.length){gone=left;g.replaceChildren(...gone.map(path));}};
svg.addEventListener('pointerdown',e=>{if(pen.tool==='none'||e.button)return;e.preventDefault();svg.setPointerCapture(e.pointerId);if(!ink.w)ink.w=main.clientWidth;
 if(pen.tool==='erase'){gone=ink.s;rub(e);return;}
 live={c:pen.color,w:pen.tool==='mark'?pen.width*4+6:pen.width,m:pen.tool,p:point(e)};node=path(live);g.append(node);});
svg.addEventListener('pointermove',e=>{if(gone){rub(e);return;}if(!live)return;for(const x of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const [a,b]=point(x);if(Math.hypot(a-live.p.at(-2),b-live.p.at(-1))>1.5)live.p.push(a,b);}node.setAttribute('d',line(live.p));});
const end=()=>{if(gone){if(gone.length!==ink.s.length)change(gone);gone=null;}else if(live){const s=live;live=null;change([...ink.s,s]);}};
svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
const step=(from,to)=>{if(!from.length)return;to.push(ink.s);saveInk(from.pop());paintInk();paintPen();};
function penBar(){
 const tool=(t,label,glyph)=>el('button',{type:'button','aria-pressed':String(pen.tool===t),title:label,'aria-label':label,onclick:()=>{pen.tool=t;paintPen();}},draw(glyph),el('span',{},label));
 const act=(label,glyph,fn,off)=>el('button',{type:'button',title:label,'aria-label':label,disabled:off?'':null,onclick:fn},draw(glyph));
 return el('div',{class:'bk-bar',role:'toolbar','aria-label':'펜 도구'},
  el('div',{},tool('none','선택','hand'),tool('pen','펜','pen'),tool('mark','형광펜','mark'),tool('erase','지우개','erase')),
  el('div',{},COLORS.map((c,i)=>el('button',{type:'button',class:'bk-c',style:'--c:'+c,'aria-pressed':String(pen.color===c),'aria-label':['빨강','파랑','검정','노랑'][i],onclick:()=>{pen.color=c;if(pen.tool==='none'||pen.tool==='erase')pen.tool='pen';paintPen();}})),
   WIDTHS.map((w,i)=>el('button',{type:'button',class:'bk-w',style:`--w:${w+2}px`,'aria-pressed':String(pen.width===w),'aria-label':['가늘게','보통 굵기','굵게'][i],onclick:()=>{pen.width=w;paintPen();}}))),
  el('div',{},act('되돌리기','undo',()=>step(undo,redo),!undo.length),act('다시 하기','redo',()=>step(redo,undo),!redo.length),act('이 페이지 필기 모두 지우기','trash',()=>{if(ink.s.length&&confirm('이 페이지에 쓴 필기를 모두 지울까요?'))change([]);},!ink.s.length),
   act('펜 닫기','close',()=>{pen.show=false;pen.tool='none';paintPen();})));
}
function paintPen(){document.querySelector('.bk-bar')?.remove();if(pen.show)document.body.append(penBar());svg.setAttribute('data-pen',pen.tool);document.querySelector('.bk-tools [data-tool=pen]')?.setAttribute('aria-pressed',String(pen.show));}
addEventListener('resize',paintInk);

/* ---------- top bar: 단어장 · PDF · dark mode, and which part is in view ---------- */
const toc=document.querySelector('.toc'),DARK='hsk-review-dark';
const setDark=on=>{document.documentElement.classList.toggle('bk-dark',on);write(DARK,on);darkBtn&&darkBtn.replaceChildren(draw(on?'sun':'moon'));darkBtn?.setAttribute('aria-label',on?'밝은 화면':'어두운 화면');darkBtn?.setAttribute('title',on?'밝은 화면':'어두운 화면');};
let darkBtn=null;
if(toc){
 const name=DATA?.pdf||PAGE,isWb=!!DATA;
 const menu=el('div',{class:'bk-pdf'},el('button',{type:'button','aria-haspopup':'menu','aria-expanded':'false',onclick:e=>{const o=menu.classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(o));}},draw('file'),'PDF',draw('down')),
  el('div',{class:'menu',role:'menu'},
   el('a',{href:'#',role:'menuitem',onclick:e=>{e.preventDefault();printAs('q',name);}},isWb?'문제':'교재',el('small',{},isWb?'정답·듣기 원문 없이 풀기용':'정답을 접은 수업용')),
   el('a',{href:'#',role:'menuitem',onclick:e=>{e.preventDefault();printAs('ans',name);}},isWb?'문제 + 정답':'교재 + 정답',el('small',{},isWb?'정답·해설·듣기 원문 포함':'정답과 예시 답안 포함')),
   el('p',{class:'hint'},'인쇄 창에서 대상을 "PDF로 저장"으로 고르세요.')));
 // The page prints itself in the chosen form; the print window's "Save as PDF" makes the file. Nothing is stored on the site.
 function printAs(mode,file){
  menu.classList.remove('open');closeModal();const html=document.documentElement,title=document.title,was=[...document.querySelectorAll('details')].map(d=>d.open);
  html.classList.add('pdf-'+mode);if(mode==='ans')document.querySelectorAll('details').forEach(d=>d.open=true);document.title=file+(mode==='ans'?'-answers':'');
  const back=()=>{html.classList.remove('pdf-'+mode);document.querySelectorAll('details').forEach((d,i)=>d.open=was[i]);document.title=title;removeEventListener('afterprint',back);};
  addEventListener('afterprint',back);print();
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.bk-pdf'))menu.classList.remove('open');});
 darkBtn=el('button',{type:'button',class:'bk-dark-btn',onclick:()=>setDark(!document.documentElement.classList.contains('bk-dark'))});
 const printBtn=toc.querySelector('button');
 toc.insertBefore(el('button',{type:'button',class:'bk-wordbook',onclick:wordbook},draw('book'),'단어장'),printBtn);
 toc.insertBefore(menu,printBtn);toc.append(darkBtn);
 // highlight the part of the page in view
 const links=[...toc.querySelectorAll('a[href^="#"]')],targets=links.map(a=>document.getElementById(a.getAttribute('href').slice(1)));
 const spy=()=>{let on=-1;targets.forEach((t,i)=>{if(t&&t.getBoundingClientRect().top<innerHeight*.3)on=i;});links.forEach((a,i)=>a.classList.toggle('on',i===on));};
 addEventListener('scroll',spy,{passive:true});spy();
}
setDark(!!read(DARK,false));

/* ---------- study tools (right side) and the AI tutor ---------- */
document.body.append(el('nav',{class:'bk-tools','aria-label':'학습 도구'},
 el('button',{type:'button','data-tool':'pen','aria-pressed':'false',onclick:()=>{pen.show=!pen.show;pen.tool=pen.show?'pen':'none';paintPen();}},draw('pen'),el('span',{},'펜')),
 Object.entries(TABS).map(([key,[label,glyph]])=>el('button',{type:'button','data-tool':key,'aria-pressed':'false',onclick:()=>{if(tab===key){closeModal();return;}show(key,inViewOrCur());}},draw(glyph),el('span',{},label)))));
let clicked=false;main.addEventListener('click',()=>{clicked=true;});addEventListener('scroll',()=>{clicked=false;},{passive:true});
const inViewOrCur=()=>clicked?cur:inView();
document.addEventListener('keydown',e=>{
 if(e.target.closest?.('input,textarea,.tutor-panel'))return;
 if((e.ctrlKey||e.metaKey)&&pen.show&&/^[zy]$/i.test(e.key)){e.preventDefault();const back=e.key.toLowerCase()==='z'&&!e.shiftKey;back?step(undo,redo):step(redo,undo);return;}
 if(tab&&!e.ctrlKey&&!e.metaKey&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();const j=cur+(e.key==='ArrowRight'?1:-1);if(items[j])show(tab,j);}
});
paintInk();paintPen();

// What the tutor is told: this page, and the question or part in view (with its answer: these are teaching pages).
window.hskTutorContext=()=>{const it=items[clicked?cur:inView()],c={page:document.title,lang:'ko'};if(!it)return c;
 const body=DATA?[it.part,...linesOf(it).filter(t=>t!==it.q&&t!==it.sample),it.q&&'问题：'+it.q,...(it.order?[]:it.opts.map((o,a)=>LET[a]+'. '+o))].filter(Boolean).join('\n'):linesOf(it).join('\n');
 c.question={where:`${document.title} · ${nameOf(it)}`,text:body.slice(0,4000),answer:DATA?(it.open?it.sample:it.a+(it.why?' — '+it.why:'')):null,pick:null};return c;};
function openTutor(text){if(window.HSKTutor)window.HSKTutor.ask(text);}
document.head.append(el('link',{rel:'stylesheet',href:ROOT+'tutor.css'}));
document.body.append(el('script',{src:ROOT+'tutor.js'}));
})();
