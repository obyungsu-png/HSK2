/* In-site mock exams (모의시험 > 실전 모의고사, #mock) and the full-screen exam page (#exam-hsk1-1).
   The study version of the same papers (#review-hsk1-1) is drawn by review.js with the helpers in `kit` below.
   Exam content is one JSON file per paper in mock/. The test screen has the same frame, page division and Chinese labels
   as the official HSK 3.0 online demo (checked 2026-12-14); logo, background art, questions and pictures are our own. Uses app.js globals at call time. */
(()=>{
'use strict';
// Papers on the picker. To add one: put mock/<id>.json in place and add a line here.
const EXAMS=[{id:'hsk1-1',level:'1',no:1,items:40,minutes:35,total:200},{id:'hsk1-2',level:'1',no:2,items:40,minutes:35,total:200},{id:'hsk1-3',level:'1',no:3,items:40,minutes:35,total:200},{id:'hsk1-4',level:'1',no:4,items:40,minutes:35,total:200},{id:'hsk1-5',level:'1',no:5,items:40,minutes:35,total:200},{id:'hsk1-6',level:'1',no:6,items:40,minutes:35,total:200},{id:'hsk1-7',level:'1',no:7,items:40,minutes:35,total:200},{id:'hsk1-8',level:'1',no:8,items:40,minutes:35,total:200},{id:'hsk1-9',level:'1',no:9,items:40,minutes:35,total:200},{id:'hsk1-10',level:'1',no:10,items:40,minutes:35,total:200},{id:'hsk2-1',level:'2',no:1,items:60,minutes:55,total:300},{id:'hsk2-2',level:'2',no:2,items:60,minutes:55,total:300},{id:'hsk2-3',level:'2',no:3,items:60,minutes:55,total:300},{id:'hsk2-4',level:'2',no:4,items:60,minutes:55,total:300},{id:'hsk2-5',level:'2',no:5,items:60,minutes:55,total:300},{id:'hsk2-6',level:'2',no:6,items:60,minutes:55,total:300},{id:'hsk2-7',level:'2',no:7,items:60,minutes:55,total:300},{id:'hsk2-8',level:'2',no:8,items:60,minutes:55,total:300},{id:'hsk2-9',level:'2',no:9,items:60,minutes:55,total:300},{id:'hsk2-10',level:'2',no:10,items:60,minutes:55,total:300},
 {id:'hsk3-1',level:'3',no:1,items:70,minutes:78,total:300},{id:'hsk3-2',level:'3',no:2,items:70,minutes:78,total:300},{id:'hsk3-3',level:'3',no:3,items:70,minutes:78,total:300},{id:'hsk3-4',level:'3',no:4,items:70,minutes:78,total:300},{id:'hsk3-5',level:'3',no:5,items:70,minutes:78,total:300},{id:'hsk3-6',level:'3',no:6,items:70,minutes:78,total:300},{id:'hsk3-7',level:'3',no:7,items:70,minutes:78,total:300},{id:'hsk3-8',level:'3',no:8,items:70,minutes:78,total:300},{id:'hsk3-9',level:'3',no:9,items:70,minutes:78,total:300},{id:'hsk3-10',level:'3',no:10,items:70,minutes:78,total:300},{id:'hsk4-1',level:'4',no:1,items:70,minutes:80,total:300},{id:'hsk4-2',level:'4',no:2,items:70,minutes:80,total:300},{id:'hsk4-3',level:'4',no:3,items:70,minutes:80,total:300},{id:'hsk4-4',level:'4',no:4,items:70,minutes:80,total:300},{id:'hsk4-5',level:'4',no:5,items:70,minutes:80,total:300},{id:'hsk4-6',level:'4',no:6,items:70,minutes:80,total:300},{id:'hsk4-7',level:'4',no:7,items:70,minutes:80,total:300},{id:'hsk4-8',level:'4',no:8,items:70,minutes:80,total:300},{id:'hsk4-9',level:'4',no:9,items:70,minutes:80,total:300},{id:'hsk4-10',level:'4',no:10,items:70,minutes:80,total:300},{id:'hsk5-1',level:'5',no:1,items:72,minutes:105,total:300},{id:'hsk5-2',level:'5',no:2,items:72,minutes:105,total:300},{id:'hsk5-3',level:'5',no:3,items:72,minutes:105,total:300},{id:'hsk5-4',level:'5',no:4,items:72,minutes:105,total:300},{id:'hsk5-5',level:'5',no:5,items:72,minutes:105,total:300},{id:'hsk5-6',level:'5',no:6,items:72,minutes:105,total:300},{id:'hsk5-7',level:'5',no:7,items:72,minutes:105,total:300},{id:'hsk5-8',level:'5',no:8,items:72,minutes:105,total:300},{id:'hsk5-9',level:'5',no:9,items:72,minutes:105,total:300},{id:'hsk5-10',level:'5',no:10,items:72,minutes:105,total:300},
 {id:'hsk6-1',level:'6',no:1,items:82,minutes:120,total:300},{id:'hsk6-2',level:'6',no:2,items:82,minutes:120,total:300},{id:'hsk6-3',level:'6',no:3,items:82,minutes:120,total:300},{id:'hsk6-4',level:'6',no:4,items:82,minutes:120,total:300},{id:'hsk6-5',level:'6',no:5,items:82,minutes:120,total:300},{id:'hsk6-6',level:'6',no:6,items:82,minutes:120,total:300},{id:'hsk6-7',level:'6',no:7,items:82,minutes:120,total:300},{id:'hsk6-8',level:'6',no:8,items:82,minutes:120,total:300},{id:'hsk6-9',level:'6',no:9,items:82,minutes:120,total:300},{id:'hsk6-10',level:'6',no:10,items:82,minutes:120,total:300},{id:'hsk7-9-1',level:'7-9',no:1,items:91,minutes:200,total:500},{id:'hsk7-9-2',level:'7-9',no:2,items:91,minutes:200,total:500},
 {id:'hsk3s-1',level:'3',no:1,items:15,minutes:15,total:100,oral:true},{id:'hsk3s-2',level:'3',no:2,items:15,minutes:15,total:100,oral:true},{id:'hsk3s-3',level:'3',no:3,items:15,minutes:15,total:100,oral:true},{id:'hsk3s-4',level:'3',no:4,items:15,minutes:15,total:100,oral:true},{id:'hsk3s-5',level:'3',no:5,items:15,minutes:15,total:100,oral:true},{id:'hsk4s-1',level:'4',no:1,items:5,minutes:20,total:100,oral:true},{id:'hsk4s-2',level:'4',no:2,items:5,minutes:20,total:100,oral:true},{id:'hsk4s-3',level:'4',no:3,items:5,minutes:20,total:100,oral:true},{id:'hsk4s-4',level:'4',no:4,items:5,minutes:20,total:100,oral:true},{id:'hsk4s-5',level:'4',no:5,items:5,minutes:20,total:100,oral:true},
 {id:'hsk5s-1',level:'5',no:1,items:5,minutes:23,total:100,oral:true},{id:'hsk5s-2',level:'5',no:2,items:5,minutes:23,total:100,oral:true},{id:'hsk5s-3',level:'5',no:3,items:5,minutes:23,total:100,oral:true},{id:'hsk5s-4',level:'5',no:4,items:5,minutes:23,total:100,oral:true},{id:'hsk5s-5',level:'5',no:5,items:5,minutes:23,total:100,oral:true},{id:'hsk6s-1',level:'6',no:1,items:5,minutes:23,total:100,oral:true},{id:'hsk6s-2',level:'6',no:2,items:5,minutes:23,total:100,oral:true},{id:'hsk6s-3',level:'6',no:3,items:5,minutes:23,total:100,oral:true},{id:'hsk6s-4',level:'6',no:4,items:5,minutes:23,total:100,oral:true},{id:'hsk6s-5',level:'6',no:5,items:5,minutes:23,total:100,oral:true},
 {id:'hsk2w-1',level:'2',no:1,items:10,minutes:10,total:100,only:'writing'},{id:'hsk3w-1',level:'3',no:1,items:10,minutes:20,total:100,only:'writing'},{id:'hsk4w-1',level:'4',no:1,items:6,minutes:25,total:100,only:'writing'},{id:'hsk5w-1',level:'5',no:1,items:2,minutes:40,total:100,only:'writing'},{id:'hsk6w-1',level:'6',no:1,items:2,minutes:45,total:100,only:'writing'}];
// Papers marked only:'writing' are the writing section of a level by itself, for practice (there is no such separate test).
// Items, types, minutes and minimum lengths from the official sample papers (HSK2_yj_1110.pdf … HSK6_yj_1110.pdf, checked 2026-12-16):
// 2: 5+5, 10 min; 3: 5+5, 20 min; 4: 5 sentences + 80 characters, 25 min; 5: four pictures 100 + topic 200, 40 min; 6: practical text 150 + opinion 300, 45 min.
// Level 1: listening 20 (about 12 min), reading 20 (20 min), 200 points, 120 to pass — chinesetest.cn/HSK/1, checked 2026-12-13.
// Level 2: listening 25 (about 17 min), reading 25 (25 min), writing 10 (10 min), 300 points, 180 to pass — chinesetest.cn/HSK/2, checked 2026-12-13.
// Levels 3–9: items and minutes from chinesetest.cn/HSK/3 … /7-9 (checked 2026-12-13); 3 and 4 pass at 180, no pass mark is published for 5 and up.
// Speaking 5 and 6 (a test of its own): retell 2, picture 1, questions 2; 23 min including 10 min to prepare, 100 points, 60 to pass — chinesetest.cn/HSKK/3 and /4, checked 2026-12-16.
// Time per item from the official sample papers (HSK9_yj_1110.pdf, HSK10_yj_1110.pdf, checked 2026-12-16): retell 1:30; picture 3:00 to prepare + 2:00; questions 3:30 + 2:30 each.
// Speaking 3: repeat 8 (0:10 each), pictures 5 (0:15 each), questions 2 (3:00 to prepare + 1:30), 15 min. Speaking 4: retell 2 (0:40), picture 1 (3:00 + 2:00), questions 2 (3:30 + 2:00), 20 min — chinesetest.cn/HSKK/1, /2 and the official sample papers, checked 2026-12-16.
// Grouping of questions, number of plays and checking time compared with the official demo (hsk3demo.chinesetest.cn) on 2026-12-14.
const RESULTS='hsk-mock-results',RUN='hsk-mock-run',NAME='hsk-mock-name',SIZE='hsk-mock-size',PINYIN='hsk-mock-pinyin',GAP=8;
const store={get(s,k){try{return JSON.parse(s.getItem(k));}catch{return null;}},set(s,k,v){try{if(v==null)s.removeItem(k);else s.setItem(k,JSON.stringify(v));}catch{}}};
const LET='ABCDEFG',ZHN=['一','二','三','四'];
let root=null,stage=null,exam=null,meta=null,run=null,screen='intro',token=0,timer=null,playing=null,heard=false,reviewAll=false;
const tapes={}; // recordings of spoken answers: kept in memory only, never saved or sent
const cache={};

/* ---------- data ---------- */
async function load(id){
 if(cache[id])return cache[id];
 const res=await fetch(`mock/${id}.json`,{cache:'no-cache'});if(!res.ok)throw new Error('Mock exam HTTP '+res.status);
 const d=await res.json();let n=0;
 d.pinyin||={};d.times||={reading:d.readMinutes,writing:d.writeMinutes}; // minutes per section after listening
 // A group is one passage or recording shared by several questions.
 d.parts.forEach(p=>{if(p.groups)p.items=p.groups.flatMap(x=>x.items.map(q=>Object.assign(q,{group:x})));});
 d.heads=[];d.parts.forEach(p=>{if(!p.cont)d.heads.push({section:p.section,no:d.heads.filter(x=>x.section===p.section).length,from:n+1,items:[]}); // a block marked cont belongs to the part before it
  const head=p.head=d.heads.at(-1);p.no=head.no;p.from=n+1;if(p.ex)p.ex.part=p;p.items.forEach(q=>{q.n=++n;q.part=p;head.items.push(q);});p.to=head.to=n;});
 d.parts.forEach(p=>p.groups?.forEach(x=>{x.from=x.items[0].n;x.to=x.items.at(-1).n;}));
 d.sections=[...new Set(d.parts.map(p=>p.section))];
 d.items=d.parts.flatMap(p=>p.items);return cache[id]=d;
}
const title=m=>m.only?tx(`HSK ${m.level}급 쓰기 ${m.no}회`,`HSK Level ${m.level} writing test ${m.no}`,`HSK ${m.level}级${/^[23]$/.test(m.level)?'书写':'写作'}（${m.no}）`):m.oral?tx(`HSK 스피킹 ${m.level}급 모의고사 ${m.no}회`,`HSK Speaking Level ${m.level} mock test ${m.no}`,`HSK口语（${LEVEL[m.level]}）模拟考试（${m.no}）`):tx(`HSK ${m.level.replace('-','~')}급 모의고사 ${m.no}회`,`HSK Level ${m.level} mock test ${m.no}`,`HSK ${m.level}级模拟考试（${m.no}）`);
const SEC={listening:['듣기','Listening','听力'],reading:['독해','Reading','阅读'],writing:['쓰기','Writing','书写'],translation:['번역','Translation','翻译'],speaking:['말하기','Speaking','口语']};
const secZh=s=>s==='writing'&&!/^[123]$/.test(meta.level)?'写作':SEC[s][2]; // 书写 up to level 3, 写作 from level 4
const secName=s=>tx(...SEC[s]);
const partName=p=>tx(`제${p.no+1}부분`,`Part ${p.no+1}`,`第${ZHN[p.no]}部分`);
const g=(ko,en,zh)=>({ko,en,zh}); // app.js (tri) loads after this file
const GUIDE={
 listening:{pic3:g('듣고 내용에 맞는 그림을 고르세요.','Listen and choose the matching picture.','听录音，选择正确的图片。'),
  txt3:g('질문을 듣고 알맞은 대답을 고르세요.','Listen to the question and choose the right reply.','听问题，选择正确的回答。'),
  pool:g('대화를 듣고 A~F 중 알맞은 그림을 고르세요.','Listen to the dialogue and choose the matching picture from A–F.','听对话，从A–F中选择正确的图片。'),
  talk:g('듣고 내용과 일치하는 것을 고르세요.','Listen and choose the statement that matches.','听录音，选出与所听内容一致的一项。'),
  tf:g('듣고 문장이 내용과 일치하면 √, 다르면 ×, 언급되지 않았으면 〇를 고르세요.','Listen. Choose √ if the statement matches, × if it does not, 〇 if it is not mentioned.','听录音，判断句子是否符合原文。符合选√，不符合选×，没提到选〇。'),
  mix:g('듣고 알맞은 답을 고르거나 빈칸을 채우세요.','Listen, then choose the answer or fill in the blank.','听录音，选出或填上正确答案。'),
  ask3:g('내용과 질문을 듣고 알맞은 답을 고르세요.','Listen to the passage and the question, then choose the answer.','听录音和问题，选择正确的答案。')},
 reading:{pool:g('문장을 읽고 A~F 중 알맞은 그림을 고르세요.','Read the sentence and choose the matching picture from A–F.','读句子，从A–F中选择正确的图片。'),
  reply:g('A~F 중 알맞은 대답을 고르세요.','Choose the right reply from A–F.','从A–F中选择正确的回答。'),
  blank:g('빈칸에 들어갈 단어를 A~F 중에서 고르세요.','Choose the word for the blank from A–F.','从A–F中选择合适的词语填空。'),
  ask3:g('글을 읽고 질문에 알맞은 답을 고르세요.','Read the passage and answer the question.','读短文，选择正确的答案。'),
  cloze:g('빈칸에 들어갈 알맞은 말을 고르세요.','Choose the right words for each blank.','选择合适的词语或句子填空。'),
  insert:g('빈칸에 들어갈 문장을 보기에서 고르세요. 보기가 빈칸보다 많으면 하나는 쓰지 않습니다.','Choose the sentence for each blank. If there is one sentence too many, it is not used.','选句填空。如果选项比空格多，其中一句为干扰项，需排除。'),
  order:g('단락의 순서가 섞여 있습니다. 바른 순서로 맞추세요.','The paragraphs are out of order. Put them in the right order.','下列语段的顺序已被打乱，请重新排序。'),
  short:g('글을 읽고 10자 이내로 답하세요.','Read the passage and answer in 10 characters or fewer.','读文章，回答问题，答案不超过十个字。')},
 writing:{component:g('병음을 보고 한자의 빠진 부분을 A~F 중에서 고르세요.','Look at the pinyin and choose the missing part of the character from A–F.','看拼音，从A–F中选择汉字缺少的部分。'),
  hanzi:g('병음을 보고 빈칸에 들어갈 한자를 입력하세요. 중국어 입력기가 필요합니다.','Type the character for the pinyin. You need a Chinese keyboard.','看拼音，输入汉字。需要使用中文输入法。'),
  sent:g('그림을 보고 주어진 단어를 넣어 문장을 쓰세요.','Write a sentence about the picture using the given word.','看图，用词造句。'),
  essay:g('조건에 맞게 글을 쓰세요.','Write a text that meets the requirements.','按要求写短文。')},
 translation:{essay:g('다음 글을 중국어로 번역해 쓰세요.','Translate the text into written Chinese.','请将下列材料译写成中文。'),
  speak:g('다음 글을 중국어로 말해 보세요.','Interpret the text into spoken Chinese.','口译：请用中文说出下列材料的内容。')},
 speaking:{speak:g('자료를 보고 물음에 중국어로 말해 보세요.','Use the material and answer aloud in Chinese.','根据材料，用中文口头回答。'),
  repeat:g('문장을 듣고 그대로 따라 말하세요.','Listen to each sentence and repeat it.','听后重复：请听句子，然后重复一遍。'),
  retell:g('이야기를 듣고 들은 내용을 중국어로 다시 말하세요.','Listen, then retell what you heard in Chinese.','听后复述：请听录音，然后复述所听到的内容。'),
  picture:g('그림을 보고 중국어로 말하세요.','Look at the picture and speak in Chinese.','看图说话：请根据图片说一段话。'),
  answer:g('질문을 읽고 중국어로 대답하세요.','Read the question and answer in Chinese.','回答问题：请读问题并回答。')}};
const guide=p=>GUIDE[p.section][p.task||p.type]; // speaking tests name the task, since every item there is of the type 'speak'

/* ---------- text with pinyin, pictures ---------- */
const plain=t=>t.replace(/ /g,'');
const han=(t,py)=>el('span',{class:'ex-zh',lang:'zh-CN'},t.split(' ').map((w,i,a)=>{if(w==='（'&&a[i+1]==='）')return py?el('ruby',{},'（　　）',el('rt',{class:'keep'},py)):'（　　）';if(w==='）'&&a[i-1]==='（')return '';const p=exam.pinyin[w];return p?el('ruby',{},w,el('rt',{},p)):w;}));
const pic=x=>el('span',{class:'ex-pic'+([...x.replace(/️/g,'')].length>1?' many':'')},x); // emoji for now; readable by screen readers
// An array shows the same kind of thing several times (two books, three books).
const picture=src=>Array.isArray(src)||/\.(png|jpe?g|webp|svg)$/i.test(src)?el('span',{class:'ex-photo'},[].concat(src).map(x=>el('img',{src:x,alt:''}))):pic(src);

/* ---------- sound ---------- */
const voices=()=>('speechSynthesis' in window?speechSynthesis.getVoices():[]).filter(v=>/^(zh[-_]CN|cmn)/i.test(v.lang));
const isMale=v=>/kangkang|yunyang|yunxi|yunjian|yunxia|\bmale\b/i.test(v.name);
function pick(who){const all=voices(),male=all.find(isMale),female=all.find(v=>!isMale(v));
 return who==='m'?(male?{voice:male,pitch:1}:{voice:female,pitch:.7}):(female?{voice:female,pitch:1.05}:{voice:male,pitch:1.35});}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let pace=.8,keep=null,file=null; // keep: Chrome may drop an utterance nothing refers to
// Recorded voices (AI, made with Kokoro, Apache 2.0): one mp3 per spoken line in mock/audio, named after a hash of speaker + text.
// index.json lists them. A line that is new or has been edited has no file and is read by the browser voice instead.
let recorded=null;
const loadVoices=async()=>recorded||=await fetch('mock/audio/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(a=>new Set(a)).catch(()=>new Set());
function hash(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36);}
const voiceFile=(text,who)=>{const h=hash(who+plain(text));return recorded?.has(h)?'mock/audio/'+h+'.mp3':'';};
const canSpeak=()=>voices().length>0||!!recorded?.size||HSKVoice.on;
// A line is read by its recording, else by the AI voice from the server (voice.js), else by the device's own voice.
const fetched=(text,who)=>HSKVoice.get(exam.id,who,plain(text));
async function sounded(text,who){const mine=token;let f=voiceFile(text,who);if(!f&&HSKVoice.on){HSKVoice.unlock(deck||=new Audio());f=await fetched(text,who);if(mine!==token)return true;}return !!f&&(await playFile(f)||mine!==token);}
async function say(text,who){if(!await sounded(text,who))await read(text,who);}
function read(text,who){return new Promise(resolve=>{
 if(!voices().length){setTimeout(resolve,600);return;}
 const u=keep=new SpeechSynthesisUtterance(text),{voice,pitch}=pick(who);u.lang='zh-CN';if(voice)u.voice=voice;u.pitch=pitch;u.rate=pace;
 const guard=setTimeout(resolve,4000+text.length*700);u.onend=u.onerror=()=>{clearTimeout(guard);resolve();};speechSynthesis.speak(u);});}
// One player for everything: phones only let an element make sound after it was started by a tap. Resolves false when the file cannot play.
let deck=null,stopped=null;
const playFile=src=>new Promise(resolve=>{file=deck||=new Audio();const end=ok=>{if(stopped===end)stopped=null;deck.onended=deck.onpause=deck.onerror=null;resolve(ok);};stopped?.(true);stopped=end;
 deck.src=src;deck.playbackRate=deck.defaultPlaybackRate=/^(mock\/audio\/|blob:)/.test(src)?pace/.8:1;deck.onended=()=>end(true);deck.onerror=()=>end(false);deck.onpause=()=>{if(deck.paused&&!deck.ended)end(true);};deck.play().catch(()=>{if(stopped===end)end(false);});});
function hush(){token++;if('speechSynthesis' in window)speechSynthesis.cancel();file?.pause();stopped?.(true);file=null;playing=null;}
const spoken=q=>q.said||q.group?.said;
async function tell(lines,t){
 lines.slice(1).forEach(([who,text])=>{const f=voiceFile(text,who);if(f)fetch(f).catch(()=>{});else fetched(text,who);}); // ready for the next speaker
 for(const [who,text] of lines)if(await sounded(text,who)){if(t!==token)return;await wait(350);if(t!==token)return;}else for(const s of plain(text).match(/[^。！？；]+[。！？；]*[”’]?/g)){await read(s,who);if(t!==token)return;await wait(200);if(t!==token)return;}} // sentence by sentence: long utterances get cut off
async function once(q,t,what='all'){
 const src=q.audio?q:!q.said&&q.group?.audio?q.group:null; // a recorded file replaces the browser voice
 if(what!=='ask'){if(src)await playFile(src.audio);else if(spoken(q))await tell(spoken(q),t);if(t!==token)return;}
 if(what!=='said'&&!(src&&src===q)&&q.q&&q.part.section==='listening'){await wait(400);if(t!==token)return;await say('问：'+plain(q.q),'a');}
}
async function replay(q){hush();const t=token;playing={n:q.n,pass:1};sound();await once(q,t);if(t===token){playing=null;sound();}}
// Exam mode: the recording runs by itself (twice up to level 3, once from level 4), then a pause to answer.
// A shared recording plays first, followed by its questions one by one.
async function runListening(){
 hush();const t=token,list=exam.items.filter(q=>q.part.section==='listening'),plays=Array.from({length:exam.plays||2},(_,i)=>i+1);let heardGroup=null;
 const follow=q=>{if(run.follow!==false&&run.i!==q.n-1){run.i=q.n-1;draw();}save();};
 for(;run.ai<list.length;run.ai++){
  const q=list[run.ai],shared=!q.said&&q.group;follow(q);
  if(shared&&heardGroup!==shared){heardGroup=shared;const span={n:q.n,to:shared.to};
   playing={...span,pass:1};sound();if(shared.said)fetched(...shared.said[0].slice().reverse());await say(`第${q.n}到${shared.to}题`,'a');if(t!==token)return;
   if(shared.items.some(x=>x.text))for(let s=15;s>0;s--){playing={...span,look:s};sound();await wait(1000);if(t!==token)return;}
   // Played twice, the recording comes back together with its questions (official Level 3 demo, 2026-12-14).
   for(const pass of plays){
    playing={...span,pass};sound();await once(q,t,'said');if(t!==token)return;await wait(900);if(t!==token)return;
    if(plays.length>1)for(const x of shared.items){follow(x);playing={n:x.n,pass};sound();await say(`第${x.n}题`,'a');if(t!==token)return;await wait(500);if(t!==token)return;await once(x,t,'ask');if(t!==token)return;
     for(let s=x.part.gap||exam.gap||GAP;s>0;s--){if(t!==token)return;playing={n:x.n,gap:s};sound();await wait(1000);}if(t!==token)return;run.follow=run.i===x.n-1;}
   }
   if(plays.length>1){run.ai+=shared.items.length-1;continue;}
  }
  if(!shared||q.q){playing={n:q.n,pass:1};sound();if(q.said)fetched(...q.said[0].slice().reverse());await say(`第${q.n}题`,'a');if(t!==token)return;await wait(500);if(t!==token)return;}
  if(shared){if(q.q)await once(q,t,'ask');}else for(const pass of plays){if(t!==token)return;playing={n:q.n,pass};sound();await once(q,t);if(t!==token)return;await wait(900);}
  if(t!==token)return;
  for(let s=q.part.gap||exam.gap||GAP;s>0;s--){if(t!==token)return;playing={n:q.n,gap:s};sound();await wait(1000);}
  if(t!==token)return;run.follow=run.i===q.n-1;
 }
 playing=null;startPhase(exam.checkMinutes?'check':after());
}

/* ---------- run ---------- */
const left=()=>run.end?Math.max(0,Math.round((run.end-Date.now())/1000)):0;
const save=()=>{if(run&&screen==='exam')store.set(sessionStorage,RUN,{...run,left:left()});};
const clock=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
function begin(mode){
 hush();const old=store.get(sessionStorage,RUN),resume=mode==='resume'&&old?.id===exam.id;
 run=resume?old:{id:exam.id,mode,phase:mode!=='exam'?'free':exam.oral?'oral':exam.sections[0]==='writing'?'writing':'listen',i:0,ai:0,ans:{},star:{},self:{},end:0,total:0};screen='exam';root.scrollTop=0;
 if(run.phase==='check'||exam.sections.includes(run.phase))startPhase(run.phase,run.left);else{draw();if(run.phase==='listen')runListening();if(run.phase==='oral')runOral();}
 clearInterval(timer);timer=setInterval(tick,500);
}
function startPhase(phase,secs){
 run.phase=phase;run.total=(phase==='check'?exam.checkMinutes:exam.times[phase])*60;run.end=Date.now()+(secs??run.total)*1000;
 if(phase!=='check'&&secs==null)run.i=exam.items.findIndex(q=>q.part.section===phase);
 save();draw();
}
function tick(){
 if(screen!=='exam'||!run.end)return;const s=left(),node=stage.querySelector('.ex-clock');
 if(node){node.textContent=clock(s);node.classList.toggle('low',s<=60);stage.querySelector('.ex-bar i').style.width=(100-100*s/run.total)+'%';}
 if(s<=0){closeDialog();if(after())startPhase(after());else submit();}
}
// Phases of exam mode: listen → check → each later section in order.
const here=()=>run.phase==='oral'?'speaking':run.phase==='listen'||run.phase==='check'?'listening':run.phase;
const after=()=>run.phase==='listen'&&exam.checkMinutes?null:exam.sections[exam.sections.indexOf(here())+1]||null;
const locked=q=>run.phase==='oral'?q.n-1!==run.ai:run.mode==='exam'&&q.part.section!==here(); // the speaking test moves on by itself, one question at a time
// How an item is answered: choice, tf, or typed/spoken. Sentences, essays, short answers and speech are marked by the learner.
const SELF=['short','sent','essay','speak'];
const kind=q=>q.part.type==='mix'?(typeof q.a==='string'?'fill':'choice'):['tf','hanzi',...SELF].includes(q.part.type)?q.part.type:'choice';
const bySelf=q=>SELF.includes(kind(q));
const given=q=>run.ans[q.n],norm=s=>String(s).replace(/[\s，。、！？,.!?]/g,'');
const credit=q=>bySelf(q)?run.self?.[q.n]||0:given(q)==null?0:typeof q.a==='string'?+[q.a,...(q.ok||[])].some(x=>norm(x)===norm(given(q))):+(given(q)===q.a);
const isRight=q=>credit(q)===1;
const mark=q=>given(q)==null?'':kind(q)==='hanzi'?given(q):kind(q)==='tf'?'√×〇'[given(q)]:typeof given(q)==='string'?'✓':LET[given(q)];
// Questions shown on one page, as in the official test: those that share a passage, a recording or a set of choices.
const mates=q=>q.group?q.group.items:q.part.pool||q.part.pics?q.part.items:[q];
const label=list=>list.length>1?`${list[0].n}-${list.at(-1).n}`:String(list[0].n);
const pagesOf=items=>items.filter(q=>mates(q)[0]===q).map(mates);
function go(i){const q=exam.items[i];if(!q||locked(q)||run.phase==='oral')return;if(run.mode==='free')hush();stopTape();run.i=i;if(run.phase==='listen')run.follow=q.n===playing?.n;save();draw();}
function focusOn(q){run.i=drawn=q.n-1;if(run.phase==='listen')run.follow=q.n===playing?.n;stage.querySelectorAll('.ex-one').forEach(n=>n.classList.toggle('now',+n.dataset.n===q.n));}
function answer(q,a){run.ans[q.n]=a;focusOn(q);save();draw();stage.querySelector(`.ex-one[data-n="${q.n}"] [data-a="${a}"]`)?.focus({preventScroll:true});}
function submit(){
 hush();stopTape();freeMic();clearInterval(timer);closeDialog();
 exam.items.forEach(q=>{if(kind(q)==='short'&&given(q)!=null&&norm(given(q))===norm(q.a))(run.self||={})[q.n]=1;}); // same words as the sample answer
 tally(true);
 store.set(sessionStorage,RUN,null);screen='result';reviewAll=false;draw();root.scrollTop=0;
}
// Each section counts 100; an item counts 1 unless it has a weight w. Called again when the learner marks their own writing.
function tally(fresh){
 run.score=Object.fromEntries(exam.sections.map(s=>{const all=exam.items.filter(q=>q.part.section===s),sum=f=>all.reduce((a,q)=>a+f(q),0);return [s,Math.round(100*sum(q=>credit(q)*(q.w||1))/sum(q=>q.w||1))];}));
 const all=store.get(localStorage,RESULTS)||{},past=all[exam.id]||[],row={total:Object.values(run.score).reduce((a,b)=>a+b,0),...run.score,date:fresh?new Date().toISOString():past[0]?.date,mode:run.mode};
 all[exam.id]=[row,...(fresh?past:past.slice(1))].slice(0,10);store.set(localStorage,RESULTS,all);
}

/* ---------- dialogs ---------- */
const btn=(label,fn,cls='')=>el('button',{type:'button',class:'ex-btn '+cls,onclick:fn},label);
function closeDialog(){root?.querySelector('dialog')?.remove();}
function dialog(head,body,...buttons){closeDialog();const d=el('dialog',{class:'ex-dialog','aria-label':head},el('h2',{},head),body,el('div',{class:'ex-dialog-foot'},...buttons));d.addEventListener('close',()=>d.remove());root.append(d);d.showModal();}
const shut=()=>btn(tx('닫기','Close','关闭'),closeDialog);
function notes(free=false){const keep=tx('답안과 점수는 이 기기의 브라우저에만 저장됩니다.','Answers and scores are stored only in this browser.','答案和分数仅保存在本浏览器中。');return el('ul',{class:'ex-notes'},(exam.oral?[
 free?tx('시간 제한 없이 한 문제씩 녹음하고 들어 볼 수 있습니다.','Record and replay one question at a time, with no timer.','没有时间限制，可以逐题录音并回放。'):tx('실전처럼 풀면 문제가 저절로 넘어가며 앞뒤로 옮겨 다닐 수 없습니다. 녹음은 한 번만 나옵니다. 준비 시간이 있는 문제는 준비가 끝난 뒤 삐 소리가 나면 말하세요.','In the real-test mode the questions move on by themselves and you cannot go back or skip ahead. Recordings play once. Where there is time to prepare, speak after the beep that follows it.','模拟实考会自动进入下一题，不能前后切换。录音只播放一遍。有准备时间的题目，准备结束后听到“嘀”声再回答。'),
 tx('문항 수와 준비·답변 시간은 공식 샘플 시험지와 같습니다.','The number of questions and the time to prepare and answer match the official sample paper.','题量、准备时间和答题时间与官方样卷相同。'),
 tx('마이크 사용을 허용해 주세요. 녹음은 저장하거나 보내지 않으며 화면을 닫으면 사라집니다.','Please allow the microphone. Recordings are not saved or sent, and are gone when you close the page.','请允许使用麦克风。录音不会保存或上传，关闭页面后即消失。'),
 tx('끝나면 내 녹음과 예시 답안을 비교해 직접 채점합니다. 말한 내용을 글자로 옮기면 AI 채점도 받을 수 있습니다.','Afterwards you compare your recording with a sample answer and mark it yourself. With what you said written out, the AI can mark it too.','结束后对照参考答案自行评分。把说的内容转成文字后，也可以让AI评分。'),keep]:[
 exam.sections[0]==='writing'?null:free?tx('듣기는 원하는 만큼 다시 들을 수 있습니다.','You can replay the listening items as often as you like.','听力可以反复播放。'):exam.plays===1?tx('듣기는 자동으로 한 번만 재생되고, 다시 들을 수 없습니다.','The listening plays once automatically and cannot be replayed.','听力自动播放一遍，不能重听。'):tx('듣기는 문항마다 두 번 자동으로 재생되고, 다시 들을 수 없습니다.','Each listening item plays twice automatically and cannot be replayed.','听力每题自动播放两遍，不能重听。'),
 free?tx('시간 제한이 없고, 영역을 자유롭게 오갈 수 있습니다.','There is no time limit, and you can move freely between sections.','没有时间限制，各部分之间可以自由切换。'):exam.sections[0]==='writing'?tx(`제한 시간은 ${exam.times.writing}분이고, 시간이 끝나면 저절로 제출됩니다. 문항 수와 시간은 공식 샘플 시험지와 같습니다.`,`You have ${exam.times.writing} minutes; your answers are submitted when time is up. The items and time match the official sample paper.`,`限时${exam.times.writing}分钟，时间到后自动交卷。题量和时间与官方样卷相同。`):(r=>tx(`${exam.checkMinutes?`듣기가 끝나면 ${exam.checkMinutes}분 동안 답을 확인합니다. `:''}${r.map(([s,m])=>`${s} ${m}분`).join(', ')}이며, 다음 영역으로 넘어가면 앞 영역으로 돌아갈 수 없습니다.`,`${exam.checkMinutes?`After listening you have ${exam.checkMinutes} minutes to check your answers. `:''}Then: ${r.map(([s,m])=>`${s} ${m} min`).join(', ')}. You cannot go back to a section you have left.`,`${exam.checkMinutes?`听力结束后有${exam.checkMinutes}分钟检查答案。`:''}${r.map(([s,m])=>`${s}${m}分钟`).join('，')}。进入下一部分后不能返回。`))(exam.sections.slice(1).map(s=>[secName(s),exam.times[s]])),
 exam.sections.includes('writing')?tx('한자를 직접 입력하는 문제가 있으니 중국어 입력기를 미리 켜 두세요.','Some items ask you to type Chinese, so set up a Chinese keyboard first.','部分题目需要输入汉字，请提前准备中文输入法。'):null,
 exam.items.some(bySelf)?tx('문장·작문·말하기는 제출한 뒤 예시 답안을 보고 직접 채점하거나 AI 채점을 받습니다.','After submitting, you mark sentences, essays and speaking yourself against sample answers, or have the AI mark them.','造句、作文和口语在交卷后对照参考答案自行评分，或由AI评分。'):null,
 exam.sections.includes('speaking')?tx('말하기는 마이크로 녹음해 들어 볼 수 있습니다. 녹음은 저장하거나 보내지 않으며 화면을 닫으면 사라집니다.','You can record your speaking and play it back. Recordings are not saved or sent, and are gone when you close the page.','口语可以用麦克风录音并回放。录音不会保存或上传，关闭页面后即消失。'):null,
 tx('별표를 누르면 다시 볼 문제로 표시됩니다.','Use the star to mark a question for review.','点击星号可标记需要复查的题目。'),
 keep]).filter(Boolean).map(t=>el('li',{},t)));}
function sheet(){const all=exam.items,rows=Math.ceil(all.length/2),cell=q=>q?[el('td',{},el('button',{type:'button',disabled:locked(q)?'':null,onclick:()=>{closeDialog();go(q.n-1);}},q.n)),el('td',{class:given(q)!=null?'on':''},given(q)!=null?'●':'○',run.star[mates(q)[0].n]?el('i',{},' ★'):null)]:[el('td'),el('td')];
 dialog('答题卡',el('table',{class:'ex-sheet',lang:'zh-CN'},el('thead',{},el('tr',{},['题号','状态','题号','状态'].map(t=>el('th',{scope:'col'},t)))),el('tbody',{},Array.from({length:rows},(_,i)=>el('tr',{},cell(all[i*2]),cell(all[i*2+1]))))),shut());}
function askSubmit(){const miss=exam.items.filter(q=>run.ans[q.n]==null).length;
 dialog(tx('제출할까요?','Submit your answers?','确定交卷吗？'),el('p',{},miss?tx(`아직 풀지 않은 문제가 ${miss}개 있습니다.`,`${miss} question(s) are still unanswered.`,`还有${miss}道题未作答。`):tx('모든 문제에 답했습니다.','You have answered every question.','所有题目均已作答。')),btn(tx('계속 풀기','Keep going','继续答题'),closeDialog),btn(tx('제출하기','Submit','交卷'),submit,'submit'));}
function leave(){if(screen!=='exam'){location.hash='mock';return;}
 dialog(tx('시험을 나갈까요?','Leave the test?','确定退出考试吗？'),el('p',{},tx('지금까지의 답은 이 탭을 닫기 전까지 남아 있어 이어서 풀 수 있습니다.','Your answers are kept until you close this tab, so you can resume.','关闭本标签页之前答案会保留，可以继续作答。')),btn(tx('계속 풀기','Keep going','继续答题'),closeDialog),btn(tx('나가기','Leave','退出'),()=>{location.hash='mock';},'submit'));}

/* ---------- screens ---------- */
function intro(){
 const old=store.get(sessionStorage,RUN),resume=old?.id===exam.id,check=el('p',{class:'ex-sound','aria-live':'polite'});
 const tell=()=>{const ok=canSpeak();check.classList.toggle('bad',!ok);check.textContent=!ok?tx('이 브라우저에는 중국어 음성이 없어 듣기 문제가 재생되지 않습니다. 컴퓨터에서는 Chrome이나 Edge로 열어 보세요.','This browser has no Chinese voice, so listening items will not play. On a computer, try Chrome or Edge.','此浏览器没有中文语音，听力题无法播放。电脑请使用Chrome或Edge。'):heard?tx('소리가 잘 들리면 시작하세요.','If you can hear it clearly, you can start.','如果声音清楚，就可以开始。'):tx('시작하기 전에 소리를 확인하세요.','Check your sound before you start.','开始前请检查声音。');};
 tell();if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=()=>{if(check.isConnected)tell();};
 const name=el('input',{type:'text',maxlength:'30',autocomplete:'off',value:store.get(localStorage,NAME)||'',placeholder:tx('비워 두어도 됩니다','Optional','可不填'),oninput:e=>store.set(localStorage,NAME,e.target.value.trim()||null)});
 return el('div',{class:'ex-page'},el('h1',{},title(meta)),el('p',{class:'ex-sub'},(c=>tx(`HSK 3.0 · ${c.map(([s,n])=>`${s} ${n}문항`).join(', ')} · ${exam.total}점 만점${exam.pass?`, ${exam.pass}점 이상 합격`:''}`,`HSK 3.0 · ${c.map(([s,n])=>`${s} ${n}`).join(', ')} · ${exam.total} points${exam.pass?`, ${exam.pass} to pass`:''}`,`HSK 3.0 · ${c.map(([s,n])=>`${s}${n}题`).join('，')} · 满分${exam.total}分${exam.pass?`，${exam.pass}分合格`:''}`))(exam.sections.map(s=>[secName(s),exam.items.filter(q=>q.part.section===s).length]))),
  exam.sections[0]==='writing'?null:el('section',{},el('h2',{},tx('소리 확인','Sound check','声音检查')),check,btn(tx('소리 들어 보기','Play a test sound','试听'),async()=>{hush();await say('你好！我们现在开始。','a');heard=true;tell();})),
  el('section',{},el('label',{},el('h2',{},tx('이름 (선택)','Name (optional)','姓名（选填）')),name)),
  el('section',{},el('h2',{},tx('유의 사항','Before you start','注意事项')),notes()),
  STT&&exam.items.some(q=>kind(q)==='speak')?el('section',{},el('h2',{},tx('AI 채점','AI marking','AI评分')),el('label',{class:'ex-check'},el('input',{type:'checkbox',checked:sttOn()?'':null,onchange:e=>store.set(localStorage,STT_KEY,e.target.checked||null)}),tx('녹음하면서 말한 내용을 글자로 받아 적기','Write out what I say while recording','录音时把说的内容转成文字')),el('p',{class:'ex-sub'},tx('브라우저의 음성 인식을 쓰며, 이때 소리가 브라우저 회사의 음성 인식 서버로 보내집니다. 받아 적은 글은 제출한 뒤 AI 채점에 씁니다. 끄면 말한 내용을 직접 적어서 채점받을 수 있습니다.','This uses the browser’s speech recognition, which sends the sound to the browser maker’s speech service. The text is used for AI marking after you submit. If you leave it off, you can type what you said instead.','使用浏览器的语音识别，声音会发送到浏览器厂商的语音识别服务器。转写的文字在交卷后用于AI评分。不开启的话，也可以自己写下说的内容来评分。'))):null,
  el('div',{class:'ex-start'},resume?btn(tx('풀던 시험 이어서 하기','Resume your test','继续上次的考试'),()=>begin('resume'),'go'):null,btn(tx('실전처럼 풀기','Take it as a real test','模拟实考'),()=>begin('exam'),resume?'':'go'),btn(tx('시간 제한 없이 연습','Practise without a timer','不限时练习'),()=>begin('free'))));
}
const choices=q=>q.opts||q.pics||(q.part.type==='tf'?['√','×','〇']:null)||q.group?.pool||q.part.pics||q.part.pool;
function options(q,p,mark){
 const k=kind(q);if(k==='essay'||k==='speak'||k==='short'||k==='fill'||k==='sent')return k!=='speak'?typed(q):run.phase==='oral'?oralBox(q):tape(q);
 if(k==='hanzi')return mark?el('p',{class:'ex-line'},el('span',{},tx('정답','Answer','答案')),han(q.a)):typed(q);
 const list=choices(q),pics=!!(q.pics||p.pics),pool=k!=='tf'&&!q.opts&&!q.pics;
 if(mark&&(pool||!pics))return el('p',{class:'ex-given'},list.map((o,a)=>el('span',{},el('b',{},LET[a]),pool?null:han(o),q.a===a?el('em',{},'✓'):null)));
 return el('div',{class:'ex-opts'+(pool?' letters':pics?' pics'+(mark?' shown':''):''),role:mark?null:'radiogroup','aria-label':mark?null:`第${q.n}题`},list.map((o,a)=>{
  const on=mark?q.a===a:run.ans[q.n]===a,body=[mark?null:el('i',{class:'ex-radio'}),el('b',{},LET[a],mark&&on?el('em',{},'✓'):null),pool?null:pics?picture(o):han(o)],cls='ex-opt'+(on?' on':'');
  return mark?el('div',{class:cls},body):el('button',{type:'button',role:'radio','aria-checked':String(on),'data-a':a,class:cls,onclick:()=>answer(q,a)},body);}));
}
// Typed answers are saved without redrawing, so a Chinese input method is never interrupted.
const size=s=>String(s||'').replace(/\s/g,'').length;
function typed(q){const k=kind(q),big=k==='essay',tick=q.min?el('p',{class:'ex-size'}):null,show=()=>{if(tick)tick.textContent=tx(`${size(given(q))}자 / ${q.min}자 이상`,`${size(given(q))} / at least ${q.min} characters`,`${size(given(q))}字 / 不少于${q.min}字`);};show();
 const box=el(big?'textarea':'input',{class:big?'ex-essay':k==='hanzi'?'ex-hanzi':'ex-line-in',type:big?null:'text',rows:big?(q.min>=300?'16':'9'):null,lang:'zh-CN',maxlength:big?'3000':k==='hanzi'?'12':k==='sent'?'80':'30',autocomplete:'off',autocapitalize:'off',spellcheck:'false','aria-label':tx(`${q.n}번 답`,`Answer to question ${q.n}`,`第${q.n}题答案`),
 onfocus:()=>{if(run.i!==q.n-1)focusOn(q);},
 oninput:e=>{const v=big?e.target.value:e.target.value.trim();if(v.trim())run.ans[q.n]=v;else delete run.ans[q.n];save();noted(q);show();},
 onkeydown:e=>{if(!big&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)go(run.i+1);}});box.value=given(q)||'';return tick?[box,tick]:box;}
const noted=q=>{const c=stage.querySelector('.ex-count');stage.querySelector(`.ex-q[data-n="${mates(q)[0].n}"]`)?.classList.toggle('done',mates(q).every(x=>given(x)!=null));if(c)c.textContent=counted();};
// Spoken answers: record, play back, stop at the time limit. Without a microphone the learner can still mark the item as done.
let mic=null;
function stopTape(){if(mic)mic.stop();}
// Speech to text, so spoken answers can be marked by the AI. Only when the learner turns it on: the browser's speech service receives the sound.
const STT=window.SpeechRecognition||window.webkitSpeechRecognition,STT_KEY='hsk-mock-stt';
const sttOn=()=>!!STT&&store.get(localStorage,STT_KEY)===true;
let heardHook=null; // the study screen (review.js) wants the transcript too
function listen(q){
 if(!sttOn())return {stop(){}};
 const got=[];let on=true,r=null,tries=0;
 const again=()=>{if(!on||tries++>30)return;try{r=new STT();r.lang='zh-CN';r.continuous=true;r.interimResults=false;
  r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)got.push(e.results[i][0].transcript.trim());if(run){(run.heard||={})[q.n]=got.join('，').replace(/([，。！？、])，/g,'$1');save();heardHook?.(q,run.heard[q.n]);}};
  r.onerror=e=>{if(/not-allowed|service-not-allowed|language-not-supported/.test(e.error))on=false;};r.onend=()=>{if(on)again();};r.start();}catch{on=false;}}; // recognition stops by itself after a pause, so start it again
 again();return {stop(){on=false;try{r?.stop();}catch{}}};
}
function tape(q){
 const note=el('p',{class:'ex-sound','aria-live':'polite'},q.prep?tx(`준비 시간 ${clock(q.prep)} · `,`Preparation ${clock(q.prep)} · `,`准备时间${clock(q.prep)} · `):'',tx(`답할 시간 ${clock(q.secs)}`,`Time to answer ${clock(q.secs)}`,`答题时间${clock(q.secs)}`)),box=el('div',{class:'ex-tape'}),done=()=>{run.ans[q.n]='spoken';save();noted(q);};
 const idle=()=>{const x=tapes[exam.id+q.n];box.replaceChildren(btn(x?tx('다시 녹음','Record again','重新录音'):tx('녹음 시작','Start recording','开始录音'),start,'go'),x?el('audio',{controls:'',src:x}):'');};
 async function start(){
  stopTape();let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}catch{note.textContent=tx('마이크를 쓸 수 없습니다. 소리 내어 말한 뒤 아래 버튼을 누르세요.','The microphone is not available. Say your answer aloud, then press the button.','无法使用麦克风。请口头作答后点击按钮。');box.replaceChildren(btn(tx('말하기 완료','I have answered','已作答'),()=>{done();note.textContent=tx('답한 것으로 표시했습니다.','Marked as answered.','已标记为作答。');}));return;}
  if(!box.isConnected||!run){stream.getTracks().forEach(x=>x.stop());return;}
  const id=exam.id+q.n,bits=[],rec=new MediaRecorder(stream);let s=q.secs;
  const count=setInterval(()=>{s--;note.textContent=tx(`녹음 중 · 남은 시간 ${clock(Math.max(0,s))}`,`Recording · ${clock(Math.max(0,s))} left`,`录音中 · 剩余${clock(Math.max(0,s))}`);if(s<=0)stopTape();},1000);
  rec.ondataavailable=e=>bits.push(e.data);
  rec.onstop=()=>{clearInterval(count);stream.getTracks().forEach(x=>x.stop());if(tapes[id])URL.revokeObjectURL(tapes[id]);if(!run)return;tapes[id]=URL.createObjectURL(new Blob(bits,{type:rec.mimeType}));if(screen==='result')draw();if(box.isConnected){note.textContent=tx('녹음했습니다.','Recorded.','录音完成。');idle();}};
  (run.heard||={})[q.n]='';const ear=listen(q);
  mic={stop(){mic=null;ear.stop();if(rec.state!=='inactive')rec.stop();}};rec.start();done();note.textContent=tx('녹음 중','Recording','录音中');box.replaceChildren(btn(tx('녹음 끝내기','Stop','结束录音'),stopTape,'submit'));
 }
 idle();return [note,box];
}
// Speaking test in exam mode: for each question play its recording once (said), give time to prepare (prep, seconds), beep, then record the answer (secs).
let live=null; // the microphone, kept open for the whole test
function freeMic(){live?.getTracks().forEach(x=>x.stop());live=null;}
function beep(){try{const c=beep.c||=new AudioContext(),o=c.createOscillator(),v=c.createGain();c.resume();o.frequency.value=880;v.gain.value=.2;o.connect(v).connect(c.destination);o.start();o.stop(c.currentTime+.3);}catch{}}
const until=async(secs,t,show,over)=>{const end=Date.now()+secs*1000;for(;;){const s=Math.ceil((end-Date.now())/1000);if(t!==token||s<=0||over())return;show(s);sound();await wait(250);}};
async function runOral(){
 hush();const t=token;freeMic();
 try{const s=await navigator.mediaDevices.getUserMedia({audio:true});if(t!==token){s.getTracks().forEach(x=>x.stop());return;}live=s;}catch{if(t!==token)return;}
 for(;run.ai<exam.items.length;run.ai++){
  const q=exam.items[run.ai];
  playing={n:q.n,pass:1};run.i=q.n-1;save();draw();
  await say(`第${q.n}题`,'a');if(t!==token)return;await wait(500);if(t!==token)return;
  if(q.said){await tell(q.said,t);if(t!==token)return;await wait(600);if(t!==token)return;}
  if(q.prep){
   run.ready=false;playing={n:q.n,prep:run.prep||=q.prep};sound(); // run.prep: what is left after leaving and resuming
   await until(run.prep,t,s=>{playing.prep=s;if(run.prep!==s){run.prep=s;save();}},()=>run.ready);if(t!==token)return;playing={n:q.n,pass:1};sound();
  }
  beep();await wait(450);if(t!==token)return;
  await oralAnswer(q,t);if(t!==token)return;run.prep=0;await wait(700);if(t!==token)return;
 }
 submit();
}
async function oralAnswer(q,t){
 const id=exam.id+q.n,bits=[];let over=false,rec=null,ended=null;
 if(live?.active)try{rec=new MediaRecorder(live);rec.ondataavailable=e=>bits.push(e.data);ended=new Promise(r=>{rec.onstop=()=>{if(run&&bits.length){if(tapes[id])URL.revokeObjectURL(tapes[id]);tapes[id]=URL.createObjectURL(new Blob(bits,{type:rec.mimeType}));if(screen==='result')draw();}r();};});rec.start();}catch{rec=null;}
 (run.heard||={})[q.n]='';const ear=listen(q);
 mic={stop(){mic=null;over=true;ear.stop();if(rec&&rec.state!=='inactive')rec.stop();}};run.ans[q.n]='spoken';save();noted(q);playing={n:q.n,say:q.secs,mute:!rec};
 await until(q.secs,t,s=>{playing.say=s;},()=>over);stopTape();if(rec)await ended;
}
const oralBox=q=>el('div',{class:'ex-oral','data-oral':q.n},el('p',{class:'ex-sound'}),el('div'));
function paintOral(){
 const box=stage.querySelector('.ex-oral');if(!box||!playing)return;const state=playing.prep?'prep':playing.say?'say':'wait',[note,keys]=box.children,q=exam.items[run.i];
 note.textContent=state==='prep'?tx(`준비 시간 ${clock(playing.prep)} · 메모는 종이에 하세요.`,`Preparation ${clock(playing.prep)} · Make notes on paper.`,`准备时间${clock(playing.prep)} · 请在纸上做笔记。`)
  :state==='say'?(playing.mute?tx(`말하는 시간 · 남은 시간 ${clock(playing.say)} (마이크를 쓸 수 없어 녹음되지 않습니다)`,`Speak now · ${clock(playing.say)} left (no microphone, so nothing is recorded)`,`请回答 · 剩余${clock(playing.say)}（无法使用麦克风，不会录音）`):tx(`녹음 중 · 남은 시간 ${clock(playing.say)}`,`Recording · ${clock(playing.say)} left`,`录音中 · 剩余${clock(playing.say)}`))
  :q.said?tx('잘 들으세요. 삐 소리가 나면 말하세요.','Listen, then speak after the beep.','请听录音，听到“嘀”声后开始回答。'):tx('삐 소리가 나면 말하세요.','Speak after the beep.','听到“嘀”声后开始回答。');
 if(box.dataset.state===state)return;box.dataset.state=state; // the button is made once per state, so a tap is never lost
 keys.replaceChildren(state==='prep'?btn(tx('준비를 끝내고 답하기','I am ready to answer','结束准备，开始回答'),()=>{run.ready=true;},'go'):state==='say'?btn(tx('답변 끝내기','Finish this answer','结束回答'),stopTape,'submit'):'');
}
const counted=()=>`${Object.keys(run.ans).length} / ${exam.items.length}`;
const poolText=(p,o)=>p.type==='component'?el('span',{class:'ex-zh',lang:'zh-CN'},o):han(o); // character parts carry no pinyin
const poolBox=p=>p.pics||p.pool?el('div',{class:'ex-pool'+(p.pics?' pics':['blank','component'].includes(p.type)?' words':'')},(p.pics||p.pool).map((o,a)=>el('div',{},el('b',{},LET[a]),p.pics?picture(o):poolText(p,o)))):null;
// What a group of questions shares. {0}, {1} … in the text are the blanks of its questions.
const fillIn=(t,x)=>t.replace(/\{(\d)\}/g,(m,k)=>`（ ${x.from+Number(k)} ）`);
const span=x=>x.from===x.to?x.from:`${x.from}–${x.to}`;
const slots=x=>x?.slots?el('ol',{class:'ex-slots'},x.slots.map(s=>{const q=typeof s==='number'?x.items[s]:null;return el('li',{class:q?(screen==='exam'&&q===exam.items[run.i]?'now':''):'fixed'},el('b',{},q?mark(q)||'\u00a0':s),el('small',{},q?q.n:tx('고정','fixed','固定')));})):null; // the order of paragraphs so far
const passage=x=>[x.title?el('h2',{class:'ex-title',lang:'zh-CN'},x.title):null,x.text?.map(t=>el('p',{class:'ex-zh ex-para',lang:'zh-CN'},fillIn(t,x))),
 x.pool?el('div',{class:'ex-paras'},x.pool.map((o,a)=>el('div',{},el('b',{},LET[a]),el('span',{class:'ex-zh',lang:'zh-CN'},o)))):null,
 screen==='result'?slots(x):null];
