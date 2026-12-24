import re, json, sys, os, subprocess, hashlib
sys.path.insert(0, os.path.dirname(__file__)); import tex
from tex import *
H = '/home/claude'
BOOKS = [('fund2','fund','Fundamentals of Probability and Statistics','c'),('adv','adv','Advanced Topics in Probability and Statistics','c'),('gt2','game','Game Theory and Strategic Trading','c'),('pm','pred','Prediction Markets Trading','c'),('ac','asset','Asset Classes and Trading Products','c'),('bqf','quant','Basics of Quantitative Finance','c'),('omm','omm','Options Market Making','t'),('etf','etf','ETF Market Making','t'),('fut','fut','Futures and Basis','t'),('pmt','pmt','Prediction Markets Trainer','t')]
rep = []; books = []; figmap = {}
def rd(d, f):
    t = strip_comments(open(f'{H}/{d}/{f}').read())
    return re.sub(r'\\input\{([^}]+)\}', lambda m: rd(d, m.group(1)+'.tex'), t)
def num(s):
    s = s.replace('{,}','').replace('\\,','').replace('$','').replace('\\$','').replace('\\','')
    m = re.search(r'[-−]?\d[\d,]*\.?\d*', s); return float(m.group(0).replace(',','').replace('−','-')) if m else None
