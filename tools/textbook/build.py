"""Build one lesson HTML of the new HSK 5 course from a data module (lNN.py).
Usage: python3 tools/textbook/build.py tools/textbook/l01.py materials/new-hsk5
Set TEXTBOOK_SOLO=1 to build one lesson without reading the other lessons (no contents page).
Word levels come from vocab/*.csv (column 공식); words above the book's level get a level tag in the word table.
Other levels: put the lessons in their own folder with LEVEL=6 in each module and an orig.txt there, e.g.
  python3 tools/textbook/build.py tools/textbook/hsk6/l01.py materials/new-hsk6
Those pages use book.css / book.js from ../new-hsk5/.
New page plan (body.v2, like 《新HSK教程》; 5급 1과 first): a module with PHOTOS gets the Lesson number box, a scene photo in each
课文, 热身 words matched to photos, 看图造句 in 综合练习 (before 写作) and a 词性 column in the word table (POS). book.js draws the
speech bubbles, faces, word listen buttons and the panda. Photos are <out>/img/<name>.jpg, 480×360 (4:3), from Pexels:
  PHOTOS={'texts':[(name, alt, pexels_id)]×4,                      # alt: what the photo shows (Chinese)
          'warm':{'words':[6 words, A–F], 'pics':[(name, alt, word, pexels_id)]×6},
          'make':[(name, alt, word, sample sentence, pexels_id)]×3}
  POS={'进步':'v./n.', ...}   # every new word of the lesson: n. v. adj. adv. conj. prep. m. pron. num. aux. int. ono. (a/b for two)
A missing photo shows as a frame with its alt text."""
import sys,os,re,html,importlib.util,csv
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import check
def zhq(s):
    """ASCII double quotes -> “ ” (alternating), for Chinese and Korean text."""
    s=str(s);k=[0]
    def f(_):
        k[0]+=1;return '“' if k[0]%2 else '”'
    return re.sub('"',f,s)
def E(s): return html.escape(zhq(s),quote=False)
LV_NAME={1:'1',2:'2',3:'3',4:'4',5:'5',6:'6',7:'7~9',8:'예전 목록만'}

