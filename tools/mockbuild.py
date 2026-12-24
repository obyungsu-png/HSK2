"""Mock exam builder (python3 tools/mockbuild.py src.txt mock/<id>.json).
Build mock/<id>.json from a compact source file and check it against the official layout.
Source lines:
 @id hsk5-3 / @meta {json}
 # <section> <type> [cont]      new part
 = [title]                      new group (optional title)
 S m|f 文本                      spoken line (group level before the first item, else item level)
 H 标题 / X 文本 / P 文本 / L 0,1,2,3,4   group title / text paragraph / pool entry / slots
 -                              new item
 Q 问题  O a | *b | c | d  A n  T ko || en  W ko || en  I img…  M 100  E line (joined with \n)
 W = reason for one option (one W per option, in order); N ko || en = one explanation of the answer
   (picture, true/false and shared-pool questions, shown as 정답 이유 on the review screen)
Levels 3-4 also use:
 x                              the part's example item (lines after it fill part.ex)
 G img img…                     picture pool of the part (listening pool)
 P 文本 before any group         word or reply pool of the part (reply / blank)
 X 文本 after - or x             the item's own text (reading reply / blank / ask3 singles)
 A 字 / Y pinyin / K 词          hanzi answer, its pinyin, the word for a sentence item
 J {json}                       extra keys for the open item, else for the part (gap, w…)
WHY lines (W) are required on levels 5-6 and optional on levels 3-4 (3 options on levels 1-3, 4 above).
Levels 1-2 also use (layout from the official HSK（一级）/（二级）样卷 in HSK3.0.zip, checked 2026-12-17):
 G img img img after - or x     the three pictures of a pic3 item
 C ?也 铁                       component cells: "?也" is a split tile with its left part missing
 @py 词=cí 词语=cíyǔ             pinyin for words the vocab lists do not have (or to override them)
Chinese text on levels 1-2 is written word by word with spaces; pinyin comes from @py, the existing
hsk1-1/hsk2-1 maps and vocab/*.csv, and every word still missing is reported.
"""
import json,re,sys,collections
LAYOUT={'1':[('listening','pic3',5),('listening','txt3',5),('listening','pool',5),('listening','ask3',5),('reading','pool',5),('reading','reply',5),('reading','blank',5),('reading','ask3',5)],
        '2':[('listening','pic3',5),('listening','pool',5),('listening','pool',5),('listening','ask3',10),('reading','pool',5),('reading','blank',5),('reading','reply',5),('reading','reply',5),('reading','ask3',5),('writing','component',5),('writing','hanzi',5)],
        '3':[('listening','pool',5),('listening','pool',5),('listening','ask3',10),('listening','ask3',10),('reading','reply',5),('reading','reply',5),('reading','blank',5),('reading','blank',5),('reading','ask3',6),('reading','ask3',[2,2]),('writing','hanzi',5),('writing','sent',5)],
        '4':[('listening','ask3',14),('listening','ask3',14),('listening','ask3',[2,2]),('reading','blank',5),('reading','blank',5),('reading','ask3',8),('reading','ask3',[2,2,3]),('reading','insert',[3,4]),('writing','sent',5),('writing','essay',1)],
        '5':[('listening','ask3',10),('listening','ask3',[2,2,2,3]),('listening','ask3',[2,2,3,3,3,3]),('reading','cloze',[3,3,4]),('reading','order',[5,5]),('reading','ask3',[3,4,4,4]),('writing','essay',1),('writing','essay',1)],
        '6':[('listening','talk',8),('listening','ask3',[3,3,3,4,4,3]),('listening','ask3',[4,4,4]),('reading','cloze',[5,5]),('reading','insert',[5,5]),('reading','ask3',[4,4,4,4,4]),('writing','essay',1),('writing','essay',1)]}
def tr(s):
    a,b=s.split('||');return {'ko':a.strip(),'en':b.strip()}
