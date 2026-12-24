/* Build one workbook (练习册) page of the new HSK 5 course from a data module (wNN.js), and check it.
   Usage: node tools/textbook/workbook.js tools/textbook/w01.js materials/new-hsk5
   Level 6: LEVEL=6 in the module (tools/textbook/hsk6/wNN.js → materials/new-hsk6). Then L1 items have no q (选出与所听内容一致的一项),
   L2 is talks by one speaker, L3 interviews, R2 is 选句填空 {text:[…{0}…{4}…], pool:[6 sentences A–F], items:[{a,why,ref}×5]},
   and the writing is a practical text (150) and an essay (300). Pages use book.css / book.js from ../new-hsk5/.
   Level 5 R2 is 排列顺序 as in the official sample: {title?, pool:[5 segments A–E, shuffled], items:[{a,why,ref}×5]} (items in reading order,
   one question per position, no given opening). The older form {first, pool, order, why, ref} still builds.
   Speaking picture: shots has 3 photos at level 5 and 4 at level 6 (official samples), telling one connected scene.
   Checks printed after building:
   - word levels: words above HSK 3.0 level 5 (vocab/*.csv, column 공식), like check.py
   - which new words of the lesson (lessonNN.html, "词汇") appear, and where
   - no sentence of 8+ characters is copied from the site's mock tests (mock/*.json) or from the lesson text */
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const [,,dataFile,outDir='materials/new-hsk5']=process.argv;
const m=require(path.resolve(dataFile)),NN=String(m.NO).padStart(2,'0');
const LEVEL=m.LEVEL||5,CN={5:'五',6:'六'}[LEVEL],ASSETS=LEVEL===5?'':'../new-hsk5/',SIX=LEVEL===6;

/* ---------- vocab levels (same rule as check.py) ---------- */
function csvRows(file){
  const t=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),rows=[];let row=[],cell='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){cell+='"';i++;}else q=false;}else cell+=c;}
    else if(c==='"')q=true;else if(c===','){row.push(cell);cell='';}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=c;}
  if(cell||row.length){row.push(cell);rows.push(row);}
  const head=rows.shift();return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h.trim(),r[i]||''])));
}
const lv={};
for(const [n,f] of [[1,'hsk1'],[2,'hsk2'],[3,'hsk3'],[4,'hsk4'],[5,'hsk5'],[6,'hsk6'],[7,'hsk7-9']])
  for(const r of csvRows(path.join(ROOT,'vocab',f+'.csv'))){
    const off=(r['공식']||'').trim(),level=off?(off==='7-9'?7:+off):8;
    for(const part of (r['단어']||'').trim().split('/'))for(const x0 of [part.replace(/\(.*?\)/g,''),part]){
      const x=x0.replace(/[^\u4e00-\u9fff]/g,'');if(x&&level<(lv[x]??9))lv[x]=level;}
  }
const MAXL=Math.max(...Object.keys(lv).map(w=>w.length));
function seg(t,extra=new Set()){
  const out=[];for(const run of t.match(/[\u4e00-\u9fff]+/g)||[]){let i=0;
    while(i<run.length){for(let L=Math.min(MAXL,run.length-i);L>0;L--){const w=run.slice(i,i+L);if(w in lv||extra.has(w)||L===1){out.push(w);i+=L;break;}}}}
  return out;
}

