import json, re, subprocess, os
R=json.load(open('/home/claude/tm-course/convert/raw.json')); figs=R['figs']; os.makedirs('/tmp/figs',exist_ok=True)
pre=open('/home/claude/ac/main.tex').read(); print([l for l in pre.split('\n') if 'pgf' in l or 'tikz' in l])
doc=r'''\documentclass[tikz,border=3pt,multi=tikzpicture]{standalone}
\usepackage{fontspec}\usepackage{unicode-math}\setmainfont{Inter}\setsansfont{Inter}\setmathfont{Latin Modern Math}\usepackage{amsmath}\usepackage{xcolor}\usepackage{tikz}\usepackage{pgfplots}\pgfplotsset{compat=1.18}\usetikzlibrary{arrows.meta,positioning,calc,patterns,decorations.pathreplacing,shapes}\usepgfplotslibrary{fillbetween}
\newcommand{\E}{\mathbb{E}}\DeclareMathOperator{\Var}{Var}
\begin{document}
'''+'\n'.join(figs)+'\n\\end{document}'
open('/tmp/figs/f.tex','w').write(doc)
r=subprocess.run(['xelatex','-interaction=nonstopmode','f.tex'],cwd='/tmp/figs',capture_output=True,text=True,errors='ignore'); print([l for l in r.stdout.split('\n') if l.startswith('!')][:10])
print(subprocess.run('pdfinfo f.pdf | grep Pages',shell=True,cwd='/tmp/figs',capture_output=True,text=True).stdout, len(figs))
