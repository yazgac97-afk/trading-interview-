"""python3 test/app3d.py [lang] : opens all 3D scenes one after the other inside the app, forwards and back, as a learner does"""
from shot import *
if __name__=='__main__':
    lang=sys.argv[1] if len(sys.argv)>1 else 'tr';U=serve();bad=[]
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':1360,'height':900});g.on('pageerror',lambda e:bad.append(str(e)));g.on('console',lambda m:bad.append(m.text[:200]) if m.type=='error' else 0)
        g.add_init_script("localStorage.getItem('quantum-zero-1')||localStorage.setItem('quantum-zero-1',JSON.stringify({v:1,set:{lang:'%s',all:true},E:{ob:1}}))"%lang);g.goto(U);g.wait_for_timeout(1000)
        ids=g.evaluate("Object.keys(QZN3)")
        for i in ids+ids[:4]:
            g.evaluate(f"location.hash='#/lab/{i}'")
            for _ in range(60):
                g.wait_for_timeout(200)
                if g.evaluate("i=>document.querySelectorAll('.lab3').length===1&&document.querySelector('.lab3').dataset.lab===i&&[...document.querySelectorAll('.l3-read dd')].some(x=>x.textContent)",i):break
            else:bad.append(i+' does not start')
            if g.evaluate("/undefined|NaN|\\[object/.test(document.querySelector('.lab3')?.innerText||'')"):bad.append(i+' text')
        # a lesson: scroll to the scene, away and back
        g.evaluate("location.hash='#/l/atom-1.3'");g.wait_for_timeout(800)
        for k in range(3):
            g.evaluate("document.querySelector('.l3host').scrollIntoView({block:'center'})");g.wait_for_timeout(1500)
            if not g.evaluate("[...document.querySelectorAll('.l3-read dd')].some(x=>x.textContent)"):bad.append('lesson scene does not run, round %d'%k)
            g.evaluate("document.querySelector('h1').scrollIntoView()");g.wait_for_timeout(400)
        b.close()
    print(len(ids),'scenes,',len(bad),'problems',bad[:20])
