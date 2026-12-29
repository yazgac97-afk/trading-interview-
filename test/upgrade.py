"""python3 test/upgrade.py /path/to/1.1.0/www : works in 1.1.0, opens the same progress in this version and compares"""
import sys,json,re,http.server,threading,functools
from shot import *
OLD=sys.argv[1]
def srv(d):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}/index.html'
IDS=['math-1.2','phys-1.4','phys-2.3','qm-1.4','qm-3.5','qm-5.2','atom-1.3','part-1.2','force-2.2','cosmos-2.2','cosmos-3.1']
DO='''async id=>{const w=t=>new Promise(r=>setTimeout(r,t));location.hash='#/l/'+id;await w(500);
for(let i=0;i<12;i++){let b=[...document.querySelectorAll('#main .work button, #main button')].find(b=>/^(Show the answer|Cevabı göster)$/.test(b.textContent.trim())&&b.closest('section,div,ol')&&!b.dataset.z);if(!b)break;b.dataset.z=1;b.click();await w(20)}
for(const o of document.querySelectorAll('#main .q'))o.querySelector('button.op,.ops button')?.click();await w(50);return 1}'''
SEE='''async id=>{const w=t=>new Promise(r=>setTimeout(r,t));location.hash='#/l/'+id;await w(500);let q=[...document.querySelectorAll('#main .q')];return{open:[...document.querySelectorAll('#main button')].filter(b=>/^(Show the answer|Cevabı göster)$/.test(b.textContent.trim())).length,right:document.querySelectorAll('#main .right').length,wrong:document.querySelectorAll('#main .wrong').length,goals:document.querySelectorAll('#main .goals .on').length}}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS);st=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/progress-1.0.0.json'));st['set']['all']=True
    def run(url,state,fn,lang=None):
        if lang:state=json.loads(json.dumps(state));state['set']['lang']=lang
        c=b.new_context(viewport={'width':1360,'height':900});g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.add_init_script(f"localStorage.getItem('quantum-zero-1')||localStorage.setItem('quantum-zero-1',{json.dumps(json.dumps(state))})");g.goto(url);g.wait_for_timeout(1000);r=fn(g);g.wait_for_timeout(700);s=json.loads(g.evaluate("localStorage.getItem('quantum-zero-1')"));c.close();return r,s
    A=srv(OLD);B=srv(R)
    _,s1=run(A,st,lambda g:[g.evaluate(DO,i) for i in IDS]);a,s1=run(A,s1,lambda g:{i:g.evaluate(SEE,i) for i in IDS})
    due=lambda g:(g.evaluate("location.hash='#/review'"),g.wait_for_timeout(500),g.evaluate("document.querySelector('#main').innerText.match(/\\d+/g)"))[2]
    bad=0
    for lang in('en','tr'):
        n,s2=run(B,s1,lambda g:{i:g.evaluate(SEE,i) for i in IDS},lang)
        for i in IDS:
            if a[i]!=n[i]:bad+=1;print(lang,i,'before',a[i],'after',n[i])
        def lost(x,y,p=''):
            o=[]
            for k,v in x.items():
                if k not in y:o.append(p+k)
                elif isinstance(v,dict) and isinstance(y[k],dict):o+=lost(v,y[k],p+k+'/')
            return o
        l=lost(s1,s2);bad+=len(l);print(lang,'keys lost',l[:10],'| lessons',len(s1['L']),'->',len(s2['L']),'| cards',len(s1['R']),'->',len(s2['R']))
        d1,_=run(A,s1,due);d2,_=run(B,s1,due,lang);print('   review page numbers',d1[:6],d2[:6])
    print('sample',a['qm-3.5'],{k:v for k,v in s1['L']['qm-3.5'].items()});print('problems',bad);b.close()
