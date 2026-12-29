"""python3 test/turkish.py : opens every page in Turkish and lists English left on it"""
import json,re
from shot import *
if __name__=='__main__':
    U=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':1360,'height':900});g.on('pageerror',lambda e:print('ERR',e))
        g.add_init_script("localStorage.getItem('quantum-zero-1')||localStorage.setItem('quantum-zero-1',JSON.stringify({v:1,set:{lang:'tr',all:true},E:{ob:1}}))");g.goto(U);g.wait_for_timeout(1200)
        print('endings:',g.evaluate("[['3','ün'],['0.1','in'],['40','e'],['6','i','%'],['20','i','%'],['300','ün'],['2015','te'],['10','un'],['1','ın'],['-2','ye'],['0.05','te'],['1,000','i']].map(a=>(a[2]||'')+a[0]+'’'+QZE(...a)).join(' ')"))
        g.evaluate("globalThis.QZLABOFF=1")
        ids=g.evaluate("[...QZTRN]")
        R=['#/','#/lab','#/work','#/myths','#/mastery','#/projects','#/settings','#/practice','#/symbols','#/formulas','#/exams','#/plan','#/notes','#/done','#/search','#/map','#/tier/1']+['#/l/'+i for i in ids]
        W=re.compile(r"\b(the|of|and|is|are|with|you|your|this|that|from|into|between|which)\b",re.I);seen={}
        for r in R:
            g.evaluate(f"location.hash='{r}'");g.wait_for_timeout(250 if r.startswith('#/l/') else 600)
            t=g.evaluate("""()=>{let o=[],w=document.createTreeWalker(document.body,4);while(w.nextNode()){let e=w.currentNode.parentElement;if(e.closest('script,style,.katex,annotation,.qzs canvas'))continue;let s=w.currentNode.nodeValue.trim();s.length>2&&o.push(s)}document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(e=>['aria-label','title','placeholder'].forEach(a=>e.getAttribute(a)&&!e.closest('.katex')&&o.push(e.getAttribute(a))));return o}""")
            for s in t:
                if len(W.findall(s))>=(1 if len(s)<60 else 2) and not re.search(r'[ğışİŞĞ]',s) and s not in seen:seen[s]=r
        print(len(R),'pages');[print(v,'|',k[:160]) for k,v in seen.items()]
        print('interface texts without Turkish:',g.evaluate("[...QZT.Vu]"));b.close()
