/* Study tools of the new HSK 5 teacher's book and workbook pages, like the mock review screen (review.js):
   pen (pen · marker · eraser, saved in this browser), 해설 · 분석 · 단어 for the question or part in view, 단어장 for the whole page,
   PDF (questions only / with answers, through the browser's print window), dark mode, and the site's AI tutor (tutor.js).
   Words come from the site's vocab/*.csv (column 공식 = HSK 3.0 level). Workbook pages describe their questions in #bk-data;
   on lesson pages each section is one part. ?pdf=q / ?pdf=ans opens a page as tools/textbook/pdf.js prints it: no tools, answers shown for ans. */
(()=>{
'use strict';
const ROOT=new URL('../../',document.currentScript.src).href,PAGE=location.pathname.split('/').pop().replace(/\.html$/,'')||'index';
// other books (materials/new-hsk6 …) load this file from ../new-hsk5/: their notes and answers are kept apart from the level 5 pages of the same name
const BOOK=location.pathname.split('/').slice(-2,-1)[0]||'',STORE=(BOOK&&BOOK!=='new-hsk5'?BOOK+'/':'')+PAGE;
const PDF=new URLSearchParams(location.search).get('pdf');
const DATA=(()=>{try{return JSON.parse(document.getElementById('bk-data')?.textContent||'null');}catch{return null;}})();
const main=document.querySelector('main');if(!main)return;
/* ---------- language: follows the site's 한국어 / 中文 / English (localStorage hsk-lang) ----------
   The page is written in Korean (with the Chinese study text). For en / zh every Korean text node and title / aria-label /
   placeholder is swapped for its translation from i18n/common.json, i18n/<page>.json (made with tools/textbook/i18n.js)
   and UI below (book.js's own words; {n} stands for a number). Missing translations stay Korean. */
const LANGS=['ko','en','zh'],HAN=/[\uac00-\ud7a3]/;
let lang=(()=>{const q=new URLSearchParams(location.search).get('lang');if(LANGS.includes(q))return q;try{const s=localStorage.getItem('hsk-lang');return LANGS.includes(s)?s:'ko';}catch{return 'ko';}})();
const UI={
'듣기':['Listen','听'],'이 부분에는 따로 정답이 없습니다.':['This part has no separate answers.','这一部分没有单独的答案。'],
'이 부분을 더 자세히 설명해 줘':['Explain this part in more detail','请更详细地讲解这一部分'],'예시 답안':['Sample answer','参考答案'],'정답':['Answer','答案'],
'정답 이유':['Why this is the answer','答案解析'],'교재에서 다시 보기':['See it again in the textbook','回到教材复习'],'듣기 원문':['Listening script','听力原文'],
'이 문제를 더 자세히 설명해 줘':['Explain this question in more detail','请更详细地讲解这道题'],'보기 뜯어보기':['The choices, one by one','逐项分析选项'],
'문장별로 보기':['Sentence by sentence','逐句分析'],'이 부분에는 분석할 중국어 문장이 없습니다.':['There are no Chinese sentences to analyse here.','这一部分没有可分析的中文句子。'],
'보기마다 왜 맞고 틀린지 분석해 줘':['Explain why each choice is right or wrong','请分析每个选项为什么对或错'],'이 부분의 문장 구조와 어법을 분석해 줘':['Analyse the sentence structure and grammar of this part','请分析这一部分的句子结构和语法'],
'보기 단어':['Words in the choices','选项词语'],'듣기 단어':['Words in the recording','听力词语'],'본문 단어':['Words in the text','课文词语'],
'이 급수에서 새로 볼 단어가 없습니다.':['No new words for this level here.','这里没有本级需要学习的新词。'],'쉬운 단어 숨기기':['Hide easy words','隐藏简单词语'],'쉬운 단어 {n}개도 보기':['Also show {1} easy words','也显示{1}个简单词语'],
'단어를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.':['Could not load the words. Please open this again in a moment.','未能加载词语，请稍后再打开。'],'단어를 불러오는 중입니다…':['Loading words…','正在加载词语…'],
'해설':['Notes','解析'],'분석':['Analyse','分析'],'단어':['Words','词语'],'채점':['Mark','评分'],'닫기':['Close','关闭'],
'이전 문제':['Previous question','上一题'],'다음 문제':['Next question','下一题'],'이전 부분':['Previous part','上一部分'],'다음 부분':['Next part','下一部分'],
'단어장':['Word list','生词本'],'단어를 불러오지 못했습니다.':['Could not load the words.','未能加载词语。'],'목록':['List','列表'],'카드':['Cards','卡片'],'인쇄':['Print','打印'],
'{n}급 이상 {n}개':['{2} words of level {1} and up','{1}级及以上 {2}个'],'단어가 없습니다.':['No words.','没有词语。'],'눌러서 뜻 보기':['Tap to see the meaning','点击查看词义'],
'이전':['Previous','上一个'],'다음':['Next','下一个'],'펜 도구':['Pen tools','笔工具'],'선택':['Select','选择'],'펜':['Pen','笔'],'형광펜':['Highlighter','荧光笔'],'지우개':['Eraser','橡皮'],
'빨강':['Red','红'],'파랑':['Blue','蓝'],'검정':['Black','黑'],'노랑':['Yellow','黄'],'가늘게':['Thin','细'],'보통 굵기':['Medium','中'],'굵게':['Thick','粗'],
'되돌리기':['Undo','撤销'],'다시 하기':['Redo','重做'],'이 페이지 필기 모두 지우기':['Clear all notes on this page','清除本页全部笔记'],'이 페이지에 쓴 필기를 모두 지울까요?':['Clear all your notes on this page?','要清除本页的全部笔记吗？'],
'펜 닫기':['Close pen','关闭笔'],'밝은 화면':['Light mode','浅色模式'],'어두운 화면':['Dark mode','深色模式'],
'문제':['Questions','题目'],'교재':['Textbook','教材'],'정답·듣기 원문 없이 풀기용':['To solve: no answers or scripts','练习用：不含答案和听力原文'],'정답을 접은 수업용':['For class: answers folded','上课用：答案折叠'],
'문제 + 정답':['Questions + answers','题目 + 答案'],'교재 + 정답':['Textbook + answers','教材 + 答案'],'정답·해설·듣기 원문 포함':['With answers, notes and scripts','含答案、解析和听力原文'],'정답과 예시 답안 포함':['With answers and sample answers','含答案和参考答案'],
'인쇄 창에서 대상을 "PDF로 저장"으로 고르세요.':['In the print window, choose "Save as PDF" as the destination.','在打印窗口中把目标选为"另存为PDF"。'],
'고른 답 지우고 다시 풀기':['Clear your choices and start again','清除所选答案重新做'],'다시 풀기':['Start again','重新做'],
'맞힌 문제 {n} / {n}':['Correct {1} / {2}','答对 {1} / {2}'],'푼 문제 {n}':['Answered {1}','已做 {1}'],'{n}문제':['{1} questions','{1}题'],
'이 페이지에서 고른 답을 모두 지우고 다시 풀까요? 펜으로 쓴 필기와 채점 기록은 남습니다.':['Clear all your choices on this page and start again? Pen notes and marking results are kept.','要清除本页所选的全部答案重新做吗？笔记和评分记录会保留。'],
'이 녹음 듣기':['Play this recording','播放这段录音'],'전체 듣기':['Play all','全部播放'],'멈춤':['Stop','停止'],
'쓰기·말하기 문제를 골라 채점하세요.':['Choose a writing or speaking question to mark.','请选择一道书写或口语题来评分。'],'{n}번 쓰기':['Q{1} writing','第{1}题 书写'],'{n}번 말하기':['Q{1} speaking','第{1}题 口语'],'{n}점':['{1} points','{1}分'],
'말한 내용을 중국어로 적으세요. (녹음하면서 [받아 적기]를 켜면 자동으로 적힙니다)':['Write what you said in Chinese. (Turn on [Transcribe] while recording to fill it in automatically.)','用中文写下你说的内容。（录音时打开［语音转写］会自动写入。）'],
'여기에 답을 쓰세요.':['Write your answer here.','在这里写答案。'],'{n}자':['{1} characters','{1}字'],'{n}자 / {n}자 안팎':['{1} / about {2} characters','{1}字 / 约{2}字'],
'(고치기 전 답의 점수)':['(score of the answer before you changed it)','（修改前答案的分数）'],'고친 답':['Corrected answer','修改后的答案'],'고칠 점':['To improve','需要改进'],'AI 채점':['AI marking','AI评分'],
'말한 내용을 먼저 적어 주세요.':['Please write down what you said first.','请先写下你说的内容。'],'답을 먼저 써 주세요.':['Please write your answer first.','请先写答案。'],'채점 중…':['Marking…','正在评分…'],
'AI 채점이 아직 연결되지 않았습니다. 채점 API를 연결하면 바로 쓸 수 있습니다.':['AI marking is not connected yet. It works as soon as a marking API is connected.','AI评分尚未连接。连接评分接口后即可使用。'],
'지금은 채점을 받지 못했습니다. 잠시 후 다시 해 주세요.':['Could not mark it right now. Please try again in a moment.','暂时无法评分，请稍后再试。'],
'녹음':['Record','录音'],'다시 녹음':['Record again','重新录音'],'녹음 멈추기':['Stop recording','停止录音'],'{n}초':['{1} s','{1}秒'],'{n}초 / {n}초':['{1} s / {2} s','{1}秒 / {2}秒'],
'마이크를 쓸 수 없습니다. 브라우저에서 마이크를 허용해 주세요.':['The microphone is not available. Please allow it in the browser.','无法使用麦克风，请在浏览器中允许使用。'],
'받아 적기':['Transcribe','语音转写'],'(켜면 소리가 브라우저 회사 서버로 갑니다)':["(when on, your voice is sent to the browser maker's servers)",'（打开后声音会发送到浏览器公司的服务器）'],
'녹음 듣기':['Play the recording','播放录音'],'내 말하기':['My answer (spoken)','我的口语回答'],'내 답':['My answer','我的答案'],'채점 결과 {n} / 10':['Score {1} / 10','评分 {1} / 10'],'채점하기':['Mark it','评分'],
'대화 듣기':['Play dialogue','播放对话'],'본문 듣기':['Play text','播放课文'],'대본 보이기':['Show script','显示原文'],'대본 가리기':['Hide script','遮住原文'],
'가려진 줄은 눌러서 하나씩 볼 수 있습니다.':['Click a hidden line to see it.','点击被遮住的句子可逐句查看。'],'이 줄 듣기':['Play this line','播放这一句'],'듣기 대본 가리기':['Hide listening scripts','遮住听力原文'],
'학습 도구':['Study tools','学习工具'],'{n}번':['Q{1}','第{1}题'],'{n}급':['Level {1}','{1}级'],'{n}개':['{1}','{1}个'],'답 쓰기':['Write your answer','写答案'],'빈칸':['Blank','空格'],'눌러서 비우기':['Click to empty','点击清空'],'이 페이지에서 고른 답과 채운 빈칸을 모두 지우고 다시 풀까요? 쓰기 답, 펜 필기와 채점 기록은 남습니다.':['Clear all your choices and filled blanks on this page and start again? Written answers, pen notes and marking results are kept.','要清除本页所选的答案和填好的空格重新做吗？写的答案、笔记和评分记录会保留。']
};
const DICT=new Map(),PATS=[];
const addDict=o=>{for(const [k,v] of Object.entries(o||{})){if(!Array.isArray(v))continue;const key=k.replace(/\s+/g,' ').trim();
 if(key.includes('{n}')){let i=0;PATS.push([new RegExp('^'+key.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{n\}/g,()=>(i++,'([\\d~.,]+)'))+'$'),v]);}else DICT.set(key,v);}};
addDict(UI);
const pick=v=>v&&v[lang==='en'?0:1];
function T(s){
 if(lang==='ko'||!HAN.test(s))return s;
 const lead=s.match(/^\s*/)[0],tail=s.match(/\s*$/)[0],k=s.replace(/\s+/g,' ').trim();
 const one=k=>{const v=pick(DICT.get(k));if(v)return v;for(const [re,val] of PATS){const m=k.match(re),t=m&&pick(val);if(t)return t.replace(/\{(\d)\}/g,(_,d)=>m[d]);}return null;};
 let out=one(k);
 if(out==null&&k.includes(' · ')){const parts=k.split(' · ').map(p=>HAN.test(p)?one(p):p);if(parts.every(p=>p!=null))out=parts.join(' · ');}
 return out==null?s:lead+out+tail;
}
const ATTRS=['title','aria-label','placeholder','alt'],done=new WeakMap();
const skip=n=>n.parentElement?.closest('script,style,textarea,[data-no-tr]');
function trNode(n){
 const rec=done.get(n),now=n.nodeValue;
 const o=rec&&now===rec.t?rec.o:now; // a node changed by the page since: take its new text
 if(!HAN.test(o)){if(rec&&now!==rec.t)done.delete(n);return;}
 const t=T(o);done.set(n,{o,t});if(now!==t)n.nodeValue=t;
}
function trTree(root){
 if(root.nodeType===3){if(!skip(root))trNode(root);return;}
 if(root.nodeType!==1||root.closest?.('script,style,[data-no-tr]'))return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))if(!skip(n))trNode(n);
 for(const e of [root,...root.querySelectorAll('['+ATTRS.join('],[')+']')])for(const a of ATTRS){if(!e.hasAttribute?.(a))continue;
  const key='data-ko-'+a,mk='data-tr-'+a,cur=e.getAttribute(a),o=e.hasAttribute(key)&&cur===e.getAttribute(mk)?e.getAttribute(key):cur;
  if(!HAN.test(o))continue;const t=T(o);e.setAttribute(key,o);e.setAttribute(mk,t);if(cur!==t)e.setAttribute(a,t);}
}
let koTitle=document.title;
// In Chinese, a Korean gloss of the Chinese next to it (subtitle, heading note, instruction) would only repeat it: hide those.
const CJK=/[\u4e00-\u9fff]/g;
function markDup(){
 document.querySelectorAll('.bk-dup').forEach(e=>e.classList.remove('bk-dup'));if(lang!=='zh')return;
 for(const e of document.querySelectorAll('.cover .sub,h1 small,h2 small,h3 small,p.task small,.scene small,td small,.write small')){
  const own=(e.textContent.match(CJK)||[]);if(own.length<2)continue;
  const host=e.classList.contains('sub')?e.previousElementSibling?.textContent||'':[...e.parentNode.childNodes].filter(n=>n!==e).map(n=>n.textContent).join('');
  const set=new Set(host.match(CJK)||[]),hit=own.filter(c=>set.has(c)).length;
  if(hit/own.length>=.6)e.classList.add('bk-dup');}
}
function paintLang(){
 document.documentElement.lang={ko:'ko',en:'en',zh:'zh-CN'}[lang];document.documentElement.dataset.bkLang=lang;
 trTree(document.body);document.title=T(koTitle);window.currentLang=lang;
 markDup();
 document.querySelectorAll('.bk-lang button').forEach(b=>{b.classList.toggle('on',b.dataset.lang===lang);b.setAttribute('aria-pressed',String(b.dataset.lang===lang));});
}
const dictReady=Promise.all(['common',PAGE].map(n=>fetch(new URL('i18n/'+n+'.json',location.href)).then(r=>r.ok?r.json():{}).catch(()=>({})))).then(ds=>ds.forEach(addDict));
let onLang=()=>{};
function setLang(l){if(!LANGS.includes(l)||l===lang)return;lang=l;try{localStorage.setItem('hsk-lang',l);}catch{}paintLang();onLang();}
addEventListener('storage',e=>{if(e.key==='hsk-lang'&&LANGS.includes(e.newValue)&&e.newValue!==lang){lang=e.newValue;paintLang();onLang();}});
// the same three buttons as the site, in the top bar (the contents page gets a bar of its own)
{const bar=document.querySelector('.toc')||main.insertAdjacentElement('beforebegin',Object.assign(document.createElement('nav'),{className:'toc bk-langbar'}));
 const box=document.createElement('div');box.className='bk-lang';box.dataset.noTr='';box.setAttribute('role','group');box.setAttribute('aria-label','Language');
 for(const [l,name] of [['ko','한국어'],['zh','中文'],['en','English']]){const b=document.createElement('button');b.type='button';b.dataset.lang=l;b.textContent=name;b.addEventListener('click',()=>setLang(l));box.append(b);}
 bar.append(box);}