// Charts for the chart-description task, drawn as SVG pictures: lines for changes over time, or one set of bars (type:'bar').
function bars(c){
 const W=640,H=56+c.labels.length*38,X=v=>v/c.max*(W-270);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Noto Sans SC,Microsoft YaHei,sans-serif" font-size="15" fill="#233b31"><rect width="${W}" height="${H}" fill="#fff"/><text x="${W/2}" y="28" text-anchor="middle" font-size="17" font-weight="700">${c.title}</text>${c.labels.map((l,i)=>{const y=48+i*38,v=c.series[0].data[i];return `<text x="186" y="${y+18}" text-anchor="end">${l}</text><rect x="196" y="${y}" width="${X(v)}" height="26" fill="#07845a"/><text x="${204+X(v)}" y="${y+18}">${v}${c.unit||''}</text>`;}).join('')}<path d="M196 42V${H-8}" stroke="#9fb3a9"/></svg>`;
}
function chart(c){
 const W=640,H=340,lo=c.min||0,X=i=>70+i*(W-110)/(c.labels.length-1),Y=v=>H-70-(v-lo)/(c.max-lo)*(H-130),ink=['#07845a','#b4530a','#3b5b92'],mid='text-anchor="middle"';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Noto Sans SC,Microsoft YaHei,sans-serif" font-size="13" fill="#233b31"><rect width="${W}" height="${H}" fill="#fff"/><text x="${W/2}" y="24" ${mid} font-size="16" font-weight="700">${c.title}</text><path d="M50 ${H-70}H${W-20}" stroke="#9fb3a9"/>${c.labels.map((l,i)=>`<text x="${X(i)}" y="${H-50}" ${mid}>${l}</text>`).join('')}${c.series.map((s,k)=>`<polyline points="${s.data.map((v,i)=>X(i)+','+Y(v)).join(' ')}" fill="none" stroke="${ink[k]}" stroke-width="2.5"/>${s.data.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="${ink[k]}"/><text x="${X(i)}" y="${Y(v)+(c.series.some(o=>o.data[i]>v&&Y(v)-Y(o.data[i])<24)?20:-10)}" ${mid}>${v}${c.unit||''}</text>`).join('')}<rect x="${130+k*210}" y="${H-29}" width="20" height="4" fill="${ink[k]}"/><text x="${156+k*210}" y="${H-20}">${s.name}</text>`).join('')}</svg>`;
 return el('img',{class:'ex-chart',alt:c.title+'：'+c.series.map(s=>s.name+' '+s.data.map((v,i)=>c.labels[i]+' '+v+(c.unit||'')).join('，')).join('；'),src:'data:image/svg+xml,'+encodeURIComponent(c.type==='bar'?bars(c):svg)});
}
// '?' marks the missing half of a character drawn as left + right
const tiles=q=>el('div',{class:'ex-tiles',lang:'zh-CN'},el('p',{},exam.pinyin[q.word]),el('div',{},q.cells.map(c=>Array.isArray(c)?el('span',{class:'ex-tile split'},c.map(x=>el('i',{class:x==='?'?'gap':''},x))):el('span',{class:'ex-tile'},c))));
const stem=q=>q.cells?tiles(q):el('div',{class:'ex-text'},
 q.shots?el('div',{class:'ex-shots'+(q.shots.length>1?' many':'')},q.shots.map((x,i)=>el('div',{},picture(x),q.shots.length>1?el('small',{},i+1):null))):null,q.chart?chart(q.chart):null,
 q.src?el('p',{class:'ex-src'},currentLang==='ko'?q.src.ko:q.src.en):null,q.word&&!q.cells?el('p',{class:'ex-word',lang:'zh-CN'},q.word):null,
 q.text?.map(t=>el('p',{},han(t,q.py))),q.q&&q.part?.section!=='listening'?el('p',{class:'ex-ask'},q.group||q.text?'★ ':'',han(q.q)):null);
