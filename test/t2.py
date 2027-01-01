import json,re
from playwright.sync_api import sync_playwright
N='file:///home/claude/qz/out/app/www/classic/index.html';st=open('/home/claude/qz/test/progress-1.0.0.json').read()
def nums(s):
    s=s.replace('{,}','').replace('−','-').replace('\\,','');o=[]
    for a,b in re.findall(r'(-?\d[\d,]*(?:\.\d+)?)(?:\s*\\times\s*10\^\{?(-?\d+)\}?)?',s):
        v=float(a.replace(',',''));o+=[v,v*10**int(b)] if b else [v]
    return o+[float(a)/float(b) for a,b in re.findall(r'\\t?frac\{?(\d+)\}?\{?(\d+)\}?',s) if float(b)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');c=b.new_context(viewport={'width':1360,'height':900});c.add_init_script(f"if(!sessionStorage.x){{localStorage.setItem('quantum-zero-1',{json.dumps(st)});sessionStorage.x=1}}")
    g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]));g.goto(N);g.wait_for_timeout(500)
    Z=g.evaluate("QZT.hl.slice(11).flatMap(t=>t.g.flatMap((f,i)=>Array.from({length:60},()=>({t:t.id+i,...f()}))))")
    bad={}
    for z in Z:
        if 'v' in z and not any(abs(x-z['v'])<=.01*abs(z['v'])+1e-9 for x in nums(z['w'])): bad.setdefault(z['t'],(z['q'],z['v'],z['w']))
    print(len(Z),'not shown in the reason:',len(bad));[print(k,x) for k,x in bad.items()]
    # level test: answer everything wrong / all right for a while
    g.goto(N+'#/place');g.wait_for_timeout(300);g.click('text=Start the test')
    for k in range(2):
        g.wait_for_timeout(200);o=g.query_selector_all('main .op')
        if o:o[0].click()
        else: g.fill('main input.num','-99');g.keyboard.press('Enter')
        g.wait_for_timeout(150);g.click('text=Next question')
    g.wait_for_timeout(300);print(g.evaluate("document.querySelector('main').innerText").replace('\n',' | ')[-300:])
    # derivation game played to the end by trying
    g.goto(N+'#/steps');g.wait_for_timeout(300)
    for k in range(40):
        o=g.query_selector_all('.qzops .op')
        if not o:break
        o[k%len(o)].click();g.wait_for_timeout(40)
    print(g.evaluate("document.querySelector('main [role=status]').innerText"));g.screenshot(path='/tmp/n_steps2.png')
    g.goto(N+'#/weak');g.wait_for_timeout(200);g.click('text=Ten-minute review');g.wait_for_timeout(200);print(g.evaluate("document.querySelector('main').innerText").replace('\n',' | ')[:300])
    g.goto(N+'#/l/qm-2.2');g.wait_for_timeout(300);g.screenshot(path='/tmp/n_where.png')
    g.set_viewport_size({'width':400,'height':860})
    for h in['#/map','#/symbols','#/weak']:
        g.goto(N+h);g.wait_for_timeout(400);g.screenshot(path=f'/tmp/p_{h[2:]}.png');print(h,g.evaluate("(m=>m.scrollWidth-m.clientWidth)(document.querySelector('main'))"))
    print(er)
