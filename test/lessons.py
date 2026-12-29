"""All lessons in one language: errors, broken formulas, things wider than the page. python3 test/lessons.py tr 1360"""
import sys,json,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import serve,ARGS
from playwright.sync_api import sync_playwright
lg=sys.argv[1] if len(sys.argv)>1 else 'tr';W=int(sys.argv[2]) if len(sys.argv)>2 else 1360;U=serve();bad=0
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':W,'height':900});er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]));g.route('**/lab.js',lambda r:r.fulfill(body='globalThis.QZLAB={mount:()=>null,setLang(){},info:()=>null}',content_type='text/javascript'))
    g.add_init_script("localStorage.setItem('quantum-zero-1',%s)"%json.dumps(json.dumps({'v':1,'set':{'lang':lg,'all':True},'E':{'ob':1}})));g.goto(U);g.wait_for_timeout(600)
    ids=g.evaluate("TM.ids?TM.ids():Object.keys(QZEN)")
    for i in ids:
        er.clear();g.evaluate("i=>{location.hash='#/l/'+i}",i);g.wait_for_timeout(70)
        r=g.evaluate("""()=>{let m=document.querySelector('#main'),c=m.cloneNode(true);c.querySelectorAll('.katex').forEach(x=>x.remove());let t=c.textContent,o=[];let k=t.match(/[^ ]*(\\\\[a-zA-Z]+|⟦|⟧|\\$[^ ]+\\$|undefined|NaN)[^ ]*/);if(k)o.push('raw: '+k[0].slice(0,80));if(m.querySelector('.katex-error'))o.push('katex');let w=document.querySelector('.page').clientWidth;for(const e of m.querySelectorAll('p,table,.math,.box,.op,.lk'))if(e.getBoundingClientRect().right>w+(document.querySelector('.menu')?.offsetWidth||0)+4&&!e.closest('.tw,.math')){o.push('wide: '+e.className+' '+e.textContent.slice(0,40));break}if(m.querySelectorAll('.part').length<3)o.push('parts '+m.querySelectorAll('.part').length);return o}""")
        if er or r:bad+=1;print(i,er[:2],r[:3])
    print(lg,W,len(ids),'lessons,',bad,'with findings');b.close()
