"""data/intu/*.txt -> {lesson: [[three English lines],[three Turkish lines]]}: why the formula looks like this, what happens at the edges, where the picture ends"""
import re,glob,os
def load(R):
    out={}
    for f in sorted(glob.glob(R+'data/intu/*.txt')):
        for q in open(f,encoding='utf8').read().split('\n@' if 0 else '@')[1:]:
            ls=[x.strip() for x in q.strip().split('\n') if x.strip()];i,t=ls[0],ls[1:];assert len(t)==6,(f,i,len(t));assert i not in out,i
            for a,b in zip(t[:3],t[3:]):
                m=lambda x:sorted(re.sub(r'\{,\}','.',y) for y in re.findall(r'\$(.+?)\$',x));assert x_even(a) and x_even(b),(i,a);assert set(m(a))==set(m(b)),(i,m(a),m(b))
            out[i]=[[re.sub(r'\$(.+?)\$',r'⟦\1⟧',x) for x in t[:3]],[re.sub(r'\$(.+?)\$',r'⟦\1⟧',x) for x in t[3:]]]
    return out
x_even=lambda x:x.count('$')%2==0
if __name__=='__main__':
    R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';d=load(R);print(len(d),'lessons');L=sorted((sum(len(x.split()) for x in v[k]),i) for i,v in d.items() for k in(0,1));print(L[:3],L[-3:])
