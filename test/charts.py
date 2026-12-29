"""python3 test/charts.py out.json : every text a 2D chart can show, English, numbers as #"""
import sys,json
from shot import *
JS='''()=>{let out={},N=/[−-]?\\d[\\d,]*(?:\\.\\d+)?/g,add=(id,k,x)=>{if(x==null||typeof x==="number")return;x=String(x).replace(/\\s+/g," ").trim();let y=x.replace(N,"#");if(!/[A-Za-z]{2}/.test(y.replace(/<[^>]*>/g,"")))return;(out[id]||={})[k+"|"+y]=1},
html=(id,k,h)=>{let d=document.createElement("div");d.innerHTML=h||"";let w=document.createTreeWalker(d,4);while(w.nextNode())add(id,k,w.currentNode.nodeValue)};
let {dr,Of}=QZT;Of(640);let bad=0,rnd=1,R=()=>(rnd=(rnd*16807)%2147483647)/2147483647;
for(let [id,cs] of Object.entries(dr))cs.forEach((c,i)=>{let I=id+"#"+i;add(I,"title",c.title);
 for(let x of c.c){add(I,"label",x.act||x.l);add(I,"unit",x.u);(x.o||[]).forEach(o=>add(I,"opt",o[1]))}
 c.g.forEach(g=>{add(I,"goal",g.q);add(I,"hint",g.hint)});
 let run=u=>{let r;try{r=c.f(u)}catch(e){bad++;return}r.r.forEach(([a,b])=>{add(I,"res",a);add(I,"val",b)});add(I,"note",r.note);html(I,"svg",r.chart);html(I,"html",r.html)};
 let base=Object.fromEntries(c.c.map(x=>[x.k,x.v]));run({...base});
 let vals=x=>x.act?[1,2,3]:x.o?x.o.map(o=>o[0]):[...new Set(Array.from({length:Math.min(60,Math.round((x.b-x.a)/x.s)+1)},(_,j,n=Math.min(59,Math.round((x.b-x.a)/x.s)))=>+(x.a+Math.round(j*((x.b-x.a)/x.s)/Math.max(1,n))*x.s).toFixed(6)))];
 for(let x of c.c)for(let v of vals(x))run({...base,[x.k]:v});
 for(let x of c.c)if(x.o)for(let v of vals(x))for(let y of c.c)if(y!==x)for(let w of vals(y))run({...base,[x.k]:v,[y.k]:w});
 for(let k=0;k<400;k++){let u={};for(let x of c.c){let a=vals(x);u[x.k]=a[Math.floor(R()*a.length)]}run(u)}});
return JSON.stringify({out,bad})}'''
if __name__=='__main__':
    U=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS);g=b.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto(U);g.evaluate("localStorage.setItem('quantum-zero-1',JSON.stringify({v:1,set:{lang:'en',all:true},E:{ob:1}}))");g.reload();g.wait_for_timeout(1500)
        r=json.loads(g.evaluate(JS));b.close()
    o={i:list(v) for i,v in r['out'].items()};json.dump(o,open(sys.argv[1],'w'),ensure_ascii=False,indent=0)
    al={x.split('|',1)[1] for v in o.values() for x in v};print(len(o),'charts',len(al),'texts',sum(map(len,al)),'characters, failed runs',r['bad'])