// the English column of word tables repeats the meaning in en / zh
document.querySelectorAll('table.words').forEach(t=>{const i=[...t.querySelectorAll('thead th')].findIndex(th=>th.textContent.trim()==='English');if(i<0)return;t.querySelectorAll('tr').forEach(r=>r.children[i]?.classList.add('bk-encol'));});
if(lang!=='ko'){document.documentElement.classList.add('bk-wait');setTimeout(()=>document.documentElement.classList.remove('bk-wait'),2500);}
dictReady.then(()=>{paintLang();document.documentElement.classList.remove('bk-wait');
 new MutationObserver(ms=>{if(lang==='ko')return;for(const m of ms){if(m.type==='characterData')trTree(m.target);else m.addedNodes.forEach(trTree);if(m.type==='attributes')trTree(m.target);}}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});});

// Web fonts for the screen only: in a PDF they would be embedded as dozens of pieces, so PDFs use the computer's fonts.
if(!PDF)document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Sans+SC:wght@400;500;700&display=swap'}));
if(PDF){document.documentElement.classList.add('pdf-'+PDF);if(PDF==='ans')document.querySelectorAll('details').forEach(d=>d.open=true);return;}
if(PAGE==='index')return;

/* ---------- small helpers (the same names app.js gives tutor.js) ---------- */
const tri=(ko,en,zh)=>({ko,en,zh});
window.currentLang=lang;
window.tri=window.tri||tri;
window.L=window.L||(v=>v&&typeof v==='object'?v[currentLang]||v.ko||'':String(v??''));
window.tx=window.tx||((ko,en,zh)=>L(tri(ko,en,zh)));
function el(tag,attrs={},...kids){const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null)continue;if(k==='class')n.className=v;else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2),v);else n.setAttribute(k,String(v));}
 kids.flat(Infinity).forEach(c=>{if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(String(c)));});return n;}
window.el=window.el||el;
const read=(k,f)=>{try{const v=localStorage.getItem(k);return v==null?f:JSON.parse(v);}catch{return f;}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const NS='http://www.w3.org/2000/svg';
const GLYPH={pen:'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',bulb:'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1.5 2 1.5 3h5c0-1 .5-2 1.5-3a6 6 0 0 0-4-10',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5',book:'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1m0-14c3-2 6-2 9-1v14c-3-1-6-1-9 1V6',close:'M6 6l12 12M18 6L6 18',undo:'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6',redo:'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6',trash:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',hand:'M5 3l14 8-6 2-3 6z',mark:'M4 20h7M6 15l9-11 5 4-9 10-5 1z',erase:'M8 20h12M4 14L14 4l6 6-9 10H8z',chat:'M4 5h16v11H9l-5 4z',file:'M14 2H6a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7zM14 2v5h5M9 13h6M9 17h6',down:'M6 9l6 6 6-6',moon:'M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',sound:'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',print:'M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',cards:'M4 7h12v13H4zM8 4h12v13',check:'M5 12l5 5 9-10',mic:'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3',play:'M7 5l12 7-12 7z',stop:'M7 7h10v10H7z',again:'M4 4v6h6M4.5 10a8 8 0 1 1-.5 4'};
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
function needWords(){return words||=Promise.all(['1','2','3','4','5','6','7-9'].map(l=>fetch(ROOT+'vocab/hsk'+l+'.csv').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.text();}).then(t=>csvRows(t).map(r=>({zh:r['단어'],py:r['병음'],ko:r['한국어 뜻']||r['영어 뜻'],en:r['영어 뜻']||r['한국어 뜻'],off:(r['공식']||'').trim(),file:l}))))).then(all=>{
  const map=new Map();for(const w of all.flat()){const lv=w.off||w.file;for(const part of w.zh.split('/'))for(const f of new Set([part.replace(/\(.*?\)/g,''),part.replace(/[()]/g,'')])){const k=f.replace(/[^\u4e00-\u9fff]/g,'');if(!k)continue;const l=map.get(k)||[];l.push({...w,lv});map.set(k,l);}}
  return map;});}
