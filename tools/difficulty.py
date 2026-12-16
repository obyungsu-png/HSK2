# Difficulty check: share of words inside the level, by forward maximum matching against vocab/*.csv.
# Usage: python3 tools/difficulty.py 5 mock/hsk5-3.json [official.txt]
# official.txt is pdftotext -layout output of the official sample paper, e.g. HSK/HSK（五级）样卷.pdf inside
# https://hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip (linked from chinesetest.cn/HSK/5, checked 2026-12-16).
# Official samples (2026-12-16): level 5 reading 86.8% in level, 2.6% HSK7-9; level 6 reading 85.5% in level, 6.1% HSK7-9.
import csv,json,re,sys,collections
import os
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','vocab')+'/'
lv={}
for n,f in [(1,'hsk1'),(2,'hsk2'),(3,'hsk3'),(4,'hsk4'),(5,'hsk5'),(6,'hsk6'),(7,'hsk7-9')]:
    for r in csv.reader(open(V+f+'.csv',encoding='utf-8-sig')):
        w=r[0].strip()
        for x in re.split(r'[｜|/（(]',w):
            x=re.sub(r'[^一-鿿]','',x)
            if x and x not in lv: lv[x]=n
MAXL=max(map(len,lv))
def seg(t):
    out=[]
    for run in re.findall(r'[一-鿿]+',t):
        i=0
        while i<len(run):
            for L in range(min(MAXL,len(run)-i),0,-1):
                w=run[i:i+L]
                if w in lv or L==1: out.append(w);i+=L;break
    return out
def report(name,t,level):
    ws=seg(t);c=collections.Counter()
    for w in ws:
        n=lv.get(w)
        c['ok' if n and n<=level else ('7-9' if n==7 else ('above' if n else 'unk'))]+=1
    tot=len(ws) or 1
    print(f"{name:28s} chars={len(re.findall(r'[一-鿿]',t)):5d} words={tot:5d} in-level={c['ok']/tot:5.1%} above={c['above']/tot:5.1%} 7-9={c['7-9']/tot:5.1%} unknown={c['unk']/tot:5.1%}")
def jtext(f,section):
    d=json.load(open(f));out=[]
    def walk(o):
        if isinstance(o,str):out.append(o)
        elif isinstance(o,list):[walk(x) for x in o]
        elif isinstance(o,dict):
            for k,v in o.items():
                if k in('tr','why','a','shots','pinyin'):continue
                if k=='said':[out.append(x[1]) for x in v]
                else:walk(v)
    for p in d['parts']:
        if p['section']==section:walk(p)
    return '\n'.join(out)
if __name__=='__main__':
    level=int(sys.argv[1])
    for f in sys.argv[2:]:
        if f.endswith('.txt'):
            t=open(f).read();a=t.find('二、阅');b=t.find('三、写')
            report(f.split('/')[-1]+' listen',t[:a],level);report(f.split('/')[-1]+' read',t[a:b],level)
        else:
            report(f.split('/')[-1]+' listen',jtext(f,'listening'),level);report(f.split('/')[-1]+' read',jtext(f,'reading'),level)