/* ---------- html helpers ---------- */
const zhq=s=>{let k=0;return String(s).replace(/"/g,()=>++k%2?'“':'”');};
const E=s=>zhq(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const nl=s=>E(s).replace(/\n/g,'<br>');
const L='ABCDEFGH';
const lessonFile=`lesson${NN}.html`;
const REF={g1:['小语讲堂1','#t1'],g2:['小语讲堂2','#t2'],g3:['小语讲堂3','#t3'],g4:['小语讲堂4','#t4'],dis:['词语辨析','#dis'],t1:['课文1','#t1'],t2:['课文2','#t2'],t3:['课文3','#t3'],t4:['课文4','#t4']};
// The lesson's grammar names (小语讲堂 follows each 课文 in the lesson page), read from the lesson so the labels match it.
const lessonHtml=fs.readFileSync(path.resolve(ROOT,outDir,lessonFile),'utf8');
const gNames=[...lessonHtml.matchAll(/<section class="grammar"><h2>小语讲堂[^]*?<h3>(.*?) <small>/g)].map(x=>x[1]);
const dis=(lessonHtml.match(/<section class="grammar" id="dis">[^]*?<h3>(.*?)<\/h3>/)||[])[1]||'';
function refs(list){
  return (list||[]).map(k=>{const [name,hash]=REF[k];const extra=k[0]==='g'?' '+(gNames[+k[1]-1]||''):k==='dis'?' '+dis:'';
    return `<a href="${lessonFile}${hash}">第${m.NO}课 ${name}${extra}</a>`;}).join(' · ');
}
const said=s=>s.map(([w,t])=>s.length>1?`<p><span class="who">${w==='m'?'男':'女'}</span>${E(t)}</p>`:`<p class="solo">${E(t)}</p>`).join('');
const opts=o=>'<ul class="opts">'+o.map((x,j)=>`<li><b>${L[j]}</b> ${E(x)}</li>`).join('')+'</ul>';
const key=(n,it)=>`<li><b>${n}. ${it.a}</b> ${E(it.why)}${it.ref?`<span class="ref">→ ${refs(it.ref)}</span>`:''}</li>`;
const img=s=>`<img src="../../mock/img/${s}.jpg" alt="" loading="lazy">`;

/* ---------- build ---------- */
let n=0;const K=[];  // answer key rows per section
const P=[];
const D=[]; // per-question data for the study tools in book.js (해설·분석·단어)
const refList=list=>(list||[]).map(k=>{const [name,hash]=REF[k];return {label:`第${m.NO}课 ${name}${k[0]==='g'?' '+(gNames[+k[1]-1]||''):k==='dis'?' '+dis:''}`,href:lessonFile+hash};});
const dat=(nn,part,it,extra={})=>D.push({n:String(nn),part,q:it.q?zhq(it.q):'',opts:(it.opts||[]).map(zhq),a:it.a,why:it.why||'',ref:refList(it.ref),...extra});
const cnt=k=>k.reduce((a,x)=>a+(x.items?x.items.length:1),0),nL=cnt(m.L1)+cnt(m.L2)+cnt(m.L3),nR=m.R1.items.length+(m.R2.items||m.R2.pool).length+cnt(m.R3);
P.push(`<header class="cover"><p class="series">新HSK ${CN}级 · 练习册</p>
<h1><span class="no">第${m.NO}课</span> ${E(m.TITLE)}</h1><p class="sub">${E(m.TITLE_KO)} — 연습책</p>
<p class="meta">이 과의 단어와 어법으로 새 HSK ${LEVEL}급 시험 형식을 연습합니다. 듣기 ${nL} · 독해 ${nR} · 쓰기 ${m.W.length} · 말하기 ${m.S.length}문제, 약 ${SIX?80:70}분. ${SIX?'문제는 새로 썼고, 지문 가운데 일부는 예전 《HSK标准教程6下》 연습책의 글을 6급에 맞게 고쳐 썼습니다.':'문제와 지문은 모두 새로 썼습니다.'} 듣기는 선생님이 아래 [听力原文]을 읽어 주거나, 원문을 보며 스스로 읽어 보세요.</p></header>`);

// 一、听力
{const S=[`<section id="listen"><h2>一、听力 <small>듣기 (약 25분)</small></h2>`],k=[];
 const s1=n+1;S.push(`<h3>第一部分 <small>第${s1}–${s1+m.L1.length-1}题：${SIX?'请选出与所听内容一致的一项。 들은 내용과 일치하는 것을 고르세요.':'请选出正确答案。 짧은 대화를 듣고 답을 고르세요.'}</small></h3><ol class="mcq" start="${s1}">`);
 for(const it of m.L1){n++;dat(n,'听力 第一部分',it,{said:it.said.map(([w,x])=>[w,zhq(x)])});S.push(`<li data-n="${n}"><p><button type="button" class="bk-play" data-play="${n}">▶ 듣기</button>${it.q?E(it.q):''}</p>${opts(it.opts)}<details class="script"><summary>听力原文</summary><div class="dialog">${said(it.said)}</div></details></li>`);k.push(key(n,it));}
 S.push('</ol>');
 const s2=n+1,c2=m.L2.reduce((a,g)=>a+g.items.length,0);var PART='听力 第二部分';S.push(`<h3>第二部分 <small>第${s2}–${s2+c2-1}题：请选出正确答案。 ${SIX?'한 사람이 하는 말을 듣고 답을 고르세요.':'긴 대화를 듣고 답을 고르세요.'}</small></h3>`);
 for(const g of m.L2){const a=n+1;S.push(`<p class="grp">第${a}–${a+g.items.length-1}题 <button type="button" class="bk-play" data-play="${a}">▶ 듣기</button></p><ol class="mcq" start="${a}">`);
   for(const it of g.items){n++;dat(n,PART,it,{said:g.said.map(([w,x])=>[w,zhq(x)])});S.push(`<li data-n="${n}"><p>${E(it.q)}</p>${opts(it.opts)}</li>`);k.push(key(n,it));}
   S.push(`</ol><details class="script"><summary>听力原文</summary><div class="dialog">${said(g.said)}</div></details>`);}
 const s3=n+1,c3=m.L3.reduce((a,g)=>a+g.items.length,0);PART='听力 第三部分';S.push(`<h3>第三部分 <small>第${s3}–${s3+c3-1}题：请选出正确答案。 ${SIX?'인터뷰를 듣고 답을 고르세요.':'한 사람이 하는 말을 듣고 답을 고르세요.'}</small></h3>`);
 for(const g of m.L3){const a=n+1;S.push(`<p class="grp">第${a}–${a+g.items.length-1}题 <button type="button" class="bk-play" data-play="${a}">▶ 듣기</button></p><ol class="mcq" start="${a}">`);
   for(const it of g.items){n++;dat(n,PART,it,{said:g.said.map(([w,x])=>[w,zhq(x)])});S.push(`<li data-n="${n}"><p>${E(it.q)}</p>${opts(it.opts)}</li>`);k.push(key(n,it));}
   S.push(`</ol><details class="script"><summary>听力原文</summary><div class="dialog">${said(g.said)}</div></details>`);}
 S.push(`<details class="ans"><summary>参考答案 · 정답과 해설</summary><ol class="key">${k.join('')}</ol></details></section>`);P.push(S.join(''));}

// 二、阅读
{const S=[`<section id="read"><h2>二、阅读 <small>독해 (약 ${SIX?35:30}분)</small></h2>`],k=[];
 const r=m.R1,a1=n+1;
 let txt=r.text.map(p=>E(p)).map(p=>p.replace(/\{(\d)\}/g,(_,i)=>`<span class="gap">（${a1+ +i}）</span>`));
 S.push(`<h3>第一部分 <small>第${a1}–${a1+r.items.length-1}题：选词填空。 ${SIX?'빈칸에 알맞은 단어를 고르세요.':'빈칸에 알맞은 단어나 문장을 고르세요.'}</small></h3><div class="prose">${txt.map(p=>`<p>${p}</p>`).join('')}</div><ol class="mcq inline" start="${a1}">`);
 for(const it of r.items){n++;dat(n,'阅读 第一部分',it,{text:r.text.map(zhq)});S.push(`<li data-n="${n}">${opts(it.opts)}</li>`);k.push(key(n,it));}
 S.push('</ol>');
 const o=m.R2,a2=n+1;
 if(o.items&&!o.text){ // 5급 排列顺序 (HSK 3.0 공식 샘플과 같게): 섞인 단락 A~E, 자리 하나가 한 문제, 첫 단락도 주지 않음
  S.push(`<h3>第二部分 <small>第${a2}–${a2+o.items.length-1}题：排列顺序。下列语段的顺序已被打乱，请重新排序。 단락의 순서가 섞여 있습니다. 바른 순서로 맞추세요.</small></h3>${o.title?`<div class="prose"><h4>${E(o.title)}</h4></div>`:''}<ol class="pool">${o.pool.map((x,j)=>`<li><b>${L[j]}</b> ${E(x)}</li>`).join('')}</ol><ol class="mcq inline letters" start="${a2}">`);
  o.items.forEach((it,j)=>{n++;dat(n,'阅读 第二部分',{...it,q:`第${j+1}段`,opts:o.pool},{});S.push(`<li data-n="${n}"><small class="pos">第${j+1}段</small><ul class="opts">${o.pool.map((_,i)=>`<li><b>${L[i]}</b></li>`).join('')}</ul></li>`);k.push(key(n,it));});
  S.push('</ol>');
 }else if(o.items){ // 选句填空: sentences A–F into the gaps, one sentence is not used
  const t2=o.text.map(p=>E(p).replace(/\{(\d)\}/g,(_,i)=>`<span class="gap">（${a2+ +i}）</span>`));
  S.push(`<h3>第二部分 <small>第${a2}–${a2+o.items.length-1}题：选句填空。 빈칸에 알맞은 문장을 고르세요. 하나는 쓰지 않습니다.</small></h3><div class="prose">${o.title?`<h4>${E(o.title)}</h4>`:''}${t2.map(p=>`<p>${p}</p>`).join('')}</div><ol class="pool">${o.pool.map((x,j)=>`<li><b>${L[j]}</b> ${E(x)}</li>`).join('')}</ol><ol class="mcq inline letters" start="${a2}">`);
  for(const it of o.items){n++;dat(n,'阅读 第二部分',{...it,opts:o.pool},{text:o.text.map(zhq)});S.push(`<li data-n="${n}"><ul class="opts">${o.pool.map((_,j)=>`<li><b>${L[j]}</b></li>`).join('')}</ul></li>`);k.push(key(n,it));}
  S.push('</ol>');
 }else{
 S.push(`<h3>第二部分 <small>第${a2}–${a2+o.pool.length-1}题：排列顺序。 첫 단락에 이어지도록 A~E를 순서대로 놓으세요.</small></h3>
<div class="prose" data-n="${a2}–${a2+o.pool.length-1}"><p><b class="first">开头</b> ${E(o.first)}</p></div><ol class="order">${o.pool.map((x,j)=>`<li><b>${L[j]}</b> ${E(x)}</li>`).join('')}</ol>
<p class="slots">${o.pool.map((_,j)=>`<span>${a2+j}. ______</span>`).join('')}</p>`);
 dat(`${a2}–${a2+o.pool.length-1}`,'阅读 第二部分',{q:'',opts:o.pool,a:[...o.order].join(' '),why:o.why,ref:o.ref},{first:zhq(o.first),order:true});
 n+=o.pool.length;k.push(`<li><b>${a2}–${n}. ${[...o.order].join(' ')}</b> ${E(o.why)}<span class="ref">→ ${refs(o.ref)}</span></li>`);}
 const a3=n+1,c3=m.R3.reduce((a,g)=>a+g.items.length,0);S.push(`<h3>第三部分 <small>第${a3}–${a3+c3-1}题：请选出正确答案。 글을 읽고 답을 고르세요.</small></h3>`);
 for(const g of m.R3){const a=n+1;S.push(`<p class="grp">第${a}–${a+g.items.length-1}题</p><div class="prose"><h4>${E(g.title)}</h4>${g.text.map(p=>`<p>${E(p)}</p>`).join('')}</div><ol class="mcq" start="${a}">`);
   for(const it of g.items){n++;dat(n,'阅读 第三部分',it,{title:zhq(g.title),text:g.text.map(zhq)});S.push(`<li data-n="${n}"><p>${E(it.q)}</p>${opts(it.opts)}</li>`);k.push(key(n,it));}
   S.push('</ol>');}
 S.push(`<details class="ans"><summary>参考答案 · 정답과 해설</summary><ol class="key">${k.join('')}</ol></details></section>`);P.push(S.join(''));}

// 三、书写
{const S=[`<section id="write"><h2>三、书写 <small>쓰기 (약 ${SIX?45:40}분)</small></h2>`];
 m.W.forEach((w,j)=>{n++;dat(n,'书写 第'+(j+1)+'部分',{q:w.q,opts:[],a:'',ref:w.ref},{sample:zhq(w.a),open:true,min:w.min,shots:w.shots,kind:'writing'});S.push(`<h3>第${j+1}部分 <small>第${n}题</small></h3><div class="write" data-n="${n}"><p>${n}. ${E(w.q)}</p>${w.shots?`<div class="shots">${w.shots.map(img).join('')}</div>`:''}<div class="grid"></div>
<button type="button" class="bk-grade" data-grade="${n}">채점하기</button>
<details class="ans"><summary>范文 · 예시 글</summary><p>${nl(w.a)}</p><p class="ref">→ ${refs(w.ref)}</p></details></div>`);});
 S.push('</section>');P.push(S.join(''));}

// 四、口语
{const S=[`<section id="speak"><h2>四、口语 <small>말하기 (약 15분, 휴대폰으로 녹음해 들어 보세요)</small></h2>`];
 const T={retell:['第一部分','듣고 다시 말하기'],picture:['第二部分','사진 보고 말하기'],answer:['第三部分','질문에 답하기']};
 for(const s of m.S){n++;dat(n,'口语 '+T[s.task][0],{q:s.q,opts:[],a:'',ref:s.ref},{sample:zhq(s.a),open:true,kind:'speaking',task:s.task,secs:s.secs,prep:s.prep,shots:s.shots,said:s.said?s.said.map(([w,x])=>[w,zhq(x)]):undefined});S.push(`<h3>${T[s.task][0]} <small>第${n}题 · ${T[s.task][1]}</small></h3><div class="write" data-n="${n}"><p>${n}. ${E(s.q)}</p>${s.shots?`<div class="shots${s.shots.length===1?' one':s.shots.length===3?' three':''}">${s.shots.map(img).join('')}</div>`:''}
${s.said?`<button type="button" class="bk-play" data-play="${n}">▶ 듣기</button><details class="script"><summary>听力原文</summary><div class="dialog">${said(s.said)}</div></details>`:''}
<button type="button" class="bk-grade" data-grade="${n}">채점하기</button>
<details class="ans"><summary>参考答案 · 예시 답</summary><p>${nl(s.a)}</p><p class="ref">→ ${refs(s.ref)}</p></details></div>`);}
 S.push('</section>');P.push(S.join(''));}

/* ---------- checks ---------- */
const strs=[];const walk=x=>{if(typeof x==='string')strs.push(x);else if(x&&typeof x==='object')Object.values(x).forEach(walk);};
walk({L1:m.L1,L2:m.L2,L3:m.L3,R1:m.R1,R2:m.R2,R3:m.R3,W:m.W,S:m.S});
const zhText=strs.filter(s=>/[\u4e00-\u9fff]{2}/.test(s)&&!/[가-힣]/.test(s)).join('\n');
const names=new Set(m.NAMES||[]);
const words=seg(zhText,names);
const hi=[...new Set(words.filter(w=>!names.has(w)&&(lv[w]??9)>LEVEL))];
const within=words.filter(w=>names.has(w)||(lv[w]??9)<=LEVEL).length/words.length;
// the lesson's new words
const lessonWords=((lessonHtml.match(/<th>词汇<\/th><td>\d+개: (.*?)<\/td>/)||[])[1]||'').split('、').filter(Boolean);
const where=w0=>{const at=[];let q=0;const w=w0.replace(/\(.*?\)/g,''); // 要不(然) counts as 要不
  const mark=(txt,no)=>{if(txt.includes(w))at.push(no);};
  for(const it of m.L1){q++;mark(JSON.stringify(it),q);}
  for(const g of [...m.L2,...m.L3]){const t=JSON.stringify(g.said);for(const it of g.items){q++;mark(t+JSON.stringify(it),q);}}
  {const t=m.R1.text.join('');for(const it of m.R1.items){q++;mark(t+it.opts.join(''),q);}}
  if(m.R2.items){const t=(m.R2.text||[]).join('')+m.R2.pool.join('');for(const it of m.R2.items){q++;mark(t,q);}}
  else{const a=q+1;q+=m.R2.pool.length;if((m.R2.first+m.R2.pool.join('')).includes(w))at.push(`${a}–${q}`);}
  for(const g of m.R3){const t=g.text.join('');for(const it of g.items){q++;mark(t+JSON.stringify(it),q);}}
  for(const x of [...m.W,...m.S]){q++;mark(JSON.stringify(x),q);}
  return [...new Set(at)];};
const cover=lessonWords.map(w=>[w,where(w)]);
// copied sentences
const sentences=t=>(t.match(/[^。！？；\n“”"]+/g)||[]).map(s=>s.replace(/[，、：\s]/g,'')).filter(s=>(s.match(/[\u4e00-\u9fff]/g)||[]).length>=8);
const mine=[...new Set(sentences(zhText))];
const other=[];
for(const f of fs.readdirSync(path.join(ROOT,'mock')).filter(f=>f.endsWith('.json'))){const a=[];const w2=x=>{if(typeof x==='string')a.push(x);else if(x&&typeof x==='object')Object.values(x).forEach(w2);};w2(JSON.parse(fs.readFileSync(path.join(ROOT,'mock',f),'utf8')));other.push(a.join('\n').replace(/\s/g,'').replace(/[，、：]/g,''));}
other.push(lessonHtml.replace(/<[^>]+>/g,'').replace(/\s/g,'').replace(/[，、：]/g,''));
const copied=mine.filter(s=>other.some(o=>o.includes(s)));

const teacher=`<section class="teacher" id="notes"><h2>教学提示 <small>교사용 참고</small></h2>
<h3>이 과 단어가 나오는 문제</h3><table class="steps"><thead><tr><th>단어</th><th>문제 번호</th></tr></thead><tbody>
${cover.map(([w,at])=>`<tr><td class="zh">${E(w)}</td><td>${at.length?at.join(', '):'—'}</td></tr>`).join('')}</tbody></table>
<h3>쓰는 법</h3><ul><li>한 번에 다 풀면 약 ${SIX?80:70}분입니다. 수업에서는 듣기·독해를 1교시에, 쓰기를 숙제로, 말하기를 다음 시간 시작에 쓰면 좋습니다.</li>
<li>해설 끝의 "→ 第1课 …"를 누르면 교재의 해당 본문·어법으로 갑니다. 小语讲堂은 같은 번호의 课文 바로 뒤에 있습니다.</li>
<li>본문을 외워서 맞히는 문제는 넣지 않았습니다. 본문 확인은 교재 안의 각 课文 연습으로 합니다.</li></ul></section>`;

const css=fs.readFileSync(path.join(__dirname,'lesson.css'),'utf8')+`
.cover .meta{margin-top:14px;font-size:14px;color:var(--muted)}
.grp{margin:18px 0 4px!important;font-weight:700;color:var(--muted);font-size:14px}
details.script{margin:4px 0 10px;font-size:14px}details.script summary{cursor:pointer;color:var(--muted)}
details.script .dialog{margin:6px 0}.dialog p.solo{display:block;text-indent:2em}
.prose h4{font-size:16px;text-align:center;margin:0 0 6px}
.first{color:var(--red);margin-right:6px}
.pool{border:1px solid var(--line);border-radius:8px;padding:8px 12px 8px 34px;list-style:none}.pool li{margin:3px 0}.pool b{color:var(--red);margin-right:6px}
.letters .opts{display:flex;gap:6px;flex-wrap:wrap}
.slots{display:flex;flex-wrap:wrap;gap:6px 22px;margin:8px 0!important}
.key{padding-left:0;list-style:none}.key li{margin:6px 0}.key li>b{color:var(--red);margin-right:6px}
.ref{display:block;font-size:13px;color:var(--muted)}.ref a{color:var(--muted)}.ref a:hover{color:var(--red)}
.shots{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.shots img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;border:1px solid var(--line)}
.shots.one{grid-template-columns:minmax(0,360px)}.shots.three{grid-template-columns:repeat(3,1fr)}.pos{color:var(--muted,#667);margin-right:6px}
@media(max-width:640px){.shots{grid-template-columns:1fr 1fr}}
@media print{details.script,details.ans{display:none}}
`;
const html=`<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>新HSK${CN}级 练习册 第${m.NO}课 ${E(m.TITLE)}</title>
<style>${css}</style><link rel="stylesheet" href="${ASSETS}book.css"></head><body>
<nav class="toc"><a href="index.html">목차</a><a href="${lessonFile}">교재 第${m.NO}课</a><a href="#listen">听力</a><a href="#read">阅读</a><a href="#write">书写</a><a href="#speak">口语</a><a href="#notes">교사용</a>
<label class="toggle"><input type="checkbox" id="showAns"> 정답·원문 모두 펼치기</label><button onclick="print()">인쇄</button></nav>
<main>${P.join('')}${teacher}<nav class="pager"><a href="${lessonFile}">← 교재 第${m.NO}课</a><a href="index.html">목차</a><span></span></nav></main>
<script type="application/json" id="bk-data">${JSON.stringify({kind:'workbook',level:LEVEL,title:`新HSK${CN}级 练习册 第${m.NO}课 ${m.TITLE}`,pdf:`workbook${NN}`,items:D}).replace(/</g,'\\u003c')}</script>
<script>document.getElementById('showAns').onchange=e=>document.querySelectorAll('details').forEach(d=>d.open=e.target.checked)</script>
<script src="${ASSETS}book.js" defer></script>
</body></html>`;
const out=path.resolve(ROOT,outDir,`workbook${NN}.html`);
fs.writeFileSync(out,html);
console.log(out,'| 문제',n);
console.log(`${LEVEL}급 이하 단어 비율 ${(within*100).toFixed(1)}%, ${LEVEL+1}급 이상:`,hi.map(w=>`${w}(${lv[w]===7?'7~9':lv[w]===8?'예전':lv[w]??'없음'})`).join(' ')||'없음');
console.log('이 과 단어가 안 나옴:',cover.filter(([,a])=>!a.length).map(([w])=>w).join(' ')||'없음');
console.log('모의고사·교재와 같은 문장:',copied.length?copied:'없음');
