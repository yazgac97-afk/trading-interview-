"""raw.json (lessons read from our own LaTeX) -> src/data/*.json, ready for the app: cleaned wording, stepwise examples, answers to check, cards."""
import json, re, os, sys, html
sys.path.insert(0, os.path.dirname(__file__)); import tex
from tex import inline, blocks, group, opt, env_end, table, strip_comments, MO, MC, skip
ROOT = '/home/claude/tm-course'; R = json.load(open(f'{ROOT}/convert/raw.json')); log = []
# ───────── wording that only made sense in the printed workbooks ─────────
REP = [
 (r'Simulator, at the settings shown in the recording', 'Reading the simulator'), (r'Try it: at the settings shown in the recording', 'Reading the simulator'),
 (r'Is the gap worth trading\? At the settings shown in the recording', 'Is the gap worth trading?'), (r', at the settings shown in the recording', ''), (r'\(At the settings shown in the recording, a', '(For example, a'), (r'at the settings shown in the recording', 'at the opening settings'),
 (r'\s*<i>\(The four answer options are fractions too small to read in the recording; work it out\.\)</i>', ''), (r'\s*<i>\(The options were not legible in the recording\.\)</i>', ''), (r'\s*<i>\(The answer options, fractions, were not legible in the recording\.\)</i>', ''),
 (r'<i>\(The recording scrolled past the top of this page.*?\)</i>', ''), (r'<i>This lesson did not appear in the recordings.*?no course quiz\.</i>', '<i>A short lesson on standard material; it has exercises but no quiz.</i>'),
 (r'<i>The same 2-cent spread at other mids \(computed for this workbook\):</i>', '<i>The same 2-cent spread at other mids:</i>'),
 (r'In the recording’s settings,? ', 'At the simulator’s opening settings, '), (r'With the recording’s settings,? ', 'At the simulator’s opening settings, '), (r'For the recording’s settings,? ', 'At the simulator’s opening settings, '),
 (r'In the recording’s NAV settings, ', 'At the opening settings of the NAV simulator, '), (r'Same tree as the recording \(', 'Same tree as the simulator ('), (r'Using the recording’s gamma', 'Using the simulator’s gamma'), (r'Use the recording’s settings', 'Use the settings of the worked example'),
 (r'\(In the recording: 0\.55\.\)', '(In the example: 0.55.)'), (r'\s*\(Grey: eight sample paths drawn for this workbook with the same settings\.\)', ' (Grey: eight sample paths with the same settings.)'), (r'The recording also clicks through the other tabs of the chart\.', 'The chart has more tabs.'),
 (r'One label in the recording reads.*?the value is 40\.', ''), (r'; the recording does not show their fill prices', ''), (r'With the recording’s quote', 'With the quote of the simulator'), (r'The recording flipped every card, so all twelve backs are transcribed\.\s*', ''), (r'The fronts come from your recording of 15 December 2026; the backs from your earlier recording of 13 December, where every card was turned over\.\s*', ''),
 (r'Choices are listed in the order shown on screen\.', ''), (r'The recording runs this drill twice; both runs are given.*?(?=$|<)', ''), (r'\s*\((?:answered )?correct(?:ly)? on screen[^)]*\)', ''), (r'\s*The recording moves on before an answer is marked; the trainer’s answer appears at questions 9 and 18\.', ''), (r' The recording shows the answer 1 typed in but moves on before it is checked; by the drill’s own rule, ', ' By the rule, '), (r'The recording moves on before an answer is marked; with', 'With'),
 (r'As the course describes it: ', ''), (r'Per the course: in the US', 'In the US'), (r'<i>Trainers in the course:</i>.*$', ''), (r'<i>Coding practice in the course:</i>', '<i>Coding practice:</i>'), (r'The course’s simulator makes the point', 'The simulator makes the point'), (r'\(the course’s slider demo\)', ''), (r'<i>Contract details as the course gives them\.</i>', '<i>Contract details change; check the exchange before you rely on them.</i>'), (r'The course summary flags this as', 'The usual warning is'),
 (r'The course note: ', 'Another example: '), (r'\(answers? at the back\)', ''), (r'this workbook', 'this course'),
 (r'\s*\(numeric\)', ''), (r'\\begin\{psmallmatrix\}(.*?)\\end\{psmallmatrix\}', r'\\left(\\begin{smallmatrix}\1\\end{smallmatrix}\\right)'), (r'X has density fX \(x\) = 3x2 on \[0, 1\]\. Using LOTUS, compute E\[X 3 \]\.', '⟦X⟧ has density ⟦f_X(x)=3x^2⟧ on ⟦[0,1]⟧. Using LOTUS, compute ⟦\\\\E[X^3]⟧.'),
 (r'\s*\(as question 9\)', ''), (r'\s*\(same explanation as question 1\)', ': one leg pays $1 whatever happens, but only if both contracts answer the same question'), (r': as question 4\.', ': the No leg on B costs ⟦100-53=47⟧, so the set costs ⟦47+47=94⟧ against a certain $1.'), (r', for the same reason as question 3', ': a long sub-ETF is long the market'),
]
REP = [(re.compile(a, re.S), b) for a, b in REP]
def clean(o):
    if isinstance(o, str):
        for a, b in REP: o = a.sub(b, o)
        return re.sub(r'(<br>\s*)+$', '', o).strip()
    if isinstance(o, list): return [clean(x) for x in o]
    if isinstance(o, dict): return {k: clean(v) for k, v in o.items()}
    return o
