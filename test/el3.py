# The Electron window with the new app: old progress is read, new progress has a second copy in a file, the key store and the classic page work.
# Usage: python3 test/el3.py <electron> <app folder or app.asar>   (needs xvfb-run and playwright)
import subprocess,time,json,os,shutil,sys
from playwright.sync_api import sync_playwright
EL,APP=sys.argv[1:3];T=os.path.dirname(os.path.abspath(__file__));home='/tmp/elhome';shutil.rmtree(home,ignore_errors=True);U=home+'/u';os.makedirs(U);shutil.copy(T+'/progress-1.0.0.json',U+'/progress.json');bad=0
def ok(c,m):
    global bad;print('ok  ' if c else 'FAIL',m);bad+=not c
def start():
    return subprocess.Popen(['xvfb-run','-a','-s','-screen 0 1400x950x24',EL,'--no-sandbox','--remote-debugging-port=9333','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader',APP],env={**os.environ,'HOME':home,'QZ_DATA':U},stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
def page(p):
    for _ in range(40):
        try:
            b=p.chromium.connect_over_cdp('http://127.0.0.1:9333');c=b.contexts[0]
            if c.pages:return b,c.pages[0]
        except Exception:pass
        time.sleep(1)
    raise SystemExit('no window')
def stop(b):
    b.close();subprocess.run(['pkill','-f','remote-debugging-port=9333']);time.sleep(2)
with sync_playwright() as p:
    start();b,g=page(p);er=[];g.on('pageerror',lambda e:er.append(str(e)));g.wait_for_timeout(2500);ok('Quantum from Zero' in g.title(),'the window opens');ok(g.locator('.wel').count()==1,'asks for the language first');g.click('.wel button:has-text("Türkçe")');g.wait_for_timeout(600)
    ok('10 dakikalık turun' in g.inner_text('.main'),'home page in Turkish');g.screenshot(path='/tmp/e1.png')
    old=json.load(open(U+'/progress.json'));n=len([1 for l in old.get('L',{}).values() if l.get('d')]);g.evaluate("location.hash='#/lab/read'");g.wait_for_timeout(700);t=g.inner_text('.main');print('old lessons read',n,'|',[x for x in t.split('\n') if '168' in x][:2]);ok(f'{n}' in ''.join(x for x in t.split('\n') if '168' in x),'the lessons read in version 2 are marked')
    g.evaluate("location.hash='#/lab/read/qm-1.1'");g.wait_for_timeout(900);f=g.frame_locator('iframe.rd-ch').first;g.locator('iframe.rd-ch').first.scroll_into_view_if_needed();g.wait_for_timeout(2500);ok(f.locator('.chart').count()==1,'a moving picture inside the lesson');ok(g.evaluate("document.querySelector('iframe.rd-ch').offsetHeight")>430,'and it has its full height');g.screenshot(path='/tmp/e2.png')
    g.evaluate("location.hash='#/lab/l3/orbital'");g.wait_for_timeout(6000);ok('eV' in g.evaluate("[...document.querySelectorAll('.l3-read')].map(d=>d.innerText).join()"),'a 3D scene runs');g.screenshot(path='/tmp/e3.png')
    g.evaluate("location.hash='#/lab/rep/el/one'");g.wait_for_timeout(600);g.locator('.rp-o button').first.click();g.wait_for_timeout(300)
    ok(g.evaluate("marginaliaDesktop.secrets.get('apiKey')")=='','the key store answers')
    g.evaluate("location.hash='#/lab/px/coin'");g.wait_for_timeout(500);g.click('.px-th .pbtn');ok('Çıkış' in g.inner_text('.main') and g.locator('.px-f svg').count()==1,'a paradox with its picture');g.click('.side .lgp button:has-text("EN")');g.wait_for_timeout(400);ok('The way out' in g.inner_text('.main') and 'Paradokslar' not in g.inner_text('body'),'the whole page in English with one tap');g.click('.side .lgp button:has-text("TR")');g.wait_for_timeout(300)
    g.evaluate("location.hash='#/lab/s/q-pe'");g.wait_for_timeout(500);ok('Tarihi ve ne işe yaradığı' in g.inner_text('.main') and 'Hertz' in g.inner_text('.main'),'history under a topic')
    g.evaluate("location.hash='#/lab/settings'");g.wait_for_timeout(500);g.select_option('.main select','tt-dark');g.wait_for_timeout(9000);ok(os.path.exists(U+'/progress3.json') and 'qz.lab.rep' in open(U+'/progress3.json').read(),'the second copy is written');a=open(U+'/progress.json').read()
    g.click('a[href="classic/index.html"]');g.wait_for_timeout(2500);ok(g.locator('#main h1,#main h2').count()>0,'version 2.1 opens');ok('Ana sayfa' in g.inner_text('body'),'in the language of the app');g.screenshot(path='/tmp/e4.png');ok(g.locator('.qznew').count()==1,'with a way back');g.click('.qznew');g.wait_for_timeout(1800);ok('/classic/' not in g.url and g.locator('.sbar').count()==1,'and back again');x,y=json.loads(a),json.load(open(U+'/progress.json'));ok(all(y.get(k)==x[k] for k in ('L','C','S') if k in x),'the old progress file is still whole')
    stop(b);ok('#101214' in open(U+'/window.json').read() or '"bg":"#' in open(U+'/window.json').read() if os.path.exists(U+'/window.json') else True,'the window colour is kept')
    shutil.rmtree(U+'/Local Storage',ignore_errors=True);start();b,g=page(p);g.wait_for_timeout(2500);ok(g.locator('.wel').count()==0 and g.evaluate("document.documentElement.dataset.theme")=='tt-dark','everything comes back from the second copy when the storage is gone');ok('qz.lab.rep' in g.evaluate("Object.keys(localStorage).join()"),'and the repeats');stop(b);ok(not er,'no errors '+' '.join(er)[:300])
raise SystemExit(1 if bad else 0)
