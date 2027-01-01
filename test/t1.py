import json
from playwright.sync_api import sync_playwright
O='file:///home/claude/quantum-src/www/index.html';N='file:///home/claude/qz/out/app/www/classic/index.html'
d=json.load(open('/home/claude/qz/data/course.json'));ids=[l['id'] for b in d['books'] for s in b['sections'] for l in s['lessons']]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def pg0(st=None,w=1360):
        c=b.new_context(viewport={'width':w,'height':900});g=c.new_page();g.errs=[]
        g.on('pageerror',lambda e:g.errs.append((g.url[-14:],str(e)[:250])))
        if st: c.add_init_script(f"if(!sessionStorage.x){{localStorage.setItem('quantum-zero-1',{json.dumps(st)});sessionStorage.x=1}}")
        return g
    # real use of 1.0.0
    g=pg0();g.goto(O);g.wait_for_timeout(500)
    def allof():
        for t in g.query_selector_all('button'):
            if t.inner_text().strip()=='Show the whole lesson': t.click();break
        g.wait_for_timeout(150)
    for i in ids[:6]+['qm-2.2']:
        g.goto(O+'#/l/'+i);g.wait_for_timeout(200);allof()
        for q in g.query_selector_all('main section.q'):
            o=q.query_selector_all('.op')
            if o: o[1].click()
            else:
                x=q.query_selector('input.num')
                if x and 'ex' not in (q.get_attribute('class') or ''): x.fill('2');x.press('Enter')
        for t in g.query_selector_all('main button'):
            if t.is_visible() and t.inner_text().strip() in('Show solution',): t.click()
        g.wait_for_timeout(50)
        for t in g.query_selector_all('main button'):
            if t.is_visible() and t.inner_text().strip()=='Almost': t.click()
    g.wait_for_timeout(500);st=g.evaluate("JSON.stringify(TM.S())");S=json.loads(st);print('L sample',json.dumps(S['L'].get('math-1.1')),len(S['R']))
    S['N']={'n1':{'t':'a','b':'note','l':'math-1.1','d':1}};S['X']={'math:0':{'ok':8,'n':10,'p':.8}};S['P']={'wave':{'ok':5,'n':10,'s':100,'k':1}};S['set']['lang']='en'
    st=json.dumps(S);open('/home/claude/qz/test/progress-1.0.0.json','w').write(st)
    g=pg0(st);g.goto(N);g.wait_for_timeout(700);S2=json.loads(g.evaluate("JSON.stringify(TM.S())"))
    print('progress kept',all(S[k]==S2[k] for k in('L','R','X','C','N','P','days')),g.evaluate("TM.VERSION"))
    for h in ['#/practice','#/place','#/weak','#/map','#/map/qm-3.1','#/steps','#/symbols','#/d/gate','#/t/math/2']:
        g.goto(N+h);g.wait_for_timeout(450);g.screenshot(path=f"/tmp/n_{h[2:].replace('/','_')}.png",full_page=False);print(h,g.evaluate("document.querySelector('main').innerText.slice(0,160)").replace('\n',' | '))
    print(g.errs)
    bad=[]
    for i in ids:
        g.goto(N+'#/l/'+i);g.wait_for_timeout(70);allof()
        r=g.evaluate("()=>{const m=document.querySelector('main');return [m.querySelectorAll('.katex-error').length,m.scrollWidth>m.clientWidth+2]}")
        if any(r): bad.append((i,r))
        if i in('qm-5.2','atom-1.3','cosmos-2.2'):
            e=g.query_selector_all('[data-rot]')[0].bounding_box();g.evaluate("document.querySelector('[data-rot]').scrollIntoView({block:'center'})");g.wait_for_timeout(200)
            e=g.query_selector('[data-rot]').bounding_box();a=g.query_selector('[data-rot]').inner_html()[:300000]
            g.mouse.move(e['x']+e['width']/2,e['y']+100);g.mouse.down();g.mouse.move(e['x']+e['width']/2+60,e['y']+130,steps=4);g.wait_for_timeout(120);g.mouse.up()
            print(i,'turns',a!=g.query_selector('[data-rot]').inner_html()[:300000]);g.screenshot(path=f'/tmp/n3_{i}.png')
    print('bad',bad,'errors',g.errs)
    # every generator 500 times
    print(g.evaluate("""()=>{const bad=[];for(const t of QZT.hl)for(let k=0;k<500;k++)for(const f of t.g){const z=f();const s=JSON.stringify(z);if(/NaN|undefined|Infinity|null/.test(s)||(z.o?(new Set(z.o).size!==z.o.length||z.o.length<3||z.a<0||z.a>=z.o.length):!isFinite(z.v)))bad.push(t.id+' '+s.slice(0,200))}return [QZT.hl.length,bad.length,bad.slice(0,6)]}""") if g.evaluate("!!globalThis.QZT") else 'no hook')
    b.close()
