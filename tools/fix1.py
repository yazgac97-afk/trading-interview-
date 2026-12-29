"""Phase 1: no answers beside the blanks, options of equal weight, direction words. course-1.0.0.json -> course.json"""
import json,re,sys
R=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))+'/';d=json.load(open(R+'data/course-1.0.0.json'));L={l['id']:l for b in d['books'] for x in b['sections'] for l in x['lessons']}
n=0;FMT=' <i>Write it as a power of ten, like 3e8.</i>'
for l in L.values():
    for x in l['b']:
        if x['t']!='work': continue
        for st in x['s']:
            for p in st:
                if isinstance(p.get('x'),str) and 'Type ' in p['x']:
                    y=re.sub(r'\s*Type (it as )?[\d.]+(e-?\d+)?\.(?=\s|$)',lambda m:FMT if 'e' in m.group(0)[5:] else '',p['x']);n+=y!=p['x'];p['x']=y
print('hints replaced',n)
ln=lambda o:len(re.sub(r'\\(frac|sqrt|hat|psi|phi|hbar|rangle|langle|[a-z]+)','x',re.sub('<[^>]+>','',o)).replace('⟦','').replace('⟧','').replace('{','').replace('}',''))
def margin(k):
    i,q=k.split('/');Q=L[i]['quiz'][int(q)];c=[ln(o) for o in Q['o']];return c[Q['a']]-max(x for j,x in enumerate(c) if j!=Q['a'])
rows=open(R+'data/options.txt',encoding='utf8').read().strip().split('\n')
# the right answer should be the longest about as often as chance has it (a quarter), never a hint in either direction
keep={r.split('|')[0] for r in sorted(rows,key=lambda r:margin(r.split('|')[0])) if margin(r.split('|')[0])>0}
order=sorted(keep,key=margin)[:31]
for r in rows:
    r=r.rstrip('\n').split('|')
    # options may contain | inside ⟦⟧ (kets): glue pieces that do not start with "digit="
    k=r[0];o=[]
    if k in order: continue
    for z in r[1:]:
        if re.match(r'\d=',z): o.append(z)
        else: o[-1]+='|'+z
    i,q=k.split('/');Q=L[i]['quiz'][int(q)]
    for z in o:
        j,t=z.split('=',1);j=int(j)
        if j==Q['a']: sys.exit(f'{k}: {j} is the right answer')
        Q['o'][j]=t
    if len(set(Q['o']))<4: sys.exit(f'{k}: double option')
for i,a,b in [('qm-2.2','exactly the steps below','exactly the steps above'),('phys-2.2','the funnel you see below','the funnel you saw above'),('part-1.2','From the curve below','From the curve above')]:
    h=[x for x in L[i]['b'] if x['t']=='link' and a in x['x']];assert len(h)==1,i;h[0]['x']=h[0]['x'].replace(a,b)
json.dump(d,open(R+'data/course.json','w'),ensure_ascii=False,separators=(',',':'))
ln=lambda o:len(re.sub(r'\\(frac|sqrt|hat|psi|phi|hbar|rangle|langle|[a-z]+)','x',re.sub('<[^>]+>','',o)).replace('⟦','').replace('⟧','').replace('{','').replace('}',''))
t=b=0
for l in L.values():
    for k,q in enumerate(l['quiz']):
        if 'o' in q:
            c=[ln(o) for o in q['o']];t+=1
            if c[q['a']]==max(c) and c.count(max(c))==1: b+=1
print('right is longest',b,'of',t)
