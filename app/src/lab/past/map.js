// Which story belongs to which topic, lesson, sign, constant and particle.
import { ST } from './stories.js';
const un = (t) => { const o = {}; for (const r of t.trim().split('\n')) { const [s, ids] = r.split(':'); for (const i of ids.trim().split(/\s+/)) o[i] = s.trim(); } return o; };
export const TOPIC = un(`
pow: n-pow n-sci
met: n-pre
prop: n-scl
ev: n-ev
root: n-rt
lines: n-frc h-trn
slope: a-slo a-pwr a-sin
e: a-exp
int: a-int
min: a-max
wave: a-per m-wav
i: l-i l-mod l-mul l-eul
young: l-add m-int
dot: l-dot l-nor s-bra
mat: l-mat
eig: l-eig
born: p-amp p-den w-nor w-box
chance: p-mean p-sd p-cnt w-eav s-ev
newt: m-f
ener: m-ke m-ene
mom: m-mom
hooke: m-ome b-osc
std: m-std w-nod
coul: m-cou
planck: q-ph q-cnt
photo: q-pe
debro: q-db
wien: q-wien
compt: q-comp
unc: q-unc
sup: w-sup
pha: w-pha
beat: w-bea
box: b-box b-trn b-deg
tun: b-kap b-tun
step: b-stp
sg: s-ang s-sg
nmr: s-lar
qub: s-dim s-gat
ent: s-bel s-ent
bohr: h-en h-rad
pauli: h-deg h-con
mend: h-val
orb: h-qn h-nod
spin0: h-ang
zee: h-zee
mos: h-mos
neut: k-neu
ruth: k-rad
decay: k-hl
abg: k-dec
emc: k-emc k-bin
quark: k-qch
noe: k-law
yuk: k-rng
anti: k-ann
wid: k-wid
rel: r-gam r-tim
len: r-len
emc: r-ene k-emc k-bin
inv: r-inv
bh: r-bh
hub: r-hub
cmb: r-cmb
gtime: r-gt`);
export const LESSON = un(`
met: math-1.3
pow: math-1.1 math-1.2
prop: math-1.4 math-1.5
wave: math-2.1 math-2.2
young: math-2.3 phys-2.4 qm-1.5
slope: math-3.1 math-3.2 math-6.2 phys-1.1
e: math-3.3
int: math-3.4
diffeq: math-3.5
i: math-4.1 math-4.2 math-4.3
dot: math-5.1 math-6.6 qm-4.1
mat: math-5.2 qm-4.2 qm-4.4 dyn-3.3
eig: math-5.3 math-6.8 dyn-3.1
chance: math-5.4 math-5.5 qm-4.3 phys-3.6
nab: math-6.1 math-6.7
four: math-6.3 math-6.4 math-6.5
newt: phys-1.2 qm-6.10
mom: phys-1.3
ener: phys-1.4
hooke: phys-1.5 qm-3.6 qm-6.8
spin0: phys-1.6 dyn-2.1 dyn-2.4 qm-6.5
coul: phys-2.1
ev: phys-2.2
maxw: phys-2.3 phys-3.3
heat: phys-2.5
min: phys-3.1 phys-3.2 adv-2.1
pol: phys-3.4
entr: phys-3.5
planck: qm-1.1
photo: qm-1.2
lines: qm-1.3
debro: qm-1.4
schr: qm-2.1 qm-3.1 qm-3.2 dyn-1.1
born: qm-2.2 qm-4.5 qm-6.4
sup: qm-2.3 qm-5.6
unc: qm-2.4 qm-3.4
box: qm-3.3 qm-6.6 qm-6.7
tun: qm-3.5 adv-2.2
sg: qm-5.1
qub: qm-5.2 info-1.1 info-1.2 info-2.1 info-2.2 info-2.3 info-3.1 info-3.2 info-3.3
ent: qm-5.3 qm-5.4
pauli: qm-5.5 dyn-3.2
compt: qm-6.1
fh: qm-6.2
pha: qm-6.3 adv-3.2
step: qm-6.9
nmr: dyn-1.2
orb: dyn-2.2 atom-1.3
bohr: dyn-2.3 atom-1.2
qed: adv-1.3 force-2.1 force-4.3 force-4.4 force-4.6
beat: adv-1.1
band: adv-1.2 adv-4.1 atom-2.2 atom-3.1 atom-3.2 atom-3.6
zee: adv-1.4
decay: adv-3.1 part-1.3
ruth: adv-4.2 atom-1.1
mend: atom-1.4
laser: atom-1.5
bond: atom-2.1
sc: atom-2.3 atom-3.5
trans: atom-3.3 atom-3.4
neut: part-1.1
emc: part-1.2 cosmos-1.3
fus: part-1.4
quark: part-2.1 part-2.2
neuz: part-2.3
anti: part-2.4 force-4.2
qed: part-2.5
higgs: part-2.6 force-4.5
acc: part-2.7
open: force-1.1 force-3.2 force-4.7 force-4.8
yuk: force-1.2
glue: force-2.2
weak: force-2.3
noe: force-3.1
path: force-4.1
rel: cosmos-1.1 cosmos-1.2
inv: cosmos-2.1
gr: cosmos-2.2 cosmos-4.3
gtime: cosmos-2.3
bh: cosmos-2.4
gw: cosmos-2.5
hub: cosmos-3.1
dark: cosmos-3.2
star: cosmos-3.3
hawk: cosmos-3.4 cosmos-4.4
mink: cosmos-4.1 cosmos-4.2
cmb: cosmos-4.5
infl: cosmos-4.6
crypt: info-1.3`);
// formula cards that stand in a lesson but have a story of their own
export const FORM = un(`
sc: atom-3.5
qed: adv-1.3`);
export const CON = un(`
planck: h hb hc hbc vis
rel: c
ev: e ev
debro: me lc
neut: mp u mnc
heat: kb na kt sb
inv: g
coul: ke ke2
qed: al gp
bohr: a0 ry atm
emc: mec mpc
zee: mb
ruth: nuc
wien: wb
cmb: cmb
hawk: lp`);
export const SIGN = un(String.raw`
qed: \alpha
rel: \gamma c
unc: \Delta
coul: \varepsilon_0 k_e q
tun: \kappa
wave: \lambda f \mu_0
neuz: \nu
int: \int
chance: \sigma \mu P
slope: \Sigma v a \frac{d}{dx}
decay: \tau N
schr: \psi
ent: \Phi S
hooke: \omega
planck: h \hbar
inv: G r
heat: k_B T
ev: e m_e
neut: m_p A
bohr: a_0 n
hub: H_0 z
hawk: \ell_P
newt: F m
mom: p
ener: E V
spin0: L l
maxw: \vecB
four: k
photo: W
mos: Z
emc: B
gr: T_{\mu\nu} G_{\mu\nu}
root: \sqrt{\;\;}
pow: x^2 = x
prop: \propto
i: i
e: e^{x} \ln
nab: \nabla^2 \frac{\partial}{\partialt}
dot: \cdot \times`);
export const story = (id) => (ST[id] ? { id, ...ST[id] } : null);
