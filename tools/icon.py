"""python3 tools/icon.py new.ico : puts one icon everywhere: Windows (icon.ico), window (icon.png), the mark in the menu (app.css), Android (mipmap)"""
import sys,io,re,base64,shutil,os
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';src=sys.argv[1] if len(sys.argv)>1 else R+'base/icon.ico'
im=Image.open(src);sizes=sorted(x[0] for x in im.info['sizes'])
def at(n):
    im.size=(n,n);im.load();return im.convert('RGBA')
def fit(n):
    """the drawn size when there is one, else the next larger one made smaller"""
    s=next((x for x in sizes if x>=n),sizes[-1]);a=at(s);return a if s==n else a.resize((n,n),Image.LANCZOS)
big=at(256)
if os.path.abspath(src)!=os.path.abspath(R+'base/icon.ico'):shutil.copyfile(src,R+'base/icon.ico')
big.save(R+'base/icon.png',optimize=True)
b=io.BytesIO();fit(96).save(b,'PNG',optimize=True);p=R+'base/www/app.css';s=open(p,encoding='utf8').read()
s,n=re.subn(r'(#app \.mark\{[^}]*?background:url\()data:image/png;base64,[^)]*\)',lambda m:m[1]+'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()+')',s);assert n==1;open(p,'w',encoding='utf8').write(s)
# Android: launchers cut their own shape out of the middle 72 of 108 units. The whole picture fills that part, its clear corners take the
# colour of its own edge (also written to styles.xml), and the rest outside is a mirror image that only shows while an icon moves.
import numpy as np
q=np.asarray(big).astype(float);W=q.shape[0];e=q[W//2,2,:3].round().astype(int);al=q[...,3:]/255;o=q[...,:3]*al+e*(1-al)
full=int(round(W*108/73));k=(full-W)//2;o=np.pad(o,((k,full-W-k),(k,full-W-k),(0,0)),mode='reflect');fg=Image.fromarray(o.clip(0,255).round().astype('uint8'))
p=R+'android/res/values/styles.xml';s=open(p,encoding='utf8').read();s,n=re.subn(r'(name="icon_bg">)#[0-9A-Fa-f]{6}',lambda m:m[1]+'#%02X%02X%02X'%tuple(e),s);assert n==1;open(p,'w',encoding='utf8').write(s)
for d,q in(('mdpi',1),('hdpi',1.5),('xhdpi',2),('xxhdpi',3),('xxxhdpi',4)):
    f=R+f'android/res/mipmap-{d}/';fit(int(48*q)).save(f+'icon.png',optimize=True);n=int(108*q);fg.resize((n,n),Image.LANCZOS).save(f+'icon_fg.png',optimize=True)
print('icon',sizes,'->',n,'px on Android')
