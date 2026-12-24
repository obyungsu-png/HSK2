/* PDF downloads of the new HSK 5 pages, for the [PDF] menu (book.js): pdf/<name>.pdf (questions; answers folded away)
   and pdf/<name>-answers.pdf (every answer, sample and listening script shown). Printed by Microsoft Edge or Chrome without a window.
   Usage: node tools/textbook/pdf.js materials/new-hsk5 [lesson01 workbook01 ...]   (no names = every lessonNN and workbookNN page) */
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),{pathToFileURL}=require('url');
const [,,dir='materials/new-hsk5',...names]=process.argv;
const BROWSERS=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const browser=BROWSERS.find(b=>fs.existsSync(b));if(!browser)throw new Error('Edge or Chrome not found');
const pages=names.length?names:fs.readdirSync(dir).filter(f=>/^(lesson|workbook)\d\d\.html$/.test(f)).map(f=>f.replace('.html',''));
fs.mkdirSync(path.join(dir,'pdf'),{recursive:true});
const profile=fs.mkdtempSync(path.join(require('os').tmpdir(),'hskpdf-'));
for(const name of pages)for(const [mode,suffix] of [['q',''],['ans','-answers']]){
  const out=path.resolve(dir,'pdf',name+suffix+'.pdf'),url=pathToFileURL(path.resolve(dir,name+'.html')).href+'?pdf='+mode;
  execFileSync(browser,['--headless','--disable-gpu','--no-first-run','--user-data-dir='+profile,'--no-pdf-header-footer','--run-all-compositor-stages-before-draw','--virtual-time-budget=15000','--print-to-pdf='+out,url],{stdio:'ignore',timeout:120000});
  console.log(path.relative(process.cwd(),out),Math.round(fs.statSync(out).size/1024)+' KB');
}
fs.rmSync(profile,{recursive:true,force:true});
