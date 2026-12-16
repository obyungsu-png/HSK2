"""Fill the example columns of a vocab CSV from a batch file.
Usage: python3 tools/exmerge.py vocab/hsk5.csv batch.txt
Batch lines: <row number, 1 = first word>|<example sentence>|<Korean translation>
The example must contain the word (or a variant: 要不(然) → 要不 / 要不然), as vocab.js blanks it out for the fill-in quiz."""
import csv,re,sys
path,batch=sys.argv[1],sys.argv[2]
rows=list(csv.reader(open(path,encoding='utf-8-sig')))
head,data=rows[0],rows[1:]
def variants(w):return {v.strip() for x in w.split('/') for v in (re.sub(r'\(.*?\)','',x),re.sub(r'[()]','',x))}
bad=0;done=0
for ln,line in enumerate(open(batch,encoding='utf-8'),1):
    line=line.strip()
    if not line or line.startswith('//'):continue
    try:n,ex,ko=[x.strip() for x in line.split('|')]
    except ValueError:print('format',ln,line);bad+=1;continue
    r=data[int(n)-1];w=r[0]
    if not any(v and v in ex for v in variants(w)):print('missing word',n,w,ex);bad+=1;continue
    while len(r)<6:r.append('')
    r[4],r[5]=ex,ko;done+=1
w=csv.writer(open(path,'w',encoding='utf-8-sig',newline=''),lineterminator='\n')
w.writerow(head);w.writerows(data)
print('filled',done,'problems',bad,'now with examples',sum(1 for r in data if len(r)>4 and r[4]),'/',len(data))
