"""python3 test/notebook.py [lang] [width] : the notebook of the laboratory in every scene, own words, progress code, workshop help"""
import re
from shot import *
if __name__=='__main__':
    lang=sys.argv[1] if len(sys.argv)>1 else 'tr';W=int(sys.argv[2]) if len(sys.argv)>2 else 1360;U=serve();bad=[];laws=0;shots=os.environ.get('SHOTS')
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':W,'height':900});g.on('pageerror',lambda e:bad.append(str(e)));g.on('console',lambda m:bad.append(m.text[:200]) if m.type=='error' else 0)
        g.add_init_script("localStorage.getItem('quantum-zero-1')||localStorage.setItem('quantum-zero-1',JSON.stringify({v:1,set:{lang:'%s',all:true},E:{ob:1}}))"%lang);g.goto(U);g.wait_for_timeout(1000)
        ids=g.evaluate("Object.keys(QZN3)")
        for i in ids:
            g.evaluate(f"location.hash='#/lab/{i}'")
            for _ in range(60):
                g.wait_for_timeout(150)
                if g.evaluate("i=>document.querySelector('.lab3')?.dataset.lab===i&&[...document.querySelectorAll('.l3-read dd')].some(x=>x.textContent)",i):break
            r=g.evaluate("""async()=>{let q=s=>document.querySelector(s),w=q('.l3-book>.l3-act'),sl=q('.l3-ctr input[type=range]');for(const f of[.2,.4,.6,.8]){if(sl){sl.value=+sl.min+(sl.max-sl.min)*f;sl.dispatchEvent(new Event('input'))}await new Promise(r=>setTimeout(r,120));w.click()}
              return{rows:document.querySelectorAll('.l3-tb tr').length-1,fit:q('.l3-fit').textContent,chart:!q('.l3-exp .l3-plot').hidden,text:q('.l3-book').innerText,over:q('.l3-side').scrollWidth-q('.l3-side').clientWidth,page:document.documentElement.scrollWidth-innerWidth,slider:!!sl,stage:q('.l3-stage').clientWidth}}""")
            if r['rows']!=4:bad.append((i,'rows',r['rows']))
            if re.search(r'undefined|NaN|\[object|null',r['text']):bad.append((i,'text',r['text'][:300]))
            if r['stage']<min(300,W-60):bad.append((i,'stage only',r['stage'],'wide'))
            if r['over']>1 or r['page']>1:bad.append((i,'too wide',r['over'],r['page']))
            laws+='y =' in r['fit'];print(i,'|',r['fit'][:150])
            if shots and i in('tunnel','slits',ids[0]):g.evaluate("document.querySelector('.l3-book').scrollIntoView()");g.wait_for_timeout(300);g.screenshot(path=f'{shots}/nb-{i}-{lang}-{W}.png')
        g.wait_for_timeout(1200);n=g.evaluate("Object.keys(JSON.parse(localStorage.getItem('quantum-zero-1')).E.ex||{}).length")
        if n!=len(ids):bad.append(('kept',n))
        # leaving and coming back
        g.evaluate(f"location.hash='#/lab/{ids[0]}'");g.wait_for_timeout(2500)
        if g.evaluate("document.querySelectorAll('.l3-tb tr').length")!=5:bad.append('the notebook is empty after coming back')
        # as a note, own words
        g.evaluate("document.querySelector('.l3-exp').open=true;document.querySelector('.l3-exp>.l3-more>.l3-o button').click()")
        i=next(x for x in ids if g.evaluate("i=>QZLAB.info(i).predict.length",x));g.evaluate(f"location.hash='#/lab/{i}'");g.wait_for_timeout(2500)
        g.evaluate("document.querySelector('.l3-pred .l3-o button').click()");g.wait_for_timeout(300)
        g.fill('.l3-words textarea','Because $x^2$ matters here.');g.click('.l3-words .l3-act');g.wait_for_timeout(200)
        g.evaluate("location.hash='#/notes'");g.wait_for_timeout(900);t=g.evaluate("[document.querySelectorAll('#main .note').length,document.querySelectorAll('#main .note table').length,document.querySelector('#main').innerText,document.querySelectorAll('#main .note .katex-error').length]")
        if t[0]!=2 or 'matters here' not in t[2] or t[1]<1 or t[3]:bad.append(('notes',t[0],t[1],t[3],t[2][:400]))
        if shots:g.screenshot(path=f'{shots}/nb-notes-{lang}-{W}.png')
        # workshop: two wrong answers show the lesson
        g.evaluate("location.hash='#/work/'+QZWORK[0].id");g.wait_for_timeout(700)
        g.evaluate("(async()=>{for(let k=0;k<4;k++){let o=[...document.querySelectorAll('.qzps li:last-child .op:not(:disabled)')].filter(x=>!x.textContent.includes('E='));if(!o[0])break;o[0].click()}})()");g.wait_for_timeout(300)
        if not g.evaluate("document.querySelectorAll('.qzbase a').length"):bad.append('no help in the workshop')
        if shots:g.screenshot(path=f'{shots}/nb-work-{lang}-{W}.png')
        # level exam: the oral exam opens the AI window; settings: version row
        g.evaluate("location.hash='#/settings'");g.wait_for_timeout(500)
        if not g.evaluate("[...document.querySelectorAll('.srow a')].some(a=>a.href.endsWith('/releases/tag/quantum'))"):bad.append('no version row')
        if shots:g.evaluate("[...document.querySelectorAll('.srow a')].find(a=>a.href.endsWith('quantum')).scrollIntoView({block:'center'})");g.screenshot(path=f'{shots}/nb-set-{lang}-{W}.png')
        # merge of the progress of another device
        m=g.evaluate("""()=>{let s=JSON.parse(localStorage.getItem('quantum-zero-1')),a=JSON.stringify(s.E);QZEM({wk:{zz:{n:3,ok:1,d:5}},mt:{'qm:0':[3,9]},pj:{0:{a:{0:'3.9'},r:'text'}},ex:{}});QZEM({mt:{'qm:0':[5,9]}});QZEM(JSON.parse('{"__proto__":{"bad":1}}'));return [({}).bad===undefined]}""")
        if not m[0]:bad.append('prototype')
        b.close()
    print(len(ids),'scenes,',laws,'with a law,',len(bad),'problems',*bad[:20],sep='\n')
