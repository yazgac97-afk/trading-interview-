import json,re,sys
R=json.load(open('convert/raw.json'))
def tx(b,lim=400):
    if b['t'] in('p','h'): s=re.sub(r'<[^>]+>','',b['x']).replace('\u27e6','$').replace('\u27e7','$')
    elif b['t']=='math': s='$$'+re.sub(r'\s+',' ',b['x'])+'$$'
    elif b['t'] in('ul','ol'): s=' * '.join(' '.join(tx(y) for y in i) for i in b['i'])
    elif b['t']=='table': s='[T]'+' / '.join(' | '.join(c if isinstance(c,str) else c[0] for c in r) for r in b['head']+b['rows']).replace('\u27e6','').replace('\u27e7','')
    elif b['t']=='box': s=' '.join(tx(y) for y in b['b'])
    elif b['t']=='fig': s='[FIG]'
    elif b['t']=='sim': s='[SIM]'
    else: s=''
    return s[:lim]
for B in R['books']:
    if B['id'] not in sys.argv[1].split(','): continue
    for S in B['sections']:
        print('##',B['id'],S['title'])
        for L in S['lessons']:
            if any(b['t']=='sim' for b in L['b']) : continue
            print(f"- {L['n']} {L['title']}")
            for b in L['b']:
                if b['t']=='box' and b['k']=='formula': print('   F:',b['title'],'::',tx(b,300))
                if b['t']=='box' and b['k']=='work': print('   W:',b['title'],'::',tx(b,420))