let dict=null;
function split(text){const out=[];for(const run of String(text).match(/[\u4e00-\u9fff]+/g)||[]){for(let i=0;i<run.length;){let n=0;for(let len=Math.min(8,run.length-i);len>1&&!n;len--)if(dict.has(run.substr(i,len)))n=len;if(!n&&dict.has(run[i]))n=1;if(n)out.push(run.substr(i,n));i+=n||1;}}return [...new Set(out)];}
const entry=w=>dict.get(w)[0],lvOf=w=>Math.min(...dict.get(w).map(x=>rank(x.lv))),levelTag=l=>l===7?'7~9급':l+'급';
const pyOf=w=>[...new Set(dict.get(w).map(x=>x.py))].join(' / '),meanOf=w=>[...new Set(dict.get(w).map(x=>lang==='ko'?x.ko:x.en))].join('; ');
const LEVEL=DATA?.level||+document.documentElement.dataset.level||5,EASY=LEVEL-1; // words from one level below the book's level count as words to study
const chips=list=>list.length?el('ul',{class:'bk-chips'},list.map(w=>el('li',{},el('b',{lang:'zh-CN'},w),el('span',{class:'py'},pyOf(w)),meanOf(w)))):null;
const wordTable=list=>el('table',{class:'bk-words'},el('tbody',{},list.map(w=>el('tr',{},el('td',{lang:'zh-CN',class:'zh'},sayBtn(w),w),el('td',{class:'py'},pyOf(w)),el('td',{},meanOf(w)),el('td',{class:'lv'},levelTag(lvOf(w)))))));

