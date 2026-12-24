"""Our own workbook LaTeX -> lesson blocks. Math stays TeX (drawn by KaTeX in the app); text becomes small, safe HTML."""
import re, html
MO, MC = '\u27e6', '\u27e7'          # inline math markers inside HTML strings
def strip_comments(t): return re.sub(r'(?<!\\)%[^\n]*\n?', lambda m: '\n' if m.group(0).endswith('\n') and False else '', t) if False else '\n'.join(re.sub(r'(?<!\\)%.*$', '', l) if not re.match(r'\s*%', l) else '\x00' for l in t.split('\n')).replace('\x00\n', '').replace('\x00', '')

def group(t, i):
    """t[i] == '{' -> (inside, index after the closing brace)"""
    assert t[i] == '{', t[i:i+40]
    d, j = 0, i
    while j < len(t):
        c = t[j]
        if c == '\\': j += 2; continue
        if c == '{': d += 1
        elif c == '}':
            d -= 1
            if d == 0: return t[i+1:j], j+1
        j += 1
    raise ValueError('unclosed ' + t[i:i+80])
def opt(t, i):
    if i < len(t) and t[i] == '[':
        d, j = 0, i
        while j < len(t):
            c = t[j]
            if c == '\\': j += 2; continue
            if c == '{':
                _, j = group(t, j); continue
            if c == '[': d += 1
            elif c == ']':
                d -= 1
                if d == 0: return t[i+1:j], j+1
            j += 1
    return None, i
def skip(t, i):
    while i < len(t) and t[i] in ' \t\n': i += 1
    return i
def env_end(t, name, i):
    """i = just after \\begin{name} -> (start of \\end, after \\end)"""
    d = 1; rx = re.compile(r'\\(begin|end)\{' + re.escape(name) + r'\}')
    while True:
        m = rx.search(t, i)
        if not m: raise ValueError('no end for ' + name)
        d += 1 if m.group(1) == 'begin' else -1; i = m.end()
        if d == 0: return m.start(), m.end()

ACC = {"'": {'e':'é','a':'á','o':'ó','i':'í','u':'ú','n':'ń','c':'ć'}, '"': {'o':'ö','u':'ü','a':'ä','i':'ï'}, '`': {'e':'è','a':'à'}, '^': {'o':'ô','e':'ê'}, '~': {'n':'ñ'}, 'c': {'c':'ç','s':'ş'}, 'v': {'s':'š','c':'č'}}
SYM = {'%':'%','$':'$','&':'&amp;','#':'#','_':'_','{':'{','}':'}',' ':' ','\n':' ',',':'\u2009',';':'\u2005','-':'','/':'','!':''}
WORD = {'textperiodcentered':'·','textcent':'¢','texteuro':'€','ldots':'…','dots':'…','quad':'\u2003','qquad':'\u2003\u2003','hfill':'\u2003','textquotesingle':"'",'textasciitilde':'~','textbackslash':'\\','times':'×','textdegree':'°','S':'§'}
DROP = {'small','footnotesize','normalsize','large','Large','itshape','bfseries','sffamily','raggedright','arraybackslash','centering','noindent','par','smallskip','medskip','bigskip','vfill','hline','toprule','midrule','bottomrule','leavevmode','selectfont','newpage','clearpage','displaystyle','nopagebreak'}
left = {}
def cleanmath(m):
    m = m.replace('{,}', '{,}').strip()
    m = re.sub(r'\\cell\{([^{}]*)\}\{([^{}]*)\}', r'\1,\\;\2', m)
    m = re.sub(r'\\label\{[^}]*\}', '', m)
    return m