def prune(bl): return [b for b in bl if not (b['t'] == 'p' and not re.sub(r'<[^>]+>|\s', '', b['x']))]
# ───────── numbers ─────────
NUM = r'\d(?:[\d,]|\{,\}|\\,(?=\d))*(?:\.\d+)?'
def val(s): return float(re.sub(r'[{},\\]', '', s))
UNIT = r'(?:\\%|\\,?\s*\\text\{[^{}]*\}|\\ \\text\{[^{}]*\}|\\,?\\mathrm\{[^{}]*\}|¢|\\text\{\s*\w*\})*'
TAIL = re.compile(r'(=|\\approx|\\Rightarrow|\\to)(\s*[-−]?\s*(?:\\\$)?\s*(?:\\mathbf\{|\{)?)(' + NUM + r')(\}?' + UNIT + r'\s*[.,;]?\s*)$')
def ansmath(t):
    m = TAIL.search(t)
    if not m: return None
    lhs = re.sub(r'\\(?:text|mathrm|mathbf)\{[^{}]*\}|_\{[^{}]*\}|_\d', '', t[:m.start(1)])   # a given ("T = 0.5") is not a question: there must be something to compute
    if not re.search(r'\d', re.sub(r'\^\{?\d\}?', '', lhs)) or not re.search(r'\\times|frac|/|\+|-|\^|\\sqrt|\\ln|\\binom|\(|\\cdot|\\div|\\max|\\min', lhs): return None
    neg = '-' in m.group(2) or '−' in m.group(2)
    return (t[:m.start(3)] + '\\ans{' + m.group(3) + '}' + t[m.end(3):], (-1 if neg else 1) * val(m.group(3)), m.group(3))