def parse(path):
    d={};parts=[];part=grp=item=None;errs=[]
    for ln,raw in enumerate(open(path,encoding='utf-8'),1):
        line=raw.rstrip('\n')
        if not line.strip() or line.startswith('//'):continue
        k,_,v=line.partition(' ');v=v.strip()
        try:
            if k=='@id':d['id']=v
            elif k=='@meta':d.update(json.loads(v))
            elif k=='#':
                w=v.split();part={'section':w[0],'type':w[1]};
                if 'cont' in w[2:]:part={'cont':True,**part}
                parts.append(part);grp=item=None
            elif k=='=':
                grp={};
                if v:grp['title']=v
                part.setdefault('groups',[]).append(grp);item=None
            elif k=='-':
                item={};(grp if grp is not None else part).setdefault('items',[]).append(item)
            elif k=='x':item={};part['ex']=item
            elif k=='G':(item if item is not None else part)['pics']=v.split()
            elif k=='C':item['cells']=[list(x) if '?' in x else x for x in v.split()]
            elif k=='@py':
                for x in v.split():w,_,y=x.partition('=');d.setdefault('pinyin',{})[w]=y
            elif k=='Y':item['py']=v
            elif k=='K':item['word']=v
            elif k=='J':(item if item is not None else part).update(json.loads(v))
            elif k=='S':
                who,_,t=v.partition(' ');assert who in('m','f'),'speaker'
                (item if item is not None else grp).setdefault('said',[]).append([who,t.strip()])
            elif k=='H':grp['title']=v
            elif k=='X':(item if item is not None else grp).setdefault('text',[]).append(v)
            elif k=='P':(grp if grp is not None else part).setdefault('pool',[]).append(v)
            elif k=='L':grp['slots']=[int(x) for x in v.split(',')]
            elif k=='Q':item['q']=v
            elif k=='O':
                o=[x.strip() for x in v.split('|')];stars=[i for i,x in enumerate(o) if x.startswith('*')]
                assert len(stars)==1,'one * needed';item['opts']=[x.lstrip('*') for x in o];item['a']=stars[0]
            elif k=='A':item['a']=int(v) if v.lstrip('-').isdigit() else v
            elif k=='T':item['tr']=tr(v)
            elif k=='W':item.setdefault('why',[]).append(tr(v))
            elif k=='N':item['note']=tr(v)
            elif k=='I':item['shots']=v.split()
            elif k=='M':item['min']=int(v)
            elif k=='E':
                if 'a' in item and isinstance(item['a'],list):item['a'][0]+='\n'+v
                else:item['a']=[v]
            else:errs.append(f'{ln}: unknown key {k}')
        except Exception as e:errs.append(f'{ln}: {e!r} :: {line[:60]}')
    d['parts']=parts;return d,errs
def han(t):return len(re.findall(r'[一-鿿]',t))
def inorder(a):
    # four or more answers in a row going up or down (B C D E) give the pattern away
    if len(a)<4 or not all(isinstance(x,int) for x in a):return False
    for sgn in(1,-1):
        run=1
        for x,y in zip(a,a[1:]):
            run=run+1 if (y-x)*sgn>0 else 1
            if run>=4:return True
    return False
