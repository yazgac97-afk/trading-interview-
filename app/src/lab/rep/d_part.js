// Particles, forces, nuclei.
const T = (t) => t.trim().split('\n').map((l) => l.split('|'));
// id | sign | name en | tr | charge | spin | family | generation | mass | quarks | line en | line tr
export const PT = T(`
u|u|up quark|yukarı kuark|+2/3|1/2|quark|1|2.2 MeV||Two of them in each proton|Her protonda iki tane
d|d|down quark|aşağı kuark|−1/3|1/2|quark|1|4.7 MeV||Two of them in each neutron|Her nötronda iki tane
c|c|charm quark|tılsım kuarkı|+2/3|1/2|quark|2|1.27 GeV||Found in November 1974|Kasım 1974'te bulundu
s|s|strange quark|garip kuark|−1/3|1/2|quark|2|93 MeV||Lives in kaons|Kaonlarda yaşar
t|t|top quark|üst kuark|+2/3|1/2|quark|3|173 GeV||As heavy as a gold atom|Bir altın atomu kadar ağır
b|b|bottom quark|alt kuark|−1/3|1/2|quark|3|4.2 GeV||Lives long enough to leave a gap|Bir boşluk bırakacak kadar uzun yaşar
e|e^-|electron|elektron|−1|1/2|lepton|1|0.511 MeV||All of chemistry|Bütün kimya
mu|\\mu^-|muon|müon|−1|1/2|lepton|2|105.7 MeV||A heavy electron, from the sky|Gökten gelen ağır bir elektron
ta|\\tau^-|tau|tau|−1|1/2|lepton|3|1.78 GeV||Heavier than a proton|Protondan ağır
ne|\\nu_e|electron neutrino|elektron nötrinosu|0|1/2|lepton|1|< 1 eV||Billions pass through your thumb each second|Her saniye başparmağından milyarlarcası geçer
nm|\\nu_\\mu|muon neutrino|müon nötrinosu|0|1/2|lepton|2|< 1 eV||Born together with a muon|Müonla birlikte doğar
nt|\\nu_\\tau|tau neutrino|tau nötrinosu|0|1/2|lepton|3|< 1 eV||The last lepton to be seen, in 2000|Görülen son lepton, 2000'de
ph|\\gamma|photon|foton|0|1|boson||0||Carries the electromagnetic force|Elektromanyetik kuvveti taşır
gl|g|gluon|gluon|0|1|boson||0||Glues quarks, and itself|Kuarkları ve kendini yapıştırır
w|W^\\pm|W boson|W bozonu|±1|1|boson||80.4 GeV||Turns a d into a u|d'yi u'ya çevirir
z|Z^0|Z boson|Z bozonu|0|1|boson||91.2 GeV||The heavy brother of the photon|Fotonun ağır kardeşi
h|H|Higgs boson|Higgs bozonu|0|0|boson||125 GeV||The only one without spin|Spini olmayan tek parçacık
p|p|proton|proton|+1|1/2|baryon||938.3 MeV|uud|Two up, one down: 2/3 + 2/3 − 1/3|İki yukarı, bir aşağı: 2/3 + 2/3 − 1/3
n|n|neutron|nötron|0|1/2|baryon||939.6 MeV|udd|One up, two down: 2/3 − 1/3 − 1/3|Bir yukarı, iki aşağı: 2/3 − 1/3 − 1/3
pp|\\pi^+|positive pion|artı pion|+1|0|meson||139.6 MeV|ud̄|Up with anti-down: 2/3 + 1/3|Yukarı ile karşı-aşağı: 2/3 + 1/3
pm|\\pi^-|negative pion|eksi pion|−1|0|meson||139.6 MeV|dū|The mirror of the positive one|Artı olanın aynası
kp|K^+|positive kaon|artı kaon|+1|0|meson||493.7 MeV|us̄|A strange quark inside|İçinde garip kuark var
la|\\Lambda^0|lambda|lambda|0|1/2|baryon||1116 MeV|uds|One of each of the three light ones|Üç hafif kuarkın her birinden bir tane
dp|\\Delta^{++}|delta plus plus|delta artı artı|+2|3/2|baryon||1232 MeV|uuu|Three equal ones: it made colour necessary|Üçü de aynı: rengi zorunlu kıldı
jp|J/\\psi|J/psi|J/psi|0|1|meson||3097 MeV|cc̄|Charm with anti-charm|Tılsım ile karşı-tılsım
po|e^+|positron|pozitron|+1|1/2|lepton|1|0.511 MeV||The antiparticle of the electron|Elektronun antiparçacığı
`);
export const PFAM = { quark: ['quark', 'kuark'], lepton: ['lepton', 'lepton'], boson: ['boson of the Standard Model', 'Standart Model bozonu'], baryon: ['baryon (three quarks)', 'baryon (üç kuark)'], meson: ['meson (quark and antiquark)', 'mezon (kuark ve antikuark)'] };
export const FORCE = [
['fo1', ['The four forces', 'Dört kuvvet'], T(`
Which particle carries the electromagnetic force?|Elektromanyetik kuvveti hangi parçacık taşır?|photon~foton|gluon~gluon;W and Z~W ve Z;graviton~graviton|Light itself is the messenger|Haberci ışığın kendisidir
Which particle carries the strong force?|Güçlü kuvveti hangi parçacık taşır?|gluon~gluon|photon~foton;W and Z~W ve Z;Higgs~Higgs|Glue|Glue, İngilizce tutkal
Which particles carry the weak force?|Zayıf kuvveti hangi parçacıklar taşır?|W and Z~W ve Z|photon~foton;gluon~gluon;pion~pion|W for weak, Z for zero charge|W, weak (zayıf); Z, zero (sıfır yük)
Which particle should carry gravity (never seen)?|Kütleçekimi hangi parçacık taşımalı (hiç görülmedi)?|graviton~graviton|photon~foton;Higgs~Higgs;gluon~gluon|Spin 2, still only an idea|Spini 2, henüz yalnız bir fikir
How strong is electromagnetism, if the strong force is 1?|Güçlü kuvvet 1 ise elektromanyetizma ne kadardır?|about 1/100~yaklaşık 1/100|about 1/10~yaklaşık 1/10;10⁻⁶|10⁻³⁸|α is 1/137|α, 1/137'dir
How strong is gravity, if the strong force is 1?|Güçlü kuvvet 1 ise kütleçekim ne kadardır?|10⁻³⁸|10⁻⁶;1/137;10⁻¹²|A fridge magnet beats the whole Earth|Bir buzdolabı mıknatısı bütün Dünya'yı yener
Reach of the strong force between nucleons?|Nükleonlar arasında güçlü kuvvetin erişimi?|about 1 fm~yaklaşık 1 fm|10⁻¹⁸ m;without end~sınırsız;1 nm|Size of a nucleon|Bir nükleon boyu
Reach of the weak force?|Zayıf kuvvetin erişimi?|10⁻¹⁸ m|about 1 fm~yaklaşık 1 fm;without end~sınırsız;10⁻³⁵ m|Its messengers are very heavy|Habercileri çok ağırdır
Reach of electromagnetism?|Elektromanyetizmanın erişimi?|without end~sınırsız|10⁻¹⁸ m;about 1 fm~yaklaşık 1 fm;1 light year~1 ışık yılı|The photon has no mass|Fotonun kütlesi yoktur
Which force holds the nucleus together?|Çekirdeği hangi kuvvet bir arada tutar?|strong~güçlü|weak~zayıf;electromagnetic~elektromanyetik;gravity~kütleçekim|Against the push of the protons|Protonların itmesine karşı
Which force holds the atom together?|Atomu hangi kuvvet bir arada tutar?|electromagnetic~elektromanyetik|strong~güçlü;weak~zayıf;gravity~kütleçekim|Plus and minus|Artı ile eksi
Which force makes beta decay?|Beta bozunmasını hangi kuvvet yapar?|weak~zayıf|strong~güçlü;electromagnetic~elektromanyetik;gravity~kütleçekim|Only it can change a quark's kind|Kuarkın türünü yalnız o değiştirir`.replace('10⁻⁶|10⁻³⁸|α', '10⁻⁶;10⁻³⁸|α'))],
['fo2', ['Who feels what', 'Kim neyi duyar'], T(`
Which forces does a neutrino feel?|Nötrino hangi kuvvetleri duyar?|weak and gravity~zayıf ve kütleçekim|all four~dördünü de;electromagnetic and weak~elektromanyetik ve zayıf;only strong~yalnız güçlü|No charge, no colour|Yükü de rengi de yok
Which forces does an electron not feel?|Elektron hangi kuvveti duymaz?|strong~güçlü|weak~zayıf;electromagnetic~elektromanyetik;gravity~kütleçekim|It has no colour|Rengi yoktur
Who feels all four forces?|Dört kuvveti birden kim duyar?|quarks~kuarklar|electrons~elektronlar;neutrinos~nötrinolar;photons~fotonlar|Charge, colour, weak charge and mass|Yük, renk, zayıf yük ve kütle
What is the charge of the strong force called?|Güçlü kuvvetin yüküne ne denir?|colour~renk|flavour~çeşni;spin~spin;charm~tılsım|Red, green, blue make white|Kırmızı, yeşil, mavi beyaz yapar
Theory of electromagnetism and quanta?|Elektromanyetizmanın kuantum kuramı?|QED|QCD;GR~GR;BCS|ElectroDynamics|ElektroDinamik
Theory of the strong force?|Güçlü kuvvetin kuramı?|QCD|QED;GR~GR;BCS|C for colour|C, colour (renk)
Theory of gravity?|Kütleçekim kuramı?|general relativity~genel görelilik|QED;QCD;the Standard Model~Standart Model|The only one without quanta so far|Henüz kuantumu olmayan tek kuram
How many gluons are there?|Kaç çeşit gluon vardır?|8|3;1;9|3 × 3 − 1|3 × 3 − 1
How many quark kinds (flavours)?|Kaç kuark çeşidi vardır?|6|3;8;4|Three pairs|Üç çift
How many leptons (without antiparticles)?|Kaç lepton vardır (antiparçacıksız)?|6|3;4;12|Three charged, three neutrinos|Üçü yüklü, üçü nötrino
Spin of all matter particles?|Bütün madde parçacıklarının spini?|1/2|0;1;2|Fermions: they take up space|Fermiyon: yer kaplarlar
Spin of the force carriers in the Standard Model?|Standart Model'de kuvvet taşıyıcılarının spini?|1|1/2;0;2|Bosons like company|Bozonlar kalabalığı sever`)],
['fo3', ['Nucleus and decay', 'Çekirdek ve bozunma'], T(`
What is an alpha particle?|Alfa parçacığı nedir?|helium nucleus~helyum çekirdeği|electron~elektron;photon~foton;proton~proton|Two protons, two neutrons|İki proton, iki nötron
What is beta minus radiation?|Beta eksi ışını nedir?|electron~elektron|helium nucleus~helyum çekirdeği;photon~foton;neutron~nötron|Born when a neutron becomes a proton|Nötron protona dönüşürken doğar
What is gamma radiation?|Gama ışını nedir?|photon~foton|electron~elektron;neutron~nötron;helium nucleus~helyum çekirdeği|The nucleus relaxes|Çekirdek rahatlar
What does alpha decay do to Z?|Alfa bozunması Z'yi nasıl değiştirir?|−2|+1;−1;−4|Two protons leave|İki proton gider
What does alpha decay do to A?|Alfa bozunması A'yı nasıl değiştirir?|−4|−2;0;+1|Four nucleons leave|Dört nükleon gider
What does beta minus decay do to Z?|Beta eksi bozunması Z'yi nasıl değiştirir?|+1|−1;−2;0|One proton more|Bir proton fazla
What stops alpha rays?|Alfa ışınını ne durdurur?|a sheet of paper~bir kâğıt|a metre of concrete~bir metre beton;centimetres of lead~santimlerce kurşun;nothing~hiçbir şey|Large and heavily charged|İri ve çok yüklü
Which nucleus is bound most firmly per nucleon?|Nükleon başına en sıkı bağlı çekirdek?|nickel-62~nikel-62|uranium-235~uranyum-235;helium-4~helyum-4;gold-197~altın-197|Right beside iron|Demirin hemen yanı
Binding energy per nucleon, typical?|Nükleon başına tipik bağlanma enerjisi?|8 MeV|8 eV;0.5 MeV;80 MeV|About one percent of the mass|Kütlenin yaklaşık yüzde biri
Energy of one uranium fission?|Bir uranyum bölünmesinin enerjisi?|200 MeV|2 MeV;17.6 MeV;200 eV|0.9 MeV for each of 235|235'in her biri için 0.9 MeV
Energy of deuterium–tritium fusion?|Döteryum–trityum kaynaşmasının enerjisi?|17.6 MeV|200 MeV;2.2 MeV;0.5 MeV|80% of it flies off with the neutron|%80'i nötronla uçar
Half-life of carbon-14?|Karbon-14'ün yarı ömrü?|5730 years~5730 yıl|30 years~30 yıl;8 days~8 gün;4.5 billion years~4.5 milyar yıl|The clock of archaeologists|Arkeologların saati
Half-life of uranium-238?|Uranyum-238'in yarı ömrü?|4.5 billion years~4.5 milyar yıl|5730 years~5730 yıl;700 million years~700 milyon yıl;24 000 years~24 000 yıl|As old as the Earth|Dünya'nın yaşı kadar
Life of a free neutron (mean)?|Serbest nötronun ortalama ömrü?|15 minutes~15 dakika|2 µs;5730 years~5730 yıl;for ever~sonsuz|About 880 seconds|Yaklaşık 880 saniye
Mean life of a muon?|Müonun ortalama ömrü?|2.2 µs|15 minutes~15 dakika;26 ns;10⁻²⁵ s|Yet it comes down from the sky|Yine de gökten yere iner`)],
];