/* ---------- parts: workbook questions, or sections of a lesson ---------- */
const sections=[...main.querySelectorAll(':scope>section')];
const items=DATA?.items||sections.map((s,i)=>({n:String(i+1),sec:s,part:s.querySelector('h2')?.textContent.trim()||''}));
const nodeOf=it=>it.sec||main.querySelector(`[data-n="${it.n}"]`);
const nameOf=it=>DATA?`${it.n}번`:it.part.replace(/\s+/g,' ');
let cur=0;
function inView(){const y=innerHeight*.35;let best=0;items.forEach((it,i)=>{const r=nodeOf(it)?.getBoundingClientRect();if(r&&r.top<=y)best=i;});return best;}
function mark(i){cur=i;}
main.addEventListener('click',e=>{if(pen.tool!=='none')return;const n=e.target.closest(DATA?'[data-n]':'main>section');if(!n)return;const i=DATA?items.findIndex(it=>it.n===n.dataset.n):sections.indexOf(n);if(i>=0)mark(i);});
const sectionText=s=>[...s.querySelectorAll('.dialog p,.prose p,.prose h4,ol:not(.key)>li,.ex li,.retell,p.task,.chips')].filter(n=>!n.closest('details,.teacher')).map(n=>plain(n.textContent)).filter(t=>/[\u4e00-\u9fff]{2}/.test(t));
const linesOf=it=>DATA?[...(it.title?[it.title]:[]),...(it.text||[]).map(t=>t.replace(/\{(\d)\}/g,'（　）')),...(it.first?[it.first]:[]),...(it.order?it.opts:[]),...(it.said||[]).map(x=>x[1]),...(it.q?[it.q]:[]),...(it.sample?[it.sample]:[])]:sectionText(it.sec);
const cuts=/[^。！？；\n]+[。！？；]?[”"」]?/g;
const LET='ABCDEFGH';

/* ---------- panels ---------- */
const block=(head,...body)=>el('section',{class:'bk-block'},el('h3',{},head),...body);
const askTutor=text=>el('div',{class:'bk-ask'},btn(text,'chat',()=>{closeModal();openTutor(T(text));}));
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
/* ---------- lesson pages: tasks that can be marked like the workbook's (看图造句, 写作, 口语练习) ---------- */
const TASKS=DATA?[]:lessonTasks();
function lessonTasks(){
 const out=[],hid=n=>n.closest('details,.teacher'),cn=n=>{const c=n.cloneNode(true);c.querySelectorAll('small').forEach(x=>x.remove());c.querySelectorAll('br').forEach(x=>x.replaceWith('\n'));return c.textContent.replace(/[ \t]+/g,' ').trim();};
 const sampleOf=d=>{if(!d)return '';const c=d.cloneNode(true);c.querySelector('summary')?.remove();return cn(c);};
 const ansAfterNode=n=>{let x=n.nextElementSibling;while(x&&!x.matches('details.ans,p.task,ol,h3,h2,div'))x=x.nextElementSibling;return x?.matches('details.ans')?x:null;};
 main.querySelectorAll('ol.make').forEach(ol=>{if(hid(ol))return;const key=ansAfterNode(ol),samples=key?[...key.querySelectorAll('li')].map(li=>cn(li)):[];
  [...ol.children].forEach((li,j)=>{const img=li.querySelector('img'),word=li.querySelector('figcaption')?.textContent.trim()||'';
   out.push({n:'m'+(out.filter(x=>x.make).length+1),open:true,make:true,kind:'writing',task:'看图造句',label:`看图造句 ${j+1}`,word,q:`看图，用“${word}”造句。`,pic:img?{src:img.getAttribute('src'),alt:img.getAttribute('alt')||''}:null,sample:samples[j]||'',node:li});});});
 main.querySelectorAll('.write').forEach((w,j)=>{if(hid(w))return;const p=w.querySelector('p'),t=p?.textContent||'',m=t.match(/不少于(\d+)字|(\d+)字左右|(\d+)字以上/)||[];
  const n='w'+(j+1);w.dataset.n=n;
  out.push({n,open:true,kind:'writing',task:'写作',label:`写作 ${(t.match(/^\s*(\(\d\))/)||[])[1]||j+1}`,q:p?cn(p):'',min:+(m[1]||m[2]||m[3])||0,pics:[...w.querySelectorAll('.shots img')].map(i=>i.getAttribute('src')),sample:sampleOf(w.querySelector('details.ans')),node:w});});
 for(const h of main.querySelectorAll('h3'))if(!hid(h)&&/口语练习/.test(h.textContent)){const ol=h.nextElementSibling;if(!ol?.matches('ol'))continue;
  [...ol.children].forEach((li,j)=>{const t=li.textContent,mm=(re,x)=>{const m=t.match(re);return m?Math.round(parseFloat(m[1])*x):0;};
   out.push({n:'s'+(j+1),open:true,kind:'speaking',task:'口语练习',label:`口语练习 ${j+1}`,q:plain(t),secs:mm(/回答时间([\d.]+)分钟/,60)||mm(/回答时间(\d+)秒/,1),prep:mm(/准备时间([\d.]+)分钟/,60),sample:'',node:li});});}
 return out;
}
const TABS={exp:['해설','bulb',explain],ana:['분석','search',analyse],voc:['단어','book',vocabulary],...(DATA||TASKS.length?{grd:['채점','check',gradePanel]}:{})};
let tab=null,modalNode=null;
function closeModal(){if(typeof stopAll==='function')stopAll();modalNode?.close();modalNode?.remove();modalNode=null;tab=null;speechSynthesis?.cancel();document.querySelectorAll('.bk-tools [data-tool]:not([data-tool=pen])').forEach(b=>b.setAttribute('aria-pressed','false'));}
function modal(head,body,nav){
 closeModal();const d=el('dialog',{class:'bk-modal'},el('header',{},el('h2',{},head),el('div',{},nav,btn('','close',closeModal,'bk-btn icon',{'aria-label':'닫기',title:'닫기'}))),el('div',{class:'bk-body'},body));
 d.addEventListener('close',()=>{if(modalNode===d)closeModal();});d.addEventListener('click',e=>{if(e.target===d)closeModal();});
 document.body.append(d);d.showModal();modalNode=d;return d;
}
let gradeTask=null; // the lesson task whose 채점 panel is open
// A lesson task's 채점 panel, with arrows to the page's other tasks (the workbook's own questions go through show()).
function openGrade(x){
 if(DATA){show('grd',items.indexOf(x));return;}
 const i=TASKS.indexOf(x),step=(dx,g,l)=>btn('',g,()=>{const y=TASKS[i+dx];if(y){openGrade(y);y.node?.scrollIntoView({block:'center',behavior:'smooth'});}},'bk-btn icon',{'aria-label':l,title:l,disabled:TASKS[i+dx]?null:''});
 modal(`채점 · ${x.label}`,gradePanel(x),[step(-1,'left','이전 문제'),step(1,'right','다음 문제')]);tab='grd';gradeTask=x;
 document.querySelector('.bk-tools [data-tool=grd]')?.setAttribute('aria-pressed','true');
}
function show(key,i=cur){
 gradeTask=null;const keep=tab===key&&i===cur?modalNode?.querySelector('.bk-body')?.scrollTop:0;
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
const COLORS=['#d32f2f','#1d6fd1','#1f2d27','#f2b705'],WIDTHS=[2,4,8],INK='hsk-book-ink:'+STORE;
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
  el('div',{},act('되돌리기','undo',()=>step(undo,redo),!undo.length),act('다시 하기','redo',()=>step(redo,undo),!redo.length),act('이 페이지 필기 모두 지우기','trash',()=>{if(ink.s.length&&confirm(T('이 페이지에 쓴 필기를 모두 지울까요?')))change([]);},!ink.s.length),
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
 toc.insertBefore(menu,printBtn);if(DATA||main.querySelector('ol.blank,ol.order'))toc.insertBefore(el('button',{type:'button',class:'bk-redo',title:'고른 답 지우고 다시 풀기',onclick:()=>clearPicks()},draw('again'),'다시 풀기'),printBtn);toc.append(darkBtn);
 // highlight the part of the page in view
 const links=[...toc.querySelectorAll('a[href^="#"]')],targets=links.map(a=>document.getElementById(a.getAttribute('href').slice(1)));
 const spy=()=>{let on=-1;targets.forEach((t,i)=>{if(t&&t.getBoundingClientRect().top<innerHeight*.3)on=i;});links.forEach((a,i)=>a.classList.toggle('on',i===on));};
 addEventListener('scroll',spy,{passive:true});spy();
}
setDark(!!read(DARK,false));

/* ---------- answering: click a choice, marked at once (kept in this browser) ---------- */
const PICK='hsk-book-pick:'+STORE;let picks=read(PICK,{});
function paintPicks(){
 if(!DATA)return;
 for(const it of items){if(!it.opts?.length||it.order||it.open)continue;const li=nodeOf(it);if(!li)continue;const p=picks[it.n];
  li.querySelectorAll('.opts>li').forEach((o,j)=>{const l=LET[j];o.classList.toggle('ok',!!p&&l===it.a);o.classList.toggle('bad',!!p&&l===p&&p!==it.a);o.classList.toggle('mine',l===p);});
  li.classList.toggle('done',!!p);}
 for(const s of sections){const list=items.filter(it=>it.opts?.length&&!it.order&&!it.open&&s.contains(nodeOf(it)));if(!list.length)continue;
  const ok=list.filter(it=>picks[it.n]===it.a).length,done=list.filter(it=>picks[it.n]).length,h=s.querySelector('h2');
  let b=h.querySelector('.bk-tally');if(!b){b=el('span',{class:'bk-tally'});h.append(b);}b.textContent=done?`맞힌 문제 ${ok} / ${list.length} · 푼 문제 ${done}`:`${list.length}문제`;}
}
if(DATA){
 main.addEventListener('click',e=>{if(pen.tool!=='none')return;const o=e.target.closest('.opts>li');if(!o)return;const li=o.closest('[data-n]'),it=items.find(x=>x.n===li?.dataset.n);if(!it||it.order||it.open)return;
  const l=LET[[...o.parentNode.children].indexOf(o)];if(picks[it.n]===l)delete picks[it.n];else picks[it.n]=l;write(PICK,picks);paintPicks();paintFills();});
 paintPicks();
}
function clearPicks(){if(!Object.keys(picks).length&&!Object.keys(fills).length)return;if(!confirm(T('이 페이지에서 고른 답과 채운 빈칸을 모두 지우고 다시 풀까요? 쓰기 답, 펜 필기와 채점 기록은 남습니다.')))return;picks={};write(PICK,picks);fills={};saveFills();main.querySelectorAll('.bk-gapin').forEach(i=>{i.value='';i.dispatchEvent(new Event('input'));});paintPicks();paintFills();}

/* ---------- listening: one recording, or a whole part as in the exam ----------
   Voices: the browser's Chinese voices for now. To use a voice server, set TTS_URL: it is called as
   TTS_URL?who=a|f|m&text=… and must answer with audio (the site's api/tts.js works this way once it allows these pages' lines). */
const TTS_URL='';
const voiceFor=(()=>{let cache=null;return who=>{const all=(speechSynthesis?.getVoices()||[]).filter(v=>/^zh[-_](CN|Hans)/i.test(v.lang)||/^zh$/i.test(v.lang));if(!all.length)return {};
 if(!cache){const fem=all.find(v=>/xiaoxiao|xiaoyi|xiaohan|huihui|yaoyao|ting|female|女/i.test(v.name)),mal=all.find(v=>/yunxi|yunjian|yunyang|kangkang|male|男/i.test(v.name)&&!/female/i.test(v.name));
  cache={f:{v:fem||all[0],pitch:fem?1:1.15},m:{v:mal||all[1]||all[0],pitch:mal||all[1]?1:.75},a:{v:all.find(v=>v!==(fem||all[0])&&v!==(mal||all[1]))||fem||all[0],pitch:1}};}
 return cache[who]||cache.a;};})();
let playing=null;
function stopAll(){if(playing){playing.stop=true;playing.audio?.pause();playing.btn?.classList.remove('on');playing.btn&&(playing.btn.innerHTML=playing.label);}playing=null;speechSynthesis?.cancel();}
const sayOne=(who,text,run)=>new Promise(done=>{
 if(run.stop)return done();
 const browser=()=>{const s=window.speechSynthesis;if(!s)return done();const u=new SpeechSynthesisUtterance(plain(text)),c=voiceFor(who);u.lang='zh-CN';u.rate=.9;if(c.v)u.voice=c.v;if(c.pitch)u.pitch=c.pitch;u.onend=u.onerror=()=>done();s.speak(u);};
 if(!TTS_URL)return browser();
 const a=new Audio(`${TTS_URL}?who=${who}&text=${encodeURIComponent(plain(text))}`);run.audio=a;a.onended=()=>done();a.onerror=()=>{if(run.stop)done();else browser();};a.play().catch(()=>browser());
});
const pause=(ms,run)=>new Promise(r=>setTimeout(r,run.stop?0:ms));
async function playLines(lines,btn){
 const again=playing?.btn===btn;stopAll();if(again)return; // second click stops
 if(window.speechSynthesis&&!speechSynthesis.getVoices().length)await new Promise(r=>{speechSynthesis.addEventListener('voiceschanged',r,{once:true});setTimeout(r,1000);}); // Chrome lists its voices late
 const run={btn,label:btn.innerHTML};playing=run;btn.classList.add('on');btn.replaceChildren(draw('stop'),'멈춤');
 for(const [who,text,gap] of lines){if(run.stop)break;await sayOne(who,text,run);await pause(gap??500,run);}
 if(playing===run)stopAll();
}
// one recording: what was said, then its questions (the exam reads "问：")
const groupOf=it=>items.filter(x=>x.said&&JSON.stringify(x.said)===JSON.stringify(it.said)&&!x.open);
const recording=(it,withNo)=>{const g=it.open?[]:groupOf(it),from=g[0]?.n,to=g.at(-1)?.n;
 return [...(withNo&&g.length?[['a',g.length>1?`第${from}到${to}题`:`第${from}题`,600]]:[]),...it.said.map(([w,x])=>[w,x,350]),...g.map(x=>['a','问：'+x.q,withNo?2500:800])];};
if(DATA){
 main.querySelectorAll('.bk-play').forEach(b=>{const it=items.find(x=>x.n===b.dataset.play);if(!it?.said)return b.remove();b.replaceChildren(draw('play'),it.open?'듣기':'');b.title=b.ariaLabel=it.open?'듣기':'이 녹음 듣기';
  b.addEventListener('click',e=>{e.stopPropagation();playLines(recording(it,false),b);});});
 // whole part, as in the exam
 const listen=document.getElementById('listen');
 listen?.querySelectorAll('h3').forEach((h,k)=>{const name=['第一部分','第二部分','第三部分'][k],list=items.filter(x=>x.part==='听力 '+name&&x.said);
  const recs=[];for(const it of list)if(!recs.some(r=>r.said===JSON.stringify(it.said)))recs.push({said:JSON.stringify(it.said),it});
  if(!recs.length)return;const b=el('button',{type:'button',class:'bk-play all'},draw('play'),'전체 듣기');
  b.addEventListener('click',()=>playLines(recs.flatMap(r=>recording(r.it,true)),b));h.append(b);});
}

/* ---------- 채점: writing and speaking, marked by AI like the mock tests (mock.js MARKER) ----------
   GRADE_URL empty = through the AI tutor's servers (tutor.js). Set it to an OpenAI-style chat completions URL
   (POST {model,messages,max_tokens}) to mark through another server. */
const GRADE_URL='',GRADE_MODEL='claude-opus-5-6';
const GRADES='hsk-book-grade:'+STORE;let graded=read(GRADES,{});
const MARKER=`You are an experienced HSK examiner. Mark one answer from a practice workbook and give short, useful feedback to the learner.
Score this item from 0 to 10: 10 = does the task fully, natural and correct for the level; 8–9 = does the task with small slips; 5–7 = does most of the task, or has several errors; 2–4 = only partly on task, or hard to follow; 0–1 = blank, off topic or not Chinese.
Do not take points off for content that differs from the sample answer but does the task. For essays check length, that every required point is covered, organisation, grammar, vocabulary and characters. Spoken answers come from speech recognition or the learner's own typing: ignore punctuation and likely homophone slips of the recogniser, judge content, length for the time given, grammar and vocabulary, and do not judge pronunciation.
Reply with JSON only, no other text: {"score": integer 0-10, "summary": "one or two sentences", "corrected": "the learner's answer in Chinese with the mistakes fixed, keeping their content; empty if nothing needs fixing", "tips": ["up to 3 short, specific points"]}. Write summary and tips in {LANG}.`;
const size=s=>(String(s).match(/[\u4e00-\u9fff]/g)||[]).length;
function brief(it){const o=[`HSK level ${LEVEL} practice ${DATA?'workbook':'textbook'} (${document.title}), ${it.kind} task${it.task?': '+it.task:''}.`,'Task: '+it.q];
 if(it.pic)o.push(`One picture was shown. You cannot see it; it shows: ${it.pic.alt}. Mark one sentence that uses the word “${it.word}” correctly and fits the picture.`);
 if(it.pics?.length)o.push(`${it.pics.length} picture(s) were shown. You cannot see them; the sample answer shows what they contain.`);
 if(it.said)o.push('Recording the learner heard: '+it.said.map(x=>x[1]).join(' / '));
 if(it.shots)o.push(`${it.shots.length} picture(s) were shown. You cannot see them; the sample answer shows what they contain.`);
 if(it.min)o.push(`Required length: about ${it.min} characters.`);if(it.secs)o.push(`Time to speak: ${it.secs} seconds.`);
 o.push(it.sample?'Sample answer (one good answer, not the only one):\n'+it.sample:'There is no sample answer: judge the answer on the task alone.');return o.join('\n');}
// The marker's reply as JSON. Models sometimes put raw line breaks inside a string (a corrected essay): escape them and try again.
function looseJSON(t){try{return JSON.parse(t);}catch(e){let o='',q=false,esc=false;for(const c of t){if(q){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')q=false;else if(c==='\n'){o+='\\n';continue;}else if(c==='\r')continue;else if(c==='\t'){o+='\\t';continue;}}else if(c==='"')q=true;o+=c;}return JSON.parse(o);}}
function readMark(text){const s=String(text||''),a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<a)return null;
 try{const j=looseJSON(s.slice(a,b+1)),n=Math.round(Number(j.score));if(!Number.isFinite(n))return null;
  return {score:Math.max(0,Math.min(10,n)),summary:String(j.summary||'').trim(),corrected:String(j.corrected||'').trim(),tips:(Array.isArray(j.tips)?j.tips:[]).map(String).filter(Boolean).slice(0,3),...window.HSKRubric?.more(j)};}catch{return null;}}
async function askMarker(messages){
 if(!GRADE_URL){if(!window.HSKTutor)throw new Error('no tutor');return window.HSKTutor.complete(messages,{max_tokens:3000});}
 const r=await fetch(GRADE_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:GRADE_MODEL,messages,max_tokens:3000})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error?.message||j.error||'HTTP '+r.status);return j.choices?.[0]?.message?.content??j.content?.[0]?.text??'';}
const gradable=()=>DATA?items.filter(it=>it.open):TASKS;
// rubric (../../rubric.js): new HSK level criteria, scored per dimension
const rk=it=>it.kind==='speaking'?'speak':'write';
const rubricFor=it=>window.HSKRubric?'\n\n'+window.HSKRubric.prompt(LEVEL,rk(it))+'\nAlso add to the JSON: "scores": {'+window.HSKRubric.dims(rk(it)).map(x=>`"${x.key}": 0-${x.max}`).join(', ')+'}.':'';
function addDims(m,text,it){if(!m||!window.HSKRubric)return m;try{const s=String(text),j=looseJSON(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1)),d=window.HSKRubric.read(j,rk(it));if(d){m.dims=d;m.score=window.HSKRubric.sum(d);}}catch{}return m;}
let recorder=null,recorded={},listening=null;
function gradePanel(it){
 if(!it.open){const list=gradable();return [el('p',{class:'bk-empty'},'쓰기·말하기 문제를 골라 채점하세요.'),el('div',{class:'bk-seg'},list.map(x=>btn(`${DATA?`${x.n}번 ${x.kind==='writing'?'쓰기':'말하기'}`:x.label}${graded[x.n]?.mark?` · ${graded[x.n].mark.score}점`:''}`,null,()=>openGrade(x))))];}
 const g=graded[it.n]||(graded[it.n]={text:''}),save=()=>write(GRADES,graded),speak=it.kind==='speaking',inline=it.make?it.node?.querySelector('.bk-gapin'):null;
 if(inline?.value.trim())g.text=inline.value; // 看图造句: the sentence typed on the page
 const box=el('textarea',{class:'bk-answer',lang:'zh-CN',rows:speak?5:8,placeholder:speak?'말한 내용을 중국어로 적으세요. (녹음하면서 [받아 적기]를 켜면 자동으로 적힙니다)':'여기에 답을 쓰세요.'});box.value=g.text||'';
 const count=el('small',{class:'bk-count'});const recount=()=>{count.textContent=`${size(box.value)}자${it.min?` / ${it.min}자 안팎`:''}`;};recount();
 box.addEventListener('input',()=>{g.text=box.value;save();recount();const pg=inline||main.querySelector(`.bk-write[data-n="${it.n}"]`);if(pg){pg.value=box.value;pg.dispatchEvent(new Event('input'));}});
 const out=el('div',{class:'bk-mark'}),paintMark=()=>{const m=g.mark;out.replaceChildren(...(m?[el('p',{class:'bk-score'},el('b',{},m.score),' / 10',m.for!==g.text?el('small',{},' (고치기 전 답의 점수)'):null),window.HSKRubric?.scores(m,rk(it)),m.summary?el('p',{},m.summary):null,window.HSKRubric?window.HSKRubric.feedback(m,rk(it)):[m.corrected?block('고친 답',el('p',{class:'zh pre',lang:'zh-CN'},m.corrected)):null,m.tips.length?block('고칠 점',el('ul',{},m.tips.map(x=>el('li',{},x)))):null]]:[]).flat().filter(x=>x!=null));};
 const go=btn('AI 채점','check',async()=>{
  if(!size(box.value)){out.replaceChildren(el('p',{class:'bk-err'},speak?'말한 내용을 먼저 적어 주세요.':'답을 먼저 써 주세요.'));return;}
  go.disabled=true;go.lastChild.textContent='채점 중…';
  try{const raw=await askMarker([{role:'system',content:MARKER.replace('{LANG}',{ko:'Korean',en:'English',zh:'Simplified Chinese'}[lang])+rubricFor(it)+(window.HSKRubric?.extra({ko:'Korean',en:'English',zh:'Simplified Chinese'}[lang])||'')},{role:'user',content:brief(it)+'\n\nLearner\'s answer:\n'+box.value}]),m=addDims(readMark(raw),raw,it);if(!m)throw new Error('unreadable');g.mark={...m,for:box.value};save();paintMark();paintGradeBtns();}
  catch(e){console.warn('[book marking]',e);const off=/key|configured|no tutor|HTTP 5|HTTP 4/i.test(String(e.message))||window.HSKTutor?.notConfigured?.(e);
   out.replaceChildren(el('p',{class:'bk-err'},off?'AI 채점이 아직 연결되지 않았습니다. 채점 API를 연결하면 바로 쓸 수 있습니다.':'지금은 채점을 받지 못했습니다. 잠시 후 다시 해 주세요.'));}
  finally{go.disabled=false;go.lastChild.textContent='AI 채점';}},'bk-btn primary');
 // speaking: record yourself, listen back, and (optionally) let the browser write down what you say
 let rec=null;
 if(speak){const audio=el('audio',{controls:'',class:'bk-audio'});if(recorded[it.n])audio.src=recorded[it.n];else audio.hidden=true;
  const timer=el('small',{class:'bk-count'});let tick=null;
  const mic=btn('녹음','mic',async()=>{
   if(recorder){recorder.stop();return;}
   try{const stream=await navigator.mediaDevices.getUserMedia({audio:true}),chunks=[];recorder=new MediaRecorder(stream);
    recorder.ondataavailable=e=>chunks.push(e.data);
    recorder.onstop=()=>{stream.getTracks().forEach(x=>x.stop());recorder=null;clearInterval(tick);listening?.stop();listening=null;recorded[it.n]=URL.createObjectURL(new Blob(chunks,{type:chunks[0]?.type||'audio/webm'}));audio.src=recorded[it.n];audio.hidden=false;mic.classList.remove('on');mic.lastChild.textContent='다시 녹음';timer.textContent='';};
    recorder.start();mic.classList.add('on');mic.lastChild.textContent='녹음 멈추기';const t0=Date.now();tick=setInterval(()=>{const s=Math.round((Date.now()-t0)/1000);timer.textContent=`${s}초${it.secs?` / ${it.secs}초`:''}`;if(it.secs&&s>=it.secs)recorder?.stop();},500);
    if(stt.checked)startStt(box,()=>{g.text=box.value;save();recount();});}
   catch(e){out.replaceChildren(el('p',{class:'bk-err'},'마이크를 쓸 수 없습니다. 브라우저에서 마이크를 허용해 주세요.'));}
  });
  const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
  const stt=el('input',{type:'checkbox'});stt.checked=!!read('hsk-mock-stt',false);stt.addEventListener('change',()=>write('hsk-mock-stt',stt.checked));
  rec=[el('div',{class:'bk-seg'},mic,timer,Rec?el('label',{class:'bk-stt'},stt,' 받아 적기',el('small',{},' (켜면 소리가 브라우저 회사 서버로 갑니다)')):null),audio];}
 paintMark();
 return [block('문제',el('p',{class:'zh',lang:'zh-CN'},it.q),it.said?el('div',{class:'bk-seg'},btn('녹음 듣기','play',e=>playLines(recording(it,false),e.currentTarget))):null,it.shots?el('div',{class:'shots'},it.shots.map(s=>el('img',{src:ROOT+'mock/img/'+s+'.jpg',alt:''}))):null,
  it.pics?.length?el('div',{class:'shots'},it.pics.map(src=>el('img',{src,alt:''}))):null,it.pic?el('figure',{class:'bk-pic'},el('img',{src:it.pic.src,alt:it.pic.alt}),el('figcaption',{lang:'zh-CN'},it.word)):null),
  block(speak?'내 말하기':'내 답',rec,box,el('div',{class:'bk-seg'},count,go)),out,window.HSKRubric?.view(LEVEL,rk(it)),
  it.sample?el('details',{class:'ans'},el('summary',{},'예시 답안'),el('p',{class:'zh pre',lang:'zh-CN'},it.sample)):null];
}
function startStt(box,changed){const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Rec)return;const r=new Rec();r.lang='zh-CN';r.continuous=true;r.interimResults=false;const start=box.value;let said='';
 r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)said+=e.results[i][0].transcript;box.value=(start?start+'\n':'')+said;changed();};r.onerror=()=>{};r.start();listening=r;}