def check(d,errs):
    lay=LAYOUT[d['level']];P=d['parts']
    if len(P)!=len(lay):errs.append(f'parts {len(P)} != {len(lay)}')
    dist=collections.Counter();n=0;lens=[]
    for p,(sec,typ,shape) in zip(P,lay):
        if (p['section'],p['type'])!=(sec,typ):errs.append(f"part {sec} {typ} got {p['section']} {p['type']}")
        got=len(p['items']) if 'items' in p else [len(g['items']) for g in p['groups']]
        if got!=shape:errs.append(f'{sec} {typ}: shape {got} != {shape}')
        if typ in('pool','reply','blank'):
            src=p.get('pics') or p.get('pool') or []
            ans=[i.get('a') for i in p.get('items',[])]
            if not src:errs.append(f'{sec} {typ}: no pool')
            if any(not isinstance(a,int) or not 0<=a<len(src) for a in ans):errs.append(f'{sec} {typ}: answer out of pool {ans}')
            if len(set(ans))!=len(ans):errs.append(f'{sec} {typ}: repeated answer {ans}')
            if 'ex' in p and p['ex'].get('a') in ans:errs.append(f'{sec} {typ}: example answer reused')
            if inorder(ans):errs.append(f'{sec} {typ}: answers run in order {ans}, reorder the pool')
            if sec=='reading':lens.append((typ,sum(han(''.join(i.get('text',[]))) for i in p.get('items',[]))//max(len(ans),1)))
        for g in p.get('groups',[None]):
            its=g['items'] if g else p['items']
            if g:
                txt=''.join(g.get('text',[]))
                if typ in('cloze','insert'):
                    ph=re.findall(r'\{(\d+)\}',txt)
                    if ph!=[str(i) for i in range(len(its))]:errs.append(f'{typ} placeholders {ph}')
                if typ=='order':
                    if len(g.get('pool',[]))!=5 or sorted(i['a'] for i in its)!=[0,1,2,3,4]:errs.append('order pool/answers')
                    g.setdefault('slots',[0,1,2,3,4])
                if typ=='insert':
                    want=6 if d['level']=='6' else len(its)
                    if len(g.get('pool',[]))!=want or len({i['a'] for i in its})!=len(its):errs.append('insert pool/answers')
                    if inorder([i['a'] for i in its]):errs.append(f"insert answers run in order {[i['a'] for i in its]}, reorder the pool")
                if sec=='reading':lens.append((typ,han(txt+''.join(g.get('pool',[])))))
                if sec=='listening' and not g.get('said'):errs.append('listening group without said')
            for it in its:
                n+=1
                if typ=='essay':
                    for key in('q','min','a','tr'):
                        if key not in it:errs.append(f'essay {n} missing {key}')
                    if 'a' in it and han(it['a'][0])<it.get('min',0):errs.append(f"essay {n} sample {han(it['a'][0])} < min")
                    continue
                if 'tr' not in it:errs.append(f'item {n} no tr')
                if typ in('pool','reply','blank'):continue
                if typ=='pic3':
                    if len(it.get('pics',[]))!=3 or not it.get('said') or not isinstance(it.get('a'),int):errs.append(f'pic3 {n} needs 3 pics, said, a')
                    dist[it['a']]+=1;continue
                if typ=='component':
                    if it is its[-1] and inorder([i.get('a') for i in its]):errs.append('component answers run in order, reorder the pool')
                    if not it.get('word') or not it.get('cells') or not isinstance(it.get('a'),int) or not 0<=it['a']<len(p.get('pool',[])):errs.append(f'component {n} needs word, cells, a in pool')
                    continue
                if typ=='hanzi':
                    if not it.get('py') or not isinstance(it.get('a'),str) or not it.get('text'):errs.append(f'hanzi {n} needs text, py, a')
                    continue
                if typ=='sent':
                    if not it.get('word') or not isinstance(it.get('a'),list) or it['word'] not in it['a'][0]:errs.append(f'sent {n} needs word in sample')
                    continue
                if typ in('order','insert'):
                    if not isinstance(it.get('a'),int):errs.append(f'item {n} no a')
                    continue
                no=3 if d['level'] in('1','2','3') else 4
                if len(it.get('opts',[]))!=no:errs.append(f"item {n} opts {len(it.get('opts',[]))}")
                if (d['level'] in('5','6') or 'why' in it) and len(it.get('why',[]))!=no:errs.append(f"item {n} why {len(it.get('why',[]))}")
                if sec=='reading' and not g and typ=='ask3' and not it.get('text'):errs.append(f'item {n} no text')
                if sec=='listening' and not g and not it.get('said'):errs.append(f'item {n} no said')
                if typ not in('talk','cloze','txt3') and 'q' not in it:errs.append(f'item {n} no q')
                dist[it['a']]+=1
    return n,dist,lens
def fill_pinyin(d,errs):
    import csv,os
    base=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
    known={}
    for f in ('hsk7-9','hsk6','hsk5','hsk4','hsk3','hsk2','hsk1'):
        for r in csv.reader(open(f'{base}/vocab/{f}.csv',encoding='utf-8-sig')):
            if len(r)<2 or r[0]=='단어':continue
            w,y=r[0].strip(),r[1].split('/')[0].strip() # one row per word: 好 "hǎo / hào" → hǎo
            known[w]=y
            if '(' in w and '(' in y: # 没(有) méi(yǒu) → 没 méi, 没有 méiyǒu
                known[re.sub(r'\(.*?\)','',w)]=re.sub(r'\(.*?\)','',y);known[re.sub(r'[()]','',w)]=re.sub(r'[()]','',y)
    for f in ('hsk2-1','hsk1-1'):
        try:known.update(json.load(open(f'{base}/mock/{f}.json',encoding='utf-8')).get('pinyin',{}))
        except OSError:pass
    own=d.get('pinyin',{});words=[]
    def walk(o,k=''):
        if isinstance(o,str):
            if k in('tr','why','py','pics','a','shots','section','type','title') or o.startswith('mock/'):return
            words.extend(o.split(' ') if ' ' in o or k!='cells' else [o])
        elif isinstance(o,list):[walk(x,k) for x in o]
        elif isinstance(o,dict):[walk(v,kk) for kk,v in o.items() if kk not in('tr','why','py','cells','pinyin')]
    for p in d['parts']:walk({k:v for k,v in p.items() if not(k=='pool' and p['type']=='component')})
    out={};miss=[]
    for w in words:
        if not re.search(r'[一-鿿]',w) or w in out:continue
        y=own.get(w) or known.get(w)
        if y:out[w]=y
        else:miss.append(w)
    if miss:errs.append('no pinyin: '+' '.join(dict.fromkeys(miss)))
    d['pinyin']=out
if __name__=='__main__':
    src,out=sys.argv[1],sys.argv[2]
    d,errs=parse(src);n,dist,lens=check(d,errs)
    if d.get('level') in('1','2'):fill_pinyin(d,errs)
    print('items',n,'answers',dict(sorted(dist.items())));print('reading lengths',lens)
    if errs:print('\n'.join(errs));sys.exit(1)
    json.dump(d,open(out,'w',encoding='utf-8'),ensure_ascii=False,indent=1);print('wrote',out)
