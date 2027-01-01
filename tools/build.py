"""data + base + src -> out/app (the folder that goes into app.asar)"""
import json,shutil,os,sys,re,glob
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';sys.path.insert(0,R+'tools')
from walk import walk,needs,part;import lessons,intu
V=json.load(open(R+'package.json'))['version'];s=open(R+'base/app.tpl.js',encoding='utf8').read();d=json.load(open(R+'data/course.json',encoding='utf8'))
Ls=lambda bs:{l['id']:l for b in bs for x in b['sections'] for l in x['lessons']}
L=Ls(d['books'])
# 1.1.0: three scenes to turn by hand. The place of a worked example is part of a saved key, so it is written down before anything else moves.
for i in('qm-5.2','atom-1.3','cosmos-2.2'):
    b=L[i]['b'];k=max(j for j,x in enumerate(b) if x['t']=='chart');b.insert(k+1,{'t':'chart','i':1})
for l in L.values():
    for j,x in enumerate(l['b']):
        if x['t']=='work':x['wi']=j
# translations of the old lessons: one line per string, in the order of the walk
TR={};BT={};missing=[]
def tokens(x):return sorted(re.findall(r'⟦.*?⟧',x,flags=re.S)),len(re.findall(r'<\w+',x))
src={}
for f in sorted(glob.glob(R+'data/tr/*.txt')):
    cur=None
    for no,ln in enumerate(open(f,encoding='utf8').read().split('\n'),1):
        if ln.startswith('# '):cur=ln[2:].strip();assert cur not in src,cur;src[cur]=[]
        elif ln.strip():src[cur].append((f'{os.path.basename(f)}:{no}',ln.strip()))
errs=[]
for i,l in L.items():
    en=[x for _,_,x in walk(part(l))];need=[x for x in en if needs(x)]
    if i not in src:missing.append(i);continue
    t=src[i]
    if len(t)!=len(need):errs.append(f'{i}: {len(t)} lines, {len(need)} needed');
    for j,((w,x),y) in enumerate(zip(t,need)):
        q=re.findall(r'⟦.*?⟧',y,flags=re.S)
        try:x=re.sub(r'§(\d+)',lambda m:q[int(m[1])-1],x)
        except IndexError:errs.append(f'{w}: no such formula: {x[:80]}')
        t[j]=(w,x)
        a,b=tokens(x),tokens(y)
        if x[0]=='~':x=x[1:];t[j]=(w,x);a=(tokens(x)[0],b[1])
        if a!=b:errs.append(f'{w}: formulas or tags differ\n   EN {y[:150]}\n   TR {x[:150]}')
    it=iter(t);TR[i]=[(next(it,(0,None))[1] if needs(x) else None) for x in en]
if errs:print('\n'.join(errs[:40]));print(len(errs),'translation errors')
if '--strict' in sys.argv and(errs or missing):sys.exit('not complete: '+' '.join(missing))
for k in('books','symbols'):
    if k in src:BT[k]=[x for _,x in src[k]]
# new lessons, appended only: ids of old lessons never change
order=[b['id'] for b in d['books']];B={b['id']:b for b in d['books']};btr={}
for en,tr in lessons.load(R):
    for e,t in zip(en,tr):
        if e['id'] in B:base=len(B[e['id']]['sections']);B[e['id']]['sections']+=e['sections']
        else:
            base=0;B[e['id']]=e;after=e.pop('after',None);t.pop('after',None);order.insert(order.index(after)+1 if after else len(order),e['id']);btr[e['id']]=[t['title'],*t['desc']]
        for k,(a,b) in enumerate(zip(e['sections'],t['sections'])):
            btr[f"{e['id']}:{base+k}"]=[b['title'],b['sum']]
            for x,y in zip(a['lessons'],b['lessons']):
                assert x['id'].startswith(f"{e['id']}-{base+k+1}."),(x['id'],base+k+1)
                p,q=[z for _,_,z in walk(part(x))],[z for _,_,z in walk(part(y))];assert len(p)==len(q),x['id'];TR[x['id']]=[v if v!=u else None for u,v in zip(p,q)]
d['books']=[B[i] for i in order]
All=Ls(d['books'])
gone=sorted({x['l'] for l in All.values() for x in l['b'] if x['t']=='link' and x['l'] not in All})
if gone:
    print('links to missing lessons:',gone)
    if '--strict' in sys.argv:sys.exit(1)
    for i,l in All.items():
        n=0;keep=[]
        for x in l['b']:
            ok=not(x['t']=='link' and x['l'] in gone);keep.append(x) if ok else None
        if len(keep)<len(l['b']):l['b']=keep;TR.pop(i,None)
