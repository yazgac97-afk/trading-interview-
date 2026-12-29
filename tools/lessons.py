"""data/new/*.txt -> lessons. One line, one block; "¦" separates English from Turkish; $...$ is a formula.
@book id kind=c | @sec | @lesson id     T title  S summary  D1/D2 book texts
< id text   link back      > id text   link on      P text   H heading   U a // b // c   list
F title     formula box, followed by M latex, Y read aloud, W symbol ; meaning ¦ tr ; unit ¦ tr, G a | = | b (puzzle pieces)
R title     derivation, followed by  - latex ## why ¦ tr   or  - "text ¦ tr ## why ¦ tr
E title     worked example, followed by - step ¦ tr  with \\ans{}
Ki Kl Ks Kf Kr memory rows    I key idea    X common mistake    L scene key=value ...    C chart    = where you meet it
Q[level] question ¦ tr => number => solution ¦ tr       V question ¦ tr => right ¦ tr // wrong ¦ tr // ... => why ¦ tr       N question => number => why"""
import re,glob,os,json
def fm(s):
    s=s.strip();o=re.sub(r'\$(.+?)\$',lambda m:'⟦'+m[1]+'⟧',s);assert '$' not in o,s[:90];return o
def build(txt,lg,where):
    books=[];cur=None;L=None;st=None
    def two(s):
        q=s.split('¦');assert len(q)==2,(where,L and L['id'],s[:100],len(q));return fm(q[lg])
    def para(s):return[{'t':'p','x':two(s)}]
    for no,ln in enumerate(txt.split('\n'),1):
        ln=ln.rstrip()
        if not ln or ln.startswith('//'):continue
        c,_,r=ln.partition(' ');r=r.strip()
        try:
            if c=='@book':
                a=r.split();cur={'id':a[0],'title':'','kind':'c','desc':['',''],'sections':[],'vals':[]};cur.update(dict(x.split('=') for x in a[1:]));books.append(cur);L=None;st='b'
            elif c=='@add':cur={'id':r,'sections':[]};books.append(cur);st='b';L=None
            elif c=='@sec':cur['sections'].append({'title':'','sum':'','lessons':[]});st='s';L=None
            elif c=='@lesson':
                L={'id':r,'n':r.split('-')[1],'title':'','sum':'','b':[],'ex':[],'quiz':[]};cur['sections'][-1]['lessons'].append(L);st='l';hook=None;nc=0;to=[]
            elif c in('T','S'):(L if st=='l' else cur['sections'][-1] if st=='s' else cur)['title' if c=='T' else 'sum']=two(r)
            elif c in('D1','D2'):cur['desc'][int(c[1])-1]=two(r)
            elif c=='<':i,_,x=r.partition(' ');L['b'].append({'t':'link','k':'from','l':i,'x':two(x)})
            elif c=='>':i,_,x=r.partition(' ');L['b'].append({'t':'link','k':'to','l':i,'x':two(x)})
            elif c=='P':L['b'].append({'t':'p','x':two(r)})
            elif c=='H':L['b'].append({'t':'h','x':two(r)})
            elif c=='U':L['b'].append({'t':'ul','i':[para(x) for x in r.split(' // ')]})
            elif c=='F':box={'t':'box','k':'formula','title':two(r) if r else 'Formula','b':[]};L['b'].append(box)
            elif c=='M':box['b'].append({'t':'math','x':r})
            elif c=='Y':box['b'].append({'t':'say','x':two(r)})
            elif c=='W':
                q=[x.strip() for x in r.split(' ; ')];row=['⟦'+q[0]+'⟧',two(q[1]),(two(q[2]) if '¦' in q[2] else fm(q[2])) if len(q)>2 else '-']
                if box['b'][-1]['t']!='where':box['b'].append({'t':'where','rows':[]})
                box['b'][-1]['rows'].append(row)
            elif c=='G':
                assert all(x.count('{')==x.count('}') and x.count('\\left')==x.count('\\right') for x in r.split(' | ')),'a puzzle piece is not complete'
                box['b'].append({'t':'tiles','x':[x.strip() for x in r.split(' | ')],'p':0})
            elif c=='R':ser={'t':'path','title':two(r),'s':[]};L['b'].append(ser)
            elif c=='E':ser={'t':'work','title':['Worked example: ','Örnek: '][lg]+two(r),'s':[],'a':[]};L['b'].append(ser)
            elif c=='-':
                if ser['t']=='path':
                    a,w=r.split(' ## ');ser['s'].append([para(a[1:]) if a[0]=='"' else [{'t':'math','x':a}],para(w)])
                else:
                    x=two(r);a=re.findall(r'\\ans\{([^{}]*)\}',x);assert len(a)<2,('one answer per step',x)
                    ser['s'].append([{'t':'p','x':x}]);ser['a'].append(float(a[0].replace('{,}','')) if a else None)
            elif c in('Ki','Kl','Ks','Kf','Kr'):
                if hook is None:hook={'t':'box','k':'hook','title':'Learn it by heart','b':[{'t':'memo','rows':[]}]};L['b'].append(hook)
                hook['b'][0]['rows'].append([{'i':'idea','l':'list','s':'symbols','f':'formula','r':'rebuild'}[c[1]],two(r)])
            elif c in('I','X','='):L['b'].append({'t':'box','k':{'I':'key','X':'trap','=':'met'}[c],'title':{'I':'Key idea','X':'Common mistake','=':'Where you meet it'}[c],'b':para(r)})
            elif c=='L':
                a=r.split();L['b'].append({'t':'lab','lab':a[0],'set':{k:(v if re.search('[a-z]',v) and not re.fullmatch(r'-?[\d.]+',v) else json.loads(v)) for k,v in(x.split('=') for x in a[1:])}})
            elif c=='C':L['b'].append({'t':'chart','i':nc});nc+=1
            elif re.fullmatch(r'Q\d?',c):
                q,v,s=r.split(' => ');L['ex'].append({'n':f"{L['n']}.{len(L['ex'])+1}",'q':para(q),'s':para(s),'a':[float(v)],**({'lv':int(c[1])} if len(c)>1 else {})})
            elif c=='V':
                q,o,w=r.split(' => ');o=[two(x) for x in o.split(' // ')];assert 3<=len(o)<=4;k=(len(L['quiz'])*7+sum(map(ord,L['id'])))%len(o);o.insert(k,o.pop(0));L['quiz'].append({'q':para(q),'o':o,'a':k,'w':para(w)})
            elif c=='N':
                q,v,w=r.split(' => ');L['quiz'].append({'q':para(q),'v':float(v),'w':para(w)})
            else:raise ValueError('unknown line '+c)
        except Exception as e:raise SystemExit(f'{where}:{no}: {e!r}\n  {ln[:160]}')
    return books
def clean(o):
    if isinstance(o,float) and o==int(o):return int(o)
    if isinstance(o,dict):return{k:clean(v) for k,v in o.items()}
    if isinstance(o,list):return[clean(v) for v in o]
    return o
def load(R):
    out=[]
    for f in sorted(glob.glob(R+'data/new/*.txt')):
        t=open(f,encoding='utf8').read();out.append((clean(build(t,0,os.path.basename(f))),clean(build(t,1,os.path.basename(f)))))
    return out