function paintGradeBtns(){main.querySelectorAll('.bk-grade').forEach(b=>{const m=graded[b.dataset.grade]?.mark;b.replaceChildren(draw('check'),m?`채점 결과 ${m.score} / 10`:'채점하기');});}
if(DATA){main.querySelectorAll('.bk-grade').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();show('grd',items.findIndex(x=>x.n===b.dataset.grade));}));paintGradeBtns();}

/* ---------- lesson pages: listen to each 课文 (and any 听… task's text), and hide the script ----------
   Speakers are read in a woman's or a man's voice. Names not listed here get the other voice from the speaker before them.
   Scripts of listening texts start hidden (blurred): click a line to see it, or use the button / the top-bar switch. */
const VOICE_OF={f:'妈妈 奶奶 姥姥 林女士 王女士 林夏 方晴 小雨 小雅 宋佳 唐悦 马琳 甜甜 小梅 何雪 周婷 赵琳 苏晴 佳佳 乐乐 陈晨 方圆',m:'爸爸 爷爷 姥爷 陈爷爷 陈阳 赵磊 方明 张凯 大伟 赵林 高飞 韩冬 周明 罗川 高远 赵明 孙杰 大军 周阳 小刘 王老师 陈经理 何老师 医生 江帆 许文 王乐'};
// 6급 교재(new-hsk6) 인물. 같은 이름이 책마다 다르면(6급 10과의 医生은 여자) 그 책 것이 먼저.
const VOICE_BOOK={'new-hsk6':{f:'龚雨 黎欣 钟琪 白洁 齐月 戴蕾 邓然 梁萌 贺彤 陶然 任晓雯 章依依 邵老师 彭雯 丁可 汪蕾 卢佳 崔琪 金晓 石蕾 简珊 医生',m:'葛明 沈涛 冯宇 欧阳志 严松 程浩 曹宇 魏峰 蒋浩 范一鸣 袁野 谭亮 秦朗 外公 薛师傅 潘宇 潘爷爷 姚远 姚爷爷 田浩 邵峰 孔一凡 俞强'}};
const genderOf=(()=>{const map={};for(const v of [VOICE_OF,VOICE_BOOK[BOOK]||{}])for(const [g,s] of Object.entries(v))for(const n of s.split(' '))map[n]=g;return n=>map[n];})();
const HIDE='hsk-book-hide';
function textLines(box){
 if(box.classList.contains('dialog')){const seen={};let last='m';
  return [...box.querySelectorAll('p')].map(p=>{const who=p.querySelector('.who')?.textContent.trim()||'',text=plain([...p.childNodes].filter(n=>!n.classList?.contains('who')&&!n.classList?.contains('bk-line')).map(n=>n.textContent).join(''));
   if(!(who in seen)){seen[who]=genderOf(who)||(last==='f'?'m':'f');}last=seen[who];return [seen[who],text,350,p];});}
 return [...box.querySelectorAll('p,h4')].map(p=>['a',plain(p.textContent),500,p]);
}
if(!DATA){
 const boxes=[];
 for(const s of sections){
  const listenTask=[...s.querySelectorAll('p.task')].find(p=>/^\s*\d*\s*听/.test(p.textContent.replace(/^\s*\d+/,'')));
  const isText=s.classList.contains('text');
  // the recording: the 课文 itself, or in other parts the dialogue/passage that follows a 听… task
  const list=isText?[...s.querySelectorAll(':scope>.dialog,:scope>.prose')]:listenTask?[...s.querySelectorAll('.dialog,.prose')].filter(b=>listenTask.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING).slice(0,1):[];
  for(const box of list){
   const hideable=!!listenTask;boxes.push({box,hideable});
   const lines=textLines(box);
   const play=el('button',{type:'button',class:'bk-play'},draw('play'),box.classList.contains('dialog')?'대화 듣기':'본문 듣기');
   play.addEventListener('click',e=>{e.stopPropagation();playLines(lines.map(([w,t,g])=>[w,t,g]),play);});
   const hide=hideable?el('button',{type:'button',class:'bk-play bk-hidebtn'}):null;
   const paintHide=()=>{if(!hide)return;const on=box.classList.contains('bk-hide');hide.replaceChildren(on?'대본 보이기':'대본 가리기');};
   hide?.addEventListener('click',e=>{e.stopPropagation();box.classList.toggle('bk-hide');box.querySelectorAll('.shown').forEach(p=>p.classList.remove('shown'));paintHide();});
   box.before(el('div',{class:'bk-textbar'},play,hide,hideable?el('small',{},'가려진 줄은 눌러서 하나씩 볼 수 있습니다.'):null));
   if(hideable&&read(HIDE,true))box.classList.add('bk-hide');paintHide();box._paintHide=paintHide;
   // one line at a time
   for(const [w,t,,p] of lines){const b=el('button',{type:'button',class:'bk-line',title:'이 줄 듣기','aria-label':'이 줄 듣기'},draw('sound'));b.addEventListener('click',e=>{e.stopPropagation();playLines([[w,t,0]],b);});p.append(b);
    p.addEventListener('click',()=>{if(box.classList.contains('bk-hide')&&pen.tool==='none')p.classList.toggle('shown');});}
   // the 听… task gets the same button, so the class can listen before looking down
   if(listenTask&&!listenTask.querySelector('.bk-play')){const b2=el('button',{type:'button',class:'bk-play'},draw('play'),'듣기');b2.addEventListener('click',e=>{e.stopPropagation();playLines(lines.map(([w,t,g])=>[w,t,g]),b2);});listenTask.append(' ',b2);}
  }
 }
 // top-bar switch: hide every listening script on this page (remembered)
 const toc2=document.querySelector('.toc');
 if(toc2&&boxes.some(b=>b.hideable)){const sw=el('input',{type:'checkbox'});sw.checked=!!read(HIDE,true);
  sw.addEventListener('change',()=>{write(HIDE,sw.checked);for(const {box,hideable} of boxes)if(hideable){box.classList.toggle('bk-hide',sw.checked);box.querySelectorAll('.shown').forEach(p=>p.classList.remove('shown'));box._paintHide?.();}});
  const lab=el('label',{class:'toggle bk-hidesw'},sw,' 듣기 대본 가리기');toc2.insertBefore(lab,toc2.querySelector('.toggle'));}
}
// lesson plan on the chalkboard: name each period once, with a line where a new one starts
for(const tb of document.querySelectorAll('#plan table.steps tbody')){let prev=null;for(const tr of tb.rows){const p=tr.cells[0]?.textContent.trim();if(p===prev)tr.classList.add('bk-same');else if(prev!==null)tr.classList.add('bk-newp');prev=p;}}
/* Textbook layout (body.v2, the 新HSK教程 page plan): speech bubbles with a drawn face for each speaker, a listen button
   for every new word, frames for photos that are not there yet, and the panda beside 小语讲堂. The rest is in book.css. */