# 3D scenes in the old lessons: after the first chart
LABS=json.load(open(R+'data/labs.json',encoding='utf8'))
for i,x in LABS.items():
    b=All[i]['b'];k=next((j for j,y in enumerate(b) if y['t']=='chart'),len(b)-1);
    for q in reversed(x if isinstance(x[0],list) else [x]):b.insert(k+1,{'t':'lab','lab':q[0],'set':q[1] if len(q)>1 else {}})
# intuition: after the first formula, else before the key idea. The block holds no text of its own, so no place of a translated line moves.
IN=intu.load(R);assert set(IN)==set(All),set(IN)^set(All)
for i,l in All.items():
    b=l['b'];k=next((j+1 for j,y in enumerate(b) if y['t']=='box' and y.get('k')=='formula'),None);k=k if k is not None else next((j for j,y in enumerate(b) if y['t']=='box' and y.get('k')=='key'),len(b));b.insert(k,{'t':'intu','id':i})
d['intu']=IN
VA=json.load(open(R+'data/vals.json',encoding='utf8'))
for x in d['books']:x['vals']=VA[x['id']][0]
d['tr']={'l':TR,'b':btr,'v':{k:v[1] for k,v in VA.items()},**BT}
def sub(a,b,n=1):
    global s;assert s.count(a)==n,(s.count(a),a[:80]);s=s.replace(a,b)
