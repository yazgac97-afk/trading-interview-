"""Test profiles, kept apart from real user data: each is a localStorage map loaded into a fresh browser
context. Run: python3 scripts/test/profiles.py <outdir>"""
import json, random, sys, time, os
random.seed(7)
P = 'spreaddesk.v1.'
NOW = int(time.time() * 1000)
DAY = 86400000

def base(lang='tr', theme='ti'):
    return {P + 'settings': json.dumps({'lang': lang, 'theme': theme, 'sound': False, 'name': ''}), P + 'history': '{}'}

def attempts89():
    rows = []; ts = NOW - 5 * DAY
    ops = [('+', lambda a, b: a + b), ('−', lambda a, b: a - b), ('×', lambda a, b: a * b)]
    k = 0
    while len(rows) < 88:
        op, f = ops[k % 3]; a, b = random.randint(12, 99), random.randint(2, 12); ans = f(a, b)
        ok = (k % 7) != 3
        u = str(ans if ok else ans + random.choice([-10, -1, 1, 2, 10]))
        rows.append({'ts': ts + k * 40000, 'g': 'mm-int', 'm': 'reference', 's': 'seed1', 'k': 'int:' + ('-' if op == '−' else op), 'd': 'int', 'q': f'{a} {op} {b}', 'a': str(ans), 'u': u, 'ok': ok, 'ms': random.randint(2500, 7000), 'c': '2 min · open'})
        k += 1
    # the acceptance mistake, last
    rows.append({'ts': NOW - 2 * 3600_000, 'g': 'mm-int', 'm': 'reference', 's': 'seed1', 'k': 'int:÷', 'd': 'int', 'q': '126 ÷ 21', 'a': '6', 'u': '5', 'ok': False, 'ms': 5200, 'c': '2 min · open'})
    return rows

def hist(n):
    h = {}
    for i in range(n):
        g = random.choice(['mm-int', 'mm-frac', 'mmm', 'etf', 'cards', 'co-citadel'])
        h.setdefault(g, []).append({'ts': NOW - (n - i) * 3600_000, 'score': random.randint(5, 40), 'label': '2 min · open', 'detail': ''})
    return h

profiles = {}
profiles['bos'] = base()
p = base(); p[P + 'attempts'] = json.dumps(attempts89()); p[P + 'history'] = json.dumps({'mm-int': [{'ts': NOW - 2 * 3600_000, 'score': 25, 'label': '2 min · open', 'detail': ''}]})
p[P + 'fixture.similar'] = json.dumps([{'q': '156 ÷ 26', 'a': '6'}, {'q': '168 ÷ 24', 'a': '7'}, {'q': '144 ÷ 18', 'a': '8'}])
profiles['89cevap'] = p
p = dict(profiles['89cevap']); p[P + 'active'] = json.dumps({'s': 'half1', 'g': 'mm-frac', 'm': 'reference', 'ts': NOW - 600_000}); profiles['yarim'] = p
p = base(); big = []
for i in range(6000):
    a, b = random.randint(2, 99), random.randint(2, 12); ok = random.random() > 0.2
    big.append({'ts': NOW - (6000 - i) * 600_000, 'g': random.choice(['mm-int', 'mm-full', 'mt-akuna']), 'm': 'reference', 's': f's{i // 30}', 'k': 'int:×', 'q': f'{a} × {b}', 'a': str(a * b), 'u': str(a * b if ok else a * b + 1), 'ok': ok, 'ms': random.randint(1500, 9000)})
p[P + 'attempts'] = json.dumps(big); p[P + 'history'] = json.dumps(hist(900)); profiles['buyuk'] = p
p = base('en', 'ti-dark'); p[P + 'history'] = json.dumps(hist(30)); p[P + 'schema'] = '1'; profiles['eski-yedek'] = p
p = dict(profiles['89cevap']); profiles['cevrimdisi'] = p

out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/profiles'
os.makedirs(out, exist_ok=True)
for k, v in profiles.items():
    json.dump(v, open(f'{out}/{k}.json', 'w'), ensure_ascii=False)
print('profiles:', ', '.join(profiles))
