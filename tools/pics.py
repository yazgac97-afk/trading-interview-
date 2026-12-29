import re,json,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
o=[]
for i,r in enumerate(open(R+'data/pics.txt').read().strip().split('\n')):
    n,b=r.split(' ',1);assert int(n)==i,r;g=''
    for z in b.split('|'):
        c,d=z.split(':',1);cl={'k':'','K':'fk','o':'so','O':'fo','b':'sb','B':'fb'}[c]
        cls=f' class="{cl}"' if cl else ''
        if d[0]=='@': x,y,q=d[1:].split(',');g+=f'<circle{cls} cx="{x}" cy="{y}" r="{q}"/>'
        else: g+=f'<path{cls} d="{d}"/>'
    o.append(g)
assert len(o)==90;json.dump(o,open(R+'data/pics.json','w'),ensure_ascii=False)
d=json.load(open(R+'data/course.json'))
h='<style>body{font:11px sans-serif;margin:8px;width:1240px}div{display:inline-block;width:120px;height:112px;text-align:center;vertical-align:top}svg{width:66px;height:66px;fill:none;stroke:#222;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;overflow:visible}.so{stroke:#ea7612}.sb{stroke:#235e9c}.fo{fill:#ea7612;stroke:none}.fb{fill:#235e9c;stroke:none}.fk{fill:#222;stroke:none}</style>'
for i,g in enumerate(o): h+=f'<div><svg viewBox="0 0 48 48">{g}</svg><br>{i} {d["symbols"][i]["say"][:14]}: {d["symbols"][i]["p"][:32]}</div>'
open('/tmp/pics.html','w').write('<meta charset=utf8>'+h)
