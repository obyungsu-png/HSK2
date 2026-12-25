/* Marking rubric for writing, speaking and translation answers (AI marking in mock.js and the textbook's book.js).
   The new HSK has not published item-by-item scoring sheets. The rubric is built on the level descriptions of
   《国际中文教育中文水平等级标准》(GF0025-2021, 教育部·国家语委, in force since 2021-07-01; text checked 2026-12-24):
   for each level its 2）说, 4）写 and 5）译 paragraphs are kept below word for word, and four dimensions turn them into a 10-point mark.
   window.HSKRubric: prompt(level,kind) for the marker, read(json,kind) to check the reply, view(level,kind) / scores(mark,kind) for the screen. */
(()=>{
'use strict';
const lang=()=>window.currentLang||'ko',L3=o=>o[lang()]||o.ko;
// 《标准》 3 等级描述: 说 / 写 / 译 of each level (verbatim)
const STD={
 '1':{say:'能够掌握一级语言量化指标的音节，发音基本正确。能够使用本级所涉及的词汇和语法，完成相关的话题表达和交际任务。具备初步的口头表达能力，能够用词语及常用单句进行简单问答。',
  write:'能够掌握初等手写汉字表中的汉字100个。基本了解汉字笔画和笔顺的书写规则以及最常见的标点符号的用法。能够基本正确地抄写汉字，速度不低于10字/分钟。具备最基本的书面表达能力，能够使用简单的词语和常用单句，填写最基本的个人信息，书写便条。'},
 '2':{say:'能够掌握二级语言量化指标的音节，发音基本正确。能够使用本级所涉及的词汇和语法，完成相关的话题表达和交际任务。具备基本的口头表达能力，能够以简单句进行简短的问答、陈述以及社交性谈话。',
  write:'能够掌握初等手写汉字表中的汉字200个。能够较好地掌握汉字笔画和笔顺的书写规则以及常见标点符号的用法。能够较为正确地抄写汉字，速度不低于15字/分钟。具备初步的书面表达能力，能够使用简单的句子，在规定时间内，介绍与个人生活或学习等密切相关的基本信息，字数不低于100字。'},
 '3':{say:'能够掌握三级语言量化指标的音节，发音基本正确。能够使用本级所涉及的词汇和语法，完成相关的话题表达和交际任务。具备一般的口头表达能力，能够使用少量较为复杂的句式进行简单交流或讨论。',
  write:'能够掌握初等手写汉字表中的汉字300个。能够较为熟练地掌握汉字笔画和笔顺的书写规则以及各类标点符号的用法。能够正确地抄写汉字，速度不低于20字/分钟。具备一般的书面表达能力，能够进行简单的书面交流，在规定时间内，书写邮件、通知及叙述性的短文等，字数不低于200字。语句基本通顺，表达基本清楚。'},
 '4':{say:'能够掌握四级语言量化指标的音节，发音基本准确，语调比较自然。能够使用本级所涉及的词汇和语法，完成相关的话题表达和交际任务。具备初步的成段表达能力，能够使用一些比较复杂的句式叙述事件发展、描述较为复杂的情景、简要陈述观点和表达感情，进行一般性交谈，表达比较流利，用词比较准确。',
  write:'能够掌握中等手写汉字表中的汉字100个。能够基本掌握汉字的结构特点。能够使用简单的句式进行语段表达，在规定时间内，完成简单的叙述性、说明性等语言材料的写作，字数不低于300字。用词基本正确，句式有一定的变化，内容基本完整，表达比较清楚。能够完成常见的应用文体写作，格式基本正确。',
  tr:'具备初步的翻译能力，能够就本级话题任务内容进行翻译，内容基本完整，能够意识到翻译中涉及的文化因素。能够完成非正式场合的接待和简单陪同口译任务，表达基本流利。能够翻译简单的叙述性和说明性等书面语言材料，译文大体准确。'},
 '5':{say:'能够掌握五级语言量化指标的音节，发音基本准确，语调比较自然。能够使用本级所涉及的词汇和语法，完成相关的话题表达和交际任务。具备基本的成段表达能力，能够使用比较复杂的句式进行交谈，较为详细地描述事件，完整地发表个人意见，连贯表达较为复杂的思想感情，用词恰当，具有一定的逻辑性。',
  write:'能够掌握中等手写汉字表中的汉字250个。能够分析常见汉字的结构。能够使用较为复杂的句式进行语段表达，在规定时间内，完成一般的叙述性、说明性及简单的议论性等语言材料的写作，字数不低于450字。用词较为恰当，句式基本正确，内容比较完整，表达较为通顺。能够完成一般的应用文体写作，格式正确，表达基本规范。',
  tr:'具备基本的翻译能力，能够就本级话题任务内容进行翻译，内容完整，能够对翻译中涉及的文化因素进行基本处理。能够完成非正式场合的简单交替传译任务，表达比较流利。能够翻译一般的叙述性、说明性或简单的议论性等书面语言材料，译文比较准确。'},
 '6':{say:'能够掌握六级语言量化指标的音节，发音基本准确，语调比较自然。能够使用本级所涉及的词汇和语法，完成相关的话题表达和交际任务。具备一般的成段表达能力，能够准确使用复杂的句式详细描述事件和场景，进行较为流利的讨论和简单的协商，较充分地表达个人见解和思想感情，表达顺畅，用词丰富，基本得体，逻辑性较强。',
  write:'能够掌握中等手写汉字表中的汉字400个。能够较为熟练地分析汉字的结构。能够使用较长和较为复杂的句式进行语段表达，在规定时间内，完成常见的叙述性、说明性、议论性等语言材料的写作，字数不低于600字。用词恰当，句式正确，内容完整，表达通顺、连贯。能够运用常见的修辞方法。能够完成多种应用文体写作，格式正确，表达规范。',
  tr:'具备一般的翻译能力，能够就本级话题任务内容进行翻译，内容完整，符合中文表达习惯，能够对翻译中涉及的文化内容进行处理。能够完成非正式场合的口译任务，表达顺畅，能够及时纠正或重译。能够翻译常见的叙述性、说明性、议论性等书面语言材料，译文准确。'},
 '7':{say:'能够运用高等语言量化指标的音节、词汇和语法，完成本级所涉及的话题表达和交际任务。具备初步的语篇表达能力，能够灵活使用复杂的句式表达个人见解，进行讨论或辩论，内容较为充实，表达流畅，语句连贯，逻辑性强。发音准确，语调自然。能够根据交际场景表达方式，语言表达得体。能够使用修辞手段增强口头表达效果，体现一定的跨文化交际意识。',
  write:'能够手写高等语言量化指标要求书写的汉字。能够撰写一定篇幅的应用文、说明文、议论文和专业论文。观点基本明确，层次基本清晰，语句通顺，格式正确，表达得体，符合逻辑。能够正确运用多种修辞方法。',
  tr:'具备初步的专业翻译能力，能够就本级话题任务内容进行翻译，内容完整准确。能够完成正式场合的交替传译和陪同口译任务，表达流畅。能够翻译一定篇幅的应用文、说明文、议论文等，译文基本忠实原文，格式正确。'},
 '8':{say:'能够运用高等语言量化指标的音节、词汇和语法，完成本级所涉及的话题表达和交际任务。具备较好的语篇表达能力和灵活运用语言的能力。能够进行演讲、即兴发言或答辩，充分而得体地表达自己的见解和思想，发音准确，语调自然，表达流畅，逻辑性强。能够恰当运用修辞手段增强口头表达效果，体现一定的跨文化交际能力。',
  write:'能够手写高等语言量化指标要求书写的汉字。能够撰写篇幅较长的应用文、说明文、议论文和专业论文。观点明确，层次清晰，语句流畅，格式正确，表达得体，逻辑清楚。能够正确运用比较丰富的成语、习用语和多种修辞方法。',
  tr:'具备基本的专业翻译能力，能够就本级话题任务内容进行翻译，内容完整准确。能够完成正式场合专业内容的交替传译，表达流畅，符合中文表达习惯。能够翻译篇幅较长的应用文、说明文、议论文等，译文准确，修辞手段和语言风格忠实原文。'},
 '9':{say:'能够运用高等语言量化指标的音节、词汇和语法，完成本级所涉及的话题表达和交际任务。具备良好的语篇表达能力和灵活运用语言的能力。能够完整准确、流畅得体地表达思想和见解，内容充实，逻辑严密。发音准确，语调自然。能够灵活运用修辞手段增强口头表达效果，体现较强的跨文化交际能力。',
  write:'能够手写高等语言量化指标要求书写的汉字。能够完成学位论文及多种文体的写作。观点明确，语篇连贯，格式正确，表达得体，逻辑性强。能够正确使用各种复杂句式、综合运用多种修辞方法，言之有物，富有文采。',
  tr:'具备专业翻译能力，能够熟练地就本级话题任务内容进行翻译，内容完整准确。能够完成正式场合专业内容的同声传译任务，表达流畅。能够翻译各种文体的文章，译文通顺，格式正确，语篇连贯，修辞手段和语言风格忠实原文。'}
};
const T=(ko,en,zh)=>({ko,en,zh});
// four dimensions per kind; points add up to 10
const DIMS={
 write:[
  {key:'task',max:3,name:T('과제·내용','Task and content','任务与内容'),what:T('요구한 내용(주어진 단어, 그림, 질문의 모든 점)을 다 다루고 글자 수를 채웠는가','Covers everything asked (given words, the pictures, every point of the question) and reaches the length','是否完成全部要求（指定词语、图片、题目的每个要点），字数是否达到')},
  {key:'accuracy',max:3,name:T('어휘·어법 정확성','Accuracy','用词与语法'),what:T('단어를 알맞게 쓰고 문장·어순·글자가 바른가','Words used correctly; sentences, word order and characters correct','用词是否恰当，句式、语序、汉字是否正确')},
  {key:'coherence',max:2,name:T('구성·연결','Organisation','连贯与组织'),what:T('글이 통하고 앞뒤가 이어지며 순서·논리가 분명한가','Reads smoothly, ideas connect, clear order and logic','表达是否通顺、连贯，层次和逻辑是否清楚')},
  {key:'range',max:2,name:T('표현의 폭','Range','表达丰富度'),what:T('이 급수에 맞는 복잡한 문형과 다양한 어휘를 쓰는가','Uses sentence patterns and vocabulary of this level, with variety','是否使用符合本级的较复杂句式，词语和句式是否有变化')}],
 speak:[
  {key:'task',max:3,name:T('과제·내용','Task and content','任务与内容'),what:T('들은 내용·그림·질문을 다 다루고 주어진 시간에 맞는 양을 말했는가','Covers what was heard, the picture or the question, enough for the time given','是否完整回应听到的内容、图片或问题，内容量是否符合答题时间')},
  {key:'accuracy',max:3,name:T('어휘·어법 정확성','Accuracy','用词与语法'),what:T('단어와 문장이 바른가 (발음은 글로 채점해 보지 않음)','Words and sentences correct (pronunciation is not marked from text)','用词和句子是否正确（根据文字评分，不评发音）')},
  {key:'coherence',max:2,name:T('연결·논리','Coherence','连贯与逻辑'),what:T('한 단락으로 이어서 말하고 앞뒤가 논리적으로 이어지는가','Speaks in connected stretches; ideas follow logically','能否成段表达，前后是否连贯、有逻辑')},
  {key:'range',max:2,name:T('표현의 폭','Range','表达丰富度'),what:T('이 급수에 맞는 복잡한 문형과 알맞은 어휘를 쓰는가','Uses sentence patterns and vocabulary of this level, appropriately','是否使用符合本级的较复杂句式，用词是否恰当、得体')}],
 translate:[
  {key:'meaning',max:4,name:T('뜻 전달','Meaning','忠实完整'),what:T('원문의 뜻을 빠짐없이 바르게 옮겼는가','All of the source meaning, correctly','是否完整、准确地传达原文意思')},
  {key:'accuracy',max:3,name:T('어휘·어법 정확성','Accuracy','用词与语法'),what:T('단어 선택과 문장·글자가 바른가','Word choice, sentences and characters correct','用词、句式、汉字是否正确')},
  {key:'natural',max:3,name:T('자연스러운 중국어','Natural Chinese','符合中文习惯'),what:T('직역이 아니라 중국어다운 표현으로 매끄러운가','Reads as natural Chinese, not word for word','是否通顺，符合中文表达习惯，而不是逐字直译')}]
};
const BANDS=T('만점: 기준을 다 충족 · 중간: 대체로 충족, 실수 몇 개 · 낮음: 일부만 충족 · 0: 거의 못 함, 빈 답, 주제와 무관',
 'Full: meets it · Middle: mostly, a few slips · Low: only partly · 0: hardly at all, blank or off topic',
 '满分：完全达到 · 中档：基本达到，有少量错误 · 低档：部分达到 · 0分：基本未达到、空白或离题');
const lv=l=>{l=String(l||'5');return l.includes('-')?'7':l;}; // 7-9 is marked by the 七级 text
const stdOf=(level,kind)=>{const s=STD[lv(level)]||STD['5'];return kind==='speak'?s.say:kind==='translate'?(s.tr||s.write):s.write;};
const stdHead=(level,kind)=>{const l=String(level||'5');return `《国际中文教育中文水平等级标准》${l.includes('-')?'七—九级（以七级为准）':'一二三四五六七八九'[+lv(l)-1]+'级'} ${kind==='speak'?'说':kind==='translate'?'译':'写'}`;};
function prompt(level,kind){
 const d=DIMS[kind]||DIMS.write;
 return `Mark against the new HSK (HSK 3.0) standard for level ${String(level).replace('-','–')}. Official level description (${stdHead(level,kind)}):\n${stdOf(level,kind)}\n`+
 `The standard describes what a learner at this level can do in general; the length and points the task itself asks for decide task completion (do not require the standard's general word counts).\n`+
 `Score these dimensions (integers): ${d.map(x=>`"${x.key}" 0-${x.max}: ${x.what.en}`).join('; ')}. Full marks = meets it for this level; middle = mostly, a few slips; low = only partly; 0 = hardly at all, blank or off topic. "score" is their sum (0-10).`;
}
function read(j,kind){ // per-dimension points from the marker's JSON, or null
 const d=DIMS[kind]||DIMS.write,s=j&&j.scores;if(!s||typeof s!=='object')return null;
 const out={};for(const x of d){const n=Math.round(Number(s[x.key]));if(!Number.isFinite(n))return null;out[x.key]=Math.max(0,Math.min(x.max,n));}return out;
}
const sum=s=>Object.values(s).reduce((a,b)=>a+b,0);
function h(tag,attrs,...kids){const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs||{}))if(v!=null)k==='class'?n.className=v:n.setAttribute(k,v);kids.flat(9).forEach(c=>c!=null&&c!==false&&n.append(c instanceof Node?c:String(c)));return n;}
// the criteria, folded: dimensions with their points and the official level text
function view(level,kind){
 const d=DIMS[kind]||DIMS.write;
 return h('details',{class:'hsk-rubric'},h('summary',{},L3(T('채점 기준 보기','Marking criteria','评分标准'))),
  h('table',{},h('tbody',{},d.map(x=>h('tr',{},h('th',{},L3(x.name)),h('td',{class:'pt'},`${x.max}${L3(T('점','','分'))}`),h('td',{},L3(x.what)))))),
  h('p',{class:'bands'},L3(BANDS)),
  h('p',{class:'std-head'},stdHead(level,kind)),h('p',{class:'std',lang:'zh-CN'},stdOf(level,kind)),
  h('p',{class:'note'},L3(T('새 HSK는 문항별 채점표를 공개하지 않았습니다. 이 기준은 교육부·국가어위의 《国际中文教育中文水平等级标准》(GF0025-2021)의 급수별 설명으로 만든 것이고, 과제가 요구한 글자 수·내용이 우선합니다.',
   'The new HSK has not published item scoring sheets. These criteria are built from the level descriptions of the official Standard (GF0025-2021); the length and points the task asks for come first.',
   '新HSK尚未公布逐题评分细则。本标准依据教育部、国家语委《国际中文教育中文水平等级标准》（GF0025-2021）的等级描述制定，以题目要求的字数和内容为准。'))));
}
// one row per dimension: name, bar, points
function scores(mark,kind){
 const d=DIMS[kind]||DIMS.write;if(!mark||!mark.dims)return null;
 return h('ul',{class:'hsk-dims'},d.map(x=>{const v=mark.dims[x.key]??0;return h('li',{},h('span',{class:'n'},L3(x.name)),h('span',{class:'bar'},h('i',{style:`width:${v/x.max*100}%`})),h('b',{},`${v} / ${x.max}`));}));
}
/* ---------- feedback beyond the score: what went well, each mistake with its fix, the changes marked, a stronger answer ---------- */
// asked of the marker with every mark (the screens add it to their own instructions)
function extra(langName){
 return `\nAlso add to the JSON: "good": "one sentence on what the learner did well", "errors": [up to 5 of {"wrong": "the exact words from the learner's answer", "right": "the corrected words", "why": "a short reason"}], "better": "the learner's answer rewritten as a strong answer at this level: keep their ideas and order, use richer words, sentence patterns and connectors of this level; for a one-sentence task, one better sentence; if the answer misses the task (off topic, or a required word or point left out), write a short answer that does the task instead".`+
  ` Write summary, good, every why and tips as whole sentences in ${langName}, quoting Chinese words inside them only where needed. Put the keys in this order: score, scores, summary, good, errors, corrected, tips, better.`;
}
function more(j){ // good, errors and better from the marker's JSON
 const s=v=>typeof v==='string'?v.trim():'';
 return {good:s(j?.good),better:s(j?.better),errors:(Array.isArray(j?.errors)?j.errors:[]).map(e=>({wrong:s(e?.wrong),right:s(e?.right),why:s(e?.why)})).filter(e=>e.wrong||e.right).slice(0,5)};
}
// the learner's answer against the corrected one, character by character: runs of [kind, text], kind '=' same, '-' taken out, '+' put in
function diff(a,b){
 a=Array.from(a);b=Array.from(b);let p=0;while(p<a.length&&p<b.length&&a[p]===b[p])p++;
 let e=0;while(e<a.length-p&&e<b.length-p&&a[a.length-1-e]===b[b.length-1-e])e++;
 const x=a.slice(p,a.length-e),y=b.slice(p,b.length-e),n=x.length,m=y.length;if(n*m>600000)return null;
 const w=m+1,L=new Uint16Array((n+1)*w);for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i*w+j]=x[i]===y[j]?L[(i+1)*w+j+1]+1:Math.max(L[(i+1)*w+j],L[i*w+j+1]);
 const out=[],put=(k,c)=>{const last=out[out.length-1];if(last&&last[0]===k)last[1]+=c;else out.push([k,c]);};
 a.slice(0,p).forEach(c=>put('=',c));let i=0,j=0;
 while(i<n&&j<m){if(x[i]===y[j]){put('=',x[i]);i++;j++;}else if(L[(i+1)*w+j]>=L[i*w+j+1])put('-',x[i++]);else put('+',y[j++]);}
 while(i<n)put('-',x[i++]);while(j<m)put('+',y[j++]);a.slice(a.length-e).forEach(c=>put('=',c));
 return out;
}
function changes(mine,fixed){const d=diff(mine,fixed);if(!d)return null;const same=d.filter(x=>x[0]==='=').reduce((n,x)=>n+Array.from(x[1]).length,0);if(same<Array.from(mine).length*.5)return null;return h('p',{class:'hsk-diff',lang:'zh-CN'},d.map(([k,t])=>k==='='?t:h(k==='-'?'del':'ins',{},t)));}
// everything after the score and summary, drawn the same on every screen (mock test, study screen, textbook, workbook)
function feedback(mark,kind){
 if(!mark)return null;const head=(ko,en,zh,small)=>h('p',{class:'hsk-fb-h'},L3(T(ko,en,zh)),small?h('small',{},L3(small)):null),out=[];
 if(mark.good)out.push(h('p',{class:'hsk-good'},h('b',{},L3(T('잘한 점','What went well','优点'))),' ',mark.good));
 if(mark.corrected&&mark.corrected!==mark.for){const c=mark.for?changes(mark.for,mark.corrected):null;
  if(c)out.push(h('div',{class:'hsk-fb'},head('고친 곳','Changes','修改之处',T(' (빨간 줄은 뺄 것, 초록은 넣을 것)',' (red: take out, green: put in)','（红色删去，绿色加上）')),c));
  out.push(h('div',{class:'hsk-fb'},head('고친 답','Corrected answer','修改后的答案'),h('p',{class:'hsk-zh',lang:'zh-CN'},mark.corrected)));}
 if(mark.errors?.length)out.push(h('div',{class:'hsk-fb'},head('틀린 곳','Mistakes','错误'),h('ul',{class:'hsk-errs'},mark.errors.map(e=>h('li',{},h('span',{class:'w',lang:'zh-CN'},e.wrong||'—'),' → ',h('span',{class:'r',lang:'zh-CN'},e.right||'—'),e.why?h('small',{},e.why):null)))));
 if(mark.tips?.length)out.push(h('div',{class:'hsk-fb'},head('고칠 점','To improve','改进建议'),h('ul',{},mark.tips.map(t=>h('li',{},t)))));
 if(mark.better)out.push(h('details',{class:'hsk-better'},h('summary',{},L3(kind==='speak'?T('더 좋은 답 보기','See a stronger answer','查看更好的回答'):T('더 잘 쓴 글 보기','See a stronger version','查看更好的写法'))),h('p',{class:'hsk-zh',lang:'zh-CN'},mark.better)));
 return out.length?h('div',{class:'hsk-more'},out):null;
}
window.HSKRubric={prompt,read,sum,view,scores,dims:k=>DIMS[k]||DIMS.write,extra,more,diff,feedback};
if(!document.getElementById('hsk-rubric-css'))document.head.append(Object.assign(document.createElement('style'),{id:'hsk-rubric-css',textContent:`
.hsk-rubric{margin:10px 0;border:1px solid #e0ece5;border-radius:12px;padding:8px 14px;background:#fbfdfc;font-size:14px}
.hsk-rubric summary{cursor:pointer;color:#087a55;font-weight:600}
.hsk-rubric table{width:100%;border-collapse:collapse;margin:8px 0}.hsk-rubric th,.hsk-rubric td{border-top:1px solid #e0ece5;padding:6px 8px;text-align:left;vertical-align:top}
.hsk-rubric th{white-space:nowrap;color:#223e36}.hsk-rubric .pt{white-space:nowrap;color:#087a55;font-weight:700}
.hsk-rubric .bands,.hsk-rubric .note{color:#5b7069;font-size:13px}.hsk-rubric .std-head{margin-top:8px;font-weight:600;color:#223e36}
.hsk-rubric .std{background:#f3fbf6;border-radius:8px;padding:8px 10px;line-height:1.7}
.hsk-dims{list-style:none;padding:0;margin:8px 0;display:grid;gap:5px}
.hsk-dims li{display:grid;grid-template-columns:9em 1fr 3.5em;align-items:center;gap:8px;font-size:14px}
.hsk-dims .bar{height:8px;border-radius:5px;background:#e0ece5;overflow:hidden}.hsk-dims .bar i{display:block;height:100%;background:#087a55;border-radius:5px}
.hsk-dims b{text-align:right;color:#223e36}
html.bk-dark .hsk-rubric{background:#17231e}
.hsk-more{display:grid;gap:10px;margin-top:8px}.hsk-more p{margin:0}
.hsk-good b,.hsk-fb-h{color:#087a55;font-weight:700}.hsk-fb-h{margin:0 0 4px!important}.hsk-fb-h small{font-weight:400;color:#5b7069}
.hsk-diff,.hsk-zh{line-height:1.9;font-size:16px;white-space:pre-wrap}
.hsk-diff del{color:#c0392b;background:rgba(192,57,43,.1);text-decoration:line-through}.hsk-diff ins{color:#087a55;background:rgba(8,122,85,.12);text-decoration:none;border-bottom:2px solid #087a55}
.hsk-errs{margin:0;padding-left:20px}.hsk-errs li{margin:3px 0}.hsk-errs .w{color:#c0392b;text-decoration:line-through}.hsk-errs .r{color:#087a55;font-weight:600}.hsk-errs small{display:block;color:#5b7069;font-size:13px}
.hsk-better{border:1px solid #e0ece5;border-radius:10px;padding:6px 12px}.hsk-better summary{cursor:pointer;color:#087a55;font-weight:600}
.hsk-better>summary,.hsk-rubric>summary{list-style:none}.hsk-better>summary::-webkit-details-marker,.hsk-rubric>summary::-webkit-details-marker{display:none}
.hsk-better>summary::before,.hsk-rubric>summary::before{content:'▸ '}.hsk-better[open]>summary::before,.hsk-rubric[open]>summary::before{content:'▾ '}.hsk-better p{margin-top:6px!important}`}));
})();
