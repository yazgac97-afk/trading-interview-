"""python3 tools/thumbs.py [id ...] : small pictures of the 3D scenes for the lab page (base/www/lab/*.webp); without ids only those that are missing"""
import sys,os,io
Q=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';sys.path.insert(0,Q+'test')
from shot import *
from PIL import Image
# a good moment and a good setting for each picture; the rest shows its first state
AT={'hat':({'T':.1},4),'photo':({'l':400,'I':9},4),'swap':({'s':1,'a':1,'b':3},.2),'string':({'r':1.1,'b':1},1),'orbit':({'v':9.6,'w':1},9),'star':({'x':1.18},2),'nucleus':({'Z':50,'N':70},1),'beta':({},2.4),'glow':({'T':5772},2),'zoom':({'e':7.4,'fly':0},1),'track':({'F':3},4.2),'galton':({'v':60},7),'decay':({},2.5),'spring':({},3),'wheel':({},2.2),'coaster':({},4.5),'dot':({},1),'expand':({},6),'galaxy':({'s':1},5)}
if __name__=='__main__':
    U=serve();D=Q+'base/www/lab/'
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':1500,'height':1000});g.on('pageerror',lambda e:print('ERR',e))
        g.add_init_script("localStorage.getItem('quantum-zero-1')||localStorage.setItem('quantum-zero-1',JSON.stringify({v:1,set:{lang:'en',all:true},E:{ob:1}}))");g.goto(U);g.wait_for_timeout(1000)
        ids=sys.argv[1:] or [i for i in g.evaluate("Object.keys(QZN3)") if not os.path.exists(D+i+'.webp')]
        for i in ids:
            s,t=AT.get(i,({},3))
            g.evaluate("location.hash='#/lab'");g.wait_for_timeout(300);g.evaluate("i=>{location.hash='#/lab/'+i}",i);g.wait_for_selector('.lab3 canvas');g.wait_for_timeout(600)
            g.evaluate("([i,s])=>{let h=document.querySelector('.l3host');h.replaceChildren();h.style.cssText='position:fixed;left:0;top:0;width:864px;height:540px;z-index:99999;background:#0b0e17';let M=QZLAB.mount(h,i,{set:s,plain:true});if(i==='zoom')setTimeout(()=>M.ctx.group.traverse(o=>{if(o.isSprite)o.material.opacity=0}),900);let st=h.querySelector('.l3-stage');h.append(st);st.style.cssText='position:absolute;inset:0;width:864px;height:540px;max-height:none';for(const x of st.children)if(x.tagName!=='CANVAS')x.style.display='none'}",[i,s])
            g.wait_for_timeout(int(1200+t*1000))
            im=Image.open(io.BytesIO(g.screenshot(clip={'x':0,'y':0,'width':864,'height':540}))).convert('RGB').resize((432,270),Image.LANCZOS);im.save(D+i+'.webp',quality=74,method=6);print(i,os.path.getsize(D+i+'.webp'))
        b.close()
