"""python3 test/shot.py out.png '#/l/x' [width] [height] [lang] [full] [progress] : a picture of one page, and its errors"""
import sys,json,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/out/app/www/classic'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def serve():
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}/index.html'
ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
if __name__=='__main__':
    a=sys.argv[1:]+['']*8;U=serve();js=a[7]
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':int(a[2] or 1360),'height':int(a[3] or 900)});g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:print('CON',m.text[:200]) if m.type=='error' else None)
        st={'v':1,'set':{'lang':a[4] or 'tr','all':True},'L':{'math-1.1':{'o':9,'d':1}},'E':{'ob':1}}
        if a[6]=='new':st={'v':1,'set':{'lang':a[4] or 'tr'}}
        g.add_init_script(f"localStorage.getItem('quantum-zero-1')||localStorage.setItem('quantum-zero-1',{json.dumps(json.dumps(st))})");g.goto(U+a[1]);g.wait_for_timeout(1500)
        if js:print(g.evaluate(js));g.wait_for_timeout(1500)
        g.screenshot(path=a[0],full_page=a[5]=='full');b.close()