for d, bid, title, kind in BOOKS:
    main = open(f'{H}/{d}/main.tex').read(); src = ''.join(rd(d, f+'.tex')+'\n' for f in re.findall(r'\\input\{(s\d+)\}', main))
    back = rd(d, 'back.tex')
    ci = [m.start() for m in re.finditer(r'\\chapter\*\{', back)]+[len(back)]; chap = {}
    for a, b in zip(ci, ci[1:]): n, j = group(back, back.index('{', a)); chap[n] = back[j:b]
    sols = chap['Solutions']; quiz = chap.get('Course quiz answers') or chap.get('Quick check answers') or ''; drills = chap.get('Drill answers','')
    sol = {}
    ms = list(re.finditer(r'\\textbf\{(\d+(?:\.\d+){1,2})\}', sols))
    for a, m in enumerate(ms):
        end = ms[a+1].start() if a+1 < len(ms) else len(sols); x = sols[m.end():end]; x = re.split(r'\\(?:sub)?section\*', x)[0]
        x = re.sub(r'\\(normalsize|small)\s*$', '', x.strip()); x = re.sub(r'(\\\\|\\quad)\s*$', '', x.strip())
        if m.group(1) in sol: rep.append(f'{bid} duplicate solution {m.group(1)}')
        sol[m.group(1)] = x
    ans = {}
    for m in re.finditer(r'(?:^|\n)\s*\\textbf\{(\d+(?:\.\d+)?)\}\\quad\s*(.*?)(?=\n\s*\\textbf\{\d+(?:\.\d+)?\}\\quad|\\normalsize|\Z)', quiz, re.S):
        x = re.sub(r'\\\\\s*$', '', m.group(2).strip())
        if 'Q1' in x:
            for q in re.finditer(r'Q(\d)\s+(.*?)(?=\s+Q\d\s|\Z)', x, re.S): ans[(m.group(1), int(q.group(1)))] = q.group(2).strip()
        else: ans[(m.group(1), 1)] = x
    dans = {}
    for part in re.split(r'\\subsection\*\{', drills)[1:]:
        dn = re.match(r'(D\d)', part).group(1); ks = list(re.finditer(r'\\textbf\{(\d+)\.\}', part))
        for a, m in enumerate(ks): dans[(dn, int(m.group(1)))] = re.sub(r'(\\\\|\\quad|\\normalsize)\s*$', '', part[m.end():ks[a+1].start() if a+1 < len(ks) else len(part)].strip())
    B = {'id': bid, 'title': title, 'kind': kind, 'sections': []}
    front = rd(d, 'front.tex'); B['front'] = front
    chs = [m.start() for m in re.finditer(r'\\chapter(?!\*)', src)]+[len(src)]
    for a, b in zip(chs, chs[1:]):
        ct, j = group(src, opt(src, a+8)[1]); body = src[j:b]
        ls = [m.start() for m in re.finditer(r'\\lesson\{', body)]+[len(body)]
        S = {'title': inline(ct), 'intro': [x for x in blocks(body[:ls[0]])], 'lessons': []}
        for p, q in zip(ls, ls[1:]):
            n, j = group(body, body.index('{', p)); lt, j = group(body, j); lb = body[j:q]
            L = {'id': f'{bid}-{n}', 'n': n, 'title': inline(lt)}
            # exercises and quiz are taken out first
            ex, qz, dr = [], [], []
            m = re.search(r'\\begin\{exbox\}', lb)
            if m:
                s, e = env_end(lb, 'exbox', m.end()); eb = lb[m.end():s]; lb = lb[:m.start()]+lb[e:]
                k = eb.index('\\begin{enumerate}'); s, e = env_end(eb, 'enumerate', k+17); o, a2 = opt(eb, k+17); pre = re.search(r'\\textbf\{([\d.]+)\\arabic', o).group(1)
                if eb[:k].strip() or eb[e:].strip(): rep.append(f'{bid} {n} text around exercises: {(eb[:k]+eb[e:]).strip()[:90]!r}')
                for z, (_, it) in enumerate(items(eb[a2:s]), 1):
                    key = pre+str(z); 
                    if key not in sol: rep.append(f'{bid} NO SOLUTION {key}')
                    ex.append({'n': key, 'q': blocks(it), 's': blocks(sol.pop(key, ''))})
            m = re.search(r'\\begin\{quizbox\}', lb)
            if m:
                s, e = env_end(lb, 'quizbox', m.end()); qb = lb[m.end():s]; lb = lb[:m.start()]+lb[e:]
                rest = ''
                if '\\begin{enumerate}' in qb:
                    k = qb.index('\\begin{enumerate}'); s, e = env_end(qb, 'enumerate', k+17); _, a2 = opt(qb, k+17); its = [x for _, x in items(qb[a2:s])]; rest = qb[:k]+qb[e:]
                else: its = [qb]
                extra = [x for x in blocks(rest)]
                for x in extra:
                    if x['t'] == 'bt': L['bt'] = x['x']
                    else: L.setdefault('note', []).append(re.sub(r'^<i>|</i>$', '', x['x']))
                for z, it in enumerate(its, 1):
                    bl = blocks(it); o = [x for x in bl if x['t'] == 'opts']; bt = [x for x in bl if x['t'] == 'bt']
                    if bt: L['bt'] = bt[0]['x']
                    qq = [x for x in bl if x['t'] not in ('opts','bt')]; A = ans.pop((n, z), None)
                    if A is None: rep.append(f'{bid} NO QUIZ ANSWER {n} Q{z}'); A = ''
                    if o:
                        mm = re.search(r'\\textbf\{([A-D])\}', A)
                        if not mm: rep.append(f'{bid} {n} Q{z} no letter: {A[:80]}'); continue
                        why = A[:mm.start()]+A[mm.end():]; why = re.sub(r'^\s*[:.]\s*', '', why).strip(); why = '' if why in ('.','') else why
                        qz.append({'q': qq, 'o': o[0]['o'], 'a': 'ABCD'.index(mm.group(1)), 'w': blocks(why)})
                    else:
                        mm = re.search(r'\\(?:textbf|mathbf)\{((?:[^{}]|\{[^{}]*\})*)\}', A); v = num(mm.group(1)) if mm else None
                        if v is None: rep.append(f'{bid} {n} Q{z} no number: {A[:80]} // {it[:60]!r}')
                        qz.append({'q': qq, 'v': v, 'w': blocks(A)})
            bl = blocks(lb); 
            for x in list(bl):
                if x['t'] == 'sum': L['sum'] = x['x']; bl.remove(x)
                elif x['t'] == 'bt': L['bt'] = x['x']; bl.remove(x)
                elif x['t'] == 'box' and x['k'] == 'drill':
                    bl.remove(x); ol = next(y for y in x['b'] if y['t'] == 'ol')
                    for z, it in enumerate(ol['i'], 1):
                        if (n, z) not in dans: rep.append(f'{bid} NO DRILL ANSWER {n} {z}')
                        dr.append({'n': f'{n}.{z}', 'q': it, 's': blocks(dans.pop((n, z), ''))})
                elif x['t'] == 'opts': rep.append(f'{bid} {n} stray opts')
            L['b'] = bl
            if ex: L['ex'] = ex
            if qz: L['quiz'] = qz
            if dr: L['drill'] = dr
            S['lessons'].append(L)
        B['sections'].append(S)
    if sol: rep.append(f'{bid} UNUSED SOLUTIONS {list(sol)[:20]}')
    if ans: rep.append(f'{bid} UNUSED QUIZ {list(ans)[:20]}')
    if dans: rep.append(f'{bid} UNUSED DRILL {list(dans)[:20]}')
    B['figpre'] = d; books.append(B)
json.dump({'books': books, 'figs': tex.figs}, open('/home/claude/tm-course/convert/raw.json','w'), ensure_ascii=False)
print('\n'.join(rep)); print('left', tex.left)
for B in books: Ls = [l for s in B['sections'] for l in s['lessons']]; print(B['id'], 'sections', len(B['sections']), 'lessons', len(Ls), 'ex', sum(len(l.get('ex',[])) for l in Ls), 'quiz', sum(len(l.get('quiz',[])) for l in Ls), 'drill', sum(len(l.get('drill',[])) for l in Ls), 'work', sum(1 for l in Ls for b in l['b'] if b['t']=='box' and b['k']=='work'))
