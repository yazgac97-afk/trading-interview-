"""Recomputes the numbers of the new lessons where the formula stands next to them: "... = \\ans{v}" and "=> v => $formula$"."""
import re,glob,math
def conv(t):
    t=t.replace('\\left','').replace('\\right','').replace('\\,','').replace('\\!','').replace('\\big','').replace('{,}','').replace('\\cdot','*').replace('\\times','*').replace('\\tfrac','\\frac').replace('\\dfrac','\\frac')
    t=re.sub(r'\\text\{[^{}]*\}','',t)
    for _ in range(6):
        t=re.sub(r'\\frac\{([^{}]*)\}\{([^{}]*)\}',r'((\1)/(\2))',t);t=re.sub(r'\\frac(\d)(\d)',r'(\1/\2)',t);t=re.sub(r'\\sqrt\{([^{}]*)\}',r'sqrt(\1)',t);t=re.sub(r'\\sqrt(\d+)',r'sqrt(\1)',t);t=re.sub(r'\^\{([^{}]*)\}',r'**(\1)',t)
    t=re.sub(r'\^\\circ','*D',t);t=t.replace('\\pi','PI')
    t=re.sub(r'\\(sin|cos)\*\*\(?2\)?|\\(sin|cos)\^2',lambda m:f"{m[1] or m[2]}2 ",t);t=re.sub(r'\\ln',' ln ',t);t=re.sub(r'\\(sin|cos)',r'\1 ',t);t=re.sub(r'\be\*\*','E**',t)
    t=re.sub(r'(sin2|cos2|sin|cos|ln) *([\d.]+(?:\*D)?)',r'\1(\2)',t);t=t.replace('^','**').replace('{','(').replace('}',')')
    t=re.sub(r'(\d|\))\s*(?=(PI|sqrt|sin|cos|ln|E\*\*|\())',r'\1*',t);t=re.sub(r'(PI|\))(?=[\d(])',r'\1*',t);t=re.sub(r'(sqrt|sin2|cos2|sin|cos|ln)\*\(',r'\1(',t)
    return t
env=dict(sqrt=math.sqrt,sin=math.sin,cos=math.cos,sin2=lambda x:math.sin(x)**2,cos2=lambda x:math.cos(x)**2,ln=math.log,PI=math.pi,D=math.pi/180,E=math.e,__builtins__={})
n=bad=skip=0
def test(f,v,w):
    global n,bad,skip
    try:x=eval(conv(f),env)
    except Exception:skip+=1;return
    if not isinstance(x,(int,float)):skip+=1;return
    n+=1
    if abs(x-v)>.012*max(abs(v),1e-9)+1e-12:bad+=1;print('CHECK',w,'|',f,'->',x,'stated',v)
for p in sorted(glob.glob('data/new/*.txt')):
    for i,l in enumerate(open(p,encoding='utf8'),1):
        l=l.split('¦')[0] if l[0]=='-' else l
        for m in re.finditer(r'([^=$≈]+)=\\ans\{(-?[\d.]+)\}(\\times10\^\{?-?\d+\}?)?',l):
            v=float(m[2]);test(m[1],v if not m[3] else v*eval(conv(m[3][6:]),env),f'{p}:{i}')
        m=re.match(r'(?:Q\d|N) .*? => (-?[\d.]+) => (.*)',l)
        if m:
            for g in re.findall(r'\$([^$]+)\$',m[2].split('¦')[0])[:1]:
                q=g.split('=');q=[x for x in q if re.search(r'\d',x)]
                if q:test(q[0] if len(q)==1 else q[-2] if re.fullmatch(r'\s*-?[\d.]+\s*',q[-1]) else q[-1],float(m[1]),f'{p}:{i}')
print(n,'recomputed,',bad,'to look at,',skip,'not computable')
