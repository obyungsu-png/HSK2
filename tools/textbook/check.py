"""Word-level check for textbook texts: forward maximum matching against vocab/*.csv (HSK 3.0 level = column 공식).
Usage: python3 check.py l01.py  (or hsk6/l01.py; the module's LEVEL, default 5, sets the limit)."""
import csv,re,sys,collections,importlib.util
import os
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','vocab')+'/'
lv={};row={}
for n,f in [(1,'hsk1'),(2,'hsk2'),(3,'hsk3'),(4,'hsk4'),(5,'hsk5'),(6,'hsk6'),(7,'hsk7-9')]:
    for r in csv.DictReader(open(V+f+'.csv',encoding='utf-8-sig')):
        off=r['공식'].strip();level=(7 if off=='7-9' else int(off)) if off else 8   # 8 = only in old HSK lists
        for part in r['단어'].strip().split('/'):
            for x in (re.sub(r'\(.*?\)','',part),part):
                x=re.sub(r'[^一-鿿]','',x)
                if x and level<lv.get(x,9): lv[x]=level;row[x]=r
MAXL=max(map(len,lv))
def seg(t,extra=()):
    out=[];ML=max([MAXL]+[len(x) for x in extra])  # 단어장보다 긴 이름(예: 故宫博物院)도 한 덩어리로
    for run in re.findall(r'[一-鿿]+',t):
        i=0
        while i<len(run):
            for L in range(min(ML,len(run)-i),0,-1):
                w=run[i:i+L]
                if w in lv or w in extra or L==1: out.append(w);i+=L;break
    return out
def report(texts,extra=(),level=5):
    words=[w for t in texts for w in seg(t,extra)]
    c=collections.Counter(lv.get(w,9) if w not in extra else 0 for w in words)
    tot=sum(c.values());within=sum(v for k,v in c.items() if k<=level)
    hi=sorted({w for w in words if w not in extra and lv.get(w,9)>level},key=lambda w:lv.get(w,9))
    return within/tot, c, [(w,lv.get(w,9)) for w in hi]
if __name__=='__main__':
    spec=importlib.util.spec_from_file_location('m',sys.argv[1]);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
    names=set(getattr(m,'NAMES',[]));L=getattr(m,'LEVEL',5)
    for k,t in m.check_texts():
        r,c,hi=report([t],names,L)
        print(f'{k}: {len(re.findall(r"[一-鿿]",t))}자, {L}급 이하 {r:.1%}, {L}급 초과 {hi}')