if(!DATA&&document.body.classList.contains('v2')){
 // the people of the book: a fixed look for each (hair, top, glasses); others get one from their name
 const CAST={乐乐:{g:'f',kid:1,hair:'#2a1d16',top:'#f2a640',style:'bun'},妈妈:{g:'f',hair:'#3b2a21',top:'#3d8f6b',style:'long'},林女士:{g:'f',hair:'#3b2a21',top:'#3d8f6b',style:'long'},
  爸爸:{g:'m',hair:'#1f1c1a',top:'#3f6fb5',glass:1,style:'side'},王老师:{g:'m',hair:'#4a4440',top:'#6b5442',glass:1,grey:1,suit:1,style:'side'}};
 const hue=s=>[...s].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7);
 const look=name=>{if(CAST[name])return CAST[name];const h=hue(name),g=genderOf(name)||(h%2?'f':'m');
  const c={g,hair:['#1f1c1a','#3b2a21','#4a3326','#2a2320'][h%4],top:['#3d8f6b','#3f6fb5','#b5653f','#6c5ba8','#c0873a','#a0524a'][h%6],glass:h%3===0,
   style:g==='m'?['side','crop','wave'][(h>>3)%3]:['long','bob','bun'][(h>>3)%3]};
  if(/爷爷|姥爷|外公/.test(name))Object.assign(c,{old:1,style:'bald',top:'#8a6d4b'});
  else if(/奶奶|姥姥|外婆/.test(name))Object.assign(c,{old:1,style:'bun',top:'#a0524a'});
  else if(g==='m'&&/老师|经理|医生/.test(name))c.suit=1;
  return c;};
 // a flat drawing on a 40×40 grid, shown zoomed (viewBox 3–37) inside the round frame of .bk-av
 const face=name=>{const c=look(name),f=c.g==='f',kid=!!c.kid,grey=c.old||c.grey,hc=grey?(f?'#b9b3ad':'#a9a39c'):c.hair,brow=grey?'#8e8882':c.hair;
  const skin='#f5d3b5',shade='#e8bc98',rx=kid?8.4:8.6,ry=kid?9:9.7,fy=kid?20.4:19.6,e=kid?21:20.2,o=[];
  if(f&&c.style!=='bun')o.push(`<path d="M9.4 ${c.style==='bob'?25.5:29.5}C8 17 12 8.2 20 8.2S32 17 30.6 ${c.style==='bob'?25.5:29.5}c-2.6 1.4-18.6 1.4-21.2 0z" fill="${hc}"/>`);
  o.push(`<path d="M4.6 40c.7-6.4 5-9.4 10.6-10.1h9.6c5.6.7 9.9 3.7 10.6 10.1z" fill="${c.top}"/><path d="M16.9 25.6h6.2v5q-3.1 2.4-6.2 0z" fill="${shade}"/>`);
  o.push(f?`<path d="M16.4 29.9Q20 33.9 23.6 29.9z" fill="${shade}"/>`:c.old||c.suit
   ?`<path d="M16.2 29.9 20 37.5l3.8-7.6z" fill="#f3f0ea"/><path d="M19.2 31.6h1.6l.5 5-1.3 1.4-1.3-1.4z" fill="#9a3d34"/><path d="M15.2 29.9l4.8 7.6-6.2-4.3zM24.8 29.9 20 37.5l6.2-4.3z" fill="rgba(0,0,0,.18)"/>`
   :`<path d="M15.6 29.6 19.8 32.6 17.4 35.2zM24.4 29.6 20.2 32.6 22.6 35.2z" fill="#fff"/>`);
  o.push(`<ellipse cx="${19.8-rx}" cy="${e+.6}" rx="1.7" ry="2.3" fill="${skin}"/><ellipse cx="${20.2+rx}" cy="${e+.6}" rx="1.7" ry="2.3" fill="${skin}"/><ellipse cx="20" cy="${fy}" rx="${rx}" ry="${ry}" fill="${skin}"/>`);
  o.push({side:`<path d="M11.1 19.8C10.2 12.2 14 7.9 20.2 7.9c6.3 0 10 4.4 8.9 11.9-.5-2.8-1.3-4.6-2.4-5.6-3.9.9-9.4.6-12.8-1.3-1.3 1.6-2.3 3.8-2.8 6.9z" fill="${hc}"/><path d="M15.4 10.4c3 2.6 7.4 3.6 11.6 3.6" stroke="rgba(255,255,255,.18)" stroke-width=".7" fill="none"/>`,
   crop:`<path d="M11.3 18.4C11 11.4 14.8 8.4 20 8.4s9 3 8.7 10c-.9-2.9-2.6-4.6-4.4-5.2-3 .8-6.6.8-9.4 0-1.6.7-3 2.4-3.6 5.2z" fill="${hc}"/>`,
   wave:`<path d="M11 19.6C9.8 12 13.4 7.6 20 7.6s10.2 4.4 9 12c-.6-2.6-1.4-4.4-2.6-5.4-.9 1-2.4 1.2-3.6.4-1.3 1.1-3.3 1.3-4.8.3-1.6 1.1-3.8 1-5.2-.3-.8 1.2-1.4 3-1.8 5z" fill="${hc}"/>`,
   bald:`<path d="M11.1 20.6c-.6-4.6.4-8 2.6-9.8.4 1.4 1 2.6 1.8 3.4-2 1.4-3.6 3.6-4.4 6.4zM28.9 20.6c.6-4.6-.4-8-2.6-9.8-.4 1.4-1 2.6-1.8 3.4 2 1.4 3.6 3.6 4.4 6.4z" fill="${hc}"/><path d="M17 10.2q3-1.4 6 0" stroke="${hc}" stroke-width=".8" fill="none" stroke-linecap="round"/>`,
   long:`<path d="M10.9 20.2C10.4 12.4 14.6 8.4 20 8.4s9.7 4 9.1 11.8c-1.6-4-4.4-6.6-8-7.6-1.6 2.6-5.6 5.2-10.2 7.6z" fill="${hc}"/>`,
   bun:`<circle cx="20" cy="7.4" r="${kid?4.4:3.8}" fill="${hc}"/><path d="M11.2 19.4C10.8 12.4 14.8 9 20 9s9.2 3.4 8.8 10.4c-1.4-3.6-4.6-5.4-8.8-5.4s-7.4 1.8-8.8 5.4z" fill="${hc}"/>`}[c.style==='bob'?'long':c.style]);
  const er=kid?[1.15,1.4]:[.95,1.2];
  o.push(`<path d="M14.3 ${e-2.8}q2-1.1 4 0M21.7 ${e-2.8}q2-1.1 4 0" stroke="${brow}" stroke-width="${f?.9:1.25}" fill="none" stroke-linecap="round"/>`,
   `<ellipse cx="16.4" cy="${e}" rx="${er[0]}" ry="${er[1]}" fill="#2a2320"/><ellipse cx="23.6" cy="${e}" rx="${er[0]}" ry="${er[1]}" fill="#2a2320"/>`,
   `<path d="M19.3 ${e+2.6}q.7.6 1.4 0" stroke="#cf9a78" stroke-width=".8" fill="none" stroke-linecap="round"/><path d="M17.5 ${e+4.6}q2.5 1.8 5 0" stroke="#a9573a" stroke-width="1.1" fill="none" stroke-linecap="round"/>`);
  if(f||kid)o.push(`<circle cx="14.4" cy="${e+3.2}" r="1.4" fill="#f09a92" opacity=".4"/><circle cx="25.6" cy="${e+3.2}" r="1.4" fill="#f09a92" opacity=".4"/>`);
  if(c.old)o.push(`<path d="M13.6 ${e+1.6}q.6.5 1.4.4M26.4 ${e+1.6}q-.6.5-1.4.4" stroke="#d9ab8c" stroke-width=".6" fill="none"/>`);
  if(c.glass)o.push(`<g fill="none" stroke="#2f2b28" stroke-width=".8"><rect x="13.3" y="${e-2}" width="6.1" height="4.1" rx="1.9"/><rect x="20.6" y="${e-2}" width="6.1" height="4.1" rx="1.9"/><path d="M19.4 ${e-.4}h1.2"/></g>`);
  const s=el('span',{class:'bk-av','aria-hidden':'true'});s.innerHTML=`<svg viewBox="3 3 34 34">${o.join('')}</svg>`;return s;};
 for(const p of main.querySelectorAll('.dialog p')){const who=p.querySelector('.who');if(!who)continue;
  const name=who.textContent.trim();who.prepend(face(name));
  const bub=el('span',{class:'bk-bub'});[...p.childNodes].filter(n=>n!==who).forEach(n=>bub.append(n));p.append(bub);}
 // a listen button for each new word
 for(const td of main.querySelectorAll('table.words td.zh')){const w=td.textContent.trim();td.append(sayBtn(w));}
 // photos still to come: a plain frame with what the picture shows
 for(const img of main.querySelectorAll('img')){const miss=()=>{if(img.closest('.bk-ph'))return;const ph=el('span',{class:'bk-ph',lang:'zh-CN'},el('span',{},img.alt||''));img.replaceWith(ph);};
  if(img.complete&&!img.naturalWidth&&img.getAttribute('src'))miss();else img.addEventListener('error',miss);}
 // the panda teaches the grammar
 for(const h of main.querySelectorAll('section.grammar>h2'))if(/小语讲堂/.test(h.textContent))h.prepend(el('img',{class:'bk-panda',src:ROOT+'panda.webp',alt:''}));
}

