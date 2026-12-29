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
# Android: launchers cut their own shape out of the middle 72 of 108 units. The picture without its black frame fills that part;
# its round corners are filled with the pattern of dots (found by its own period), the rest outside is a mirror image that only shows while an icon moves.
import numpy as np
a=np.asarray(big.convert('RGB')).astype(float);L,H=10,246;rad=44;A,B=(10.6,0),(5.3,5.0)
def inside(x,y):
    dx=max(L+rad-x,x-(H-rad),0);dy=max(L+rad-y,y-(H-rad),0);return L<=x<H-1 and L<=y<H-1 and (dx*dx+dy*dy)**.5<rad-2
def px(x,y):
    i,j=int(x),int(y);u,v=x-i,y-j;return (1-u)*(1-v)*a[j,i]+u*(1-v)*a[j,i+1]+(1-u)*v*a[j+1,i]+u*v*a[j+1,i+1]
shifts=sorted(((m*A[0]+n*B[0],m*A[1]+n*B[1]) for m in range(-9,10) for n in range(-12,13)),key=lambda t:t[0]**2+t[1]**2)
o=a.copy()
for y in range(L,H):
    for x in range(L,H):
        if not inside(x,y):o[y,x]=next(px(x+u,y+v) for u,v in shifts if inside(x+u,y+v))
w=H-L;full=int(round(w*108/73));k=(full-w)//2;o=np.pad(o[L:H,L:H],((k,full-w-k),(k,full-w-k),(0,0)),mode='reflect');fg=Image.fromarray(o.clip(0,255).round().astype('uint8'))
for d,q in(('mdpi',1),('hdpi',1.5),('xhdpi',2),('xxhdpi',3),('xxxhdpi',4)):
    f=R+f'android/res/mipmap-{d}/';fit(int(48*q)).save(f+'icon.png',optimize=True);n=int(108*q);fg.resize((n,n),Image.LANCZOS).save(f+'icon_fg.png',optimize=True)
print('icon',sizes,'->',n,'px on Android')