GOON = r'(?![\d.,]*\d)(?!\s*(?:\^|\\times|/|\+|-|\(|\\cdot|\\sqrt|\\[td]?frac|\\binom|e\^|\\div|\\bigl|\\left|\[|\\ln|\\Phi|\\sigma|[a-zA-Z]))'
RESULT = re.compile(r'(?:=|\\approx|≈|\\Rightarrow)\s*([-−+]?)\s*(?:\\\$|\$|£|€)?\s*(?:\\mathbf\{)?(' + NUM + r')' + GOON)
BOUND = re.compile(r'(?:\\ge|\\le|>|<)\s*([-−+]?)\s*(' + NUM + r')' + GOON)
FRAC = re.compile(r'(?:=|\\approx)\s*([-−]?)\s*\\[td]?frac(?:\{(\d+)\}\{(\d+)\}|(\d)(\d))')
def flat(bl):
    out = []
    def w(o):
        if isinstance(o, str): out.append(o)
        elif isinstance(o, list): [w(x) for x in o]
        elif isinstance(o, dict): [w(v) for k, v in o.items() if k in ('x', 'b', 'i', 'rows', 'head', 'title')]
    w(bl); return ' '.join(out)
def results(sol, q):
    s = flat(sol); g = {val(x) for x in re.findall(NUM, flat(q))}; out = []
    def add(v):
        if v not in out: out.append(v)
    for m in RESULT.finditer(s):
        v = val(m.group(2)); 
        if v in g and v in (0, 1, 2, 100): continue
        add(-v if m.group(1) in ('-', '−') else v)
    for m in FRAC.finditer(s): a, b = (m.group(2), m.group(3)) if m.group(2) else (m.group(4), m.group(5)); add(round((-1 if m.group(1) else 1) * int(a) / int(b), 6))
    for m in re.finditer(r'(?:=|\\approx)\s*([-−]?)(\d+)/([1-9]\d*)(?=⟧|[\s,;.]|$)', s): add(round((-1 if m.group(1) else 1) * int(m.group(2)) / int(m.group(3)), 6))
    m = re.match(r'\s*(?:<b>)?\s*(?:⟦)?([-−]?)(?:\\?\$)?(' + NUM + r')' + GOON, s)
    if m: add(-val(m.group(2)) if m.group(1) else val(m.group(2)))
    for m in re.finditer(r'<b>([-−]?)\$?(' + NUM + r')', s): add(-val(m.group(2)) if m.group(1) else val(m.group(2)))
    m = re.match(r'\s*⟦\\?[td]?frac(?:\{(\d+)\}\{(\d+)\}|(\d)(\d))⟧', s)
    if m: a, b = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4)); add(int(a) / int(b))
    if not out:
        for m in BOUND.finditer(s): add(val(m.group(2)))
        for m in re.finditer(r'(?<![\w.\-–])([-−]?)\$?(' + NUM + r')(?![\w–])', re.sub(r'⟦.*?⟧', ' ', s)):
            v = val(m.group(2))
            if v not in g and v >= 10: add(-v if m.group(1) else v)
    return out
# ───────── worked examples, step by step ─────────
def sentences(x):
    keep = []; y = re.sub(r'⟦.*?⟧', lambda m: (keep.append(m.group(0)), f'\x01{len(keep)-1}\x02')[1], x, flags=re.S)
    parts = [p for z in re.split(r'\s*<br>\s*', y) for p in re.split(r'(?<=[.?!])\s+(?=[A-Z“(<\x01])', z)]
    out = []
    for p in parts:
        if out and (len(re.findall(r'<[bi]>', out[-1])) != len(re.findall(r'</[bi]>', out[-1])) or re.search(r'(?:\bvs|\be\.g|\bi\.e|\bapprox|\bNo|\bDr)\.$', out[-1])): out[-1] += ' ' + p
        else: out.append(p)
    back = lambda s: re.sub(r'\x01(\d+)\x02', lambda m: keep[int(m.group(1))], s)
    return [back(p).strip() for p in out if p.strip()]