/* ---------- filling in (kept in this browser) ----------
   Writing boxes and blanks with no word list: type. Blanks under a word list (p.chips), the order tasks (A–E) and the
   workbook's reading gaps: drag a word / letter onto the blank, or click it and then the blank. Click a filled blank to empty it.
   When the page's answer is known (the 参考答案 below, or the workbook data) a filled blank turns green or red. */
const FILL='hsk-book-fill:'+STORE,WRITE='hsk-book-write:'+STORE;let fills=read(FILL,{}),writes=read(WRITE,{});
const saveFills=()=>write(FILL,fills);
const off=n=>n.closest('details,.teacher,.bk-modal');
const byPos=(a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1;
// writing boxes: a lined box to type in (in the workbook the same text as the 채점 panel)
main.querySelectorAll('.write .grid').forEach((grid,i)=>{
 const wrap=grid.closest('.write'),n=wrap.dataset.n,key='w'+i;
 const m=wrap.querySelector('p')?.textContent.match(/不少于(\d+)字|(\d+)字左右|(\d+)字以上/)||[],min=+(m[1]||m[2]||m[3])||0;
 const box=el('textarea',{class:'bk-write',lang:'zh-CN','aria-label':'답 쓰기','data-n':n||null});
 const count=el('small',{class:'bk-count'});
 const grow=()=>{box.style.height='auto';box.style.height=Math.max(128,box.scrollHeight+2)+'px';};
 const recount=()=>{const c=size(box.value);count.textContent=min?`${c}자 / ${min}자 안팎`:`${c}자`;};
 box.value=n?(graded[n]?.text||(DATA?'':writes[key])||''):(writes[key]||'');
 box.addEventListener('input',()=>{if(n){(graded[n]||(graded[n]={text:''})).text=box.value;write(GRADES,graded);}else{writes[key]=box.value;write(WRITE,writes);}recount();grow();});
 grid.replaceWith(box);box.after(el('div',{class:'bk-wcount'},count));recount();requestAnimationFrame(grow);
});
// gaps: ________ and (　　) become blanks
function gapsIn(root){
 const out=[];
 root.querySelectorAll('span.line').forEach(s=>{if(/^[(（][\s\u3000]*[)）]$/.test(s.textContent.trim())){const g=el('span',{class:'bk-gap'});s.replaceWith(g);out.push(g);}});
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];let t;while((t=w.nextNode()))if(/_{3,}/.test(t.nodeValue)&&!off(t.parentElement))list.push(t);
 for(const t of list){const f=document.createDocumentFragment();t.nodeValue.split(/(_{3,})/).forEach(p=>{if(/^_{3,}$/.test(p)){const g=el('span',{class:'bk-gap'});f.append(g);out.push(g);}else if(p)f.append(p);});t.replaceWith(f);}
 return out.sort(byPos);
}
const ansAfter=n=>{let x=n.nextElementSibling;while(x&&!x.matches('details.ans,p.task,ol,h3,h2'))x=x.nextElementSibling;return x?.matches('details.ans')?x.textContent:'';};
const slots=[]; // {el,key,g,ans,show:val=>text}
let gnum=0,sel=null,hover=null; // hover: {s,v} the box a dragged word is over, shown filled until the drag moves on
const token=(node,g,val,show)=>{node.dataset.tok='';node.dataset.g=g;node.dataset.val=val;node.dataset.show=show;};
const slot=(node,g,key,ans,show)=>{node.dataset.slot='';node.dataset.g=g;node.tabIndex=0;node.setAttribute('role','button');slots.push({el:node,key,g,ans,show});};
// 1) word lists and the blanks under them; other blanks are typed
let typed=0;
main.querySelectorAll('ol.blank').forEach(ol=>{
 if(off(ol))return;const prev=ol.previousElementSibling,chips=prev?.matches('p.chips')?prev:null,gaps=gapsIn(ol);
 if(!gaps.length)return;
 if(chips){const g='c'+(gnum++),map={},keyOf={};
  chips.querySelectorAll('span').forEach(s=>{const l=s.querySelector('b')?.textContent.trim(),w=s.textContent.replace(l||'','').trim();if(!l)return;map[l]=w;token(s,g,l,w);});
  const ans={};for(const m of ansAfter(ol).matchAll(/(\d+)\.\s*([A-H])/g))ans[+m[1]]=m[2];
  const lis=[...ol.children];gaps.forEach((gap,j)=>{const li=gap.closest('li'),k=lis.indexOf(li)+1,one=li.querySelectorAll('.bk-gap').length===1;slot(gap,g,g+'.'+j,one?ans[k]:null,v=>map[v]||v);});}
 else gaps.forEach(gap=>{const key='t'+(typed++),inp=el('input',{type:'text',class:'bk-gapin',lang:'zh-CN','aria-label':'빈칸'});inp.value=fills[key]||'';
  const fit=()=>{inp.style.width=Math.max(6,size(inp.value)*1.15+inp.value.replace(/[\u4e00-\u9fff]/g,'').length*.55+1.5)+'em';};
  inp.addEventListener('input',()=>{if(inp.value)fills[key]=inp.value;else delete fills[key];saveFills();fit();});fit();gap.replaceWith(inp);});
});
// 2) order tasks: A–E into five places
main.querySelectorAll('ol.order').forEach(ol=>{
 if(off(ol))return;const g='o'+(gnum++);
 ol.querySelectorAll(':scope>li').forEach(li=>{const l=li.querySelector('b')?.textContent.trim();if(l)token(li,g,l,l);});
 let after=ol.nextElementSibling;
 if(after?.matches('p.slots')){ // workbook: 26.–30.
  const key=(items.find(x=>x.order)?.a||'').match(/[A-E]/g)||[];[...after.querySelectorAll('span')].forEach((s,j)=>{const no=s.textContent.match(/\d+/)?.[0],box=el('span',{class:'bk-slot'});s.replaceChildren(el('small',{},no+'.'),box);s.classList.add('bk-place');slot(box,g,g+'.'+j,key[j],v=>v);});
  after.classList.add('bk-slots');}
 else if(after?.matches('p.line')&&/_{3,}/.test(after.textContent)){ // lesson: ______ ×5
  const n=(after.textContent.match(/_{3,}/g)||[]).length,ans=(ansAfter(after).match(/\b[A-E]\b/g)||[]);
  const row=el('p',{class:'bk-slots'});for(let j=0;j<n;j++){const box=el('span',{class:'bk-slot'});row.append(el('span',{class:'bk-place'},el('small',{},(j+1)+'.'),box));slot(box,g,g+'.'+j,ans.length===n?ans[j]:null,v=>v);}
  after.replaceWith(row);}
});
// any other ________ on a lesson page (outside answers) is typed too
if(!DATA)gapsIn(main).forEach(gap=>{if(gap.closest('p.line'))return;const key='t'+(typed++),inp=el('input',{type:'text',class:'bk-gapin',lang:'zh-CN','aria-label':'빈칸'});inp.value=fills[key]||'';inp.addEventListener('input',()=>{if(inp.value)fills[key]=inp.value;else delete fills[key];saveFills();});gap.replaceWith(inp);});
// 3) workbook reading gaps （21）: drag a choice of question 21 onto it (the same as clicking that choice)
if(DATA)main.querySelectorAll('span.gap').forEach(gp=>{const no=gp.textContent.match(/\d+/)?.[0],it=items.find(x=>x.n===no);if(!it?.opts?.length)return;
 const g='q'+no;nodeOf(it)?.querySelectorAll('.opts>li').forEach((o,j)=>{token(o,g,LET[j],o.textContent.replace(/^\s*[A-H]\s*/,'').trim());o.dataset.pick='';});
 gp.dataset.no=no;slot(gp,g,null,it.a,v=>it.opts[LET.indexOf(v)]||v);gp.classList.add('bk-cloze');});
