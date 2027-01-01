import json
from playwright.sync_api import sync_playwright
N='file:///home/claude/qz/out/app/www/classic/index.html';S=json.load(open('/home/claude/qz/test/progress-1.0.0.json'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for th,la in(('light','tr'),('dark','en')):
        S['set'].update(theme=th,lang=la);c=b.new_context(viewport={'width':1360,'height':900});c.add_init_script(f"localStorage.setItem('quantum-zero-1',{json.dumps(json.dumps(S))})");g=c.new_page()
        for h in('map/qm-3.1','practice','l/cosmos-2.2'):
            g.goto(N+'#/'+h);g.wait_for_timeout(600)
            if h=='practice': g.evaluate("document.querySelector('.qznew').scrollIntoView({block:'end'})")
            if h[0]=='l':
                for t in g.query_selector_all('button'):
                    if t.inner_text().strip() in('Show the whole lesson','Bütün dersi göster'):t.click();break
                g.wait_for_timeout(300);g.evaluate("document.querySelector('[data-rot]')?.scrollIntoView({block:'center'})")
            g.wait_for_timeout(200);g.screenshot(path=f"/tmp/q_{th}_{h[0]}.png")
        g.goto(N+'#/map/qm-3.1');g.wait_for_timeout(300);print(g.evaluate("document.querySelector('.qzinfo').innerText").replace('\n',' | '))
