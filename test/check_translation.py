"""python3 test/check_translation.py : compares the numbers of every English line with its Turkish line, to catch lines that slipped"""
import json,sys,re,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';sys.path.insert(0,R+'tools')
from walk import *
s=open(R+'out/app/www/classic/app.js',encoding='utf8').read()
d=json.load(open(R+'data/course.json',encoding='utf8'));L={l['id']:l for b in d['books'] for x in b['sections'] for l in x['lessons']}
import glob
src={}
for f in sorted(glob.glob(R+'data/tr/*.txt')):
    cur=None
    for ln in open(f,encoding='utf8').read().split('\n'):
        if ln.startswith('# '):cur=ln[2:].strip();src[cur]=[]
        elif ln.strip():src[cur].append(ln.strip())
def nums(x,tr):
    x=re.sub(r'⟦.*?⟧|§\d+|<[^>]*>','',x);o=[]
    for m in re.findall(r'\d[\d.,]*',x):
        m=m.rstrip('.,')
        m=m.replace('.','').replace(',','.') if tr and re.fullmatch(r'\d{1,3}(\.\d{3})+(,\d+)?|\d+,\d+|\d+',m) else m.replace(',','')
        o.append(m)
    return sorted(o)
n=bad=0
for i,l in L.items():
    en=[x for _,_,x in walk(part(l)) if needs(x)]
    for a,b in zip(en,src[i]):
        n+=1;p,q=nums(a,0),nums(b,1)
        if p!=q:
            w=re.sub(r'\d','',b)
            bad+=1;print(i,'|',a[:110],'|',b[:110],'|',[x for x in p if x not in q],[x for x in q if x not in p])
print(n,'lines,',bad,'with other numbers')