function valOf(s){return s.key?fills[s.key]:picks[s.el.dataset.no];}
function paintFills(){
 for(const s of slots){const peek=hover?.s===s,v=peek?hover.v:valOf(s),cloze=!s.key;
  if(cloze)s.el.replaceChildren(`（${s.el.dataset.no}`,v?el('b',{},' '+s.show(v)):'','）');else s.el.textContent=v?s.show(v):'';
  s.el.classList.toggle('full',!!v);s.el.classList.toggle('ok',!peek&&!!v&&!!s.ans&&v===s.ans);s.el.classList.toggle('bad',!peek&&!!v&&!!s.ans&&v!==s.ans);s.el.classList.toggle('bk-over',peek);
  s.el.title=v&&!cloze?T('눌러서 비우기'):'';}
 const used=new Set(slots.filter(s=>s.key&&fills[s.key]).map(s=>s.g+':'+fills[s.key]));
 main.querySelectorAll('[data-tok]').forEach(t=>{t.classList.toggle('used',!t.dataset.pick&&used.has(t.dataset.g+':'+t.dataset.val));t.classList.toggle('sel',sel===t);});
}
function place(s,v){if(s.key){if(v==null)delete fills[s.key];else fills[s.key]=v;saveFills();}else{const no=s.el.dataset.no;if(v==null)delete picks[no];else picks[no]=v;write(PICK,picks);paintPicks();}paintFills();}
const slotOf=node=>slots.find(s=>s.el===node);
main.addEventListener('click',e=>{if(pen.tool!=='none')return;const t=e.target.closest('[data-slot]');if(!t)return;const s=slotOf(t);if(!s)return;e.stopPropagation();
 if(sel&&sel.dataset.g===s.g){place(s,sel.dataset.val);sel=null;paintFills();return;}if(valOf(s)&&s.key)place(s,null);},true);
main.addEventListener('keydown',e=>{const t=e.target.closest?.('[data-slot]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.click();}});
// dragging with the mouse, a pen or a finger
let drag=null;
main.addEventListener('pointerdown',e=>{if(pen.tool!=='none'||e.button)return;const tk=e.target.closest('[data-tok]');if(!tk||e.target.closest('button,a,input,textarea'))return;drag={tk,x:e.clientX,y:e.clientY,moved:false,ghost:null,id:e.pointerId};});
// Where a drag would land: the box the dragged word (or the pointer) is on or within NEAR px of; a box already
// shown filled keeps it until the word is STAY px further away, so it does not flicker at the edge.
const NEAR=24,STAY=20;
function landing(x,y,g,gr){ // gr: where the dragged word would be if it simply followed the pointer
 let best=null,bd=Infinity;
 for(const s of slots){if(s.g!==g||!s.el.isConnected)continue;const r=s.el.getBoundingClientRect();if(!r.width&&!r.height)continue;
  const dp=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom)),
   dw=Math.hypot(Math.max(r.left-gr.right,0,gr.left-r.right),Math.max(r.top-gr.bottom,0,gr.top-r.bottom)),
   d=Math.min(dp,dw)-(hover?.s===s?STAY:0);
  if(d<bd){bd=d;best=s;}}
 return bd<=NEAR?best:null;
}
const lit=(s,v)=>{if((hover?.s||null)===(s||null))return;hover=s?{s,v}:null;paintFills();};
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;
 if(!drag.moved){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;drag.moved=true;drag.ghost=el('div',{class:'bk-ghost',lang:'zh-CN'},drag.tk.dataset.show);document.body.append(drag.ghost);document.documentElement.classList.add('bk-dragging');}
 e.preventDefault();const gw=drag.ghost.offsetWidth,gh=drag.ghost.offsetHeight;
 // the word sits on the pointer (above a finger, so it stays visible) ...
 const gx=e.clientX-gw/2,gy=e.pointerType==='touch'?e.clientY-gh-18:e.clientY-gh/2;
 drag.ghost.style.transform=`translate(${gx}px,${gy}px)`;
 // ... and over a box it fades out while the box shows the word, as it will look once dropped
 drag.to=landing(e.clientX,e.clientY,drag.tk.dataset.g,{left:gx,top:gy,right:gx+gw,bottom:gy+gh});drag.ghost.classList.toggle('snap',!!drag.to);lit(drag.to,drag.tk.dataset.val);},{passive:false});
const drop=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;document.documentElement.classList.remove('bk-dragging');d.ghost?.remove();lit(null);
 if(!d.moved){if(!d.tk.dataset.pick){sel=sel===d.tk?null:d.tk;paintFills();}return;}
 const s=e.type==='pointerup'&&d.to;if(s)place(s,d.tk.dataset.val);
 // a drag ends in a click on the choice it started from: do not let that click count as choosing it
 if(d.tk.dataset.pick){const kill=x=>{x.stopPropagation();x.preventDefault();};addEventListener('click',kill,{capture:true,once:true});setTimeout(()=>removeEventListener('click',kill,true),0);}};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
paintFills();
// lesson pages: a 채점하기 button by each task that can be marked (the workbook has them in its HTML)
if(!DATA&&TASKS.length){
 for(const x of TASKS){const b=el('button',{type:'button',class:'bk-grade','data-grade':x.n},'채점하기');b.addEventListener('click',e=>{e.stopPropagation();openGrade(x);});
  if(x.kind==='writing'&&!x.make){const c=x.node.querySelector('.bk-wcount');if(c)c.after(b);else x.node.append(b);}else x.node.append(' ',b);}
 paintGradeBtns();
}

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
onLang=()=>{if(tab==='grd'&&gradeTask&&modalNode)openGrade(gradeTask);else if(tab&&modalNode)show(tab);else if(modalNode)trTree(modalNode);window.HSKTutor?.refresh?.();};

// What the tutor is told: this page, and the question or part in view (with its answer: these are teaching pages).
window.hskTutorContext=()=>{const it=items[clicked?cur:inView()],c={page:document.title,lang};if(!it)return c;
 const body=DATA?[it.part,...linesOf(it).filter(t=>t!==it.q&&t!==it.sample),it.q&&'问题：'+it.q,...(it.order?[]:it.opts.map((o,a)=>LET[a]+'. '+o))].filter(Boolean).join('\n'):linesOf(it).join('\n');
 c.question={where:`${document.title} · ${nameOf(it)}`,text:body.slice(0,4000),answer:DATA?(it.open?it.sample:it.a+(it.why?' — '+it.why:'')):null,pick:null};return c;};
function openTutor(text){if(window.HSKTutor)window.HSKTutor.ask(text);}
document.head.append(el('link',{rel:'stylesheet',href:ROOT+'tutor.css'}));
document.body.append(el('script',{src:ROOT+'tutor.js'}));
if(DATA||TASKS.length)document.body.append(el('script',{src:ROOT+'rubric.js'}));
})();