def load(p):
    s=importlib.util.spec_from_file_location('m',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def body_of(t):
    return '\n'.join(x[1] for x in t['lines']) if t['kind']=='dialogue' else '\n'.join(t['paras'])

HERE=os.path.dirname(os.path.abspath(__file__))
DATA=HERE    # folder of the lesson modules (set from the module path in __main__)
LEVEL=5      # the book's level (module LEVEL, default 5)
# Exam facts shown in each lesson's notes. 5급: the site's level 5 mock (official sample paper, checked 2026-12-16) and the
# 2025-11 standard news (2026-12-24). 6급: the site's level 6 mock (official sample HSK6_yj_1110, checked 2026-12-16);
# word count from the site vocab by new-standard level (2026-12-24).
CFG={5:dict(cn='五',assets='',form='독해 빈칸·순서, 쓰기, 말하기',
            src='<!-- 시험 구성: 이 사이트 5급 모의고사(공식 샘플 시험지 기준, 2026-12-16 확인), 어휘 수: 2025년 11월 발표 등급 기준 보도(2026-12-24 확인) -->',
            exam=['필기 시험: 듣기·독해·쓰기 72문항, 약 110분. 쓰기는 2문항 40분 (그림 보고 100자 이상, 주제 글 200자 이상).',
                  '말하기 시험: 5문항, 약 23분 (들은 이야기 다시 말하기 2, 사진 보고 말하기 1, 질문에 답하기 2).',
                  '어휘: 1~5급 누적 약 3,600개. 이 과 본문은 5급 이하 단어 비율이 96% 이상입니다.']),
     6:dict(cn='六',assets='../new-hsk5/',form='독해 빈칸·문장 넣기, 쓰기 실용문·주제 글, 말하기',
            src='<!-- 시험 구성: 이 사이트 6급 모의고사(공식 샘플 시험지 HSK6_yj_1110 기준, 2026-12-16 확인), 어휘 수: 이 사이트 단어장의 새 기준 급수(2026-12-24) -->',
            exam=['필기 시험: 듣기·독해·쓰기 82문항, 약 120분. 쓰기는 2문항 45분 (실용문 150자 이상, 주제 글 300자 이상).',
                  '말하기 시험: 5문항, 약 23분 (들은 이야기 다시 말하기 2, 사진 보고 말하기 1, 질문에 답하기 2).',
                  '어휘: 1~6급 누적 약 5,300개. 이 과 본문은 6급 이하 단어 비율이 95% 이상입니다.'])}
def C(k): return CFG[LEVEL][k]
def lesson_files():
    return sorted(f for f in os.listdir(DATA) if re.fullmatch(r'l\d\d\.py',f))
_cache={}
def earlier_words(no):
    """Words already taught as new words in lessons before `no`."""
    seen=set()
    if os.environ.get('TEXTBOOK_SOLO'): return seen   # build one lesson alone (other lessons may be half-written)
    for f in lesson_files():
        n=int(f[1:3])
        if n>=no: break
        if n not in _cache: _cache[n]=new_words(load(os.path.join(DATA,f)),seen.copy())
        for ws in _cache[n]: seen.update(ws)
    return seen
def new_words(m,before=None):
    """New words per text: first appearance in the course, HSK 3.0 level = the book's level (or one above, marked)."""
    seen=set(earlier_words(m.NO) if before is None else before);out=[]
    skip=set(getattr(m,'SKIP_WORDS',[]));extra=getattr(m,'EXTRA_WORDS',{})
    for i,t in enumerate(m.TEXTS):
        ws=[]
        for w in check.seg(body_of(t),set(m.NAMES)):
            if w in seen or w in skip or w in m.NAMES: continue
            l=check.lv.get(w,9)
            if (l==LEVEL or l==LEVEL+1 or w in extra.get(i,())) and w in check.row:
                seen.add(w);ws.append(w)
        for w in extra.get(i,()):
            if w not in seen and w in check.row: seen.add(w);ws.append(w)
        out.append(ws)
    return out

def vocab_table(ws,start,pos=None):
    rows=[]
    for k,w in enumerate(ws):
        r=check.row[w];l=check.lv.get(w,9)
        tag='' if l<=LEVEL else f'<span class="tag">{LV_NAME.get(l,"")}급</span>'
        pc='' if pos is None else f'<td class="pos">{E(pos.get(w,""))}</td>'
        rows.append(f'<tr><td class="n">{start+k}</td><td class="zh">{E(r["단어"])}</td><td class="py">{E(r["병음"])}</td>{pc}<td>{E(r["한국어 뜻"])}{tag}</td><td class="en">{E(r["영어 뜻"])}</td></tr>')
    return '<table class="words"><thead><tr><th>#</th><th>生词</th><th>拼音</th>'+('' if pos is None else '<th>词性</th>')+'<th>뜻</th><th>English</th></tr></thead><tbody>'+''.join(rows)+'</tbody></table>'

def mcq(items,letters='ABCD'):
    out=['<ol class="mcq">']
    for q,opts,a in items:
        o=''.join(f'<li><b>{letters[j]}</b> {E(x)}</li>' for j,x in enumerate(opts))
        out.append(f'<li><p>{E(q)}</p><ul class="opts">{o}</ul></li>')
    out.append('</ol>');return ''.join(out)

def answers(pairs):
    body=E(pairs[0]) if len(pairs)==1 else '　'.join(f'{i+1}. {E(a)}' for i,a in enumerate(pairs))
    return '<details class="ans"><summary>参考答案 · 정답</summary><p>'+body+'</p></details>'

def nl(s): return E(s).replace('\n','<br>')

def orig(): return {int(r[0]):r for r in (l.rstrip('\n').split('|') for l in open(os.path.join(DATA,'orig.txt'),encoding='utf-8') if l[:1].isdigit())}
def changes(m):
    # 이 과에 무엇이 있는지 짧게 (원본과 비교하는 말은 쓰지 않음, 2026-12-24)
    nn=f'{m.NO:02d}'
    out=['课文: 课文1·2 대화, 课文3 이야기, 课文4 설명문. 먼저 듣고, 읽은 뒤 질문으로 내용을 확인합니다.',
         '小语讲堂 1~4: '+'、'.join(E(g["name"]) for g in m.GRAMMAR)+'. 课文마다 바로 뒤에 하나씩 나옵니다.',
         f'辨析: {E(m.DISCRIM["pair"][0])} — {E(m.DISCRIM["pair"][1])}. 뜻이 비슷한 두 말을 예문으로 나눠 봅니다.']
    if getattr(m,'CHAR_FAMILIES',None):
        out.append('글자로 단어 넓히기: '+'·'.join(E(c[0]) for c in m.CHAR_FAMILIES)+'. 이 과 단어의 글자로 아는 단어를 넓힙니다.')
    out.append(f'综合练习·任务: 새 HSK {LEVEL}급 시험 형식({C("form")})으로 연습합니다. 문제를 더 풀려면 <a href="workbook{nn}.html">연습책(练习册)</a>을 쓰세요.')
    return out
OUT='.'
def built(no): return os.path.exists(os.path.join(OUT,f'lesson{no:02d}.html'))
def nav(no):
    fs=[n for n in (int(f[1:3]) for f in lesson_files()) if n==no or built(n)]
    prev=f'<a href="lesson{no-1:02d}.html">← 第{no-1}课</a>' if no-1 in fs else '<span></span>'
    nxt=f'<a href="lesson{no+1:02d}.html">第{no+1}课 →</a>' if no+1 in fs else '<span></span>'
    return f'<nav class="pager">{prev}<a href="index.html">목차</a>{nxt}</nav>'

def photo(name,alt): return f'<figure class="photo"><img src="img/{name}.jpg" alt="{E(alt)}"></figure>'
def build(m):
    W=new_words(m)
    P=[];PH=getattr(m,'PHOTOS',None);V2=PH is not None;POS=getattr(m,'POS',{}) if V2 else None
    # 표지
    P.append(f'''<header class="cover">
<p class="series">新HSK {C('cn')}级 · 教师用书</p>
{f'<p class="lno"><span>Lesson</span><b>{m.NO}</b></p>' if V2 else ''}<h1><span class="no">第{m.NO}课</span> {E(m.TITLE)}</h1>
<p class="sub">{E(m.TITLE_KO)}</p>
</header>''')
    # 교사용 개요
    allw=[w for ws in W for w in ws]
    P.append(f'''<section class="teacher" id="plan">
<h2>一、教学内容和教学目标 <small>수업 내용과 목표</small></h2>
<table class="plan"><tr><th>主题</th><td>{E(m.THEME)} — {E(m.THEME_KO)}</td></tr>
<tr><th>语言点</th><td>{"、".join(E(g["name"]) for g in m.GRAMMAR)}</td></tr>
<tr><th>辨析</th><td>{E(m.DISCRIM["pair"][0])} — {E(m.DISCRIM["pair"][1])}</td></tr>
<tr><th>词汇</th><td>{len(allw)}개: {"、".join(E(check.row[w]["단어"]) for w in allw)}</td></tr>
<tr><th>篇章</th><td>课文1·2 대화, 课文3 이야기, 课文4 설명문 ({sum(len(re.findall(r"[一-鿿]",body_of(t))) for t in m.TEXTS)}자)</td></tr>
</table>
<h3>이 과의 구성</h3><ul>{"".join(f"<li>{c}</li>" for c in changes(m))}</ul>
<h3>수업 계획 (5교시 × 45분)</h3>
<table class="steps"><thead><tr><th>교시</th><th>활동</th><th>분</th><th>지도 포인트</th></tr></thead><tbody>
{"".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td><td>{c}</td><td>{E(d)}</td></tr>" for a,b,c,d in m.TEACH_PLAN)}
</tbody></table>
</section>''')
    # 목표
    P.append('<section id="goals"><h2>目标 <small>학습 목표</small></h2><ul class="goals">'+''.join(f'<li><span class="box"></span>{E(z)}<br><small>{E(k)}</small></li>' for z,k in m.GOALS)+'</ul></section>')
    # 热身
    w1,w2=m.WARM
    letters='ABCDEF'
    if V2:   # words A–F matched to photos
        ww=PH['warm']['words']
        warm1=(f'<p class="task"><b>1</b> 给下面的词语选择对应的图片。 <small>단어에 맞는 사진을 고르세요.</small></p><p class="chips py">'
               +''.join(f'<span data-py="{E(check.row[w]["병음"] if w in check.row else "")}"><b>{letters[i]}</b> {E(w)}</span>' for i,w in enumerate(ww))+'</p>'
               +'<ol class="blank pics">'+''.join(f'<li><img src="img/{nm}.jpg" alt="{E(alt)}"><span class=\'line\'>(　　)</span></li>' for nm,alt,*_ in PH['warm']['pics'])+'</ol>'
               +answers([letters[ww.index(x[2])] for x in PH['warm']['pics']]))
    else:
        warm1=(f'''<p class="task"><b>1</b> {E(w1["zh"])} <small>{E(w1["ko"])}</small></p>
<p class="chips">{"".join(f"<span><b>{letters[i]}</b> {E(o)}</span>" for i,o in enumerate(w1["opts"]))}</p>
<ol class="blank">{"".join(f"<li>{E(q)} <span class='line'>(　　)</span></li>" for q,a in w1["items"])}</ol>
{answers([a for q,a in w1["items"]])}''')
    P.append(f'''<section id="warm"><h2>热身 <small>준비 활동</small></h2>
{warm1}
<p class="task"><b>2</b> {E(w2["zh"])} <small>{E(w2["ko"])}</small></p>
<ol>{"".join(f"<li>{E(q)}</li>" for q in w2["qs"])}</ol></section>''')
    # 본문 + 어법
    n=1
    for i,t in enumerate(m.TEXTS):
        head=f'课文{i+1}'+(f' {E(t["title"][0])} <small>{E(t["title"][1])}</small>' if t.get('title') else '')
        S=[f'<section class="text" id="t{i+1}"><h2>{head}</h2>']
        if t.get('scene'): S.append(f'<p class="scene">{E(t["scene"][0])}<br><small>{E(t["scene"][1])}</small></p>')
        if t['kind']=='dialogue':
            S.append(f'<p class="task"><b>1</b> 听对话，选择正确答案。 <small>대화를 듣고 답을 고르세요.</small></p>'+mcq(t['listen'])+answers([a for *_,a in t['listen']]))
            S.append('<div class="dialog">'+(photo(*PH['texts'][i][:2]) if V2 else '')+''.join(f'<p><span class="who">{E(a)}</span>{E(b)}</p>' for a,b in t['lines'])+'</div>')
        else:
            if 'listen' in t: S.append('<p class="task"><b>1</b> 听课文，选择正确答案。 <small>본문을 듣고 답을 고르세요.</small></p>'+mcq(t['listen'])+answers([a for *_,a in t['listen']]))
            else: S.append('<p class="task"><b>1</b> 快速阅读课文，选择正确答案。 <small>본문을 빠르게 읽고 답을 고르세요.</small></p>'+mcq(t['read'])+answers([a for *_,a in t['read']]))
            S.append('<div class="prose">'+(photo(*PH['texts'][i][:2]) if V2 else '')+''.join(f'<p>{E(p)}</p>' for p in t['paras'])+'</div>')
        S.append(f'<h3>生词 <small>새 단어</small></h3>'+vocab_table(W[i],n,POS));n+=len(W[i])
        S.append(f'<p class="task"><b>2</b> {"分角色朗读课文。 <small>역할을 나누어 읽으세요.</small>" if t["kind"]=="dialogue" else "大声朗读课文。 <small>소리 내어 읽으세요.</small>"}</p>')
        S.append('<p class="task"><b>3</b> 根据课文回答问题。 <small>본문 내용으로 답하세요.</small></p><ol>'+''.join(f'<li>{E(q)}</li>' for q in t['ask'])+'</ol>')
        S.append(f'<p class="task"><b>4</b> 根据提示复述课文。 <small>힌트를 보고 다시 말해 보세요.</small></p><p class="retell">{E(t["retell"])}</p>')
        S.append('</section>')
        for g in m.GRAMMAR:
            if g['after']!=i: continue
            S.append(f'''<section class="grammar"><h2>小语讲堂 <small>어법</small></h2><h3>{E(g["name"])} <small>{E(g["name_ko"])}</small></h3>
<p>{E(g["zh"])}</p><p class="ko">{E(g["ko"])}</p>
<ol class="ex">{"".join(f"<li>{E(x)}</li>" for x in g["ex"])}</ol>
<p class="task">{E(g["task"][0])} <small>{E(g["task"][1])}</small></p>
<ol class="blank">{"".join(f"<li>{nl(q)}</li>" for q,a in g["drill"])}</ol>
<details class="ans"><summary>参考答案 · 예시 답</summary><ol>{"".join(f"<li>{E(a)}</li>" for q,a in g["drill"])}</ol></details></section>''')
        P.append(''.join(S))
    # 단어 비교
    d=m.DISCRIM
    P.append(f'''<section class="grammar" id="dis"><h2>词语辨析 <small>단어 비교</small></h2><h3>{E(d["pair"][0])} — {E(d["pair"][1])}</h3>
<p class="ko">{E(d["ko"])}</p>
<table class="steps"><thead><tr><th></th><th class="zh">{E(d["pair"][0])}</th><th class="zh">{E(d["pair"][1])}</th></tr></thead><tbody>
{"".join(f"<tr><th>{E(a)}</th><td class='zh'>{E(b)}</td><td class='zh'>{E(c)}</td></tr>" for a,b,c in d["rows"])}
</tbody></table>
<p class="task">选择合适的词语填空。 <small>알맞은 단어를 고르세요. 둘 다 되면 둘 다 쓰세요.</small></p>
<ol class="blank">{"".join(f"<li>{nl(q)}</li>" for q,a in d["drill"])}</ol>
{answers([a for q,a in d["drill"]])}</section>''')
    # 종합 연습
    S=['<section id="ex"><h2>综合练习 <small>종합 연습</small></h2>']
    k=1
    ex=list(m.EXERCISES)
    if V2 and PH.get('make'):   # 看图造句 just before 写作
        at=next((j for j,e in enumerate(ex) if e['kind']=='write'),len(ex))
        ex.insert(at,{'kind':'make','zh':'看图，用词语造句。','ko':'사진을 보고 주어진 단어로 문장을 만드세요.'})
    for e in ex:
        S.append(f'<p class="task"><b>{k}</b> {E(e["zh"])} <small>{E(e["ko"])}</small></p>');k+=1
        if e['kind']=='fill':
            for opts,items in e['sets']:
                S.append('<p class="chips">'+''.join(f'<span><b>{letters[j]}</b> {E(o)}</span>' for j,o in enumerate(opts))+'</p>')
                S.append('<ol class="blank">'+''.join(f'<li>{nl(q)}</li>' for q,a in items)+'</ol>'+answers([a for q,a in items]))
        elif e['kind']=='cloze':
            txt=E(e['text'])
            for j in range(1,6): txt=txt.replace(f'（{j}）',f'<span class="gap">（{j}）</span>')
            S.append(f'<div class="prose"><p>{txt}</p></div><ol class="mcq inline">'+''.join('<li><ul class="opts">'+''.join(f'<li><b>{letters[x]}</b> {E(o)}</li>' for x,o in enumerate(opts))+'</ul></li>' for opts,a in e['q'])+'</ol>'+answers([a for o,a in e['q']]))
        elif e['kind']=='insert':   # 选句填空 (new HSK 6 reading part 2): sentences A–E into the gaps （1）–（5）
            txt=E(e['text'])
            for j in range(1,6): txt=txt.replace(f'（{j}）',f'<span class="gap">（{j}）</span>')
            S.append(f'<div class="prose"><p>{txt}</p></div><ol class="order">'+''.join(f'<li><b>{letters[j]}</b> {E(x)}</li>' for j,x in enumerate(e['pool']))+'</ol><p class="line">'+'　'.join(f'（{j+1}）______' for j in range(len(e['pool'])))+'</p>'+answers([e['answer']]))
        elif e['kind']=='order':
            S.append('<ol class="order">'+''.join(f'<li><b>{letters[j]}</b> {E(x)}</li>' for j,x in enumerate(e['items']))+'</ol><p class="line">______　______　______　______　______</p>'+answers([e['answer']]))
        elif e['kind']=='make':
            S.append('<ol class="blank pics make">'+''.join(f'<li><figure><img src="img/{nm}.jpg" alt="{E(alt)}"><figcaption>{E(w)}</figcaption></figure>________</li>' for nm,alt,w,*_ in PH['make'])+'</ol>'
                     +'<details class="ans"><summary>参考答案 · 예시 답</summary><ol>'+''.join(f'<li>{E(x[3])}</li>' for x in PH['make'])+'</ol></details>')
        elif e['kind']=='write':
            for j,(z,ko,a,*shots) in enumerate(e['tasks']):   # optional 4th item: photo names in mock/img (picture writing)
                pics=''.join(f'<img src="../../mock/img/{p}.jpg" alt="" loading="lazy">' for p in (shots[0] if shots else []))
                S.append(f'<div class="write"><p>({j+1}) {E(z)}<br><small>{E(ko)}</small></p>{f"<div class=shots>{pics}</div>" if pics else ""}<div class="grid"></div><details class="ans"><summary>范文 · 예시 글</summary><p>{nl(a)}</p></details></div>')
    S.append('</section>');P.append(''.join(S))
    # 과제 활동
    P.append('<section id="task"><h2>任务活动 <small>과제 활동</small></h2>'+''.join(f'<h3>{E(z)} <small>{E(k_)}</small></h3><ol>'+''.join(f'<li>{E(x)}</li>' for x in xs)+'</ol>' for z,k_,xs in m.TASKS)+'</section>')
    # 학습 소결
    P.append('<section id="sum"><h2>学习小结 <small>스스로 점검</small></h2><table class="self"><thead><tr><th></th><th>没问题</th><th>还可以</th><th>需要努力</th></tr></thead><tbody>'+''.join(f'<tr><td>{E(z)}<br><small>{E(k_)}</small></td><td></td><td></td><td></td></tr>' for z,k_ in m.SUMMARY)+'</tbody></table></section>')
    # 교사용 부록
    P.append(f'''<section class="teacher" id="notes"><h2>二、教学提示 <small>교사용 참고</small></h2>
<h3>글자로 단어 넓히기</h3><table class="steps"><thead><tr><th>글자</th><th>이 과 단어</th><th>뜻</th><th>함께 익힐 단어 ({LEVEL}급 이하)</th></tr></thead><tbody>
{"".join(f"<tr><td class='zh big'>{E(c)}</td><td class='zh'>{E(w)}</td><td>{E(k_)}</td><td class='zh'>{'、'.join(E(x) for x in xs)}</td></tr>" for c,w,k_,xs in m.CHAR_FAMILIES)}
</tbody></table>
<h3>자주 틀리는 문장</h3><table class="steps"><thead><tr><th>틀린 문장</th><th>고친 문장</th><th>설명</th></tr></thead><tbody>
{"".join(f"<tr><td class='zh bad'>{E(a)}</td><td class='zh'>{E(b)}</td><td>{E(c)}</td></tr>" for a,b,c in m.ERRORS)}
</tbody></table>
<h3>새 HSK {LEVEL}급 시험과 연결</h3>
{C('src')}
<ul>
{chr(10).join(f"<li>{x}</li>" for x in C('exam'))}
</ul></section>''')
    css=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'lesson.css'),encoding='utf-8').read()
    return f'''<!DOCTYPE html>
<html lang="zh-CN"{f' data-level="{LEVEL}"' if LEVEL!=5 else ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>新HSK{C('cn')}级 第{m.NO}课 {E(m.TITLE)}</title>
<style>{css}</style><link rel="stylesheet" href="{C('assets')}book.css"></head><body{' class="v2"' if V2 else ''}>
<nav class="toc"><a href="index.html">목차</a><a href="#plan">수업 계획</a><a href="#goals">目标</a><a href="#warm">热身</a>{"".join(f'<a href="#t{i+1}">课文{i+1}</a>' for i in range(len(m.TEXTS)))}<a href="#dis">辨析</a><a href="#ex">综合练习</a><a href="#task">任务</a><a href="#notes">教学提示</a>
<label class="toggle"><input type="checkbox" id="showAns"> 정답 모두 펼치기</label><button onclick="print()">인쇄</button></nav>
<main>{"".join(P)}{nav(m.NO)}</main>
<script>document.getElementById('showAns').onchange=e=>document.querySelectorAll('details.ans').forEach(d=>d.open=e.target.checked)</script>
<script src="{C('assets')}book.js" defer></script>
</body></html>'''

