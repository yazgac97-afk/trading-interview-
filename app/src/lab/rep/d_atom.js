// Facts about shells, orbitals and hydrogen. question en | question tr | answer (number, or text en~tr) | wrong answers | memory line en | tr
const T = (t) => t.trim().split('\n').map((l) => l.split('|'));
export const SHELL = [
['sh1', ['Shells', 'Kabuklar'], T(`
How many electrons fit into shell 1 (K)?|1. kabuğa (K) kaç elektron sığar?|2|8;1;4|2n²: 2 × 1|2n²: 2 × 1
How many electrons fit into shell 2 (L)?|2. kabuğa (L) kaç elektron sığar?|8|2;18;10|2n²: 2 × 4|2n²: 2 × 4
How many electrons fit into shell 3 (M)?|3. kabuğa (M) kaç elektron sığar?|18|8;32;10|2n²: 2 × 9|2n²: 2 × 9
How many electrons fit into shell 4 (N)?|4. kabuğa (N) kaç elektron sığar?|32|18;50;16|2n²: 2 × 16|2n²: 2 × 16
How many orbitals has shell 2?|2. kabukta kaç orbital vardır?|4|8;2;3|n²: one s and three p|n²: bir s, üç p
How many orbitals has shell 3?|3. kabukta kaç orbital vardır?|9|18;3;5|n²: 1 + 3 + 5|n²: 1 + 3 + 5
How many orbitals has shell 4?|4. kabukta kaç orbital vardır?|16|32;4;7|n²: 1 + 3 + 5 + 7|n²: 1 + 3 + 5 + 7
How many subshells has shell 3?|3. kabukta kaç alt kabuk vardır?|3|9;2;4|As many as n: s, p, d|n kadar: s, p, d`)],
['sh2', ['Subshells: letters and places', 'Alt kabuk: harf ve yer'], T(`
Which letter has l = 0?|l = 0 hangi harf?|s|p;d;f|s is a sphere|s bir küredir (sphere)
Which letter has l = 1?|l = 1 hangi harf?|p|s;d;f|p like a propeller with two blades|p, iki kanatlı pervane
Which letter has l = 2?|l = 2 hangi harf?|d|s;p;f|d like a four-leaf clover|d, dört yapraklı yonca
Which letter has l = 3?|l = 3 hangi harf?|f|s;p;d|After d the alphabet goes on: e is left out|d'den sonra alfabe sürer, e atlanır
How many orbitals has a p subshell?|p alt kabuğunda kaç orbital vardır?|3|6;1;5|2l + 1: along x, y and z|2l + 1: x, y, z boyunca
How many orbitals has a d subshell?|d alt kabuğunda kaç orbital vardır?|5|10;3;7|2l + 1 = 5|2l + 1 = 5
How many orbitals has an f subshell?|f alt kabuğunda kaç orbital vardır?|7|14;5;9|2l + 1 = 7|2l + 1 = 7
How many electrons fit into an s subshell?|s alt kabuğuna kaç elektron sığar?|2|1;6;8|One orbital, two spins|Bir orbital, iki spin
How many electrons fit into a p subshell?|p alt kabuğuna kaç elektron sığar?|6|3;2;10|Three orbitals, two spins|Üç orbital, iki spin
How many electrons fit into a d subshell?|d alt kabuğuna kaç elektron sığar?|10|5;6;14|Five orbitals: the ten transition metals of a row|Beş orbital: bir sıradaki on geçiş metali
How many electrons fit into an f subshell?|f alt kabuğuna kaç elektron sığar?|14|7;10;18|Seven orbitals: the fourteen lanthanides|Yedi orbital: on dört lantanit`)],
['sh3', ['What fills next?', 'Sonra hangisi dolar?'], T(`
Which subshell fills after 1s?|1s'ten sonra hangisi dolar?|2s|2p;3s;1p|1p does not exist|1p diye bir şey yoktur
Which subshell fills after 2s?|2s'ten sonra hangisi dolar?|2p|3s;2d;3p|Boron to neon|Bor'dan neon'a
Which subshell fills after 2p?|2p'den sonra hangisi dolar?|3s|2d;3p;3d|A new row starts with s|Yeni sıra s ile başlar
Which subshell fills after 3s?|3s'ten sonra hangisi dolar?|3p|3d;4s;4p|Aluminium to argon|Alüminyum'dan argon'a
Which subshell fills after 3p?|3p'den sonra hangisi dolar?|4s|3d;4p;3f|4s is cheaper than 3d: potassium, calcium|4s, 3d'den ucuzdur: potasyum, kalsiyum
Which subshell fills after 4s?|4s'ten sonra hangisi dolar?|3d|4p;4d;5s|Scandium to zinc|Skandiyum'dan çinko'ya
Which subshell fills after 3d?|3d'den sonra hangisi dolar?|4p|4d;5s;4f|Gallium to krypton|Galyum'dan kripton'a
Which subshell fills after 4p?|4p'den sonra hangisi dolar?|5s|4d;4f;5p|Rubidium starts a new row|Rubidyum yeni sıra açar
Which subshell fills after 5s?|5s'ten sonra hangisi dolar?|4d|5p;4f;5d|Yttrium to cadmium|İtriyum'dan kadmiyum'a
Which subshell fills after 4d?|4d'den sonra hangisi dolar?|5p|4f;5d;6s|Indium to xenon|İndiyum'dan ksenon'a
Which subshell fills after 5p?|5p'den sonra hangisi dolar?|6s|4f;5d;6p|Caesium starts a new row|Sezyum yeni sıra açar
Which subshell fills after 6s?|6s'ten sonra hangisi dolar?|4f|5d;6p;5f|The lanthanides|Lantanitler
Which subshell fills after 4f?|4f'ten sonra hangisi dolar?|5d|6p;5f;6d|Hafnium to mercury|Hafniyum'dan cıva'ya
Which subshell fills after 5d?|5d'den sonra hangisi dolar?|6p|5f;6d;7s|Thallium to radon|Talyum'dan radon'a`)],
['sh4', ['Rules and names', 'Kural ve isimler'], T(`
Two electrons never share all four numbers. Name of the rule?|İki elektronun dört sayısı birden aynı olamaz. Kuralın adı?|Pauli exclusion~Pauli dışarlama|Hund's rule~Hund kuralı;Aufbau~Aufbau ilkesi;Born's rule~Born kuralı|Two to an orbital, back to back|Bir orbitalde iki kişi, sırt sırta
Electrons first sit alone with parallel spins. Name of the rule?|Elektronlar önce tek tek, spinleri paralel oturur. Kuralın adı?|Hund's rule~Hund kuralı|Pauli exclusion~Pauli dışarlama;Aufbau~Aufbau ilkesi;Zeeman effect~Zeeman olayı|Like strangers on a bus: everyone takes an empty bench first|Otobüsteki yabancılar gibi: herkes önce boş bank seçer
The cheapest places fill first. Name of the principle?|En ucuz yerler önce dolar. İlkenin adı?|Aufbau~Aufbau ilkesi|Hund's rule~Hund kuralı;Pauli exclusion~Pauli dışarlama;Bohr model~Bohr modeli|Aufbau is German for building up|Aufbau, Almanca “kuruluş” demektir
Which quantum number sets the size and most of the energy?|Boyutu ve enerjinin çoğunu hangi sayı belirler?|n|l;m;s|n for the number of the shell|n, kabuğun numarasıdır
Which quantum number sets the shape?|Biçimi hangi sayı belirler?|l|n;m;s|l = 0 ball, l = 1 dumbbell|l = 0 top, l = 1 halter
Which quantum number sets the direction?|Yönü hangi sayı belirler?|m|n;l;s|m as in magnet: it shows in a field|m, mıknatıs gibi: alanda görünür
Which values can m take for l = 2?|l = 2 için m hangi değerleri alır?|−2 to +2~−2 ile +2 arası|0 to 2~0 ile 2 arası;−1 to +1~−1 ile +1 arası;only 2~yalnız 2|Five steps for five d orbitals|Beş d orbitali için beş basamak
How many silent spheres has 2s?|2s'te kaç sessiz küre vardır?|1|0;2;3|n − l − 1|n − l − 1
How many silent spheres has 3s?|3s'te kaç sessiz küre vardır?|2|1;3;0|n − l − 1|n − l − 1
How many silent spheres has 2p?|2p'de kaç sessiz küre vardır?|0|1;2;3|Its one zero surface is a plane|Tek sıfır yüzeyi bir düzlemdir`)],
];
export const HYD = [
['hy1', ['Levels of hydrogen', 'Hidrojenin düzeyleri'], T(`
Energy of hydrogen, n = 1?|Hidrojende n = 1 enerjisi?|−13.6 eV|−3.4 eV;−27.2 eV;13.6 eV|The one number to keep|Akılda tutulacak tek sayı
Energy of hydrogen, n = 2?|Hidrojende n = 2 enerjisi?|−3.4 eV|−6.8 eV;−13.6 eV;−1.51 eV|13.6 over 4|13.6 bölü 4
Energy of hydrogen, n = 3?|Hidrojende n = 3 enerjisi?|−1.51 eV|−4.53 eV;−3.4 eV;−0.85 eV|13.6 over 9|13.6 bölü 9
Energy of hydrogen, n = 4?|Hidrojende n = 4 enerjisi?|−0.85 eV|−3.4 eV;−1.51 eV;−0.54 eV|13.6 over 16, half of 1.7|13.6 bölü 16, 1.7'nin yarısı
Energy to free the electron from the ground state?|Elektronu taban durumundan koparma enerjisi?|13.6 eV|10.2 eV;3.4 eV;27.2 eV|From −13.6 up to zero|−13.6'dan sıfıra
Energy from n = 1 to n = 2?|n = 1'den n = 2'ye çıkma enerjisi?|10.2 eV|3.4 eV;13.6 eV;12.1 eV|13.6 − 3.4|13.6 − 3.4
Energy from n = 1 to n = 3?|n = 1'den n = 3'e çıkma enerjisi?|12.1 eV|10.2 eV;1.89 eV;13.6 eV|13.6 − 1.51|13.6 − 1.51
Energy from n = 3 to n = 2?|n = 3'ten n = 2'ye inerken enerji?|1.89 eV|2.55 eV;10.2 eV;3.4 eV|The red of hydrogen|Hidrojenin kırmızısı
Bohr radius?|Bohr yarıçapı?|0.053 nm|0.53 nm;1.24 nm;0.0053 nm|Half an ångström|Yarım ångström
Size of the n = 2 state?|n = 2 durumunun boyu?|4 a₀|2 a₀;a₀;8 a₀|Grows with n²|n² ile büyür`)],
['hy2', ['Series and lines', 'Seriler ve çizgiler'], T(`
Jumps down to n = 1 are called?|n = 1'e inişlerin adı?|Lyman|Balmer;Paschen;Brackett|All ultraviolet|Hepsi morötesi
Jumps down to n = 2 are called?|n = 2'ye inişlerin adı?|Balmer|Lyman;Paschen;Brackett|The visible ones: Balmer for the balcony|Görünür olanlar: Balmer, balkondan görünür
Jumps down to n = 3 are called?|n = 3'e inişlerin adı?|Paschen|Balmer;Lyman;Brackett|Infrared|Kızılötesi
Which light is the Lyman series?|Lyman serisi hangi ışıktır?|ultraviolet~morötesi|visible~görünür;infrared~kızılötesi;X-rays~röntgen|At least 10.2 eV|En az 10.2 eV
Wavelength of H-alpha (3 → 2)?|H-alfa (3 → 2) dalga boyu?|656 nm|486 nm;434 nm;121.6 nm|The red glow of nebulae|Bulutsuların kızıl parıltısı
Wavelength of H-beta (4 → 2)?|H-beta (4 → 2) dalga boyu?|486 nm|656 nm;434 nm;410 nm|Blue-green|Mavi-yeşil
Wavelength of H-gamma (5 → 2)?|H-gama (5 → 2) dalga boyu?|434 nm|486 nm;410 nm;656 nm|Violet-blue|Morumsu mavi
Wavelength of H-delta (6 → 2)?|H-delta (6 → 2) dalga boyu?|410 nm|434 nm;486 nm;397 nm|Violet, at the edge of seeing|Mor, görmenin sınırında
Wavelength of Lyman-alpha (2 → 1)?|Lyman-alfa (2 → 1) dalga boyu?|121.6 nm|91.2 nm;656 nm;102.6 nm|1240 over 10.2|1240 bölü 10.2
Shortest wavelength of hydrogen (Lyman limit)?|Hidrojenin en kısa dalga boyu (Lyman sınırı)?|91.2 nm|121.6 nm;364.6 nm;13.6 nm|1240 over 13.6|1240 bölü 13.6
Radio wave of cold hydrogen in space?|Uzaydaki soğuk hidrojenin radyo dalgası?|21 cm|21 nm;1.9 mm;2.1 m|The two spins flip against each other|İki spin birbirine göre döner`)],
];
// hooks for the signs that do not follow from the English name
export const ELH = { Na: ['natrium', 'natrium'], K: ['kalium', 'kalium: potasyum'], Fe: ['ferrum', 'ferrum: demir'], Cu: ['cuprum', 'cuprum: bakır'], Ag: ['argentum', 'argentum: gümüş'], Sn: ['stannum', 'stannum: kalay'], Sb: ['stibium', 'stibium: antimon'], Au: ['aurum', 'aurum: altın'], Hg: ['hydrargyrum, liquid silver', 'hydrargyrum: sıvı gümüş, cıva'], Pb: ['plumbum', 'plumbum: kurşun'], W: ['wolfram', 'wolfram: volfram'], C: ['six electrons: coal, diamond, life', 'altı elektron: kömür, elmas, yaşam'], N: ['nitrogen: four fifths of the air', 'nitrojen: havanın beşte dördü'], O: ['eight: o like an eight with one ring', 'sekiz: tek halkalı bir sekiz gibi o'], He: ['helios, the Sun: it was found there first', 'helios, Güneş: ilk orada bulundu'], Ne: ['neos, new: the red of the signs', 'neos, yeni: tabelaların kırmızısı'], H: ['one proton, one electron', 'bir proton, bir elektron'], Si: ['the sand and the chip', 'kum ve çip'], U: ['the last one found in nature in large amounts', 'doğada bolca bulunan sonuncusu'], Cs: ['its flip defines the second', 'titreşimi saniyeyi tanımlar'], P: ['the light bearer, it glows', 'ışık taşıyan, parlar'], Cl: ['the smell of the swimming pool', 'havuzun kokusu'], Ca: ['bones and chalk', 'kemik ve tebeşir'], Ti: ['light and strong: aircraft and bones', 'hafif ve sağlam: uçak ve kemik'], Ni: ['the coin', 'bozuk para'], Br: ['one of two liquids in the table', 'tablodaki iki sıvıdan biri'], I: ['the thyroid needs it', 'tiroit ona muhtaç'], Li: ['the battery', 'pil'], Al: ['foil and aircraft', 'folyo ve uçak'], S: ['yellow, smells of eggs', 'sarı, yumurta kokar'], Mg: ['burns with white light', 'beyaz ışıkla yanar'], F: ['toothpaste, the greediest of all', 'diş macunu, en açgözlü olan'], B: ['five, boron glass in the kitchen', 'beş, mutfaktaki borcam'], Be: ['windows for X-rays', 'röntgen penceresi'], Ar: ['argos, lazy', 'argos, tembel'], Pu: ['after Pluto, as uranium after Uranus', 'Plüton\'dan; uranyum da Uranüs\'ten'], Np: ['after Neptune, next to uranium', 'Neptün\'den, uranyumun yanında'], Rn: ['rises from the cellar', 'bodrumdan sızar'], Ra: ['the glowing watch hands of old', 'eski saatlerin parlayan kolları'], Po: ['Marie Curie\'s Poland', 'Marie Curie\'nin Polonya\'sı'] };
