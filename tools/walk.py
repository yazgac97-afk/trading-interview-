"""Walks over every reader-visible string of a lesson in a fixed order. src/ext0.js holds the same walk for the app: keep both alike."""
import re
UI={"Formula","Key idea","Common mistake","Learn it by heart","Where you meet it","Memory hook"}
SKIP={'t','k','l','id','n','al','v','i','a','lab','set','any','near','wi','lv'}
def walk(o):
    if isinstance(o,dict):
        t=o.get('t')
        if t in('math','tiles'):return
        for k in o:
            v=o[k]
            if k in SKIP and not(k=='i' and isinstance(v,list)):continue
            if isinstance(v,str):
                if not(k=='title' and v in UI):yield o,k,v
            elif t=='memo' and k=='rows':
                for r in v:yield r,1,r[1]
            else:yield from walk(v)
    elif isinstance(o,list):
        for i,v in enumerate(o):
            if isinstance(v,str):yield o,i,v
            else:yield from walk(v)
def needs(s):
    t=re.sub(r'⟦.*?⟧',' ',s,flags=re.S);t=re.sub(r'<[^>]+>|&\w+;',' ',t)
    return bool(re.search(r'[A-Za-z]{2,}',t))
PART=('title','sum','b','ex','quiz')
part=lambda l:{k:l[k] for k in PART if k in l}