def inline(t):
    out, i, n = [], 0, len(t)
    def add(s): out.append(s)
    while i < n:
        c = t[i]
        if c == '$':
            j = i+1
            while t[j] != '$' : j += 2 if t[j] == '\\' else (group(t, j)[1]-j if t[j] == '{' else 1)
            add(MO + cleanmath(t[i+1:j]) + MC); i = j+1; continue
        if c == '\\':
            m = re.compile(r'\\([a-zA-Z]+)\*?').match(t, i)
            if t.startswith('\\\\', i):
                i += 2; _, i = opt(t, i); add('<br>'); continue
            if t.startswith('\\(', i):
                j = t.index('\\)', i); add(MO + cleanmath(t[i+2:j]) + MC); i = j+2; continue
            if not m:
                d = t[i+1] if i+1 < n else ''
                if d in ACC and i+2 < n and (t[i+2].isalpha() or t[i+2] == '{'):
                    k = t[i+3] if t[i+2] == '{' else t[i+2]
                    if t[i+2:i+4] == '{}': add(d); i += 4; continue
                    add(ACC[d].get(k, k)); i += 5 if t[i+2] == '{' else 3; continue
                if d in SYM: add(SYM[d]); i += 2; continue
                left[t[i:i+2]] = left.get(t[i:i+2], 0)+1; i += 2; continue
            w = m.group(1); i = m.end()
            if w in ('textbf','emph','textit','texttt','textsf','text','textrm','underline','mbox','textsc','MakeUppercase','textnormal','textsuperscript','textsubscript'):
                g, i = group(t, skip(t, i)); tag = {'textbf':'b','emph':'i','textit':'i','texttt':'code','underline':'u','textsuperscript':'sup','textsubscript':'sub'}.get(w); s = inline(g); add(f'<{tag}>{s}</{tag}>' if tag else s); continue
            if w == 'cell':
                a, i = group(t, i); b, i = group(t, i); add(MO + cleanmath(a) + ',\\;' + cleanmath(b) + MC); continue
            if w in ('href',): u, i = group(t, i); g, i = group(t, i); add(inline(g)); continue
            if w == 'url': g, i = group(t, i); add(html.escape(g)); continue
            if w in ('vspace','hspace','addcontentsline','label','markboth','setlength','fontsize','linespread','multicolumn'):
                k = {'addcontentsline':3,'markboth':2,'setlength':2,'fontsize':2,'multicolumn':3}.get(w, 1); g = ''
                for _ in range(k): g, i = group(t, skip(t, i))
                if w == 'multicolumn': add(inline(g))
                continue
            if w == 'rule': _, i = opt(t, i); _, i = group(t, i); _, i = group(t, i); continue
            if i < n and t[i] == ' ' : i += 1 if w in WORD or w in DROP else 0
            if t.startswith('{}', i): i += 2
            if w in WORD: add(WORD[w]); continue
            if w in DROP: add(' '); continue
            if w in ACC: g, i = group(t, skip(t, i)); add(ACC[w].get(g, g)); continue
            left['\\'+w] = left.get('\\'+w, 0)+1; continue
        if c == '{': g, i = group(t, i); add(inline(g)); continue
        if c == '}': i += 1; continue
        if c == '~': add('\u00a0'); i += 1; continue
        if t.startswith('---', i): add('—'); i += 3; continue
        if t.startswith('--', i): add('–'); i += 2; continue
        if t.startswith('``', i): add('“'); i += 2; continue
        if t.startswith("''", i): add('”'); i += 2; continue
        if c == '`': add('‘'); i += 1; continue
        if c == "'": add('’'); i += 1; continue
        if c in '&<>': add({'&':'','<':'&lt;','>':'&gt;'}[c]); i += 1; continue
        add(' ' if c in '\n\t' else c); i += 1
    s = ''.join(out); s = re.sub(r' {2,}', ' ', s).strip()
    s = re.sub(r'^(<br>\s*)+|(\s*<br>)+$', '', s).strip()
    return re.sub(r'(<br>\s*){2,}', '<br>', s)

def split_top(t, sep):
    """split at sep outside braces, math and environments"""
    parts, d, e, i, s, math = [], 0, 0, 0, 0, False
    while i < len(t):
        if t.startswith('\\begin{', i): e += 1; i += 7; continue
        if t.startswith('\\end{', i): e -= 1; i += 5; continue
        if d == 0 and e == 0 and not math and t.startswith(sep, i): parts.append(t[s:i]); i += len(sep); s = i; continue
        if t[i] == '\\': i += 2; continue
        if t[i] == '$': math = not math
        elif t[i] == '{': d += 1
        elif t[i] == '}': d -= 1
        i += 1
    parts.append(t[s:]); return parts
def table(body, spec):
    spec = re.sub(r'[@>!<]\{(?:[^{}]|\{[^{}]*\})*\}', '', spec); spec = re.sub(r'p\{[^}]*\}|m\{[^}]*\}', 'l', spec); al = [c for c in spec if c in 'lcr']
    if '\\midrule' in body: h, b = body.split('\\midrule', 1)
    else: h, b = '', body
    def rows(x):
        r = []
        for row in split_top(x, '\\\\'):
            row = re.sub(r'\\(toprule|bottomrule|midrule|hline)|\\cmidrule(\([^)]*\))?\{[^}]*\}', '', row); row = re.sub(r'^\s*\[[^\]]*\]', '', row)
            if not row.strip(): continue
            cells = []
            for c in split_top(row, '&'):
                m = re.match(r'\s*\\multicolumn\{(\d+)\}', c); cells.append([inline(c), int(m.group(1))] if m else inline(c))
            r.append(cells)
        return r
    return {'t': 'table', 'al': ''.join(al), 'head': rows(h), 'rows': rows(b)}
