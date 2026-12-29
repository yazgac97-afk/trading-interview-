"""python3 test/search.py : searches in Turkish and English, prints the first results"""
from shot import *
if __name__=='__main__':
    U=serve();bad=0
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS)
        for lang,qs in(('tr',['tünel','TUNEL','dalga boyu','Schrödinger','ışık hızı','isik hizi','hbar','tunnel effect','Grover','kütle','psi','İKİNCİ türev','laboratuvar']),('en',['tunnel','wavelength','grover','lab','mass'])):
            g=b.new_page(viewport={'width':1360,'height':900});g.on('pageerror',lambda e:print('ERR',e));g.add_init_script("localStorage.getItem('quantum-zero-1')||localStorage.setItem('quantum-zero-1',JSON.stringify({v:1,set:{lang:'%s',all:true},E:{ob:1}}))"%lang);g.goto(U);g.wait_for_timeout(1000);g.keyboard.press('Control+k');g.wait_for_timeout(300)
            for q in qs:
                g.locator('input[type=search]:visible').first.fill(q);g.wait_for_timeout(150)
                r=g.evaluate("[...document.querySelectorAll('.plist .prow')].map(e=>[e.querySelector('.pa')?.innerText.replace(/\\s+/g,' ').slice(0,60),e.querySelectorAll('mark').length,/\\\\[a-zA-Z]+|⟦/.test([...e.querySelectorAll('small,.pa')].map(x=>{let c=x.cloneNode(true);c.querySelectorAll('.katex').forEach(k=>k.remove());return c.textContent}).join(' '))])")
                n=sum(x[2] for x in r);bad+=n+(not r);print(lang,q,'|',len(r),'results |',[x[0] for x in r[:4]],'| marks',sum(x[1] for x in r),'| raw TeX',n)
            g.close()
        b.close()
    print('problems',bad)