def index(out):
    rows=[]
    for f in lesson_files():
        if not built(int(f[1:3])): continue   # only lessons already built into this folder
        m=load(os.path.join(DATA,f));o=orig()[m.NO]
        rows.append(f'''<tr><td class="n">{m.NO}</td><td><a href="lesson{m.NO:02d}.html"><b class="zh">{E(m.TITLE)}</b></a><br><small>{E(m.TITLE_KO)}</small></td><td>{E(m.THEME_KO)}</td><td class="zh">{"、".join(E(g["name"].split('"')[1] if '"' in g["name"] else g["name"]) for g in m.GRAMMAR)}</td><td class="zh old">{E(o[1])}</td><td>{f'<a href="workbook{m.NO:02d}.html">练习册</a>' if os.path.exists(os.path.join(out,f"workbook{m.NO:02d}.html")) else ""}</td></tr>''')
    css=open(os.path.join(HERE,'lesson.css'),encoding='utf-8').read()
    open(os.path.join(out,'index.html'),'w',encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="ko"{f' data-level="{LEVEL}"' if LEVEL!=5 else ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>新HSK{C('cn')}级 教师用书 목차</title><style>{css}</style><link rel="stylesheet" href="{C('assets')}book.css"></head><body><main>
<p class="back"><a href="../../#downloads">← HSK 학습·시험 안내 사이트</a></p><header class="cover"><p class="series">新HSK {C('cn')}级 · 教师用书</p><h1>새 HSK {LEVEL}급 교사용 교재</h1>
</header>
<section><table class="steps idx"><thead><tr><th>과</th><th>제목</th><th>주제</th><th>언어점</th><th>원본 과</th><th>연습책</th></tr></thead><tbody>{"".join(rows)}</tbody></table></section>
</main><script>document.querySelectorAll('.idx tbody tr').forEach(r=>{{const a=r.querySelector('td a');if(a)r.addEventListener('click',e=>{{if(!e.target.closest('a'))location.href=a.href;}});}})</script><script src="{C('assets')}book.js" defer></script></body></html>''')

if __name__=='__main__':
    DATA=os.path.dirname(os.path.abspath(sys.argv[1]))
    m=load(sys.argv[1]);out=sys.argv[2] if len(sys.argv)>2 else '.'
    LEVEL=getattr(m,'LEVEL',5)
    OUT=out
    os.makedirs(out,exist_ok=True)
    f=os.path.join(out,f'lesson{m.NO:02d}.html')
    open(f,'w',encoding='utf-8').write(build(m))
    if not os.environ.get('TEXTBOOK_SOLO'): index(out)
    W=new_words(m);print(f,'| 새 단어',[len(x) for x in W])
    if getattr(m,'PHOTOS',None) is not None:   # new page plan: say what is still missing
        ph=m.PHOTOS;names=[x[0] for x in ph.get('texts',[])]+[x[0] for x in ph.get('warm',{}).get('pics',[])]+[x[0] for x in ph.get('make',[])]
        miss=[x for x in names if not os.path.exists(os.path.join(out,'img',x+'.jpg'))]
        nopos=[w for ws in W for w in ws if not getattr(m,'POS',{}).get(w)]
        bad=[x[2] for x in ph.get('warm',{}).get('pics',[]) if x[2] not in ph['warm']['words']]
        if len(ph.get('texts',[]))<len(m.TEXTS): print(' !! PHOTOS texts: 课文마다 하나씩 필요')
        if miss: print(' !! 사진 없음:',' '.join(miss))
        if nopos: print(' !! 词性 없음:',' '.join(nopos))
        if bad: print(' !! 热身 사진의 단어가 words에 없음:',' '.join(bad))
    for i,ws in enumerate(W): print(f' 课文{i+1}:',' '.join(f'{w}({LV_NAME[check.lv[w]]})' for w in ws))