BOX = {'keybox':('key','Key idea'),'formulabox':('formula','Formula'),'workbox':('work','Worked example'),'interviewbox':('interview','In the interview'),'hookbox':('hook','Memory hook'),'drillbox':('drill','Drill')}
figs = []
def items(body):
    """items of a list, nested lists respected"""
    out, i, d, s, lab = [], 0, 0, None, None
    while i < len(body):
        if body.startswith('\\begin{', i): d += 1; i += 7; continue
        if body.startswith('\\end{', i): d -= 1; i += 5; continue
        if d == 0 and re.match(r'\\item(?![a-zA-Z])', body[i:]):
            if s is not None: out.append((lab, body[s:i]))
            i += 5; j = skip(body, i); lab, k = opt(body, j); i = k if lab is not None else i; s = i; continue
        i += 2 if body[i] == '\\' else 1
    if s is not None: out.append((lab, body[s:]))
    return out
def blocks(t):
    out, buf = [], []
    def flush():
        s = ''.join(buf); buf.clear()
        for p in re.split(r'\n\s*\n|\\par(?![a-zA-Z])', s):
            h = inline(p)
            if h and re.sub(r'<[^>]+>|\s', '', h): out.append({'t':'p','x':h})
    i = 0
    while i < len(t):
        if t.startswith('\\[', i):
            j = t.index('\\]', i); flush(); out.append({'t':'math','x':cleanmath(t[i+2:j])}); i = j+2; continue
        if t.startswith('\\begin{', i):
            name, k = group(t, i+6); s, e = env_end(t, name, k); body = t[k:s]
            if name in BOX:
                flush(); o, a = opt(body, 0); k2, title = BOX[name]; out.append({'t':'box','k':k2,'title':inline(o) if o else title,'b':blocks(body[a:])})
            elif name in ('itemize','enumerate','description'):
                flush(); o, a = opt(body, skip(body, 0)); its = items(body[a:]); lab = re.search(r'\\(Alph|alph|roman)', o or '')
                out.append({'t':'ol' if name == 'enumerate' else 'ul', **({'s':lab.group(1)} if lab else {}), 'i':[([{'t':'p','x':'<b>'+inline(l)+'</b>'}] if l else [])+blocks(x) for l, x in its]})
            elif name in ('tabular','longtable'):
                flush(); b = body; _, a = opt(b, 0); sp, a = group(b, skip(b, a)); out.append(table(b[a:], sp))
            elif name in ('align*','align','equation*','gather*'):
                flush(); out.append({'t':'math','x':'\\begin{aligned}'+cleanmath(body)+'\\end{aligned}'})
            elif name == 'tikzpicture': flush(); figs.append(t[i:e]); out.append({'t':'fig','n':len(figs)-1})
            elif name in ('center','flushleft','minipage','figure'):
                flush(); b = body
                if name == 'minipage': _, a = opt(b, 0); _, a = group(b, a); b = b[a:]
                out.extend(blocks(b))
            else: raise ValueError('env ' + name)
            i = e; continue
        m = re.compile(r'\\(subsection|section|lessonsummary|bt|tmsim|opts)\*?(?=\{)').match(t, i)
        if m:
            w = m.group(1); j = m.end()
            if w == 'opts':
                flush(); o = []
                for _ in range(4): g, j = group(t, skip(t, j)); o.append(inline(g))
                out.append({'t':'opts','o':o})
            else:
                g, j = group(t, j); flush()
                if w in ('subsection','section'): out.append({'t':'h','x':inline(g)})
                elif w == 'tmsim': out.append({'t':'sim','id':g})
                elif w == 'bt': out.append({'t':'bt','x':[inline(x) for x in g.split(';')]})
                else: out.append({'t':'sum','x':inline(g)})
            i = j; continue
        if t[i] == '$':
            j = i+1
            while t[j] != '$': j += 2 if t[j] == '\\' else (group(t, j)[1]-j if t[j] == '{' else 1)
            buf.append(t[i:j+1]); i = j+1; continue
        if t[i] == '{':
            g, j = group(t, i)
            if '\\begin{' in g or '\\[' in g: flush(); out.extend(blocks(g))
            else: buf.append(t[i:j])
            i = j; continue
        if t[i] == '\\': buf.append(t[i:i+2]); i += 2; continue
        buf.append(t[i]); i += 1
    flush(); return out
