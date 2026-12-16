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
"""
import json,re,sys,collections
LAYOUT={'5':[('listening','ask3',10),('listening','ask3',[2,2,2,3]),('listening','ask3',[2,2,3,3,3,3]),('reading','cloze',[3,3,4]),('reading','order',[5,5]),('reading','ask3',[3,4,4,4]),('writing','essay',1),('writing','essay',1)],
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
            elif k=='S':
                who,_,t=v.partition(' ');assert who in('m','f'),'speaker'
                (item if item is not None else grp).setdefault('said',[]).append([who,t.strip()])
            elif k=='H':grp['title']=v
            elif k=='X':grp.setdefault('text',[]).append(v)
            elif k=='P':grp.setdefault('pool',[]).append(v)
            elif k=='L':grp['slots']=[int(x) for x in v.split(',')]
            elif k=='Q':item['q']=v
            elif k=='O':
                o=[x.strip() for x in v.split('|')];stars=[i for i,x in enumerate(o) if x.startswith('*')]
                assert len(stars)==1,'one * needed';item['opts']=[x.lstrip('*') for x in o];item['a']=stars[0]
            elif k=='A':item['a']=int(v)
            elif k=='T':item['tr']=tr(v)
            elif k=='W':item.setdefault('why',[]).append(tr(v))
            elif k=='I':item['shots']=v.split()
            elif k=='M':item['min']=int(v)
            elif k=='E':
                if 'a' in item and isinstance(item['a'],list):item['a'][0]+='\n'+v
                else:item['a']=[v]
            else:errs.append(f'{ln}: unknown key {k}')
        except Exception as e:errs.append(f'{ln}: {e!r} :: {line[:60]}')
    d['parts']=parts;return d,errs
def han(t):return len(re.findall(r'[一-鿿]',t))
def check(d,errs):
    lay=LAYOUT[d['level']];P=d['parts']
    if len(P)!=len(lay):errs.append(f'parts {len(P)} != {len(lay)}')
    dist=collections.Counter();n=0;lens=[]
    for p,(sec,typ,shape) in zip(P,lay):
        if (p['section'],p['type'])!=(sec,typ):errs.append(f"part {sec} {typ} got {p['section']} {p['type']}")
        got=len(p['items']) if 'items' in p else [len(g['items']) for g in p['groups']]
        if got!=shape:errs.append(f'{sec} {typ}: shape {got} != {shape}')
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
                    if len(g.get('pool',[]))!=6 or len({i['a'] for i in its})!=5:errs.append('insert pool/answers')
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
                if typ in('order','insert'):
                    if not isinstance(it.get('a'),int):errs.append(f'item {n} no a')
                    continue
                if len(it.get('opts',[]))!=4:errs.append(f"item {n} opts {len(it.get('opts',[]))}")
                if len(it.get('why',[]))!=4:errs.append(f"item {n} why {len(it.get('why',[]))}")
                if sec=='listening' and not g and not it.get('said'):errs.append(f'item {n} no said')
                if typ!='talk' and typ!='cloze' and 'q' not in it:errs.append(f'item {n} no q')
                dist[it['a']]+=1
    return n,dist,lens
if __name__=='__main__':
    src,out=sys.argv[1],sys.argv[2]
    d,errs=parse(src);n,dist,lens=check(d,errs)
    print('items',n,'answers',dict(sorted(dist.items())));print('reading lengths',lens)
    if errs:print('\n'.join(errs));sys.exit(1)
    json.dump(d,open(out,'w',encoding='utf-8'),ensure_ascii=False,indent=1);print('wrote',out)
