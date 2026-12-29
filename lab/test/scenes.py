"""Opens every 3D scene in a real browser, tries every preset, every end of every slider and every button, and takes a picture."""
import sys,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));out=sys.argv[1] if len(sys.argv)>1 else '/tmp/lab';os.makedirs(out,exist_ok=True);only=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else None;W=int(sys.argv[3]) if len(sys.argv)>3 else 900
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=s.serve_forever,daemon=True).start()
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':W,'height':1100});err=[]
    pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda m:err.append(m.text) if m.type in('error','warning') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None)
    pg.goto(f'http://127.0.0.1:{s.server_port}/lab/test/page.html');ids=pg.evaluate('QZLAB.order')
    for i in ids:
        if only and i not in only: continue
        err.clear();pg.evaluate("i=>{globalThis.m?.dispose();b.replaceChildren();QZLAB.setLang('tr');m=QZLAB.mount(b,i)}",i);pg.wait_for_timeout(1700)
        pg.screenshot(path=f'{out}/{i}.png')
        n=pg.evaluate("""async()=>{let w=x=>new Promise(r=>setTimeout(r,x)),n=0,bad=[];const chk=l=>{for(const d of document.querySelectorAll('.l3-read dd'))if(/NaN|undefined|null/.test(d.textContent))bad.push(l+': '+d.previousSibling.textContent+' = '+d.textContent)};
        for(const e of document.querySelectorAll('.l3-pre button')){e.click();await w(60);n++;chk('preset '+e.textContent)}
        for(const e of document.querySelectorAll('.l3-ctr input[type=range]')){let v=e.value;for(const x of[e.min,e.max,v]){e.value=x;e.dispatchEvent(new Event('input'));await w(50);n++;chk('slider '+x)}}
        for(const e of document.querySelectorAll('.l3-ctr select'))for(const o of[...e.options]){e.value=o.value;e.dispatchEvent(new Event('change'));await w(50);n++;chk('choice '+o.text)}
        for(const e of document.querySelectorAll('.l3-ctr input[type=checkbox]'))for(let k=0;k<2;k++){e.click();await w(50);n++;chk('switch')}
        for(const e of document.querySelectorAll('.l3-act')){e.click();await w(50);n++;chk('button '+e.textContent)}
        for(const e of document.querySelectorAll('.l3-sym button')){e.click();await w(30);n++}
        let q;while(q=document.querySelector('.l3-pred .l3-o button:not(:disabled)')){q.click();await w(80);n++;let x=document.querySelector('.l3-pred .l3-nx');if(!x)break;x.click();await w(20)}
        return[n,bad]}""")
        t=[*dict.fromkeys(err)];ok=not t and not n[1];bad+=not ok;print(('ok  ' if ok else 'FAIL'),i,n[0],'actions',*(t[:3]+n[1][:3]),flush=True)
    b.close()
print('failed:',bad);sys.exit(bad>0)