sub('/*@DATA@*/',json.dumps(d,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
sub('jt=Xo.books',open(R+'src/ext0.js',encoding='utf8').read().strip().replace('/*@PICT@*/{}',open(R+'data/pictures.json',encoding='utf8').read().strip()).replace('/*@CHARTS@*/{}',open(R+'data/charts.json',encoding='utf8').read().strip())+',jt=Xo.books')
sub('settings:rw}[e]||Po)()','settings:rw,...QZX}[e]||QZHOME)()')
sub('card:`q:${d.id}:${w}`,i:w}))),i=a?null','card:`q:${d.id}:${w}`,i:w}))).concat(a?[]:QZG(n,s?null:+t)),i=a?null')
sub('p("small",{},v("Picture")),l.p)','p("small",{},v("Picture")),p("span",{},l.p),p("i",{html:QZP(h)}).firstChild)')
sub('p("p",{class:"pcx"},h.sym.p)','p("p",{html:QZP(es.indexOf(h.sym))}),p("p",{class:"pcx"},h.sym.p)')
sub('p("td",{html:ce(!n[s]||n[s]==="-"?"":n[s])})','p("td",{html:ce(!n[s]||n[s]==="-"?"":n[s])+(s?"":QZS(n[0]))})')
# 2.0
sub('s=o=>t?.[o]?{p:t[o],x:""}','s=o=>t?.[o]?{p:QZPT(t[o]),x:""}');sub('d?" with its twin":"")','d?QZPT(" with its twin"):"")');sub('p:s(o[1]).p+" with a top hat"','p:s(o[1]).p+QZPT(" with a top hat")');sub('p:"a cave",x:"the root"','p:QZPT("a cave"),x:QZPT("the root")')
sub('function Q0(e,t){if(t===0)return null;','function Q0(e,t){if(t===0)return null;if(QZLANG==="tr")return QZQ0(e,t);')
sub('return g6({title:a.title,ctl:a.c,','return g6({title:QZC(a.title),ctl:QZPL(a.c).map(s=>({...s,l:QZC(s.l),u:QZC(s.u),act:QZC(s.act),...(s.o?{o:s.o.map(r=>[r[0],QZC(r[1])])}:{})})),')
sub('goals:a.g.map(s=>[s.q,r=>','goals:a.g.map(s=>[QZC(s.q),r=>');sub('.x,r),s.hint])','.x,r),QZC(s.hint)])')
sub('j=s(u)}catch(P){console.error(e,P);return}I=j,','j=s(u)}catch(P){console.error(e,P);return}QZLANG==="tr"&&(j={...j,r:j.r.map(P=>[QZC(P[0]),QZC(P[1]),P[2]]),note:QZC(j.note),chart:QZH(j.chart),html:QZH(j.html)});I=j,')
sub('(Le>0?"More: ":"Less: ")+P.l','v(Le>0?"More":"Less")+": "+P.l')
sub('case"chart":return Ey(t,e.i);','case"chart":return Ey(t,e.i);case"lab":return QZB(e,t);case"intu":return QZIN(e.id);')
sub('case"chart":return _5(','case"lab":return QZBM(e);case"intu":return QZINM(e.id);case"chart":return _5(')
sub('"w"+(t?t.b.indexOf(e):v6++)','"w"+(t?e.wi??t.b.indexOf(e):v6++)')
sub('le.t==="chart")),Exercises','le.t==="chart"||le.t==="lab")),Exercises')
sub('["#/notes","note","Notes"],["#/done"','["#/lab","cube","3D lab"],["#/work","tools","Problem workshop"],["#/notes","note","Notes"],["#/done"')
sub('_k={back:','_k={cube:"M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9",tools:"M14.500 6.500a4 4 0 0 0-5.300 5L4 16.700 7.300 20l5.200-5.200a4 4 0 0 0 5-5.300l-2.600 2.600-2.500-.500-.500-2.500z",back:')
sub('"The lessons are in English.":"Dersler İngilizce."','"The lessons are in English.":"Dersler ve menüler bu dilde. Değiştirince sayfa yenilenir."')
sub('"Language of the buttons":"Menü ve buton dili"','"Language of the buttons":"Dil"')
k0=s.index('n=d=>{let f=a(d);for(let w of t)');k1=s.index('</mark>")}',k0)+10;s=s[:k0]+'n=d=>QZHL(String(d),t,a)'+s[k1:];sub('c=r.filter(d=>t.every(','c=[...r,...QZSR(s)].filter(d=>t.every(')
i0,i1=s.index('B6=()=>'),s.index('function fl(');s=s[:i0]+s[i0:i1].replace('.toLowerCase()','.qzl()').replace('a:Be(`${e.n} ${e.title}`)','a:Be(`${e.n} ${e.title} ${QZLANG==="tr"?QZEN[e.id]||"":""}`)')+s[i1:]
sub('case"path":return w6(e,t)','case"path":return QZW(w6(e,t),"path")');sub('case"work":return T6(e,t)','case"work":return QZW(T6(e,t),"work")')
sub('(_.X[i]={ok:w.ok,n:w.n,p:w.p})}Ze()','(_.X[i]={ok:w.ok,n:w.n,p:w.p})}QZM(i,w);Ze()')
e=open(R+'src/ext.js',encoding='utf8').read().replace('/*@PICS@*/[]',open(R+'data/pics.json',encoding='utf8').read())
lab=''.join(open(R+f'lab/src/{x}.js',encoding='utf8').read() for x in'abcde')
NM={m[0]:[m[1],m[2]] for m in re.findall(r"^scene\('(\w+)',\{title:\['([^']*)','([^']*)'\]",lab,re.M)};assert len(NM)==lab.count("\nscene("),(len(NM),lab.count("\nscene("))
_x=open(R+'src/ext2.js',encoding='utf8').read();_g=re.search(r'const GR=(\[.*\]);',_x)[1];_g=[i for q in json.loads(_g) for i in q[2]]
assert sorted(_g)==sorted(NM),('lab page',set(NM)^set(_g));assert all(os.path.exists(R+f'base/www/lab/{i}.webp') for i in NM),'tools/thumbs.py'
e+='\n'+open(R+'src/work.js',encoding='utf8').read()+'\n'+open(R+'src/ext2.js',encoding='utf8').read().replace('/*@NAMES@*/{}',json.dumps(NM,ensure_ascii=False))
sub('gd();bd();iw();Promise',e+'\ngd();bd();iw();Promise')
sub('(!_.P[w]||f.P[w].k>_.P[w].k)&&(_.P[w]=f.P[w]);dd(),','(!_.P[w]||f.P[w].k>_.P[w].k)&&(_.P[w]=f.P[w]);globalThis.QZEM?.(f.E);dd(),')
# no AI key yet: open the window for the key instead of naming a button that is not there
sub('"Add your API key first (the key button in the top bar)":"Önce API anahtarını ekle (üst çubuktaki anahtar butonu)"','"Add your AI key here first":"Önce AI anahtarını buraya ekle","Compared with related ideas: differences and when to use which":"İlgili fikirlerle karşılaştırma: farklar ve hangisi ne zaman","Draw a chart, an energy landscape, a flowchart or a concept map of what the AI reads":"AI’nın okuduğundan grafik, enerji arazisi, akış şeması ya da kavram haritası çiz"')
sub('ae("Add your API key first (the key button in the top bar)")','(Gs(),ae("Add your AI key here first"))',s.count('ae("Add your API key first (the key button in the top bar)")'))
sub('xt("**Add your API key** (the key button in the top bar) to use AI.")','xt(QZLANG==="tr"?"AI için önce **AI anahtarını** ekle: Ayarlar → Anahtarın.":"**Add your AI key** in Settings first.")')
sub('`Chat about ${t.source||"this course"} — ask anything. To ask about a passage, select it and choose “Chat”.`','QZLANG==="tr"?`${t.source||"Bu kurs"} üzerine sohbet. Ne istersen sor; belirli bir yeri sormak için onu seçip “Chat”e bas.`:`Chat about ${t.source||"this course"}. Ask anything. To ask about a passage, select it and choose “Chat”.`')
# every chart can move by itself; goals are only reached by hand
sub('u[P.k]=Ye(Le),Ot(u[P.k]),W(),D(),F.id=','u[P.k]=Ye(Le),Ot(u[P.k]),W(),P.auto||D(),F.id=')
sub('_a.lang="en"','_a.lang=QZLANG')
sub('if(i=String(i),h==="sim-lab"&&l==="middle"','if(i=globalThis.QZLANG==="tr"?QZC(String(i)):String(i),h==="sim-lab"&&l==="middle"') # a long line is translated before it is broken in two
sub('"1.0.0"',f'"{V}"',s.count('"1.0.0"'))
o=R+'out/app';shutil.rmtree(o,ignore_errors=True);shutil.copytree(R+'base',o,ignore=shutil.ignore_patterns('app.tpl.js'));k=o+'/www/classic';os.makedirs(k)
for f in('index.html','app.css','fonts'):shutil.move(f'{o}/www/{f}',f'{k}/{f}')
open(k+'/app.js','w',encoding='utf8').write(s);open(k+'/app.css','a',encoding='utf8').write(''.join(open(f,encoding='utf8').read() for f in(R+'src/ext.css',R+'src/lab.css',R+'src/ext2.css')))
p=json.load(open(o+'/package.json'));p['version']=V;json.dump(p,open(o+'/package.json','w'))
print(V,len(All),'lessons,',len(TR),'in Turkish,',sum(len(l['ex'])+len(l['quiz']) for l in All.values()),'questions,',len(LABS),'old lessons with a scene, app.js',os.path.getsize(k+'/app.js'))
# 3.0: the same lessons as plain data for the new app (app/src/data/course.json)
import copy
def both(i):
    l=All[i];e={k:copy.deepcopy(l[k]) for k in PART if k in l};t=copy.deepcopy(e);p=TR.get(i)
    if p:
        w=list(walk(part(t)));top=part(t);w=list(walk(top));assert len(w)==len(p),i
        for (c,k,v),x in zip(w,p):
            if x is not None:c[k]=x
        t=top
    return [e,t]
from walk import PART
bt={};it=iter(BT['books'])
for b in d['books']:
    if b['id'] not in btr:bt[b['id']]=[next(it),next(it),next(it)]
    for k,x in enumerate(b['sections']):
        if f"{b['id']}:{k}" not in btr:bt[f"{b['id']}:{k}"]=[next(it),next(it)]
bt.update(btr)
sy=[]
for x,y in zip(d['symbols'],BT['symbols']):
    q=y.split(' | ');sy.append({'s':x['s'].strip('⟦⟧'),'u':x['u'],'l':x['l'],'g':[x['g'],q[0]],'say':[x['say'],q[1] or x['say']],'x':[x['x'],q[2]],'p':[x['p'],q[3]]})
out={'b':[{'id':b['id'],'n':[b['title'],bt[b['id']][0]],'d':[b['desc'][0],bt[b['id']][1]],'s':[{'n':[x['title'],bt[f"{b['id']}:{k}"][0]],'l':[l['id'] for l in x['lessons']]} for k,x in enumerate(b['sections'])]} for b in d['books']],'l':{i:both(i) for i in All},'in':IN,'sy':sy,'scn':NM}
os.makedirs(R+'app/src/data',exist_ok=True);json.dump(out,open(R+'app/src/data/course.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));print('course.json',os.path.getsize(R+'app/src/data/course.json'))
# the new app around it (needs: cd app && npm ci)
import subprocess
v=re.search(r"VERSION = '([^']+)'",open(R+'app/src/shell.js',encoding='utf8').read())[1];assert v==V,(v,V)
subprocess.run(['node','build.mjs','--min',f'--out={o}/www'],cwd=R+'app',check=True)