const script=(q,names)=>el('div',{class:'ex-text'},spoken(q).map(([who,t])=>el('p',{},spoken(q).length>1?el('span',{class:'ex-who'},(who==='m'?'男':'女')+(names?'：':'')):null,han(t))),q.text?.map(t=>el('p',{class:'ex-ask'},han(t))),q.q&&!q.group?el('p',{class:'ex-ask'},'问：',han(q.q)):null);
const example=p=>el('div',{class:'ex-card ex-example'},el('span',{class:'ex-tag',lang:'zh-CN'},'例'),p.ex.said?script(p.ex,true):stem(p.ex),options(p.ex,p,true));
function status(){
 if(run.mode==='free')return el('div',{class:'ex-state'},'练习 · 不限时');
 if(run.phase==='listen'||run.phase==='oral')return el('div',{class:'ex-state'},el('span',{class:'ex-now'}),el('div',{class:'ex-bar'},el('i')));
 return el('div',{class:'ex-state'},run.phase==='check'?'检查听力 ':`${secZh(run.phase)}剩余时间 `,el('b',{class:'ex-clock'},clock(left())),el('div',{class:'ex-bar'},el('i',{style:`width:${100-100*left()/run.total}%`})));
}
function sound(){ // reflect what is playing without redrawing the page
 if(!stage)return;const now=stage.querySelector('.ex-now');
 if(now&&playing&&run.phase==='oral'){now.replaceChildren(playing.prep?'准备时间 ':`第${playing.n}题 `,el('b',{class:'ex-clock'},playing.prep||playing.say?clock(playing.prep||playing.say):'请听'));stage.querySelector('.ex-bar i').style.width=100*run.ai/exam.items.length+'%';paintOral();}
 else if(now&&playing){const who=playing.to>playing.n?`${playing.n}-${playing.to}`:playing.n,of=exam.plays||2;now.replaceChildren(`第${who}题 `,el('b',{class:'ex-clock'},playing.look?clock(playing.look):playing.gap?clock(playing.gap):of>1?`播放 ${playing.pass}/${of}`:'播放中'));
  stage.querySelector('.ex-bar i').style.width=100*(playing.n-(playing.gap?0:1))/exam.items.filter(x=>x.part.section==='listening').length+'%';}
 stage.querySelectorAll('.ex-q,[data-replay]').forEach(b=>b.classList.toggle('playing',!!playing&&(b.dataset.replay?Number(b.dataset.replay)===playing.n:playing.n>=+b.dataset.n&&playing.n<=+b.dataset.to)));
}
const replayBtn=(q,label)=>el('button',{type:'button',class:'ex-btn ex-replay','data-replay':q.n,onclick:()=>replay(q)},'▶ ',label||(screen==='exam'?'播放':tx('듣기','Play','播放')));
const starBtn=q=>el('button',{type:'button',class:'ex-star'+(run.star[q.n]?' on':''),'aria-pressed':String(!!run.star[q.n]),'aria-label':tx('다시 볼 문제로 표시','Mark for review','标记复查'),onclick:()=>{run.star[q.n]=!run.star[q.n];save();draw();}},'★');
function nextPhase(){const to=after(),miss=exam.items.filter(q=>!locked(q)&&given(q)==null).length,label=tx(`${secName(to)} 시작`,`Start ${secName(to).toLowerCase()}`,`开始${secName(to)}`);return btn('进入'+secZh(to),()=>dialog(tx(`다음 영역(${secName(to)})으로 넘어갈까요?`,`Move on to ${secName(to).toLowerCase()}?`,`进入${secName(to)}部分吗？`),el('p',{},(miss?tx(`이 영역에 풀지 않은 문제가 ${miss}개 있습니다. `,`${miss} question(s) in this section are unanswered. `,`本部分还有${miss}道题未作答。`):'')+tx('넘어가면 돌아올 수 없습니다.','You cannot come back.','进入后不能返回。')),btn(tx('계속 풀기','Keep going','继续答题'),closeDialog),btn(label,()=>{closeDialog();startPhase(to);},'go')),'go');}
const pinyin=()=>store.get(localStorage,PINYIN)!==false;
const LEVEL={1:'一级',2:'二级',3:'三级',4:'四级',5:'五级',6:'六级','7-9':'七至九级'};
// Directions printed beside the question numbers. The official paper prints them from level 4 up.
const DIRECT={listening:{ask3:'请选出正确答案。',talk:'请选出与所听内容一致的一项。',mix:'请选出或填上正确答案。',tf:'请判断下列句子是否符合原文：符合选“√”，不符合选“×”，没提到选“〇”。'}};
const direct=p=>/^[123]$/.test(meta.level)?'':DIRECT[p.section]?.[p.type]||guide(p).zh;
const ICON={listening:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/>',reading:'<path d="M12 6v14M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1z"/>',writing:'<path d="M20 12v8H4V4h9M9 15l1-4 9-9 3 3-9 9z"/>',translation:'<path d="M4 6h9M8 4v2c0 5-3 8-5 9M6 10c1 3 4 5 6 5M13 20l4-10 4 10M14.500 17h5"/>',speaking:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',face:'<circle cx="12" cy="9" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>'};
const drawing=k=>{const x=el('span',{class:'ex-icon','aria-hidden':'true'});x.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+ICON[k]+'</svg>';return x;};
function test(){
 const q=exam.items[run.i],p=q.part,list=mates(q),prev=exam.items[list[0].n-2],next=exam.items[list.at(-1).n],name=store.get(localStorage,NAME),many=list.length>1,free=run.mode==='free';
 const side=el('div',{class:'ex-side',role:'navigation','aria-label':'题目列表'},exam.sections.map(s=>{const first=exam.items.find(x=>x.part.section===s),off=locked(first),open=s===p.section;return el('div',{class:'ex-sec'+(off?' off':'')},
  el('button',{type:'button',class:'ex-sec-head',disabled:off?'':null,'aria-expanded':String(open),title:off?'前一部分结束后开放':null,onclick:()=>go(first.n-1)},drawing(s),el('b',{},secZh(s)),el('i',{},open?'−':'+')),
  open?exam.heads.filter(x=>x.section===s).map(x=>{const here=x===p.head;return [
   el('button',{type:'button',class:'ex-part'+(here?' open':''),'aria-expanded':String(here),onclick:()=>go(x.from-1)},'第'+ZHN[x.no]+'部分'),
   here?el('div',{class:'ex-qs'},pagesOf(x.items).map(y=>el('button',{type:'button',class:'ex-q'+(y===list||y[0]===list[0]?' now':'')+(y.every(z=>given(z)!=null)?' done':''),'data-n':y[0].n,'data-to':y.at(-1).n,'aria-current':y[0]===list[0]?'true':null,onclick:()=>go(y[0].n-1)},label(y),el('span',{class:'ex-flag'+(run.star[y[0].n]?' on':'')},'★')))):null];}):null);}));
 const play=x=>(p.section==='listening'||x.said)&&free?replayBtn(x):null;
 // A page is one card with the number tab; pages with several questions list them in rows below it.
 const card=el('div',{class:'ex-card'+(many?' ex-shared':' ex-one now'),'data-n':many?null:q.n},el('div',{class:'ex-tab'},label(list)),starBtn(list[0]),
  many?[poolBox(p),q.group?(p.section==='listening'?null:q.group.said?replayBtn(q,'播放材料'):passage(q.group)):null,slots(q.group)]:[play(q),stem(q),options(q,p)]);
 const row=x=>el('div',{class:'ex-item ex-one'+(x===q?' now':''),'data-n':x.n},el('div',{class:'ex-item-head'},el('span',{class:'ex-no'},x.n),stem(x),play(x)),options(x,p));
 const main=el('section',{class:'ex-main',lang:'zh-CN'},el('header',{class:'ex-head'},el('h1',{},'第'+span(p.head).toString().replace('–','-')+'题',direct(p)?el('small',{},direct(p)):null),status()),
  free&&currentLang!=='zh'?el('p',{class:'ex-guide',lang:currentLang},L(guide(p))):null,p.ex&&list.includes(p.items[0])?example(p):null,card,many?list.map(row):null);
 const foot=el('div',{class:'ex-foot'},prev&&!locked(prev)&&(free||prev.part.section===p.section)?btn('上一题',()=>go(mates(prev)[0].n-1),'back'):null,
  next&&!locked(next)?btn('下一题',()=>go(next.n-1),'go'):run.mode==='exam'&&after()?nextPhase():!next&&run.phase!=='oral'?btn('提交',askSubmit,'submit'):null);
 const line=(k,v,c)=>el('p',{},k+'：',el('span',{class:c},v));
 const info=el('aside',{class:'ex-info',lang:'zh-CN'},
  el('div',{class:'ex-who-card'},el('span',{class:'ex-face'},drawing('face')),line('考试科目',exam.oral?`HSK口语（${LEVEL[meta.level]}）`:'HSK'+LEVEL[meta.level]),name?line('姓名',name):null,line('已答题数',counted(),'ex-count')),
  el('div',{class:'ex-tools'},btn('考场须知',()=>dialog(tx('유의 사항','Notes','考场须知'),notes(free),shut())),btn('考试提示',()=>dialog(tx('이 부분 푸는 방법','How to answer this part','考试提示'),el('p',{},L(guide(p))),shut())),btn('答题卡',sheet),btn('字体大小',()=>{store.set(localStorage,SIZE,((store.get(localStorage,SIZE)||0)+1)%3);draw();})),
  btn('提交',askSubmit,'submit'),el('div',{class:'ex-extra'},Object.keys(exam.pinyin).length?btn(pinyin()?'隐藏拼音':'显示拼音',()=>{store.set(localStorage,PINYIN,!pinyin());draw();}):null,btn('退出',leave)));
 return el('div',{class:'ex-grid'},side,el('div',{class:'ex-mid'},main,foot),info);
}
/* ---------- AI marking (writing, translation, speaking) ---------- */
// The answer goes to the same AI proxy as the tutor (tutor.js, window.HSKTutor). Spoken answers are marked from their text:
// what speech recognition wrote down while recording, or what the learner typed. The mark (0–10) counts in the total like a self mark.
const marking=new Set(),markErr={};let markAll=false;
const answerText=q=>String((kind(q)==='speak'?run.heard?.[q.n]:given(q))||'').trim();
const canMark=q=>bySelf(q)&&given(q)!=null&&!!answerText(q);
function brief(q,ans=answerText(q)){
 const p=q.part,g=q.group,gd=guide(p),flat=s=>s.replace(/\s+/g,''),out=[`HSK level ${meta.level.replace('-','–')}${meta.oral?' speaking test':''}, ${p.section} section, task type: ${p.task||p.type}.`];
 if(gd)out.push('Instructions: '+gd.zh);
 if(spoken(q))out.push('Recording the learner heard: '+spoken(q).map(([,s])=>flat(s)).join(' / '));
 if(g?.text)out.push('Passage:\n'+g.text.join('\n'));
 if(q.src)out.push('Text to put into Chinese:\n'+(currentLang==='ko'?q.src.ko:q.src.en));
 if(q.text)out.push('Material:\n'+q.text.join('\n'));
 if(q.word)out.push('Word that must be used: '+q.word);
 if(q.chart)out.push('Chart: '+q.chart.title+'. '+q.chart.series.map(s=>s.name+': '+s.data.map((v,i)=>`${q.chart.labels[i]} ${v}${q.chart.unit||''}`).join(', ')).join('; '));
 if(q.shots)out.push(`${q.shots.length} picture(s) were shown. You cannot see them; the sample answer shows what they contain.`);
 if(q.q)out.push('Question: '+q.q);
 if(q.min)out.push(`Required length: at least ${q.min} characters. The answer has ${size(ans)}.`);
 if(q.secs)out.push(`Time to speak: ${q.secs} seconds.`);
 out.push('Sample answer (one good answer, not the only one):\n'+[].concat(q.a).join('\n---\n'));
 return out.join('\n');
}
const MARKER=lang=>`You are an experienced HSK examiner. Mark one answer from a practice test and give short, useful feedback to the learner.
Score this item from 0 to 10: 10 = does the task fully, natural and correct for the level; 8–9 = does the task with small slips; 5–7 = does most of the task, or has several errors; 2–4 = only partly on task, or hard to follow; 0–1 = blank, off topic or not Chinese.
Do not take points off for content that differs from the sample answer but does the task. A sentence with a given word must use that word correctly and fit the picture. For essays check length, that every required point is covered, organisation, grammar, vocabulary and characters. For translation check meaning, completeness and natural Chinese. Spoken answers come from speech recognition or the learner's own typing: ignore punctuation and likely homophone slips of the recogniser, judge content, length for the time given, grammar and vocabulary, and do not judge pronunciation.
Reply with JSON only, no other text: {"score": integer 0-10, "summary": "one or two sentences", "corrected": "the learner's answer in Chinese with the mistakes fixed, keeping their content; empty if nothing needs fixing", "tips": ["up to 3 short, specific points"]}. Write summary and tips in ${{ko:'Korean',en:'English',zh:'Simplified Chinese'}[lang]||'Korean'}.`;
// The marker's reply as JSON. Models sometimes put raw line breaks inside a string (a corrected essay): escape them and try again.
function looseJSON(t){try{return JSON.parse(t);}catch(e){let o='',q=false,esc=false;for(const c of t){if(q){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')q=false;else if(c==='\n'){o+='\\n';continue;}else if(c==='\r')continue;else if(c==='\t'){o+='\\t';continue;}}else if(c==='"')q=true;o+=c;}return JSON.parse(o);}}
function readMark(text){
 const s=String(text||''),a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<a)return null;
 try{const j=looseJSON(s.slice(a,b+1)),n=Math.round(Number(j.score));if(!Number.isFinite(n))return null;
  return {score:Math.max(0,Math.min(10,n)),summary:String(j.summary||'').trim(),corrected:String(j.corrected||'').trim(),tips:(Array.isArray(j.tips)?j.tips:[]).map(x=>String(x).trim()).filter(Boolean).slice(0,3),...window.HSKRubric?.more(j)};}catch{return null;}
}
// rubric (rubric.js): which criteria, the marker's instructions for them, and the per-dimension points of a reply
const rkind=q=>kind(q)==='speak'?'speak':q.part.section==='translation'?'translate':'write';
const rubricFor=q=>window.HSKRubric?'\n\n'+window.HSKRubric.prompt(meta.level,rkind(q))+'\nAlso add to the JSON: "scores": {'+window.HSKRubric.dims(rkind(q)).map(x=>`"${x.key}": 0-${x.max}`).join(', ')+'}.':'';
function addDims(m,text,q){if(!m||!window.HSKRubric)return m;try{const s=String(text),j=looseJSON(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1)),d=window.HSKRubric.read(j,rkind(q));if(d){m.dims=d;m.score=window.HSKRubric.sum(d);}}catch{}return m;}
function redraw(){ // keep the scroll position and the transcript box being typed in
 if(!root||screen!=='result')return;const y=root.scrollTop,a=document.activeElement,h=a?.dataset?.heard,sel=h?[a.selectionStart,a.selectionEnd]:null;
 draw();root.scrollTop=y;if(h){const b=root.querySelector(`[data-heard="${h}"]`);if(b){b.focus({preventScroll:true});b.setSelectionRange(...sel);}}
}
// One AI mark for an answer text, also used by the study screen (review.js). Errors carry off:true when no AI server is set up.
async function aiMark(q,text){
 if(!window.HSKTutor)throw Object.assign(new Error('no tutor'),{off:true});
 try{const out=await window.HSKTutor.complete([{role:'system',content:MARKER(currentLang)+rubricFor(q)+(window.HSKRubric?.extra({ko:'Korean',en:'English',zh:'Simplified Chinese'}[currentLang]||'Korean')||'')},{role:'user',content:brief(q,text)+'\n\nLearner\'s answer:\n'+text}],{max_tokens:3000});
  const m=addDims(readMark(out),out,q);if(!m)throw new Error('unreadable mark: '+String(out).slice(0,120));return m;}
 catch(e){e.off=e.off||window.HSKTutor.notConfigured(e);throw e;}
}
async function grade(q){
 if(marking.has(q.n))return true;
 if(!answerText(q)){markErr[q.n]=tx('말한 내용을 먼저 적어 주세요.','Write out what you said first.','请先写下你说的内容。');redraw();return true;}
 if(!window.HSKTutor){markErr[q.n]=tx('AI 채점을 불러오지 못했습니다.','AI marking is not available.','无法使用AI评分。');redraw();return false;}
 const mine=run;marking.add(q.n);delete markErr[q.n];redraw();
 try{
  const m=await aiMark(q,answerText(q));if(run!==mine)return false;
  (run.graded||={})[q.n]={...m,for:answerText(q)};(run.self||={})[q.n]=m.score/10;tally(false);return true;
 }catch(e){
  console.warn('[mock AI marking]',e);if(run!==mine)return false;const off=!!e.off;
  markErr[q.n]=off?tx('AI 채점이 아직 연결되지 않았습니다. 사이트 관리자가 서버에 API 키(CLAUDE_API_KEY)를 등록하면 쓸 수 있습니다.','AI marking is not connected yet. It will work once the site administrator adds the API key (CLAUDE_API_KEY) on the server.','AI评分尚未连接。网站管理员在服务器上设置API密钥（CLAUDE_API_KEY）后即可使用。')
   :tx('지금은 AI 채점을 받지 못했습니다. 잠시 후 다시 시도해 주세요.','Could not get an AI mark right now. Please try again in a moment.','暂时无法获取AI评分，请稍后再试。');
  return !off;
 }finally{marking.delete(q.n);if(run===mine)redraw();}
}
async function gradeAll(){
 if(markAll)return;markAll=true;const mine=run;redraw();
 try{for(const q of exam.items.filter(x=>canMark(x)&&!run.graded?.[x.n])){if(run!==mine||screen!=='result')break;if(!await grade(q))break;}}
 finally{markAll=false;if(run===mine)redraw();}
}
const toMark=()=>exam.items.filter(q=>canMark(q)&&!run.graded?.[q.n]);
function allBtn(){const n=toMark().length,b=btn(markAll?tx('AI 채점 중…','Marking…','AI评分中…'):tx(`AI로 모두 채점 (${n})`,`Mark all with AI (${n})`,`全部AI评分（${n}）`),gradeAll,'go');b.disabled=markAll||!n;return b;}
const markBtn=q=>{const r=run.graded?.[q.n],busy=marking.has(q.n),same=r&&r.for===answerText(q);
 return el('button',{type:'button',class:'ex-btn ex-ai-btn',disabled:busy||markAll?'':null,onclick:()=>grade(q)},busy?tx('AI 채점 중…','Marking…','AI评分中…'):r&&same?tx('AI 다시 채점','Mark again with AI','AI重新评分'):tx('AI 채점','Mark with AI','AI评分'));};
const markResult=(r,q)=>[el('p',{class:'ex-ai-head'},el('b',{},tx('AI 채점','AI mark','AI评分')),el('strong',{},`${r.score} / 10`)),window.HSKRubric?.scores(r,rkind(q)),r.summary?el('p',{},r.summary):null,
 window.HSKRubric?window.HSKRubric.feedback(r,rkind(q)):[r.corrected&&r.corrected!==r.for?[el('p',{class:'ex-sub'},tx('고친 답','Corrected','修改后')),el('p',{class:'ex-zh ex-para',lang:'zh-CN'},r.corrected)]:null,r.tips.length?el('ul',{},r.tips.map(x=>el('li',{},x))):null]];
const markBox=q=>{const r=run.graded?.[q.n],err=markErr[q.n];if(!r&&!err)return null;
 return el('div',{class:'ex-ai','aria-live':'polite'},r?markResult(r,q):null,err?el('p',{class:'ex-ai-err'},err):null);};
const heardBox=q=>el('label',{class:'ex-heard'},el('span',{class:'ex-sub'},tx('말한 내용 (AI 채점용)','What you said (for AI marking)','说的内容（用于AI评分）')),
 el('textarea',{rows:'3',lang:'zh-CN','data-heard':q.n,maxlength:'2000',placeholder:tx('말한 내용을 중국어로 적어 주세요. 받아 적기를 켰다면 자동으로 채워집니다.','Type what you said, in Chinese. If you turned on writing it out, it is filled in for you.','请用中文写下你说的内容。如果开启了转写，会自动填入。'),oninput:e=>{(run.heard||={})[q.n]=e.target.value;root.querySelector('.ex-ai-all button')?.replaceWith(allBtn());}},run.heard?.[q.n]||''));
function result(){
 const total=Object.values(run.score).reduce((a,b)=>a+b,0),pass=total>=exam.pass,list=exam.items.filter(q=>reviewAll||bySelf(q)||!isRight(q)),todo=exam.items.filter(q=>bySelf(q)&&given(q)!=null&&run.self?.[q.n]==null).length;
 const choice=(q,a)=>{if(a==null)return tx('답하지 않음','No answer','未作答');if(typeof a==='string')return han(a);const o=choices(q)[a];if(kind(q)==='tf')return o;if(q.part.type==='order')return [el('b',{},LET[a]),el('span',{class:'ex-zh',lang:'zh-CN'},o.slice(0,22)+'…')];return [el('b',{},LET[a]),q.pics||(!q.opts&&q.part.pics)?picture(o):q.opts?han(o):poolText(q.part,o)];};
 return el('div',{class:'ex-page wide'},el('h1',{},tx('시험 결과','Your result','考试结果')),
  el('div',{class:'ex-score'},el('div',{},el('strong',{},total),` / ${exam.total}`,!exam.pass||exam.oral&&todo?null:el('p',{class:pass?'pass':''},pass?tx('합격 기준을 넘었습니다','Above the pass mark','达到合格线'):tx(`합격 기준 ${exam.pass}점까지 ${exam.pass-total}점 남았습니다`,`${exam.pass-total} points short of the pass mark (${exam.pass})`,`距离合格线${exam.pass}分还差${exam.pass-total}分`))),
   el('table',{},el('tbody',{},exam.sections.map(s=>[el('tr',{class:'sum'},el('th',{scope:'row'},secName(s)),el('td',{},`${run.score[s]} / 100`)),exam.heads.filter(p=>p.section===s).map(p=>el('tr',{},el('th',{scope:'row'},partName(p)),el('td',{},`${p.items.reduce((a,q)=>a+credit(q),0)} / ${p.items.length}`)))])))),
  el('p',{class:'ex-sub'},exam.oral?tx('직접 매기거나 AI가 매긴 점수를 100점으로 계산한 연습용 점수이며 공식 채점 기준과 다릅니다.','A practice score from your own or the AI’s marks, out of 100. It does not follow the official scoring.','根据自评或AI评分折算为100分的练习分数，与正式评分标准不同。'):tx('영역마다 맞힌 비율을 100점으로 계산한 연습용 점수이며 공식 성적과는 다를 수 있습니다.','A practice score: the share of correct answers in each section, out of 100. Official scoring may differ.','各部分按答对比例折算为100分的练习分数，可能与正式成绩不同。')),
  todo?el('p',{class:'ex-todo'},tx(`채점할 답이 ${todo}개 있습니다. 예시 답안과 비교해 점수를 고르거나 AI 채점을 받으면 총점에 더해집니다.`,`${todo} answer(s) to mark. Compare with the sample answer and choose a score, or have the AI mark it; it is added to your total.`,`还有${todo}道题需要评分。对照参考答案选择得分或使用AI评分后，会计入总分。`)):null,
  exam.items.some(q=>bySelf(q)&&given(q)!=null)?(n=>el('div',{class:'ex-ai-all'},markAll||n||exam.items.some(q=>kind(q)==='speak'&&given(q)!=null&&!run.graded?.[q.n])?allBtn():null,
   el('p',{class:'ex-sub'},tx('AI 채점을 누르면 답안(말하기는 받아 적은 글)이 AI 서버로 보내집니다. AI 점수는 참고용이며, 아래 버튼으로 직접 고칠 수 있습니다.','AI marking sends your answer (for speaking, the written-out text) to the AI server. AI marks are a guide, and you can change them with the buttons below.','使用AI评分时，答案（口语为转写的文字）会发送到AI服务器。AI评分仅供参考，可以用下方按钮修改。'))))(toMark().length):null,
  el('div',{class:'ex-review-head'},el('h2',{},reviewAll?tx('전체 문제','All questions','全部题目'):list.length?tx(`다시 볼 문제 ${list.length}개`,`${list.length} to review`,`需复习${list.length}道`):tx('틀린 문제가 없습니다','No mistakes','没有错题')),btn(reviewAll?tx('틀린 문제만 보기','Show mistakes only','只看错题'):tx('전체 보기','Show all','查看全部'),()=>{reviewAll=!reviewAll;hush();const y=root.scrollTop;draw();root.scrollTop=y;})),
  list.map(q=>{const ok=isRight(q),own=bySelf(q),g0=q.group,heardText=spoken(q)&&q.part.section!=='translation';return el('div',{class:'ex-card ex-rev','data-n':q.n},el('div',{class:'ex-card-head'},el('span',{class:'ex-no'+(ok||own&&run.self?.[q.n]==null?'':' no')},q.n),el('span',{class:'ex-sub'},`${secName(q.part.section)} ${partName(q.part)}`),heardText?replayBtn(q):null),
   g0?[el('details',{class:'ex-more'},el('summary',{},heardText?tx('듣기 원문 보기','Show the script','查看听力原文'):tx('지문 보기','Show the passage','查看原文')),heardText?script({...q,q:null,text:null}):passage(g0)),q.text||q.q?el('div',{class:'ex-text'},q.text?.map(t=>el('p',{},han(t))),q.q?el('p',{class:'ex-ask'},'★ ',han(q.q)):null):null]:heardText?script(q):stem(q),
   q.tr&&currentLang!=='zh'?el('p',{class:'ex-tr'},L(q.tr)):null,
   own?[el('p',{class:'ex-sub'},tx('내 답','Your answer','你的答案')),given(q)==null?el('p',{class:'ex-line mine'},tx('답하지 않음','No answer','未作答')):kind(q)==='speak'?[tapes[exam.id+q.n]?el('audio',{controls:'',src:tapes[exam.id+q.n]}):el('p',{},tx('말하기 완료 (녹음 없음)','Answered (no recording)','已作答（无录音）')),heardBox(q)]:el('p',{class:'ex-zh ex-para ex-own',lang:'zh-CN'},given(q)),
     el('p',{class:'ex-sub'},tx('예시 답안','Sample answer','参考答案')),[].concat(q.a).map(t=>el('p',{class:'ex-zh ex-para',lang:'zh-CN'},t)),
     given(q)==null?null:markBox(q),
     given(q)==null||!window.HSKRubric?null:window.HSKRubric.view(meta.level,rkind(q)),
     given(q)==null?null:el('div',{class:'ex-self',role:'group','aria-label':tx('직접 채점','Mark yourself','自行评分')},markBtn(q),[[0,tx('다시 공부','Not yet','需要重练')],[.5,tx('반쯤 맞음','Partly','部分正确')],[1,tx('잘함','Good','很好')]].map(([v,label])=>el('button',{type:'button',class:'ex-btn'+(run.self?.[q.n]===v?' go':''),'aria-pressed':String(run.self?.[q.n]===v),onclick:()=>{(run.self||={})[q.n]=v;tally(false);const y=root.scrollTop;draw();root.scrollTop=y;root.querySelector(`.ex-rev[data-n="${q.n}"] .ex-self .go`)?.focus({preventScroll:true});}},label)))]
   :[el('p',{class:'ex-line'},el('span',{},tx('정답','Answer','正确答案')),choice(q,q.a)),ok?null:el('p',{class:'ex-line mine'},el('span',{},tx('내 답','Yours','你的答案')),choice(q,run.ans[q.n]))]);}),
  el('div',{class:'ex-start'},btn(tx('다시 풀기','Try again','再做一次'),()=>{hush();run=null;screen='intro';draw();root.scrollTop=0;},'go'),btn(tx('모의고사 목록','All mock tests','模拟考试列表'),()=>{location.hash='mock';})));
}
let drawn=-1;
function draw(){
 if(screen==='review'){window.HSKReview.draw(kit);return;}
 const top=stage.querySelector('.ex-main')?.scrollTop||0,sideTop=stage.querySelector('.ex-side')?.scrollTop||0;
 root.className=`exam ${screen==='exam'?'ex-testing ':''}size-${store.get(localStorage,SIZE)||0}${pinyin()?'':' nopy'}`;
 stage.replaceChildren(el('header',{class:'ex-top'},el('span',{class:'brand-mark'},'HSK',el('span',{class:'brand-dot'})),screen==='exam'?el('span',{lang:'zh-CN'},(meta.oral?`HSK口语（${LEVEL[meta.level]}）`:`HSK${LEVEL[meta.level]} `+(meta.only?secZh(meta.only):''))+`模拟考试（${meta.no}）`):[el('span',{},title(meta)),btn(tx('나가기','Exit','退出'),leave)]),screen==='intro'?intro():screen==='exam'?test():result());
 if(screen!=='exam')return;
 const keepTop=drawn===run.i||mates(exam.items[run.i]).includes(exam.items[drawn]);if(keepTop)stage.querySelector('.ex-main').scrollTop=top;if(drawn!==run.i&&mates(exam.items[run.i]).length>1&&(keepTop||mates(exam.items[run.i])[0].n-1!==run.i))stage.querySelector('.ex-one.now').scrollIntoView({block:'nearest'});drawn=run.i;sound();
 const now=stage.querySelector('.ex-q.now'),side=stage.querySelector('.ex-side');if(side.scrollWidth>side.clientWidth)side.scrollLeft=now.offsetLeft-side.offsetLeft-side.clientWidth/2;else{const a=now.getBoundingClientRect(),b=side.getBoundingClientRect();side.scrollTop=sideTop;if(a.bottom-sideTop>b.bottom||a.top-sideTop<b.top)side.scrollTop=a.top-b.top-b.height/2;}
}

/* ---------- entry points used by app.js ---------- */
function close(){
 if(!root)return;save();hush();stopTape();freeMic();for(const k in tapes){URL.revokeObjectURL(tapes[k]);delete tapes[k];}drawn=-1;clearInterval(timer);if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=null;
 if(screen==='review')window.HSKReview.close();pace=.8;
 root.remove();root=stage=run=null;screen='intro';document.body.classList.remove('exam-open','review-open');document.querySelectorAll('body>[inert]').forEach(n=>{n.inert=false;});
}
async function route(page){
 const study=page.startsWith('review-'),m=EXAMS.find(x=>(study?'review-':'exam-')+x.id===page);if(!m){close();return;}
 if(window.HSKAuth&&!HSKAuth.free(m.id)&&!await HSKAuth.gate()){if(location.hash==='#'+page)location.hash='mock';return;} // round 1 is free, the rest needs a pass (auth.js, middleware.js)
 if(root&&meta===m&&study===(screen==='review')){if(exam)draw();document.title=title(m)+' | HSK';return;} // language change
 close();meta=m;exam=null;if(study){screen='review';run={id:m.id,mode:'review',ans:{},star:{},self:{}};}
 stage=el('div',{class:'ex-stage'},el('p',{class:'ex-page'},tx('문제를 불러오는 중입니다.','Loading the test.','正在加载试题。')));
 const mine=root=el('div',{class:'exam'},stage);[...document.body.children].forEach(n=>{if(n.tagName!=='SCRIPT'&&!(study&&n.matches('.tutor-fab,.tutor-panel')))n.inert=true;});document.body.append(root);document.body.classList.add('exam-open');if(study)document.body.classList.add('review-open'); // the AI tutor stays usable while studying

 try{const [d]=await Promise.all([load(m.id),loadVoices(),HSKVoice.ready]);if(root!==mine)return;exam=d;draw();document.title=title(m)+' | HSK';}
 catch(error){console.error(error);if(root===mine)stage.replaceChildren(el('div',{class:'ex-page'},el('p',{},tx('문제를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.','Could not load the test. Please try again.','无法加载试题，请稍后重试。')),link('#mock',tx('돌아가기','Back','返回'),'ex-btn')));}
}
// The list shows one level at a time; the last level chosen (or opened) is remembered on this device.
const PICKED='hsk-mock-level',kindOf=m=>m.only||!!m.oral,levels=(...kinds)=>[...new Set(EXAMS.filter(m=>kinds.includes(kindOf(m))).map(m=>m.level))].sort();
const chosen={get:()=>store.get(localStorage,PICKED)||'1',set:v=>store.set(localStorage,PICKED,v)};
// kind: false = full tests, true = speaking tests, 'writing' = the writing section by itself
function panel(kind,level){const oral=kind===true,all=store.get(localStorage,RESULTS)||{},list=EXAMS.filter(m=>kindOf(m)===kind&&m.level===level);return !list.length?[]:[
 kind==='writing'?el('div',{class:'mock-panel-head'},el('h2',{},tx('쓰기만 풀기','Writing only','书写·写作专项')),el('p',{},tx('HSK 쓰기 영역만 따로 풀어 봅니다. 실제 시험에서는 듣기·독해와 함께 봅니다.','Practise the HSK writing section by itself. In the real test it comes after listening and reading.','单独练习HSK书写（写作）部分。正式考试中与听力、阅读一起进行。')))
  :oral?el('div',{class:'mock-panel-head'},el('h2',{},tx('스피킹 모의고사','Speaking mock tests','口语模拟考试')),el('p',{},tx('이 사이트에서 녹음하며 풀고 예시 답안과 비교합니다.','Record your answers on this site and compare them with sample answers.','在本站录音作答，并对照参考答案。')))
  :el('div',{class:'mock-panel-head'},el('h2',{},tx('실전 모의고사','Mock tests','模拟考试')),el('p',{},tx('HSK 3.0 시험 순서대로 풀고 바로 채점합니다.','Follow the HSK 3.0 test order and get your score right away.','按HSK 3.0考试顺序作答，即时评分。'))),
 el('div',{class:'mock-grid'},list.map(m=>{const r=all[m.id]?.[0],studied=window.HSKReview.progress(m.id);return el('div',{class:'mock-card'},[window.HSKAuth&&!HSKAuth.free(m.id)?el('span',{class:'mock-lock'},tx('수강권','Pass','课程券')):null,el('strong',{class:'mock-card-title'},m.only?tx(`쓰기 ${m.level}급 ${m.no}회`,`Writing ${m.level} · Test ${m.no}`,`写作${m.level}级 第${m.no}套`):m.oral?tx(`스피킹 ${m.level}급 ${m.no}회`,`Speaking ${m.level} · Test ${m.no}`,`口语${m.level}级 第${m.no}套`):tx(`${m.level.replace('-','~')}급 ${m.no}회`,`Level ${m.level} · Test ${m.no}`,`${m.level}级 第${m.no}套`)),el('span',{class:'mock-card-meta'},icon('list'),tx(`${m.items}문항`,`${m.items} questions`,`${m.items}题`)),el('span',{class:'mock-card-meta'},icon('clock'),tx(`${m.minutes}분 안팎`,`About ${m.minutes} min`,`约${m.minutes}分钟`)),el('span',{class:'mock-card-result'},icon('checkCircle'),r?tx(`최근 점수 ${r.total??r.l+r.r} / ${m.total}`,`Last score ${r.total??r.l+r.r} / ${m.total}`,`最近成绩 ${r.total??r.l+r.r} / ${m.total}`):m.oral||m.only&&m.level!=='2'?tx('직접 또는 AI로 채점','Marked by you or the AI','自评或AI评分'):tx('결과 즉시 확인 가능','Instant results','即时查看结果')),
  el('div',{class:'mock-card-go'},link('#exam-'+m.id,tx('모의고사','Mock test','模拟考试'),'go'),link('#review-'+m.id,[tx('복습용','Study','复习'),studied?el('small',{},`${studied}/${m.items}`):null]))]);}))];}
addEventListener('pagehide',save);
// What review.js needs. exam, meta, root and stage are read through getters because they change with every paper.
const kit={get exam(){return exam;},get meta(){return meta;},get root(){return root;},get stage(){return stage;},store,LET,LEVEL,ZHN,guide,title,secName,secZh,partName,kind,bySelf,choices,spoken,plain,norm,clock,
 han,picture,poolText,chart,tiles,tape,script,hush,dialog,closeDialog,btn,pinyin,setPinyin:v=>store.set(localStorage,PINYIN,v),
 hasVoice:canSpeak,setPace(v){pace=v;},
 aiMark,markResult,rubricView:q=>window.HSKRubric?.view(meta.level,rkind(q)),onHeard(fn){heardHook=fn;},stt:{can:!!STT,on:sttOn,set:v=>store.set(localStorage,STT_KEY,!!v)},
 async play(q){hush();const t=token;await once(q,t);return t===token;},
 async read(text,who){hush();const t=token;await tell([[who||'f',text]],t);return t===token;}};
const examOf=page=>EXAMS.find(x=>'exam-'+x.id===page||'review-'+x.id===page);
window.HSKMock={route,panel,levels,pick:chosen,count:level=>EXAMS.filter(m=>!kindOf(m)&&m.level===level).length,isExam:page=>!!examOf(page),levelOf:page=>examOf(page).level};
})();
