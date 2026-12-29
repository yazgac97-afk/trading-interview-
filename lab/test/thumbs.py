"""Small pictures of the scenes for the laboratory page -> base/www/lab/*.webp"""
import http.server,threading,functools,os,io,sys
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));O=R+'/base/www/lab';os.makedirs(O,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=s.serve_forever,daemon=True).start()
SET={'doubleslit':({'rate':300},9000),'tank':({'land':'two','k':3},4500),'bloch':({'th':60,'ph':40},1500),'circuit':({'n':3,'pre':'qft'},2500),'gas':({'open':1},4000),'gwave':({},3500),'sc':({'T':77},3500),'pn':({'V':2.4},4000),'quanta':({},900),'box2':({'n':3,'m':2},1300),'detector':({'w':2},4500),'stern':({'n':2},6000),'optics':({},1500),'orbital':({'a':18},2000),'bands':({'N':16},1500),'light':({'v':.4},1200),'scatter':({'k':3,'hard':1},1500)}
only=sys.argv[1].split(',') if len(sys.argv)>1 else None
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':720,'height':900});pg.goto(f'http://127.0.0.1:{s.server_port}/lab/test/page.html')
    for i in pg.evaluate('QZLAB.order'):
        if only and i not in only:continue
        st,w=SET.get(i,({},1800));pg.evaluate("([i,s])=>{globalThis.m?.dispose();b.replaceChildren();m=QZLAB.mount(b,i,{set:s});document.head.insertAdjacentHTML('beforeend','<style>.l3-top,.l3-time,.l3-tip{display:none!important}.l3-stage{height:450px!important}</style>')}",[i,st]);pg.wait_for_timeout(w)
        im=Image.open(io.BytesIO(pg.locator('.l3-stage').screenshot())).convert('RGB').resize((432,270),Image.LANCZOS);im.save(f'{O}/{i}.webp',quality=72,method=6)
    b.close()
print(sum(os.path.getsize(O+'/'+f) for f in os.listdir(O)),'bytes')
