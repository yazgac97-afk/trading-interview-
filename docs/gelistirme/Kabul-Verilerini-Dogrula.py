"""Yalnızca referans dosyalarını ve bağımsız hesapları kontrol eder. Uygulamayı çalıştırmaz."""
import csv
import json
from decimal import Decimal as D
from fractions import Fraction as F
from pathlib import Path

base = Path(__file__).resolve().parent
data = json.loads((base/'Kabul-Verileri.json').read_text(encoding='utf-8'))

def check(name, actual, expected):
    if actual != expected:
        raise ValueError(f"{name} için hesaplanan {actual}, beklenen {expected}")

def gamma(move):
    return F(1,2)*1000*F(1,10)*move**2

def next_term():
    seq = [3,2,6]
    for _ in range(4):
        seq.append(sum(seq[-3:]))
    check('Dizi',seq[:-1],[3,2,6,11,19,36])
    return seq[-1]

def shapes():
    green_triangles=[]
    for blue in range(31):
        for red in range(21):
            green=60-blue-red
            if 0<=green<=50:
                green_triangles.append(50-green)
    return max(green_triangles),50

dist=[(10,F(1,5)),(0,F(1,2)),(-5,F(3,10))]
mean=sum(x*p for x,p in dist)
var=sum((x-mean)**2*p for x,p in dist)
check('Standart sapma', round(float(var)**.5,4),5.2202)
values=[
    F(1,3)*F(6,5),F(2,3)/(6+F(2,3)),F(1,5)-0,5+F(1,2),8*5,F(126,21),
    F(55,100)*220,F(22,440)*100,8*F(9,7),F(9,70)/F(9,10),F(16,28)+F(13,14),
    F(9,11)+F(11,10),next(x for x in range(1,145) if F(1,x)==F(x,144)),
    F(95,100)-F(4,10),13*F(1,26-1),next_term(),gamma(5),gamma(-5),
    mean,var,3*F(sum(range(2,15)),13),3*F(sum(range(1,14)),13),9-4+2*0,
    487+296,823-397,66**2,*shapes()
]
check('Örnek sayısı',len(data['math']),len(values))
for i,(item,val) in enumerate(zip(data['math'],values),1):
    check('ID',item['id'],f'M{i:02}')
    check(item['id'],val,F(item['expectedRational']))
    check(item['id']+' eşdeğer',val,F(item['equivalent'].replace(',','.')))
    check('Görsel', (base/'Referans/Ekranlar'/item['source']).is_file(), True)
check('Sepet adedi',len(set(q['symbol'] for q in data['etf']['quotes'])),8)
for r in data['etf']['quotes']:
    bid,ask = (sum(D(leg[s]) for leg in r['components']) for s in ['bid','ask'])
    exp=r['expected']
    check('Alış',bid,D(exp['basketBid']))
    check('Satış',ask,D(exp['basketAsk']))
    units=data['etf']['unitsEach']
    b=(bid-D(r['ask']))*units
    s=(D(r['bid'])-ask)*units
    check('B',b,D(exp['buyEtfSellBasketGrossUSD']))
    check('S',s,D(exp['sellEtfBuyBasketGrossUSD']))
    print(f"{r['symbol']:5}   B {b:+.2f}   S {s:+.2f} USD")
with (base/'Ekran-Denetimi.csv').open(encoding='utf-8-sig',newline='') as f:
    screens=list(csv.DictReader(f,delimiter=';'))
check('Dosya adları',sorted(r['Görsel'] for r in screens),sorted(p.name for p in (base/'Referans/Ekranlar').glob('*.png')))
check('Görsel sayısı',len(screens),54)
check('Sınır durumu adedi',len(data['edgeCases']),8)
check('Ders',sum([15,9,3,2,1,13,14,34,16,24,8,16,16]),171)
check('Konu',54+12,66)
check('Soru adedi',428+506+137,1071)
check('İsabet',round(100*63/89,1),70.8)
check('Veri ağırlığı',round(100*89/(89+40)),69)
print('28 matematik örneği, 8 sepetin iki yönü ve 54 görsel eşlemesi doğrulandı.')
print('8 sınır durumu ve uygulama davranışı proje içinde ayrıca sınanmalıdır.')
