"""python3 tools/tr.py show math-1.1 math-1.2 ... : the English lines that need Turkish, formulas numbered §1{...}. In data/tr/*.txt write §1 for formula 1 of the same line."""
import json,sys,re,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from walk import *
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';d=json.load(open(R+'data/course.json',encoding='utf8'));L={l['id']:l for b in d['books'] for s in b['sections'] for l in s['lessons']}
def show(i):
    print('# '+i)
    for _,_,x in walk(part(L[i])):
        if needs(x):
            n=[0]
            def f(m):n[0]+=1;return f'§{n[0]}{{{m[1]}}}'
            print(re.sub(r'⟦(.*?)⟧',f,x,flags=re.S))
if __name__=='__main__':
    for a in sys.argv[2:]:
        for i in L:
            if i==a or(a.endswith('*') and i.startswith(a[:-1])):show(i)
