/* Korean text of the teacher's book and workbook pages, for the English / Chinese view (book.js reads the result).
   node tools/textbook/i18n.js materials/new-hsk5          report what is not translated yet
   node tools/textbook/i18n.js materials/new-hsk5 --stub   also add the missing texts to the files with empty translations

   Each text node (and title / aria-label / placeholder, and the strings in a workbook's #bk-data) that has Korean in it is one key,
   spaces squeezed. i18n/common.json holds texts on 3 or more pages and book.js's own words; i18n/<page>.json the rest.
   A value is [English, Chinese]; an empty one falls back to Korean. Keep Chinese text, names and numbers as they are. */
const fs=require('fs'),path=require('path');
const dir=process.argv[2]||'materials/new-hsk5',stub=process.argv.includes('--stub');
const HAN=/[\uac00-\ud7a3]/;
const norm=s=>s.replace(/\s+/g,' ').trim();
const ent=s=>s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):+e.slice(1)):{amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[e.toLowerCase()]);
function texts(html){
 const out=new Set(),add=s=>{s=norm(ent(s));if(HAN.test(s))out.add(s);};
 const data=html.match(/<script[^>]*id="bk-data"[^>]*>([\s\S]*?)<\/script>/);
 if(data){const walk=v=>{if(typeof v==='string')add(v);else if(v&&typeof v==='object')Object.values(v).forEach(walk);};walk(JSON.parse(data[1]));}
 const body=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi,'').replace(/^[\s\S]*?<body[^>]*>/i,'');
 for(const m of body.matchAll(/\s(?:title|aria-label|placeholder|alt)="([^"]*)"/g))add(m[1]);
 for(const part of body.split(/<[^>]*>/))add(part);
 const t=html.match(/<title>([^<]*)<\/title>/);if(t)add(t[1]);
 return out;
}
const pages=fs.readdirSync(dir).filter(f=>/^(index|lesson\d+|workbook\d+)\.html$/.test(f)).sort();
const per=Object.fromEntries(pages.map(f=>[f.replace('.html',''),texts(fs.readFileSync(path.join(dir,f),'utf8'))]));
const count=new Map();for(const s of Object.values(per))for(const k of s)count.set(k,(count.get(k)||0)+1);
const I=path.join(dir,'i18n');fs.mkdirSync(I,{recursive:true});
const load=n=>{try{return JSON.parse(fs.readFileSync(path.join(I,n+'.json'),'utf8'));}catch{return {};}};
const common=load('common');
const done=v=>Array.isArray(v)&&v[0]&&v[1];
let missing=0;
for(const [k,n] of count)if(n>=3&&!(k in common))common[k]=['',''];
for(const [name,set] of Object.entries(per)){
 const own=load(name),need=[...set].filter(k=>!done(common[k])&&!(count.get(k)>=3)&&!done(own[k]));
 if(need.length){missing+=need.length;console.log(`${name}: ${need.length} not translated`);}
 if(stub&&need.length){for(const k of need)own[k]??=['',''];fs.writeFileSync(path.join(I,name+'.json'),JSON.stringify(own,null,1)+'\n');}
}
const cm=Object.entries(common).filter(([,v])=>!done(v)).length;
if(cm)console.log(`common: ${cm} not translated`);
if(stub)fs.writeFileSync(path.join(I,'common.json'),JSON.stringify(common,null,1)+'\n');
console.log(missing+cm?`${missing+cm} texts left`:'all translated');