def steps(box):
    st = []
    for b in box['b']:
        if b['t'] == 'p':
            cur = ''; ss = sentences(b['x'])
            if st and st[-1][-1]['t'] == 'math' and re.match(r'[a-z]', re.sub(r'<[^>]+>', '', ss[0])): st[-1].append({'t': 'p', 'x': ss.pop(0)})
            for s in ss:
                cur = (cur + ' ' + s).strip(); 
                if len(re.sub(r'<[^>]+>', '', cur)) > 45: st.append([{'t': 'p', 'x': cur}]); cur = ''
            if cur:
                if st and st[-1][0]['t'] == 'p' and len(cur) < 45: st[-1][0]['x'] += ' ' + cur
                else: st.append([{'t': 'p', 'x': cur}])
        elif b['t'] in ('math', 'table', 'fig') and st and st[-1][-1]['t'] == 'p' and not re.search(r'[.?!]$', re.sub(r'<[^>]+>', '', st[-1][-1]['x']).strip()): st[-1].append(b)
        else: st.append([b])
    # blanks: the result of a step, unless that number was already visible
    seen = box['title'] + ' '; blanks = []
    for i, s in enumerate(st):
        t = flat(s)
        for j, b in reversed(list(enumerate(s))):
            hit = None
            if b['t'] == 'math': 
                a = ansmath(b['x']); 
                if a: hit = (j, a[0], a[1], a[2])
            elif b['t'] == 'p':
                ms = list(re.finditer(r'⟦(.*?)⟧', b['x'], re.S))
                for m in reversed(ms):
                    a = ansmath(m.group(1))
                    if a and len(re.sub(r'<[^>]+>|⟦.*?⟧', '', b['x'][m.end():])) < 60: hit = (j, b['x'][:m.start()] + MO + a[0] + MC + b['x'][m.end():], a[1], a[2]); break
            if hit:
                raw = hit[3]; before = seen + ' ' + flat(s[:j]) + ' ' + hit[1].replace('\\ans{' + raw + '}', ' '); rest = flat(s[j+1:])
                if not re.search(r'(?<![\d.])' + re.escape(raw) + r'(?![\d])', before + rest) and abs(hit[2]) > 0: blanks.append((i, *hit)); 
                break
        seen += t + ' '
    pick = blanks if len(blanks) <= 2 else [blanks[0], blanks[-1]] if len(blanks) < 5 else [blanks[0], blanks[len(blanks)//2], blanks[-1]]
    ans = {}
    for i, j, x, v, raw in pick: st[i][j] = {**st[i][j], 'x': x}; ans[i] = v
    return st, ans
# ───────── drills ─────────
strip = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', s)).strip()
def drillq(x, L):
    q = x['q'][0]['x']; s = x['s'][0]['x'] if x['s'] else ''; o = None
    s = re.sub(r'^Resolving differently(?: under different rules)?', 'The two venues resolving the question differently under different rules', s)
    m = re.search(r'\s*(?:<br>)?\s*\(a\)\s', q)
    if m:
        o = [p.strip() for p in re.split(r'\s*\([a-f]\)\s+', ' ' + q[m.start():].replace('<br>', ' ')) if p.strip()]; q = q[:m.start()].strip()
        lead = lambda a, b: next((i for i, (u, v) in enumerate(zip(a.lower(), b.lower())) if u != v), min(len(a), len(b)))
        sc = [lead(strip(p).lstrip('Tthe '), strip(s).lstrip('Tthe ')) for p in o]; a = max(range(len(o)), key=lambda i: sc[i])
        if sc[a] < 5 or sorted(sc)[-2] >= sc[a]: log.append(f"{L} {x['n']} choice unclear: {o} // {s[:80]}")
        why = strip(s) != strip(o[a]).rstrip('.') and strip(s).rstrip('.') != strip(o[a])
        return {'n': x['n'], 'q': q, 'o': o, 'a': a, 'w': s if why else ''}
    m = re.match(r'\s*⟦?([-−]?)\\?\$?(' + NUM + r')', s)
    if not m: log.append(f"{L} {x['n']} no number: {s[:80]}"); return None
    v = val(m.group(2)); return {'n': x['n'], 'q': q, 'v': -v if m.group(1) else v, 'w': s if len(strip(s)) > 7 else ''}
# ───────── front matter: plan, values to know, notation ─────────
def tab(src, k):
    b = src.index('\\begin{tabular}', k); n, j = group(src, b + 6); s, e = env_end(src, 'tabular', j); body = src[j:s]; _, a = opt(body, 0); sp, a = group(body, skip(body, a))
    math1 = '>{$}' in sp.replace(' ', '')[:12]
    t = table(body[a:], re.sub(r'>\{\$\}|<\{\$\}', '', sp))
    if math1: t['rows'] = [[MO + html_un(r[0]) + MC, *r[1:]] for r in t['rows']]; t['head'] = [['Symbol', 'Meaning']]
    return t
html_un = lambda s: html.unescape(s).replace('\u2009', '\\,')
def rawfirst(src, k):  # notation table: the first column is pure math, so it is read before inline() touches it
    b = src.index('\\begin{tabular}', k); _, j = group(src, b + 6); s, e = env_end(src, 'tabular', j); body = src[j:s]; _, a = opt(body, 0); _, a = group(body, skip(body, a)); body = body[a:]
    rows = [r for r in tex.split_top(body.split('\\midrule', 1)[1], '\\\\') if r.strip() and '&' in r]
    return {'t': 'table', 'al': 'll', 'head': [['Symbol', 'Meaning']], 'rows': [[MO + tex.cleanmath(re.sub(r'\\(bottomrule|toprule)', '', r.split('&', 1)[0])) + MC, inline(r.split('&', 1)[1])] for r in rows]}
DESC = {
 'fund': ['Probability and statistics from the first counting rule to regression.', 'You learn to set a problem up, compute it quickly and ask the one question behind every number: could chance alone have done this? Sections 1 to 6 build the probability, 7 to 10 use it on real data.'],
 'adv': ['The models behind research and risk desks.', 'Covariance matrices, hidden states, simulation, likelihood, Bayesian models, time series, information theory, and a toolkit for puzzle rounds. Take it after the fundamentals.'],
 'game': ['Reasoning about people who react to you.', 'Payoff tables, equilibrium, bluffing, adverse selection, the winner’s curse and bet sizing, then a five-question routine for any game in an interview.'],
 'pred': ['Contracts whose price is a probability.', 'Read and quote binary markets, update on news, check fees and rules, find locks, and size positions.'],
 'asset': ['Every product a graduate role is likely to touch.', 'Equities, commodities, FX, futures, bonds, ETFs and options, with the formulas and nineteen simulators you can move.'],
 'quant': ['The pricing logic underneath it all.', 'Expectation, returns, replication, parity, portfolios, stochastic models, and the linear algebra and calculus they rest on.'],
 'omm': ['From a payoff to a two-sided quote.', 'Ten short lessons, each with its simulator, and three drills on pricing, parity and the Greeks. Interest rate zero throughout; one contract is 100 shares.'],
 'etf': ['Fair value, hedging and arbitrage with ETFs.', 'Ten short lessons built around one total ETF and its sub-ETFs, and three drills on price, hedges and arbitrage.'],
 'fut': ['Carry, basis and the trades around them.', 'Ten short lessons from fair value to quoting a future, and three drills on basis, carry and cash-and-carry.'],
 'pmt': ['Trade probabilities, fast.', 'Ten short lessons from price as probability to calibration, and three drills on edges, locks and quotes.'],
}
FUTCARDS = [('Future', 'An agreement to buy or sell something at a fixed price on a fixed later date, traded on an exchange and settled every day.'), ('Spot', 'The price for buying the asset now, with delivery now.'), ('Cost of carry', 'What it costs to hold the asset until delivery: financing minus the income it pays, ⟦r-q⟧.'), ('Fair value', 'Spot plus the cost of carrying it to delivery: ⟦F=S\\bigl(1+(r-q)T\\bigr)⟧.'), ('Basis', 'The future minus spot, ⟦F-S⟧. It is the carry that is still to run.'), ('Convergence', 'The basis shrinks to zero at delivery, because the future becomes the spot.'), ('Contango', 'Later futures are dearer than earlier ones. Carry is positive, and rolling a long position costs money.'), ('Backwardation', 'Later futures are cheaper. Carry is negative, and rolling a long position pays.'), ('Cash-and-carry', 'The future is rich: sell it, buy the basket, carry it to delivery and lock the difference.'), ('Reverse cash-and-carry', 'The future is cheap: buy it, short the basket, invest the proceeds and lock the difference.'), ('Calendar spread', 'Long one expiry and short another. Its price is the carry between the two dates, almost independent of spot.'), ('Rolling', 'Closing the expiring future and opening the next one, to keep the exposure.'), ('Beta', 'How far your portfolio moves for a 1% move of the index. It scales the hedge: ⟦n=\\beta V/(F\\times\\text{multiplier})⟧.'), ('Contract multiplier', 'Money per index point for one contract. Multiplier × price is the notional.'), ('Convenience yield', 'The benefit of having the physical good at hand when it is scarce. Like a dividend, it pulls the future down.'), ('Edge', 'The distance between your quote and fair value: what you earn per unit if you are filled and hedged at fair.'), ('ETF (cash basket)', 'A fund that holds the index. For an index future it is the simplest basket to hedge with.')]
SIMN = json.load(open(f'{ROOT}/convert/data/sims.json'))
books = []; stat = {'work': 0, 'blank': 0, 'numex': 0, 'ex': 0}
for B in R['books']:
    B = clean({k: v for k, v in B.items() if k != 'front'}) | {'front': B['front']}; src = B['front']
    out = {'id': B['id'], 'title': B['title'], 'kind': B['kind'], 'desc': DESC[B['id']], 'sections': []}
    k = src.find('\\section*{Values to know cold}')
    if k > 0: t = tab(src, k); rows = t['rows'] + (t['head'] or []); out['vals'] = [[r[i], r[i+1]] for r in rows for i in (0, 2) if len(r) > i + 1 and r[i].strip()]
    k = src.find('\\section*{Notation')
    if k > 0: out['nota'] = rawfirst(src, k)
    k = src.find('Suggested plan')
    if k > 0: out['plan'] = tab(src, k)
    for S in B['sections']:
        s2 = {'title': re.sub(r'\s*<br>\s*', ' ', S['title']), 'sum': '', 'lessons': []}
        s2['sum'] = strip(' '.join(b['x'] for b in S['intro'][:1] if b['t'] == 'p')) if S['intro'] else ''
        if len(S['intro']) > 1 and B['kind'] == 'c': s2['intro'] = prune(S['intro'][1:])
        if 'drills' in s2['title'].lower(): s2['title'] = 'Drills'; s2['sum'] = 'Ten questions at a time, or endless fresh numbers.'
        for L in S['lessons']:
            l = {'id': L['id'], 'n': L['n'], 'title': L['title'], 'sum': L.get('sum', ''), 'b': []}
            for b in prune(L['b']):
                if b['t'] == 'box' and b['k'] == 'work':
                    sim = [x for x in b['b'] if x['t'] == 'sim']; body = [x for x in b['b'] if x['t'] != 'sim']
                    for x in sim: l['b'].append(x)
                    if sim or 'Reading the simulator' in b['title']: l['b'].append({'t': 'box', 'k': 'read', 'title': 'Reading the simulator' if 'simulator' not in b['title'].lower() and sim else b['title'], 'b': body, **({'sub': b['title']} if sim else {})}); continue
                    st, an = steps({**b, 'b': body}); stat['work'] += 1; stat['blank'] += len(an)
                    l['b'].append({'t': 'work', 'title': b['title'], 's': st, 'a': an}); continue
                l['b'].append(b)
            if L['id'] == 'fut-10':
                i = next(i for i, b in enumerate(l['b']) if b['t'] == 'h' and 'lossary' in b['x']); assert l['b'][i+2]['t'] == 'table'
                l['b'][i:i+3] = [{'t': 'h', 'x': 'Drill the terms'}, {'t': 'cards', 'c': FUTCARDS}]
            for i, b in enumerate(l['b']):
                if b['t'] == 'table' and b['head'] and 'card back' in str(b['head']):
                    l['b'][i] = {'t': 'cards', 'c': [[r[1], r[2]] for r in b['rows']]}; j = i - 1
                    while l['b'][j]['t'] != 'h': j -= 1
                    l['b'][j] = {'t': 'h', 'x': 'Drill the terms'}
            if L.get('ex'):
                l['ex'] = []
                for x in L['ex']: a = results(x['s'], x['q']); stat['ex'] += 1; stat['numex'] += bool(a); l['ex'].append({'n': x['n'], 'q': x['q'], 's': x['s'], **({'a': a} if a else {})})
            if L.get('quiz'):
                l['quiz'] = L['quiz']
                for q in l['quiz']:
                    m = re.search(r'\\mathbf\{(\d+)/(\d+)\}', flat(q['w']))
                    if 'v' in q and m: q['v'] = int(m.group(1)) / int(m.group(2))
            if L.get('drill'): l['drill'] = [d for d in (drillq(x, L['id']) for x in L['drill']) if d]
            if L.get('bt'): l['bt'] = L['bt']
            nt = [re.sub(r'^Coding problems? shown(?: with this lesson)?: ', 'Coding practice that fits this lesson: ', y) for x in L.get('note', []) for y in re.split(r'(?<=\.) (?=Coding problem)', x) if not re.search(r'legible|reconstructed', y)]
            if nt: l['note'] = nt
            if re.search(r'legible|reconstructed', ' '.join(L.get('note', []))): l['rec'] = 1
            s2['lessons'].append(l)
        out['sections'].append(s2)
    books.append(out)
T = lambda *rows: {'t': 'table', 'al': 'lll', 'head': [['Day', 'Sections', 'Goal']], 'rows': [list(r) for r in rows]}
next(b for b in books if b['id'] == 'adv')['plan'] = T(('1', '1 Multivariate statistics', 'Joint tables, ⟦w^{\\top}\\Sigma w⟧, conditional normals'), ('2', '2.1–2.3 Hidden states, arrivals, processes', 'One filter step by hand; thinning and superposition'), ('3', '2.4–2.6 Martingales, ruin, stopping', 'Any gambler’s ruin and roll-or-take question'), ('4', '3 Simulation, 4 Inference', 'Standard errors, importance weights, MLE, Fisher information'), ('5', '5 Bayesian, 6 Time series', 'Pooling, conjugate updates, AR half-life, the Kalman gain'), ('6', '7 Information, 8 Trading and risk', 'Entropy and KL in bits; VaR against ES; one-step replication'), ('7', '9 Problem toolkit', 'Conditioning, indicators, bounds, quick approximations'), ('8', 'Review', 'Every exercise and quiz again, out loud'))
# sources of the game theory course
gb = strip_comments(open('/home/claude/gt2/back.tex').read()); k = gb.index('\\chapter*{Sources}'); it = blocks(gb[gb.index('\\begin{itemize}', k):])
next(b for b in books if b['id'] == 'game')['src'] = [x[0]['x'] for x in it[0]['i']]
# stacked versions of the widest formulas, for phones
NARROW = [('\\textbf{Addition: }', r'\begin{aligned}&\textbf{Addition}\\&P(A\cup B)=P(A)+P(B)-P(A\cap B)\\[5pt]&\textbf{Complement}\\&P(\text{not }A)=1-P(A)\\[5pt]&\textbf{Multiplication}\\&P(A\cap B)=P(A)\,P(B\mid A)\\[5pt]&\textbf{Only if independent}\\&P(A\cap B)=P(A)\,P(B)\end{aligned}'),
 ('\\textbf{Markov}', r'\begin{aligned}&\textbf{Markov}\ (X\ge0,\ a>0)\\&P(X\ge a)\le\frac{\E[X]}{a}\\[5pt]&\textbf{Chebyshev}\ (\text{finite variance})\\&P\big(|X-\mu|\ge k\sigma\big)\le\frac1{k^2}\\[5pt]&\textbf{Jensen}\ (f\text{ convex})\\&\E[f(X)]\ge f(\E[X])\\&(\text{reversed for concave } f)\end{aligned}'),
 ('\\textbf{Maximum: }', r'\begin{aligned}&\textbf{Maximum}\ (\text{every draw}\le x)\\&P(\max\le x)=x^n,\quad \E[\max]=\frac n{n+1}\\[5pt]&\textbf{Minimum}\\&P(\min>x)=(1-x)^n,\quad \E[\min]=\frac1{n+1}\\[5pt]&\textbf{$k$-th smallest}\\&\E[X_{(k)}]=\frac k{n+1}\end{aligned}'),
 ('half your value with 2 bidders', r'\begin{aligned}&\beta(v)=\frac{n-1}{n}\,v\\&\text{2 bidders: half of your value}\\&\text{5 bidders: } 80\%,\ \text{ 10 bidders: } 90\%\end{aligned}'),
 ('\\text{Synthetic long stock}', r'\begin{aligned}\text{Synthetic long stock}&=C-P+Ke^{-rT}\\\text{Synthetic call}&=P+S-Ke^{-rT}\\\text{Synthetic put}&=C-S+Ke^{-rT}\\\text{Synthetic forward}&=C-P\end{aligned}')]
nn = 0
def narrow(o):
    global nn
    if isinstance(o, list): [narrow(x) for x in o]
    elif isinstance(o, dict):
        if o.get('t') == 'math':
            for a, b in NARROW:
                if a in o['x']: o['m'] = b; nn += 1
        [narrow(v) for v in o.values()]
narrow(books); assert nn >= 5, nn
# figures
figs = []
for i in range(1, len(R['figs']) + 1):
    s = open(f'{ROOT}/convert/figs/{i}.svg').read(); s = re.sub(r'<\?xml[^>]*\?>\s*', '', s)
    s = re.sub(r'(id="|href="#|url\(#)', lambda m: m.group(1) + f'f{i}-', s)
    def col(m):
        v = float(m.group(2)); a = m.group(1)
        return f'{a}="currentColor"' if v < 5 else f'{a}="var(--card)"' if v > 99 else f'{a}="currentColor" {a}-opacity="{(100-v)/100:.2f}"'
    s = re.sub(r'(fill|stroke)="rgb\(([\d.]+)%,[^)]*\)"', col, s); s = re.sub(r'\s(?:fill|stroke)-opacity="1"', '', s)
    s = re.sub(r'(<svg[^>]*?) width="[^"]*" height="[^"]*"', r'\1 class="tikz"', s, count=1); s = re.sub(r'(\d+\.\d{3})\d+', r'\1', s); s = re.sub(r'>\s+<', '><', s).strip(); figs.append(s)
os.makedirs(f'{ROOT}/src/data', exist_ok=True)
json.dump({'books': books, 'figs': figs, 'sims': SIMN}, open(f'{ROOT}/src/data/course.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('\n'.join(log)); print(stat, os.path.getsize(f'{ROOT}/src/data/course.json') // 1024, 'KB')
bad = []
def left(o, p):
    if isinstance(o, str):
        if re.search(r'(?i)recording(?! error)|transcri|on screen|at the back(?! )|this workbook|legible', o): bad.append((p, o[:160]))
    elif isinstance(o, list): [left(x, p) for x in o]
    elif isinstance(o, dict): [left(v, str(o.get('id', p))) for v in o.values()]
left(books, ''); print('leftover wording:', bad)
