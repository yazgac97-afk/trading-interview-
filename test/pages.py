"""python3 test/pages.py [lang] [width] : uses the workshop, the misconceptions, projects, exams, first start and paths like a learner does"""
import json
from shot import *
JS=r'''async(mode)=>{const w=t=>new Promise(r=>setTimeout(r,t)),$=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],bad=[],R=Math.random;let seed=1;const lcg=()=>{seed=seed*48271%2147483647;return seed/2147483647};
const go=async h=>{location.hash=h;await w(60)};let n=0;
if(mode==='work'){for(const pb of QZWORK)for(let k=1;k<=4;k++){
  const open=async()=>{seed=k*7919;Math.random=lcg;location.hash='#/';await w(20);seed=k*7919;location.hash='#/work/'+pb.id;await w(60)};
  await open();let ans=[],guard=0;
  while(!$('#main .qzps + .rf').children.length&&guard++<12){let li=$('#main .qzps').lastElementChild,inp=$('input',li),ops=$$('.ops button',li);
    if(ops.length){let i=0;for(;i<ops.length;i++){ops[i].click();if(ops[i].classList.contains('right'))break}ans.push(i);if(i>=ops.length)bad.push(pb.id+' no right option')}
    else{let h=$('.rf button',li),c=0;while(h.isConnected&&c++<9)h.click();ans.push(inp.value);if(!inp.value||/NaN|Infinity|undefined/.test(inp.value))bad.push(pb.id+' answer '+inp.value)}await w(5)}
  let txt=$('#main article').textContent;if(/NaN|undefined|Infinity|\[object/.test(txt))bad.push(pb.id+' text '+txt.match(/.{30}(NaN|undefined|Infinity|\[object).{10}/)?.[0]);if($('#main .katex-error'))bad.push(pb.id+' formula error');
  await open();guard=0;let j=0;
  while(!$('#main .qzps + .rf').children.length&&guard++<12){let li=$('#main .qzps').lastElementChild,inp=$('input',li),ops=$$('.ops button',li),a=ans[j++];
    if(ops.length)ops[a].click();else{let isF=!/^[-\d.eE+]+$/.test(a)||$('.qzkeys',li),type=(x)=>{inp.value=x;inp.dispatchEvent(new Event('input'));$('.qzrowi button',li)?.click()};
      if(k===1){type(isF?'('+a+')*2':String(+a*1.5));if(inp.disabled)bad.push(pb.id+' accepts a wrong answer '+a);type(isF?'-('+a+')':String(-a));if(inp.disabled&&+a!==0)bad.push(pb.id+' accepts the wrong sign '+a)}
      type(isF&&k%2?'(3*('+a+'))/3':isF?a:k===3?String(a).replace('.',','):String(a));if(!inp.disabled)bad.push(pb.id+' refuses '+inp.value+' | '+$('.msg',li).textContent)}
    await w(5)}n++;
  let e=$('#main .qzps + .rf').textContent;if(k>1&&!/Kendi başına|on your own/.test(e))bad.push(pb.id+' end: '+e.slice(0,60))}Math.random=R}
if(mode==='myths'){await go('#/myths');for(let i=0;i<QZMYTH.length;i++){let o=$$('#main .ops button');if(o.length<2)bad.push('options '+i);o[i%o.length].click();await w(10);let r=$$('#main .ops .right').length;if(r!==1)bad.push(QZMYTH[i].id+' right marks '+r);let nx=$$('#main .rf button');if(!nx.length){bad.push('no next '+i);break}if(QZMYTH[i].s&&nx.length<2)bad.push(QZMYTH[i].id+' no scene button');nx[0].click();await w(10);n++}if(!$('#main .score'))bad.push('no result');if($('#main .katex-error'))bad.push('formula error')}
if(mode==='projects'){for(let i=0;i<QZPROJ.length;i++){await go('#/projects/'+(i+1));await w(400);let q=QZPROJ[i],li=$$('#main .qzps li');q.p.forEach((s,j)=>{if(s.v==null)return;let inp=$('input',li[j]);inp.value=String(s.v);inp.dispatchEvent(new Event('change'));if(!$('.msg.ok',li[j]))bad.push('project '+(i+1)+' step '+(j+1)+' refuses '+s.v);inp.value=String(s.v*1.6+.3);inp.dispatchEvent(new Event('change'));if($('.msg.ok',li[j]))bad.push('project '+(i+1)+' step '+(j+1)+' accepts '+inp.value);inp.value=String(s.v);inp.dispatchEvent(new Event('change'));n++});if($('#main .katex-error'))bad.push('formula error')}}
if(mode==='tier'){for(let t=0;t<5;t++){await go('#/tier/'+t);$('#main .b.main')?.click();await w(60);let g=0;while(!$('#main .score')&&g++<200){let inp=$('#main .q input:not(:disabled),#main input.num:not(:disabled)'),o=$$('#main .ops button:not(:disabled), #main button.op:not(:disabled)'),b=$$('#main button').find(x=>/^(Kontrol et|Check|Sonraki|Next|Sonuc|Sonuç|Finish|Bitir|Sonucu)/.test(x.textContent.trim())&&!x.disabled);if(inp&&!inp.value){inp.value='1';inp.dispatchEvent(new Event('input'))}if(o.length&&!$('#main .op.on,#main .op.sel,#main .op[aria-pressed=true],#main .op[aria-checked=true]'))o[0].click();await w(4);b=$$('#main button').find(x=>/^(Kontrol et|Check|Sonraki|Next|Sonuç|Finish|Bitir|See)/.test(x.textContent.trim())&&!x.disabled);b?.click();await w(4)}if(!$('#main .score'))bad.push('exam '+t+' does not end: '+$('#main').innerText.slice(-300));if($('#main .katex-error'))bad.push('formula error');n++}}
return {n,bad}}'''
if __name__=='__main__':
    lang=(sys.argv+['tr'])[1] if len(sys.argv)>1 else 'tr';W=int(sys.argv[2]) if len(sys.argv)>2 else 1360;U=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS)
        def page(st):
            c=b.new_context(viewport={'width':W,'height':900});g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.add_init_script(f"localStorage.getItem('quantum-zero-1')||localStorage.setItem('quantum-zero-1',{json.dumps(json.dumps(st))})");g.goto(U);g.wait_for_timeout(1200);return g
        g=page({'v':1,'set':{'lang':lang,'all':True},'E':{'ob':1}})
        for m in('work','myths','projects','tier'):print(m,json.dumps(g.evaluate('('+JS+')('+json.dumps(m)+')'),ensure_ascii=False)[:3000])
        # first start
        for k in range(3):
            g=page({'v':1,'set':{'lang':lang}}) if k<2 else page({'v':1,'set':{'lang':lang}})
            t=[]
            for q in range(3):
                bs=g.locator('.qzstart button');c=bs.count();t.append(c);bs.nth(min(k,c-2)).click();g.wait_for_timeout(200)
            print('first start',t,g.evaluate("location.hash"),g.evaluate("(()=>{let s=JSON.parse(localStorage.getItem('quantum-zero-1'));return JSON.stringify([s.set.path,s.set.goal,s.E.ob])})()"))
        g=page({'v':1,'set':{'lang':lang,'all':True,'path':'curious'},'E':{'ob':1}});g.evaluate("location.hash='#/l/qm-3.5'");g.wait_for_timeout(700)
        print('curious path: folded',g.evaluate("[...document.querySelectorAll('#main details')].filter(d=>!d.open).length"),'| answer language',g.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k,v])=>/answerLanguage/.test(v)).map(([k,v])=>[k,v.match(/answerLanguage[^,]*/)[0]]))"));b.close()
