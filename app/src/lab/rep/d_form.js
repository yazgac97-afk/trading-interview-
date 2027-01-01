// Formula cards. lesson[#box] | name en | name tr | formula with the piece to leave out in « » | wrong pieces for it
export const SETS = [
['m1', ['Numbers, waves, change', 'Sayı, dalga, değişim'], `
math-1.2|Multiply powers of ten|Onun kuvvetlerini çarp|10^{a}\\cdot10^{b}=10^{«a+b»}§a\\cdot b;a-b;a/b
math-1.5|Distance, speed, time|Yol, hız, süre|d=v\\,«t»§a;t^2;1/t
math-2.1#1|Pythagoras on the circle|Çemberde Pisagor|\\sin^2\\theta+\\cos^2\\theta=«1»§0;2;\\theta
math-2.2|Speed of a wave|Dalganın hızı|v=f\\,«\\lambda»§T;k;\\omega
math-2.2#1|Wave number|Dalga sayısı|k=\\frac{«2\\pi»}{\\lambda}§1;h;\\pi
math-2.2#1|Angular frequency|Açısal frekans|\\omega=«2\\pi»\\,f§\\pi;h;\\hbar
math-2.3#1|Waves that fit between two walls|İki duvar arasına sığan dalgalar|L=n\\,\\frac{«\\lambda»}{2}§k;f;h
math-3.1|The derivative|Türev|f'(x)=\\lim_{\\Delta x\\to0}\\frac{f(x+\\Delta x)-f(x)}{«\\Delta x»}§x;f(x);\\Delta f
math-3.2#1|The curve that bends against itself|Kendine karşı bükülen eğri|\\frac{d^2}{dx^2}\\sin(kx)=«-k^2»\\sin(kx)§k^2;-k;k
math-3.3|The function that is its own slope|Kendi eğimi olan fonksiyon|\\frac{d}{dx}e^{kx}=«k»\\,e^{kx}§x;k^2;1/k
math-3.3#1|Half-life and mean life|Yarı ömür ve ortalama ömür|T_{1/2}=\\tau\\,«\\ln2»§\\tfrac12;e;2
math-3.4|The integral|İntegral|\\int_a^bf(x)\\,dx=\\lim_{\\Delta x\\to0}\\sum_if(x_i)\\,«\\Delta x»§x_i;f'(x_i);n
math-3.5|The swinging equation|Salınan denklem|f''(x)=«-k^2»f(x)§k^2;-k;ik`],
['m2', ['Arrows, matrices, chance', 'Ok, matris, olasılık'], `
math-4.1|The quarter turn|Çeyrek dönüş|i^2=«-1»§1;i;-i
math-4.2|Length of a complex number|Karmaşık sayının boyu|\\lvert z\\rvert^2=a^2«+»b^2§-;\\cdot;/
math-4.3|Euler’s formula|Euler formülü|e^{i\\theta}=\\cos\\theta+«i»\\sin\\theta§1;-;e
math-5.1|The dot product|Skaler çarpım|\\vec a\\cdot\\vec b=\\lvert\\vec a\\rvert\\,\\lvert\\vec b\\rvert\\,«\\cos\\theta»§\\sin\\theta;\\theta;\\tan\\theta
math-5.3|The eigenvalue equation|Özdeğer denklemi|A\\,\\vec v=«\\lambda»\\,\\vec v§A;\\vec v;i
math-5.4|The average|Ortalama|\\langle x\\rangle=\\sum_i«p_i»\\,x_i§x_i;1/p_i;\\psi_i
math-5.4|The spread|Yayılım|\\sigma^2=\\langle x^2\\rangle-«\\langle x\\rangle^2»§\\langle x\\rangle;\\langle x^2\\rangle;1
math-5.5#1|The bell curve|Çan eğrisi|\\rho(x)=\\frac{1}{\\sigma\\sqrt{2\\pi}}\\,e^{-(x-\\mu)^2/«2\\sigma^2»}§\\sigma^2;2\\sigma;\\sigma
math-6.1|The gradient|Gradyan|\\nabla f=\\left(\\frac{\\partial f}{«\\partial x»},\\frac{\\partial f}{\\partial y}\\right)§dx;\\partial f;x
math-6.2|A curve from its slopes (Taylor)|Eğimlerinden eğri (Taylor)|f(x)=f(0)+f'(0)\\,x+«\\tfrac12»f''(0)\\,x^2+\\dots§1;\\tfrac13;2
math-6.3|Fourier series|Fourier serisi|f(x)=\\sum_nb_n\\,«\\sin(nx)»§x^n;e^{nx};n\\sin x
math-6.4|Fourier transform|Fourier dönüşümü|\\tilde\\psi(k)=\\frac{1}{\\sqrt{2\\pi}}\\int\\psi(x)\\,e^{«-ikx»}dx§-kx;-x^2;ik
math-6.5|The delta function|Delta fonksiyonu|\\int f(x)\\,\\delta(x-a)\\,dx=«f(a)»§f(x);a;f'(a)
math-6.8|Machines with real eigenvalues|Özdeğerleri gerçek olan makineler|A^{«\\dagger»}=A§-1;2;T`],
['p1', ['Motion, energy, light', 'Hareket, enerji, ışık'], `
phys-1.1|Acceleration|İvme|a=\\frac{d«v»}{dt}§x;p;F
phys-1.1#1|Way at steady acceleration|Sabit ivmede yol|x=x_0+v_0t+«\\tfrac12»at^2§1;2;\\tfrac13
phys-1.2|Newton’s law of motion|Newton’un hareket yasası|F=m\\,«a»§v;g;p
phys-1.3|Momentum|Momentum|p=m\\,«v»§a;v^2;F
phys-1.3|Force is change of momentum|Kuvvet, momentumun değişimidir|F=\\frac{d«p»}{dt}§v;E;x
phys-1.4|Energy of motion|Hareket enerjisi|E_{kin}=\\tfrac12m\\,«v^2»§v;v^3;a^2
phys-1.4#1|Kinetic energy from momentum|Momentumdan kinetik enerji|E_{kin}=\\frac{p^2}{«2m»}§m;2;m^2
phys-1.5|Force of a spring|Yayın kuvveti|F=«-»k\\,x§+;\\tfrac12;2
phys-1.5|Energy in a spring|Yaydaki enerji|V(x)=\\tfrac12k\\,«x^2»§x;x^3;1/x
phys-1.5|Frequency of a spring|Yayın frekansı|\\omega=\\sqrt{\\frac{k}{«m»}}§x;2m;m^2
phys-1.6|Angular momentum|Açısal momentum|L=m\\,v\\,«r»§r^2;a;1/r
phys-2.1|Coulomb’s law|Coulomb yasası|F=k_e\\frac{q_1q_2}{«r^2»}§r;r^3;2r
phys-2.2|Potential between two charges|İki yük arasındaki potansiyel|V=k_e\\frac{q_1q_2}{«r»}§r^2;r^3;\\sqrt r
phys-2.3|Force on a moving charge|Hareketli yüke etkiyen kuvvet|\\vec F=q(\\vec E+\\vec v\\times«\\vec B»)§\\vec E;\\vec r;\\vec p
phys-2.3#1|Speed of light from two constants|İki sabitten ışık hızı|c=\\frac{1}{\\sqrt{\\varepsilon_0«\\mu_0»}}§k_e;\\hbar;e
phys-2.4#1|Bright stripes of two slits|Çift yarığın aydınlık şeritleri|d\\sin\\theta=n\\,«\\lambda»§d;k;f
phys-2.5|Heat as energy of motion|Hareket enerjisi olarak ısı|\\langle E_{kin}\\rangle=«\\tfrac32»k_BT§\\tfrac12;2;3
phys-2.5#1|The Boltzmann factor|Boltzmann çarpanı|P\\propto e^{«-E/k_BT»}§E/k_BT;-k_BT/E;-E
phys-3.1|The action|Eylem|S=\\int(T«-»V)\\,dt§+;\\cdot;/
phys-3.5|Entropy|Entropi|S=k_B«\\ln\\Omega»§\\Omega;\\Omega^2;1/\\Omega`],
['q1', ['Light and matter waves', 'Işık ve madde dalgaları'], `
qm-1.1|Planck’s portion|Planck’ın porsiyonu|E=«h»\\,f§c;\\hbar;k
qm-1.1|Planck’s portion with omega|Omega ile Planck porsiyonu|E=«\\hbar»\\,\\omega§h;c;k
qm-1.1#1|Colour of a hot body (Wien)|Sıcak cismin rengi (Wien)|\\lambda_{max}=\\frac{b}{«T»}§T^2;T^4;f
qm-1.2|Photoelectric effect|Fotoelektrik olay|E_{kin}=hf«-W»§+W;\\cdot W;/W
qm-1.2#1|Photon energy from the wavelength|Dalga boyundan foton enerjisi|E=\\frac{hc}{«\\lambda»}§f;\\lambda^2;k
qm-1.4|Matter wave (de Broglie)|Madde dalgası (de Broglie)|\\lambda=\\frac{h}{«p»}§E;v;m
qm-1.4|Momentum from the wave number|Dalga sayısından momentum|p=\\hbar\\,«k»§\\omega;\\lambda;c
qm-1.5|Both ways open, nobody looks|İki yol açık, kimse bakmıyor|P=\\lvert\\psi_1«+»\\psi_2\\rvert^2§\\cdot;/;=
qm-1.5|It is known which way|Hangi yol biliniyor|P=\\lvert\\psi_1\\rvert^2«+»\\lvert\\psi_2\\rvert^2§-;\\cdot;/
qm-2.1|Wave of a free particle|Serbest parçacığın dalgası|\\psi=A\\,e^{i(kx«-\\omega t»)}§-kt;\\cdot\\omega t;+\\hbar t
qm-2.2|Born’s rule|Born kuralı|\\rho(x)=\\lvert\\psi(x)\\rvert^{«2»}§1;3;1/2
qm-2.2#1|Normalisation|Normlama|\\int\\lvert\\psi(x)\\rvert^2dx=«1»§0;\\hbar;\\infty
qm-2.4|Uncertainty relation|Belirsizlik bağıntısı|\\Delta x\\,\\Delta p\\ge\\frac{\\hbar}{«2»}§4\\pi;1;3
qm-6.1|Compton shift|Compton kayması|\\Delta\\lambda=\\frac{h}{m_ec}(1-«\\cos\\theta»)§\\sin\\theta;\\theta;\\cos^2\\theta`],
['q2', ['Schrödinger and his levels', 'Schrödinger ve düzeyleri'], `
qm-3.1|Schrödinger’s equation|Schrödinger denklemi|«i\\hbar»\\frac{\\partial\\psi}{\\partial t}=\\hat H\\psi§\\hbar;-i;\\hbar^2
qm-3.2|Time-independent Schrödinger equation|Zamandan bağımsız Schrödinger denklemi|\\hat H\\psi=«E»\\,\\psi§V;\\hbar;p
qm-3.1|The energy operator|Enerji işlemcisi|\\hat H=«-\\frac{\\hbar^2}{2m}»\\frac{\\partial^2}{\\partial x^2}+V§\\frac{\\hbar}{2m};-\\frac{\\hbar}{m};\\frac{h^2}{m}
qm-3.3|Levels of the box|Kutunun düzeyleri|E_n=\\frac{«n^2»h^2}{8mL^2}§n;2n;n^3
qm-3.3|Wave in the box|Kutudaki dalga|\\psi_n=\\sqrt{\\tfrac2L}\\,\\sin\\frac{«n\\pi x»}{L}§nx;2\\pi x;\\pi x
qm-3.4|Speed of a wave packet|Dalga paketinin hızı|v_{group}=\\frac{d\\omega}{d«k»}§t;x;E
qm-3.5|Fading inside the wall|Duvarın içinde sönme|\\kappa=\\frac{\\sqrt{2m(«V-E»)}}{\\hbar}§E-V;V;E
qm-3.5|Chance to tunnel|Tünelleme olasılığı|T\\approx e^{-«2»\\kappa d}§1;4;\\pi
qm-3.6|Levels of the spring|Yayın düzeyleri|E_n=\\left(n+«\\tfrac12»\\right)\\hbar\\omega§1;0;\\tfrac14
qm-6.4|Flow of chance|Olasılık akımı|\\frac{\\partial\\lvert\\psi\\rvert^2}{\\partial t}=«-»\\frac{\\partial j}{\\partial x}§+;2;i
qm-6.5|Levels of a ring|Halkanın düzeyleri|E_m=\\frac{\\hbar^2«m^2»}{2MR^2}§m;2m;m+\\tfrac12
qm-6.8|Climbing the ladder|Merdivende bir basamak yukarı|\\hat a^\\dagger\\lvert n\\rangle=«\\sqrt{n+1}»\\,\\lvert n+1\\rangle§\\sqrt n;n;n+1
qm-6.9|Reflection at a step|Basamakta yansıma|R=\\left(\\frac{k_1«-»k_2}{k_1+k_2}\\right)^2§+;\\cdot;/
dyn-1.1|A state in time|Zamanda bir durum|\\psi_n(t)=e^{«-iE_nt/\\hbar»}\\psi_n§-E_nt/\\hbar;iE_n\\hbar t;-i\\hbar t`],
['q3', ['Measuring, spin, qubits', 'Ölçüm, spin, kübit'], `
qm-4.1|The bracket|Braket|\\langle\\phi\\vert\\psi\\rangle=\\int«\\phi^*»\\psi\\,dx§\\phi;\\phi^2;\\psi^*
qm-4.2|The momentum operator|Momentum işlemcisi|\\hat p=«-i\\hbar»\\frac{\\partial}{\\partial x}§i;\\hbar;-\\hbar^2
qm-4.3|The expectation value|Beklenen değer|\\langle A\\rangle=\\sum_n\\lvert c_n\\rvert^{«2»}a_n§1;n;-1
qm-4.4|The commutator|Komütatör|[\\hat A,\\hat B]=\\hat A\\hat B«-»\\hat B\\hat A§+;\\cdot;=
qm-4.4|Place and push do not commute|Yer ile momentum yer değiştirmez|[\\hat x,\\hat p]=«i\\hbar»§0;\\hbar;-1
qm-5.1|The two values of spin|Spinin iki değeri|S_z=\\pm\\frac{\\hbar}{«2»}§1;4;\\pi
qm-5.1#1|Chance for a turned question|Döndürülmüş sorunun olasılığı|P=\\cos^2\\frac{\\theta}{«2»}§1;4;\\pi
qm-5.2|The qubit|Kübit|\\psi=\\alpha\\lvert0\\rangle+«\\beta»\\lvert1\\rangle§\\alpha;i;1
qm-5.3|An entangled pair|Dolaşık çift|\\Phi=\\frac{1}{\\sqrt2}(\\lvert00\\rangle+\\lvert«11»\\rangle)§01;00;10
qm-5.4|Bell’s inequality (CHSH)|Bell eşitsizliği (CHSH)|\\lvert S\\rvert\\le«2»§2\\sqrt2;1;4
qm-5.5|Fermions change sign|Fermiyonlar işaret değiştirir|\\psi(1,2)=«-»\\psi(2,1)§+;i;2
dyn-1.2|Rabi flopping on resonance|Rezonansta Rabi salınımı|P_2(t)=\\sin^2\\!\\left(«\\tfrac12»\\Omega t\\right)§2;1;\\pi
dyn-2.1|Length of angular momentum|Açısal momentumun boyu|J^2=j«(j+1)»\\hbar^2§j;(j-1);(2j+1)
dyn-3.3|Average from the density matrix|Yoğunluk matrisinden ortalama|\\langle A\\rangle=\\text{Tr}(«\\rho» A)§\\psi;H;\\sigma
info-1.1|The Hadamard gate|Hadamard kapısı|H\\lvert0\\rangle=\\frac{\\lvert0\\rangle+\\lvert1\\rangle}{«\\sqrt2»}§2;1;\\sqrt3
info-2.2|Steps of Grover’s search|Grover aramasının adımları|k\\approx\\frac\\pi4«\\sqrt N»§N;\\ln N;N^2`],
['q4', ['Methods', 'Yöntemler'], `
adv-1.1|First correction of a level|Düzeyin birinci düzeltmesi|E_n^{(1)}=\\langle n\\vert«\\hat V»\\vert n\\rangle§\\hat H_0;\\hat p;\\hat x
adv-1.4|Zeeman effect|Zeeman olayı|\\Delta E=\\mu_B\\,«B»\\,(m_l+2m_s)§E;B^2;V
adv-2.1|The guess is never too low|Tahmin hiçbir zaman alçak olmaz|E_0«\\le»\\langle\\psi\\vert\\hat H\\vert\\psi\\rangle§\\ge;=;\\approx
adv-2.2|WKB: count the area|WKB: alanı say|\\oint p\\,dx=\\left(n+\\tfrac12\\right)«h»§\\hbar;\\pi;L
adv-3.1|The golden rule|Altın kural|\\Gamma=\\frac{2\\pi}{\\hbar}\\lvert\\langle f\\vert\\hat V\\vert i\\rangle\\rvert^{«2»}\\rho(E)§1;4;-1
adv-4.1|Landau levels|Landau düzeyleri|\\omega_c=\\frac{e\\,«B»}{m}§E;V;B^2
adv-4.2|Scattering: what a detector counts|Saçılma: dedektör ne sayar|\\frac{d\\sigma}{d\\Omega}=\\lvert f(\\theta)\\rvert^{«2»}§1;4;-2
qm-6.10|Ehrenfest: averages move like Newton|Ehrenfest: ortalamalar Newton gibi|m\\frac{d^2\\langle x\\rangle}{dt^2}=-\\langle«V'(x)»\\rangle§V(x);x;p`],
['a1', ['Atom and matter', 'Atom ve madde'], `
atom-1.2|Levels of hydrogen|Hidrojenin düzeyleri|E_n=-\\frac{13.6\\,\\text{eV}}{«n^2»}§n;2n;n^3
qm-1.3|Photon of a jump|Sıçramanın fotonu|hf=E_{high}«-»E_{low}§+;\\cdot;/
atom-1.1|Radius of the hydrogen atom|Hidrojen atomunun yarıçapı|a_0=\\frac{«\\hbar^2»}{m_ek_ee^2}§\\hbar;h^3;c^2
atom-1.4|Energy to take one electron away|Bir elektronu koparma enerjisi|E\\approx13.6\\,\\text{eV}\\,\\frac{«Z_{eff}^2»}{n^2}§Z_{eff};Z_{eff}^3;1
atom-2.1|Two states from two atoms|İki atomdan iki durum|\\psi_\\pm=\\frac{1}{\\sqrt2}(\\psi_A«\\pm»\\psi_B)§\\cdot;=;/
atom-2.2|Electrons that cross the gap|Boşluğu aşan elektronlar|n\\propto e^{-E_g/«2k_BT»}§k_B;T;k_BT^2
atom-3.2|Bloch: a wave in a crystal|Bloch: kristalde dalga|\\psi_k=«e^{ikx}»\\,u_k(x)§e^{-kx};\\sin k;k
atom-3.3|The diode|Diyot|I=I_0\\left(e^{eU/k_BT}«-1»\\right)§+1;-2;\\cdot1
atom-3.5|The Josephson current|Josephson akımı|I=I_c«\\sin\\delta»§\\delta;e^{\\delta};\\delta^2`],
['a2', ['Nucleus and particles', 'Çekirdek ve parçacık'], `
part-1.1|Number of nucleons|Nükleon sayısı|A=Z«+»N§-;\\cdot;/
part-1.1#1|Radius of a nucleus|Çekirdeğin yarıçapı|R=1.2\\,\\text{fm}\\;A^{«1/3»}§1/2;1;3
part-1.3|Law of decay|Bozunma yasası|N=N_0\\left(«\\tfrac12»\\right)^{t/T_{1/2}}§e;2;\\tfrac13
part-2.3|Beta decay|Beta bozunması|n\\to p+e^-+«\\bar\\nu_e»§\\nu_e;\\gamma;\\pi^0
part-2.4|Annihilation|Yok oluş|e^-+e^+\\to«\\gamma+\\gamma»§\\gamma;e^-;\\nu
part-2.6#1|Mass from the Higgs field|Higgs alanından kütle|m=\\frac{y\\,«v»}{\\sqrt2}§c;e;h
force-1.2|Reach of a force|Kuvvetin erişimi|R\\approx\\frac{\\hbar}{«m»\\,c}§q;r;E
force-2.1|Fine-structure constant|İnce yapı sabiti|\\alpha=\\frac{k_ee^2}{\\hbar c}\\approx\\frac{1}{«137»}§13.6;1836;273
force-2.3|Inside beta decay|Beta bozunmasının içi|d\\to u+«W^-»§W^+;\\gamma;g
force-2.2|Potential between two quarks|İki kuark arasındaki potansiyel|V=-\\frac43\\frac{\\alpha_s\\hbar c}{r}+«\\sigma r»§\\sigma/r;r^2;0
force-4.1|Sum over all ways|Bütün yolların toplamı|K=\\sum_{\\text{ways}}e^{i«S»/\\hbar}§E;t;L`],
['c1', ['Relativity and cosmos', 'Görelilik ve evren'], `
cosmos-1.2|The stretch factor|Uzama çarpanı|\\gamma=\\frac{1}{\\sqrt{1-«v^2/c^2»}}§v/c;c^2/v^2;v^2
cosmos-1.2|Time dilation|Zaman genişlemesi|\\Delta t=«\\gamma»\\,\\Delta\\tau§1/\\gamma;c;\\gamma^2
cosmos-1.1#1|How speeds add|Hızlar nasıl toplanır|w=\\frac{u+v}{1+«uv/c^2»}§u/v;c^2;(u+v)/c
cosmos-1.3|Energy, momentum, mass|Enerji, momentum, kütle|E^2=(pc)^2+«(mc^2)^2»§mc^2;(mc)^2;(mv)^2
cosmos-2.1|Newton’s gravity|Newton’un kütleçekimi|F=G\\frac{m_1m_2}{«r^2»}§r;r^3;2r
cosmos-2.1#1|Escape speed|Kaçış hızı|v=\\sqrt{\\frac{«2»GM}{r}}§1;4;8
cosmos-2.2|Einstein’s field equation|Einstein’ın alan denklemi|G_{\\mu\\nu}=\\frac{8\\pi G}{«c^4»}T_{\\mu\\nu}§c^2;c;\\hbar
cosmos-2.3|Clocks at a height|Yüksekteki saatler|\\frac{\\Delta f}{f}=\\frac{g\\,h}{«c^2»}§c;2c;v^2
cosmos-2.4|Radius of a black hole|Kara deliğin yarıçapı|r_s=\\frac{«2»GM}{c^2}§1;4;8\\pi
cosmos-3.1|Hubble’s law|Hubble yasası|v=H_0\\,«d»§d^2;t;z
cosmos-3.1|Redshift|Kırmızıya kayma|«1+z»=\\frac{\\lambda_{received}}{\\lambda_{emitted}}§z;1-z;z^2
cosmos-4.5|Temperature of the early light|İlk ışığın sıcaklığı|T=T_0(«1+z»)§z;1-z;z^2
cosmos-4.4|Temperature of a black hole|Kara deliğin sıcaklığı|T=\\frac{\\hbar c^3}{8\\pi G«M»k_B}§M^2;r;1
cosmos-4.1|Distance in space-time|Uzay-zamanda uzaklık|s^2=c^2t^2«-»x^2§+;\\cdot;/
cosmos-3.4|The Planck length|Planck uzunluğu|\\ell_P=\\sqrt{\\frac{\\hbar«G»}{c^3}}§c;e;k_B`],
];
