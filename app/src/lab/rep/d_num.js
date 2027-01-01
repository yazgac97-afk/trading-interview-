// Constants, prefixes, units and mathematical facts. Values: CODATA 2022, rounded.
const T = (t) => t.trim().split('\n').map((l) => l.split('|'));
// id | sign | name en | tr | value | wrong values | line en | tr
export const CST = [
['cs1', ['The great constants', 'Büyük sabitler'], T(`
h|h|Planck constant|Planck sabiti|6.626 × 10⁻³⁴ J s|1.055 × 10⁻³⁴ J s;6.674 × 10⁻¹¹;1.381 × 10⁻²³ J/K|The smallest coin of action|Eylemin en küçük parası
hb|\\hbar|reduced Planck constant|indirgenmiş Planck sabiti|1.055 × 10⁻³⁴ J s|6.626 × 10⁻³⁴ J s;9.109 × 10⁻³¹ kg;1.602 × 10⁻¹⁹ C|h divided by 2π|h bölü 2π
c|c|speed of light|ışık hızı|299 792 458 m/s|343 m/s;3 × 10⁶ m/s;11 200 m/s|Seven and a half times round the Earth in a second|Saniyede Dünya'nın çevresinde yedi buçuk tur
e|e|elementary charge|temel yük|1.602 × 10⁻¹⁹ C|9.109 × 10⁻³¹ kg;6.626 × 10⁻³⁴ J s;1.602 × 10⁻¹⁶ C|The same number turns eV into joules|Aynı sayı eV'u jule çevirir
me|m_e|mass of the electron|elektronun kütlesi|9.109 × 10⁻³¹ kg|1.673 × 10⁻²⁷ kg;9.109 × 10⁻²⁸ kg;1.602 × 10⁻¹⁹ kg|0.511 MeV|0.511 MeV
mp|m_p|mass of the proton|protonun kütlesi|1.673 × 10⁻²⁷ kg|9.109 × 10⁻³¹ kg;1.673 × 10⁻²⁴ kg;6.022 × 10⁻²³ kg|1836 electrons|1836 elektron
kb|k_B|Boltzmann constant|Boltzmann sabiti|1.381 × 10⁻²³ J/K|6.022 × 10²³;8.314 J/(mol K);5.670 × 10⁻⁸|Turns temperature into energy|Sıcaklığı enerjiye çevirir
na|N_A|Avogadro number|Avogadro sayısı|6.022 × 10²³|6.626 × 10³⁴;1.381 × 10²³;3.0 × 10⁸|Atoms in 12 grams of carbon|12 gram karbondaki atom sayısı
g|G|constant of gravity|kütleçekim sabiti|6.674 × 10⁻¹¹ N m²/kg²|9.81 m/s²;8.99 × 10⁹ N m²/C²;6.626 × 10⁻³⁴ J s|The worst measured of them all|İçlerinde en kaba ölçülen
ke|k_e|constant of Coulomb's law|Coulomb sabiti|8.99 × 10⁹ N m²/C²|6.674 × 10⁻¹¹ N m²/kg²;1.44 eV nm;8.85 × 10⁻¹² F/m|One over 4πε₀|Bir bölü 4πε₀`)],
['cs2', ['Numbers of the atom', 'Atomun sayıları'], T(`
al|\\alpha|fine-structure constant|ince yapı sabiti|1/137|1/1836;1/273;1/13.6|Speed of the electron in hydrogen over c|Hidrojendeki elektronun hızı bölü c
a0|a_0|Bohr radius|Bohr yarıçapı|0.0529 nm|0.529 nm;1.44 nm;2.43 pm|Half an ångström|Yarım ångström
ry|R_y|ground state energy of hydrogen|hidrojenin taban enerjisi|13.6 eV|27.2 eV;10.2 eV;511 keV|The binding energy|Bağlanma enerjisi
hc|hc|h times c|h çarpı c|1240 eV nm|197 MeV fm;1.44 eV nm;12.4 eV nm|Divide by nm and get eV|nm'ye böl, eV al
hbc|\\hbar c|ħ times c|ħ çarpı c|197 MeV fm|1240 eV nm;1.44 eV nm;137 MeV fm|The number of nuclear physics|Çekirdek fiziğinin sayısı
ke2|k_ee^2|Coulomb energy at 1 nm|1 nm'de Coulomb enerjisi|1.44 eV nm|13.6 eV nm;1240 eV nm;0.529 eV nm|Two elementary charges, one nanometre|İki temel yük, bir nanometre
mec|m_ec^2|rest energy of the electron|elektronun durgun enerjisi|0.511 MeV|938 MeV;13.6 eV;105.7 MeV|One photon of annihilation|Yok oluşun bir fotonu
mpc|m_pc^2|rest energy of the proton|protonun durgun enerjisi|938.3 MeV|0.511 MeV;939.6 MeV;105.7 MeV|A little less than a GeV|Bir GeV'den biraz az
mnc|m_nc^2|rest energy of the neutron|nötronun durgun enerjisi|939.6 MeV|938.3 MeV;0.511 MeV;931.5 MeV|1.3 MeV more than the proton|Protondan 1.3 MeV fazla
u|u|atomic mass unit as energy|atomik kütle biriminin enerjisi|931.5 MeV|938.3 MeV;511 keV;1 GeV|A twelfth of a carbon atom|Bir karbon atomunun on ikide biri
mb|\\mu_B|Bohr magneton|Bohr manyetonu|0.0579 meV/T|28 meV/T;0.0579 eV/T;13.6 meV/T|The smallest magnet of an electron|Elektronun en küçük mıknatısı
lc|\\lambda_C|Compton wavelength of the electron|elektronun Compton dalga boyu|2.43 pm|0.0529 nm;1.32 fm;24.3 pm|Shift of light scattered sideways|Yana saçılan ışığın kayması`)],
['cs3', ['Everyday quantum numbers', 'Günlük kuantum sayıları'], T(`
kt|k_BT|heat energy at room temperature|oda sıcaklığında ısı enerjisi|25 meV|2.5 eV;250 meV;0.25 meV|One fortieth of an electronvolt|Bir elektronvoltun kırkta biri
vis|E|energy of visible photons|görünür fotonların enerjisi|1.8–3.1 eV|13–25 eV;0.1–0.3 eV;100–200 eV|700 nm to 400 nm|700 nm'den 400 nm'ye
ev|\\text{eV}|one electronvolt in joules|bir elektronvolt kaç jul|1.602 × 10⁻¹⁹ J|1.602 × 10⁻¹⁶ J;6.626 × 10⁻³⁴ J;1.381 × 10⁻²³ J|The charge of an electron times one volt|Elektronun yükü çarpı bir volt
atm|d|size of an atom|atomun boyu|0.1 nm|1 nm;1 fm;10 µm|One ångström|Bir ångström
nuc|d|size of a nucleus|çekirdeğin boyu|a few fm~birkaç fm|a few pm~birkaç pm;a few nm~birkaç nm;a few am~birkaç am|A pea in a stadium|Stadyumda bir bezelye
wb|b|Wien's constant|Wien sabiti|2.898 × 10⁻³ m K|5.670 × 10⁻⁸;1.381 × 10⁻²³ J/K;2.725 K|Sun: 500 nm, you: 10 µm|Güneş: 500 nm, sen: 10 µm
sb|\\sigma|Stefan–Boltzmann constant|Stefan–Boltzmann sabiti|5.670 × 10⁻⁸ W/(m² K⁴)|2.898 × 10⁻³ m K;6.674 × 10⁻¹¹;1.381 × 10⁻²³ J/K|5, 6, 7, 8|5, 6, 7, 8 diye gider
cmb|T_0|temperature of the universe|evrenin sıcaklığı|2.725 K|0 K;3000 K;27.3 K|Light of the big bang|Büyük patlamanın ışığı
gp|f/B|spin frequency of the electron|elektron spininin frekansı|28 GHz/T|42.6 MHz/T;13.6 GHz/T;2.8 kHz/T|The proton: 42.6 MHz/T|Protonda 42.6 MHz/T
lp|\\ell_P|Planck length|Planck uzunluğu|1.6 × 10⁻³⁵ m|1.6 × 10⁻¹⁹ m;10⁻¹⁵ m;5.4 × 10⁻⁴⁴ m|Where space itself may be grainy|Uzayın kendisinin pürüzlü olabileceği yer`)],
];
// id | sign | name en | tr | exponent | example en | tr
export const PRE = T(`
E|E|exa|eksa|18|an exajoule: the energy a country uses in weeks|eksajul: bir ülkenin haftalarca kullandığı enerji
P|P|peta|peta|15|a petabyte of pictures|bir petabayt fotoğraf
T|T|tera|tera|12|the LHC: 13.6 TeV|LHC: 13.6 TeV
G|G|giga|giga|9|the proton: 0.94 GeV|proton: 0.94 GeV
M|M|mega|mega|6|nuclear energies, MeV|çekirdek enerjileri, MeV
k|k|kilo|kilo|3|X-rays, keV|röntgen, keV
m|m|milli|mili|-3|heat at room temperature: 25 meV|oda sıcaklığında ısı: 25 meV
u|µ|micro|mikro|-6|a bacterium: 1 µm|bir bakteri: 1 µm
n|n|nano|nano|-9|visible light: 400 to 700 nm|görünür ışık: 400-700 nm
p|p|pico|piko|-12|an atom: 100 pm|bir atom: 100 pm
f|f|femto|femto|-15|a proton: 0.84 fm|bir proton: 0.84 fm
a|a|atto|atto|-18|the electron's round in hydrogen: 150 as|elektronun hidrojendeki turu: 150 as`);
// quantity en | tr | unit | wrong units | line en | tr
export const UNIT = T(`
Unit of force?|Kuvvetin birimi?|newton (N)|joule (J)~jul (J);watt (W)~vat (W);pascal (Pa)~paskal (Pa)|kg m/s²: an apple weighs about one|kg m/s²: bir elma yaklaşık bir newton
Unit of energy?|Enerjinin birimi?|joule (J)~jul (J)|newton (N);watt (W)~vat (W);volt (V)|N m: lifting the apple by one metre|N m: elmayı bir metre kaldırmak
Unit of power?|Gücün birimi?|watt (W)~vat (W)|joule (J)~jul (J);newton (N);hertz (Hz)|Joules per second|Saniyede jul
Unit of frequency?|Frekansın birimi?|hertz (Hz)|second (s)~saniye (s);watt (W)~vat (W);radian (rad)~radyan (rad)|How often per second|Saniyede kaç kez
Unit of action, and of h?|Eylemin ve h'nin birimi?|J s|J/s;J;N s|Energy times time|Enerji çarpı zaman
Unit of momentum?|Momentumun birimi?|kg m/s|kg m/s²;kg m²/s;J s|Mass times speed|Kütle çarpı hız
Unit of angular momentum?|Açısal momentumun birimi?|J s|J;kg m/s;N m|The same as h: that is why ħ measures spin|h ile aynı: spin bu yüzden ħ ile ölçülür
Unit of charge?|Elektrik yükünün birimi?|coulomb (C)|ampere (A)~amper (A);volt (V);tesla (T)|Ampere times second|Amper çarpı saniye
Unit of a magnetic field?|Manyetik alanın birimi?|tesla (T)|volt (V);coulomb (C);henry (H)|Hospital scanner: 1.5 to 3|Hastane tarayıcısı: 1.5 ile 3
Unit of a wave number k?|Dalga sayısı k'nin birimi?|1/m|m;1/s;rad/s|Radians per metre|Metre başına radyan
Unit of |ψ|² in one dimension?|Tek boyutta |ψ|²'nin birimi?|1/m|no unit~birimsiz;1/m³;m|Chance per metre|Metre başına olasılık
Unit of activity of a radioactive sample?|Radyoaktif örneğin etkinlik birimi?|becquerel (Bq)~bekerel (Bq)|gray (Gy);sievert (Sv);hertz (Hz)|Decays per second|Saniyedeki bozunma`.replace(/\|ψ\|/g, '❘ψ❘')).map((r) => r.map((x) => x.replace(/❘/g, '|')));
// front tex | answer tex | wrong ones | line en | tr
export const MATH = [
['mf1', ['Derivatives and integrals', 'Türev ve integral'], T(String.raw`
\frac{d}{dx}x^n|n\,x^{n-1}|x^{n-1};n\,x^{n+1};n\,x^n|The exponent jumps to the front|Üs öne atlar
\frac{d}{dx}\sin(kx)|k\cos(kx)|-k\cos(kx);\cos(kx);k\sin(kx)|Sine becomes cosine, and k falls out|Sinüs kosinüs olur, k dışarı düşer
\frac{d}{dx}\cos(kx)|-k\sin(kx)|k\sin(kx);-k\cos(kx);\sin(kx)|From the top it can only go down|Tepeden yalnız aşağı gidilir
\frac{d}{dx}e^{kx}|k\,e^{kx}|e^{kx};kx\,e^{kx-1};\tfrac1k e^{kx}|It stays itself|Kendisi kalır
\frac{d}{dx}e^{ikx}|ik\,e^{ikx}|k\,e^{ikx};-k\,e^{ikx};ikx\,e^{ikx}|This is how p̂ reads the momentum|p̂ momentumu böyle okur
\frac{d}{dx}\ln x|\frac1x|\ln x;x;\frac{1}{x^2}|Steep at first, then flat|Önce dik, sonra düz
\frac{d^2}{dx^2}\sin(kx)|-k^2\sin(kx)|k^2\sin(kx);-k\sin(kx);-k^2\cos(kx)|Twice round: upside down|İki kez: baş aşağı
\int x^n\,dx|\frac{x^{n+1}}{n+1}|n\,x^{n-1};x^{n+1};\frac{x^n}{n}|Undo the derivative|Türevi geri al
\int_0^L\sin^2\frac{n\pi x}{L}\,dx|\frac L2|L;\frac{L}{n};0|On average sin² is one half|sin² ortalamada yarımdır
\int_{-\infty}^{\infty}e^{-x^2}dx|\sqrt\pi|\pi;1;\sqrt{2\pi}|The bell hides a circle|Çanın içinde bir çember saklı`)],
['mf2', ['Arrows, turns, i', 'Ok, dönüş, i'], T(String.raw`
i^2|-1|1;i;-i|Two quarter turns|İki çeyrek tur
i^3|-i|i;-1;1|Three quarter turns|Üç çeyrek tur
i^4|1|-1;i;-i|Home again|Yeniden evde
\frac1i|-i|i;-1;1|Back by a quarter|Çeyrek tur geri
e^{i\pi}|-1|1;i;0|Half a turn|Yarım tur
e^{i\pi/2}|i|-1;1;-i|A quarter turn|Çeyrek tur
e^{2\pi i}|1|-1;0;i|A full turn|Tam tur
\lvert e^{i\varphi}\rvert|1|\varphi;0;e^{\varphi}|A pure phase has length one|Salt fazın boyu birdir
(a+bi)^*|a-bi|-a+bi;b+ai;a+bi|Mirror on the floor|Yerdeki ayna
z\,z^*|\lvert z\rvert^2|z^2;\lvert z\rvert;1|Arrow times its mirror|Ok çarpı aynası
\cos0|1|0;-1;\tfrac12|The shadow is the whole arrow|Gölge, okun tamamıdır
\sin\frac{\pi}{2}|1|0;\tfrac12;-1|Standing upright|Dimdik
\cos60^\circ|\tfrac12|\tfrac{\sqrt3}2;1;\tfrac{\sqrt2}2|Half of an equilateral triangle|Eşkenar üçgenin yarısı
\sin45^\circ|\tfrac{\sqrt2}2|\tfrac12;\tfrac{\sqrt3}2;1|0.707, the number of every even mixture|0.707, her eşit karışımın sayısı`)],
['mf3', ['Operators and matrices', 'İşlemci ve matris'], T(String.raw`
[\hat x,\hat p]|i\hbar|0;-i\hbar;\hbar|The seed of the uncertainty|Belirsizliğin tohumu
[\hat x,\hat x]|0|i\hbar;1;2\hat x|Everything agrees with itself|Herkes kendisiyle anlaşır
[\hat L_x,\hat L_y]|i\hbar\hat L_z|0;\hbar\hat L_z;i\hbar\hat L_x|Round: x, y, z|Sırayla: x, y, z
\sigma_x^2|1|\sigma_x;0;-1|Flip twice|İki kez çevir
\sigma_x\sigma_y|i\sigma_z|\sigma_z;-i\sigma_z;0|Round: x, y, z|Sırayla: x, y, z
\sigma_z\lvert1\rangle|-\lvert1\rangle|\lvert1\rangle;\lvert0\rangle;0|Minus for down|Aşağıya eksi
\sigma_x\lvert0\rangle|\lvert1\rangle|\lvert0\rangle;-\lvert1\rangle;0|The flip|Çevirme
\langle0\vert1\rangle|0|1;\tfrac12;-1|At right angles|Dik
\langle0\vert0\rangle|1|0;\tfrac12;2|Itself|Kendisi
H^2|1|H;X;Z|Done twice, undone|İki kez yapınca geri döner
\hat a\lvert0\rangle|0|\lvert0\rangle;\lvert1\rangle;-\lvert0\rangle|Nothing below the lowest step|En alt basamağın altı yok
\text{eigenvalues of }\sigma_x|\pm1|0,1;\pm\tfrac12;\pm i|Yes or no, in every direction|Her yönde evet ya da hayır`)],
];
