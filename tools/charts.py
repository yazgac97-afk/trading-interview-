"""python3 tools/charts.py collected.json [from to] : checks data/charts/*.txt against the texts collected by test/charts.py and writes data/charts.json (English -> Turkish)"""
import sys,json,glob,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
o=json.load(open(sys.argv[1]));seen=set();out=[]
for i,v in o.items():
    L=[]
    for x in v:
        t=x.split('|',1)[1]
        if t not in seen:seen.add(t);L.append(t)
    out.append((i,L))
t={};cur=None
for f in sorted(glob.glob(R+'data/charts/*.txt')):
    for l in open(f,encoding='utf8').read().split('\n'):
        if l.startswith('@'):cur=l[1:];t[cur]=[]
        elif l:t[cur].append(l)
D={};bad=0
for i,L in out:
    T=t.get(i)
    if T is None:
        if L:print('missing',i,len(L));bad+=1
        continue
    if len(T)!=len(L):print(i,len(L),'needed',len(T),'given');bad+=1;continue
    for a,b in zip(L,T):
        if a.count('#')!=b.count('#') and '{' not in b:print(i,'|',a,'|',b);bad+=1
        D[a]=b
json.dump(D,open(R+'data/charts.json','w',encoding='utf8'),ensure_ascii=False,indent=0);print(len(D),'texts,',bad,'problems')
