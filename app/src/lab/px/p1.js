// Paradoxes, part 1: motion, fluids, heat and time.
// @id group state | T title | H hook | S what it says | C why it clashes | A the way out | W who and when | U what it taught | X sources ; lessons ; 3D scene.   Each line: English | Turkish
export const P1 = String.raw`
@achil mo s
T Achilles and the tortoise | Aşil ile kaplumbağa
H The fast runner can never catch the slow one. | Hızlı koşan yavaşı asla yakalayamaz.
S The tortoise gets a head start. When Achilles reaches the place where it was, it has crept on a little. When he reaches that place, it has crept on again. And so on without end. | Kaplumbağa önden başlar. Aşil onun bulunduğu yere varınca o biraz ilerlemiştir. Oraya da varınca yine ilerlemiştir. Bu böyle sonsuza kadar gider.
C Endlessly many steps, so he should need endless time. Yet anyone can overtake a tortoise. | Sonsuz sayıda adım, demek ki sonsuz zaman gerekir. Oysa kaplumbağayı herkes geçer.
A Endlessly many steps can add up to a finite time, because each step is shorter than the one before. With ten times the speed and a lead of 100 m he draws level after $100+10+1+\dots=111.1$ m. | Sonsuz adımın toplamı sonlu olabilir, çünkü her adım öncekinden kısadır. On kat hızlıysa ve kaplumbağa 100 m öndeyse $100+10+1+\dots=111.1$ m sonra yetişir.
W One of the paradoxes of Zeno of Elea, known to us through Aristotle. | Elealı Zenon'un paradokslarından biri; bize Aristoteles aktardı.
U Sums with endlessly many terms: the idea under every integral. | Sonsuz terimli toplamlar: her integralin altındaki fikir.
X L ; math-3.4 ; track

@dicho mo s
T Half the way first | Önce yolun yarısı
H Before you arrive you must do half. Before that, a quarter. So you never start. | Varmadan önce yarısını gitmelisin. Ondan önce çeyreğini. Demek ki hiç başlayamazsın.
S To cross a room you first cross half of it, before that a quarter, before that an eighth. There is no first step. | Bir odayı geçmek için önce yarısını, ondan önce çeyreğini, ondan önce sekizde birini geçmelisin. İlk adım diye bir şey yoktur.
C A walk without a first step cannot begin. Still you cross the room. | İlk adımı olmayan yürüyüş başlayamaz. Ama odayı geçiyorsun.
A Cutting a path into endlessly many pieces does not make it longer: $\frac12+\frac14+\frac18+\dots=1$. Motion does not have to visit the pieces one after another like a list. | Yolu sonsuz parçaya bölmek onu uzatmaz: $\frac12+\frac14+\frac18+\dots=1$. Hareket, bu parçaları bir liste gibi tek tek dolaşmak zorunda değildir.
W Zeno of Elea, through Aristotle. | Elealı Zenon, Aristoteles'in aktarımıyla.
U The limit: what a sum gets closer and closer to. | Limit: bir toplamın gittikçe yaklaştığı değer.
X L ; math-3.4 math-3.1 ; slope

@arrow mo s
T The flying arrow stands still | Uçan ok durur
H At every instant the arrow is in one place. When does it move? | Ok her anda tek bir yerdedir. Peki ne zaman hareket eder?
S Freeze a flying arrow at one instant. It fills exactly its own place and does not move. The next instant is the same. | Uçan oku bir anda dondur. Tam kendi yerini kaplar, kımıldamaz. Sonraki anda da öyle.
C If it rests at every instant, it never moves. | Her anda duruyorsa hiç hareket etmiyor demektir.
A One photo cannot show speed. Speed compares two close instants: $v=\frac{dx}{dt}$ is what the ratio tends to when the gap shrinks. An arrow has a speed at an instant although it covers no distance in it. | Tek fotoğraf hızı gösteremez. Hız iki yakın anı karşılaştırır: $v=\frac{dx}{dt}$, aralık küçülürken oranın gittiği değerdir. Ok bir anda yol almaz ama o anda bir hızı vardır.
W Zeno of Elea, through Aristotle. | Elealı Zenon, Aristoteles'in aktarımıyla.
U The derivative. Quantum mechanics goes one step further: place and speed are not both sharp. | Türev. Kuantum mekaniği bir adım daha atar: yer ile hız aynı anda keskin değildir.
X L ; math-3.1 qm-2.4 ; slope

@rows mo s
T The moving rows | Hareketli sıralar
H Half the time is equal to the whole time. | Zamanın yarısı bütününe eşittir.
S Two rows of soldiers march past each other and past a third row that stands. In the same time a soldier passes one standing man but two marching men. | İki asker sırası birbirinin ve duran bir sıranın önünden geçer. Aynı sürede bir asker, duranlardan bir kişiyi, yürüyenlerden iki kişiyi geçer.
C So one and the same time would be both one step and two steps long. | Öyleyse aynı süre hem bir adım hem iki adım uzunluğunda olur.
A Speed is always speed against something. Against the other marching row it is twice as large. Nothing is wrong with the time. | Hız hep bir şeye göredir. Karşıdan yürüyen sıraya göre iki katıdır. Zamanda bir sorun yoktur.
W Zeno of Elea, through Aristotle. | Elealı Zenon, Aristoteles'in aktarımıyla.
U Relative speed. Einstein later found that even this simple sum fails near the speed of light. | Bağıl hız. Einstein sonradan, ışık hızına yakın bu basit toplamın bile tutmadığını buldu.
X L ; cosmos-1.1 ; track

@place mo s
T The place of a place | Yerin yeri
H If everything is somewhere, where is “somewhere”? | Her şey bir yerdeyse, o “yer” nerede?
S Everything that exists has a place. A place exists too. So the place has a place, and that one again. | Var olan her şeyin bir yeri vardır. Yer de vardır. Öyleyse yerin de bir yeri, onun da bir yeri vardır.
C An endless chain, and no end that holds it up. | Sonsuz bir zincir; onu tutan bir uç yok.
A Place is not a thing that sits somewhere. It is a relation: how far, in which direction, seen from what. | Yer, bir yerde duran bir nesne değildir. Bir ilişkidir: neye göre, ne kadar uzakta, hangi yönde.
W Zeno of Elea, through Aristotle. | Elealı Zenon, Aristoteles'in aktarımıyla.
U Every coordinate needs an origin that you choose. Physics must not depend on that choice. | Her koordinat, senin seçtiğin bir başlangıç noktası ister. Fizik bu seçime bağlı olmamalıdır.
X L ; force-3.1 cosmos-1.1

@millet mo s
T The grain of millet | Darı tanesi
H One grain falls in silence, a sack makes noise. | Bir tane sessiz düşer, bir çuval gürültü yapar.
S A bushel of millet makes a noise when it falls. Then each grain must make its part of the noise. But one grain makes none. | Bir ölçek darı düşünce ses çıkarır. O zaman her tane sesin kendi payını çıkarmalıdır. Ama tek tane ses çıkarmaz.
C Nothing plus nothing plus nothing should not become something. | Hiç artı hiç artı hiç, bir şey etmemeli.
A One grain does make a sound. It is only below what the ear can notice. Senses and instruments have a threshold. | Tek tane de ses çıkarır. Yalnızca kulağın fark edebileceğinin altındadır. Duyuların ve ölçü aletlerinin bir eşiği vardır.
W Zeno of Elea, through Aristotle. | Elealı Zenon, Aristoteles'in aktarımıyla.
U “I measure nothing” does not mean “there is nothing”. Detectors for single photons are built to pass this threshold. | “Ölçemiyorum”, “yok” demek değildir. Tek foton dedektörleri bu eşiği aşmak için yapılır.
X L ; qm-1.2 ; detector

@force mo s
T The force that nothing stops | Durdurulamaz kuvvet
H It meets the thing that nothing moves. What happens? | Yerinden oynamaz şeyle karşılaşır. Ne olur?
S An unstoppable force hits an immovable object. | Durdurulamaz bir kuvvet, yerinden oynatılamaz bir cisme çarpar.
C If the object moves, it was not immovable. If it stays, the force was not unstoppable. | Cisim oynarsa oynatılamaz değilmiş. Oynamazsa kuvvet durdurulamaz değilmiş.
A Both cannot exist in the same world. A single force larger than every resistance rules out a resistance larger than every force. And in physics nothing is immovable: $F=ma$ moves every mass a little. | İkisi aynı dünyada var olamaz. Her dirençten büyük bir kuvvet varsa, her kuvvetten büyük bir direnç yoktur. Zaten fizikte oynatılamaz cisim yoktur: $F=ma$ her kütleyi biraz oynatır.
U First check whether the two assumptions can stand together at all. | Önce iki varsayımın bir arada durup duramayacağına bak.
X L ; phys-1.2

@wheel mo s
T Aristotle's wheel | Aristoteles'in tekerleği
H Two circles of different size roll equally far in one turn. | Farklı büyüklükte iki çember, bir turda aynı yolu gider.
S A small circle is painted on a wheel. The wheel turns once. Both circles moved the same distance. | Tekerleğin üzerine küçük bir çember çizili. Tekerlek bir tur atar. İki çember de aynı yolu gitmiştir.
C Then both should have the same circumference. They do not. | O zaman çevreleri eşit olmalı. Değil.
A Only the outer circle rolls. The inner one rolls and is dragged along at the same time. Its points do not touch the line one by one; it slips. | Yalnız dıştaki çember yuvarlanır. İçteki hem yuvarlanır hem sürüklenir. Noktaları çizgiye tek tek değmez; kayar.
W Described in a work that was handed down under Aristotle's name. | Aristoteles'in adıyla aktarılan bir eserde anlatılır.
U Rolling without slipping is a condition: $v=\omega r$ holds for one radius only. | Kaymadan yuvarlanma bir koşuldur: $v=\omega r$ yalnız bir yarıçap için tutar.
X L ; math-2.1 ; wheel

@coin mo s
T The coin that turns twice | İki kez dönen para
H Roll a coin once around an equal coin. It turns two times, not one. | Bir parayı eşit bir paranın çevresinde dolaştır. Bir değil iki kez döner.
S Both coins have the same circumference. Unrolled, one lap is one circumference, so one turn. | İki paranın çevresi eşittir. Açılmış haliyle bir tur bir çevredir, yani tek dönüş.
C Try it: the head on the coin stands upright twice. | Dene: paranın üstündeki baş iki kez dik durur.
A One turn comes from rolling. A second one comes from walking around a circle. The centre of the coin travels a circle of radius $2r$, and that path is twice the circumference of the coin. | Bir dönüş yuvarlanmadan gelir. İkincisi, çember etrafında dolaşmaktan. Paranın merkezi $2r$ yarıçaplı bir çember çizer; bu yol, paranın çevresinin iki katıdır.
U The same bookkeeping gives the Earth one more turn against the stars per year than there are days. And an electron needs two full turns to come back to itself. | Aynı hesap yüzünden Dünya yıldızlara göre yılda, gün sayısından bir fazla döner. Elektron ise kendine dönmek için iki tam tur ister.
X L ; math-2.1 qm-5.2 ; wheel

@archer mo s
T The archer's paradox | Okçu paradoksu
H Aimed past the target, the arrow hits it. | Hedefin yanına nişan alınan ok hedefi vurur.
S The bow stands in the way. An arrow laid on its side points a little past the target. | Yay yolun üstündedir. Yanına konan ok, hedefin biraz dışını gösterir.
C It should fly where it points. It flies to the target. | Gösterdiği yere gitmeliydi. Hedefe gider.
A The string pushes hard and the shaft bends. It snakes around the bow in a wave and straightens out behind it. The stiffness of the arrow has to fit the bow. | Kiriş sertçe iter, ok bükülür. Dalga gibi kıvrılıp yayın çevresinden dolaşır, sonra doğrulur. Okun sertliği yaya uymak zorundadır.
U A rod is never perfectly stiff. Fast cameras made the bending visible. | Hiçbir çubuk tam katı değildir. Hızlı kameralar bükülmeyi görünür yaptı.
X L ; phys-1.5 math-2.3 ; spring

@dome mo d
T Norton's dome | Norton'un kubbesi
H Newton's laws allow a ball to start rolling for no reason at all. | Newton yasaları, bir topun hiç sebepsiz yuvarlanmasına izin verir.
S A ball rests exactly on top of a dome with a special shape. Newton's equation has the answer “it stays”. It also has the answer “it stays until some moment and then rolls off”. | Özel biçimli bir kubbenin tam tepesinde bir top durur. Newton denkleminin bir çözümü “durur”dur. Bir çözümü de “bir ana kadar durur, sonra yuvarlanır”dır.
C Classical physics was supposed to fix the future completely. | Klasik fiziğin geleceği tam olarak belirlemesi gerekiyordu.
A The top of this dome is not smooth enough: its curvature jumps. There the theorem that promises one single solution does not hold. Whether such a dome counts as physics is still argued about; no atom-built dome has this shape. | Kubbenin tepesi yeterince pürüzsüz değildir: eğriliği sıçrar. Tek çözüm sözü veren teorem orada geçmez. Böyle bir kubbenin fizik sayılıp sayılmayacağı hâlâ tartışılıyor; atomlardan yapılmış hiçbir kubbe bu biçimde olamaz.
W Named after the philosopher John Norton. | Adını felsefeci John Norton'dan alır.
U An equation of motion is only as good as its conditions. | Bir hareket denklemi ancak koşulları kadar iyidir.
X L ; math-3.5 phys-1.2 ; coaster

@chalk mo s
T Painlevé's squeaking rod | Painlevé'nin gıcırdayan çubuğu
H Push a chalk over the board and the equations have no answer. | Tebeşiri tahtada it: denklemlerin cevabı kalmaz.
S A perfectly stiff rod slides over a rough floor at a slant. For certain angles and strong friction the equations give two answers, or none. | Tam katı bir çubuk, pürüzlü zeminde eğik kayar. Belli açılarda ve güçlü sürtünmede denklemler iki cevap verir, ya da hiç.
C Nature always does something. The theory says nothing. | Doğa hep bir şey yapar. Kuram hiçbir şey söylemez.
A “Perfectly stiff” is the mistake. A real rod gives way a little, sticks and jumps. That is the squeak of chalk. | Yanlış olan “tam katı” varsayımıdır. Gerçek çubuk biraz esner, takılır ve sıçrar. Tebeşirin gıcırtısı budur.
W Named after Paul Painlevé. | Adını Paul Painlevé'den alır.
U Robots, brakes and walking machines are computed with this trap in mind. | Robotlar, frenler ve yürüyen makineler bu tuzak bilinerek hesaplanır.
X L ; phys-1.2 phys-1.5

@braess mo s
T Cut the string, and the weight goes up | İpi kes, ağırlık yükselsin
H Take a support away and the load rises. | Bir desteği kaldır, yük yükselsin.
S A weight hangs on two springs joined by a short string. Two longer, slack threads run beside them. Now cut the short string. | Ağırlık, kısa bir iple birbirine bağlı iki yayda asılıdır. Yanlarında daha uzun, gevşek iki ip vardır. Şimdi kısa ipi kes.
C Fewer supports should mean that it sinks. It rises. | Destek azalınca alçalması beklenir. Yükselir.
A Before the cut the springs hang one below the other and each carries the full weight. After the cut they hang side by side and each carries half, so each stretches only half as much. | Kesmeden önce yaylar alt altadır ve her biri bütün ağırlığı taşır. Kesince yan yana kalırlar, her biri yarısını taşır ve yarı kadar uzar.
W The same effect in road networks is called Braess's paradox: a new road can slow everybody down. | Aynı etkinin yol ağlarındaki adı Braess paradoksudur: yeni bir yol herkesi yavaşlatabilir.
U Power grids, traffic, networks: more connections are not always better. | Elektrik şebekesi, trafik, ağlar: daha çok bağlantı her zaman daha iyi değildir.
X L ; phys-1.5 ; spring

@dalem fl s
T D'Alembert's paradox | D'Alembert paradoksu
H In a perfect fluid, moving costs nothing. | Kusursuz bir akışkanda ilerlemek bedavadır.
S Compute the flow of a fluid without friction around a body at steady speed. The pressure at the back pushes forward exactly as much as the pressure in front pushes back. | Sürtünmesiz bir akışkanın, sabit hızla giden bir cismin çevresinden akışını hesapla. Arkadaki basınç, öndekinin geri ittiği kadar ileri iter.
C The drag is zero. Anyone who ever put a hand out of a car window knows better. | Direnç sıfır çıkar. Elini araba camından çıkaran herkes bunun doğru olmadığını bilir.
A Real fluids stick to the surface. In a very thin layer the friction is never small, however thin the fluid is. The layer comes off at the back, leaves eddies, and the push from behind is gone. | Gerçek akışkan yüzeye yapışır. Çok ince bir tabakada sürtünme hiçbir zaman küçük değildir. Tabaka arkada kopar, girdaplar bırakır ve arkadan gelen itme kaybolur.
W Jean le Rond d'Alembert, 1752; he called it a singular paradox in 1768. Saint-Venant pointed to friction in 1847, Ludwig Prandtl found the thin layer. | Jean le Rond d'Alembert, 1752; 1768'de ona tuhaf bir paradoks dedi. Saint-Venant 1847'de sürtünmeye işaret etti, ince tabakayı Ludwig Prandtl buldu.
U The boundary layer: wings, cars, golf balls with dimples. A superfluid comes close to the perfect fluid of the paradox. | Sınır tabaka: kanat, araba, çukurlu golf topu. Süperakışkan, paradokstaki kusursuz akışkana yaklaşır.
X L,Ld ; phys-1.4 adv-4.1

@hydro fl s
T The hydrostatic paradox | Hidrostatik paradoks
H A thimble of water can lift a heavy load. | Bir yüksük su, ağır bir yükü kaldırabilir.
S Three vessels with equal floors: one wide at the top, one straight, one narrow. Fill all to the same height. | Tabanı eşit üç kap: biri yukarı doğru genişler, biri düzdür, biri daralır. Hepsini aynı yüksekliğe kadar doldur.
C The weights of the water are very different. The force on the floor is the same in all three. | Suların ağırlığı çok farklıdır. Tabana binen kuvvet üçünde de aynıdır.
A Pressure depends on depth only: $p=\rho g h$. In the wide vessel the slanted walls carry the rest. In the narrow one the walls press down and add what is missing. | Basınç yalnız derinliğe bağlıdır: $p=\rho g h$. Geniş kapta eğik duvarlar fazlayı taşır. Dar kapta duvarlar aşağı bastırıp eksiği tamamlar.
W Simon Stevin, 1586. | Simon Stevin, 1586.
U Hydraulic presses, car brakes, dams: a dam must be as thick for a narrow deep lake as for a wide one. | Hidrolik pres, araba freni, baraj: baraj, dar ama derin bir göl için de geniş göl için olduğu kadar kalın olmalıdır.
X L,Lf,C ; phys-1.4

@lift fl s
T The elevator paradox | Asansör paradoksu
H You feel heavy in the lift. The floating cork notices nothing. | Asansörde ağırlaşırsın. Yüzen mantar hiçbir şey fark etmez.
S A float in a glass of water rides up in a lift that speeds up. Everything in it gets heavier. | Bir bardak suda yüzen şamandıra, hızlanarak yükselen asansörde gider. İçindeki her şey ağırlaşır.
C So the float should sink deeper. It stays exactly where it was. | Öyleyse şamandıra daha derine batmalı. Tam olduğu yerde kalır.
A The water gets heavier too. Weight and lift grow by the same factor, and the factor cancels. A float compares densities, not weights. | Su da ağırlaşır. Ağırlık ile kaldırma kuvveti aynı oranda büyür ve oran sadeleşir. Şamandıra ağırlıkları değil yoğunlukları karşılaştırır.
U A hydrometer shows the same value on the Moon. And: acceleration and gravity feel the same, the seed of Einstein's theory of gravity. | Yoğunluk ölçer Ay'da da aynı değeri gösterir. Bir de: ivme ile kütleçekim aynı hissedilir; Einstein'ın kütleçekim kuramının tohumu budur.
X L ; cosmos-2.1

@sprink fl s
T Feynman's sprinkler | Feynman'ın fıskiyesi
H A lawn sprinkler blows and turns. Which way does it turn when it sucks? | Bahçe fıskiyesi üfleyince döner. Emince ne yana döner?
S Put an S-shaped sprinkler under water and let it suck water in instead of blowing it out. | S biçimli bir fıskiyeyi suya sok ve su püskürtmek yerine su emsin.
C “Everything reversed, so it turns backwards.” “No, the pull and the swerve of the water cancel, so it stands still.” Both sound right. | “Her şey tersine döndü, demek ki ters döner.” “Hayır, emme ile suyun savrulması birbirini götürür, durur.” İkisi de doğru gibi.
A Measured in 2024: it turns backwards, about 50 times more slowly than in normal use. The incoming jets do not meet exactly in the middle of the hub and push it round. Sucking is not blowing filmed backwards: water leaves as a beam but arrives from all sides. | 2024'te ölçüldü: ters döner, ama normaldekinden yaklaşık 50 kat yavaş. İçeri giren akımlar göbeğin tam ortasında karşılaşmaz ve onu döndürür. Emme, üflemenin geri oynatılmış filmi değildir: su demet halinde çıkar ama her yandan girer.
W Made famous by Richard Feynman. Experiment by Leif Ristroph's group in New York, 2024; a second one with many shapes followed in 2026. | Richard Feynman ünlü yaptı. Deney: New York'ta Leif Ristroph'un grubu, 2024; 2026'da birçok biçimle ikincisi geldi.
U Flow is not reversible in time as soon as there are eddies. | Girdap varsa akış zamanda geri çevrilemez.
X L,Sp ; phys-1.3 phys-3.5

@knud fl s
T Knudsen's paradox | Knudsen paradoksu
H Thin the gas, and more of it gets through. | Gazı seyrelt, daha çoğu geçsin.
S Let gas stream through a narrow channel and lower the pressure step by step. The flow for the same push gets smaller. | Gazı dar bir kanaldan geçir ve basıncı adım adım düşür. Aynı itmeye düşen akış azalır.
C At some point it grows again, although there is less and less gas. | Bir noktadan sonra yeniden artar, oysa gaz gittikçe azalmaktadır.
A Dense gas flows like honey: the molecules hinder one another. Very thin gas does not flow at all, each molecule flies alone from wall to wall. In between lies the worst case, where neither works well. | Yoğun gaz bal gibi akar: moleküller birbirini engeller. Çok seyrek gaz akmaz; her molekül duvardan duvara tek başına uçar. En kötü durum ikisinin arasındadır.
W Named after Martin Knudsen. | Adını Martin Knudsen'den alır.
U Vacuum systems, chips, gas in the pores of rock. | Vakum sistemleri, çipler, kayanın gözeneklerindeki gaz.
X L ; phys-2.5 ; gas

@stokes fl s
T Stokes's paradox | Stokes paradoksu
H Slow honey flows around a ball, but the equations refuse a long rod. | Yavaş bal bir kürenin çevresinden akar, ama denklemler uzun çubuğu kabul etmez.
S For very slow flow one drops a small term. For a ball this gives the famous law of Stokes. | Çok yavaş akışta küçük bir terim atılır. Küre için bu, ünlü Stokes yasasını verir.
C For an endlessly long rod the same step leaves no solution at all. | Sonsuz uzun bir çubuk için aynı adım hiç çözüm bırakmaz.
A The dropped term is small near the rod, but not far away, and a long rod disturbs the fluid very far out. Keep the term at a distance and the solution is back. | Atılan terim çubuğun yakınında küçüktür, uzakta değildir; uzun çubuk da akışkanı çok uzaklara kadar bozar. Terimi uzakta tutarsan çözüm geri gelir.
W George Gabriel Stokes, 1851. | George Gabriel Stokes, 1851.
U “Small” has to be small everywhere. The same care is needed in quantum perturbation theory. | “Küçük”, her yerde küçük olmalıdır. Kuantumdaki küçük düzeltmeler yöntemi de aynı dikkati ister.
X L ; math-3.5 dyn-3.1

@tea fl s
T The tea leaves | Çay yaprakları
H Stir, and the leaves gather in the middle, not at the edge. | Karıştır: yapraklar kenarda değil ortada toplanır.
S In a stirred cup everything turns. Heavy things should be thrown outwards, as in a spin dryer. | Karıştırılan fincanda her şey döner. Ağır şeyler, çamaşır sıkma makinesindeki gibi dışa savrulmalıdır.
C The leaves lie in a small heap in the centre of the bottom. | Yapraklar dibin ortasında küçük bir yığın olur.
A The water is pressed outwards and stands higher at the rim. At the bottom friction slows it down, so there the pressure from the rim wins: the water flows inwards along the floor and takes the leaves along. | Su dışa bastırılır ve kenarda yükselir. Dipte sürtünme suyu yavaşlatır, orada kenardan gelen basınç kazanır: su tabanda içeri doğru akar ve yaprakları götürür.
W Explained by Albert Einstein. | Albert Einstein açıkladı.
U The same flow makes rivers wind and separates blood cells from plasma. | Aynı akış ırmakları kıvrandırır ve kan hücrelerini plazmadan ayırmaya yarar.
X L ; phys-1.2

@up fl s
T Tea that climbs the waterfall | Şelaleyi tırmanan çay
H Pour clean water into a cup, and the leaves swim up into the pot. | Fincana temiz su dök: yapraklar yukarı, çaydanlığa çıkar.
S Clean water falls from a small height onto water with tea leaves on it. | Temiz su, üstünde çay yaprağı yüzen suya az yükseklikten dökülür.
C After a while leaves are found in the clean water above, against the stream. | Bir süre sonra yapraklar, akıntıya karşı, yukarıdaki temiz suda bulunur.
A The leaves lower the tension of the surface. The clean water above pulls with the full tension, and the skin of the water slides upwards, with the leaves on it. It works for falls of about one centimetre. | Yapraklar yüzeyin gerilimini düşürür. Yukarıdaki temiz su tam gerilimle çeker ve suyun zarı, üstündeki yapraklarla yukarı kayar. Yaklaşık bir santimetrelik düşüşlerde olur.
U A warning for laboratories: a clean vessel can be soiled from below. | Laboratuvarlar için uyarı: temiz kap aşağıdan kirlenebilir.
X L ; phys-1.4

@denny fl s
T Denny's paradox | Denny paradoksu
H Young water striders are too slow to walk on water. They walk. | Yavru su kaydıran, suda yürümek için fazla yavaştır. Yürür.
S An insect on water was thought to push itself off by making small waves. Waves only arise if the leg moves faster than 0.23 m/s. | Su üstündeki böceğin küçük dalgalar yaparak kendini ittiği sanılıyordu. Dalga ancak bacak 0.23 m/s'den hızlıysa oluşur.
C The legs of the young ones are slower. So they make no waves, and should not get anywhere. | Yavruların bacağı daha yavaştır. Dalga yapamazlar; öyleyse ilerleyememeleri gerekir.
A The assumption was wrong. The push goes into small eddies under the surface, like an oar. Waves are not needed. | Varsayım yanlıştı. İtme, kürekte olduğu gibi yüzeyin altındaki küçük girdaplara gider. Dalga gerekmez.
W Named after Mark Denny. | Adını Mark Denny'den alır.
U If an animal breaks your law of nature, check the law. Small walking robots on water use the same push. | Bir hayvan doğa yasanı çiğniyorsa yasayı gözden geçir. Suda yürüyen küçük robotlar aynı itmeyi kullanır.
X L,Ly ; phys-1.3

@demon he s
T Maxwell's demon | Maxwell'in cini
H A tiny doorman makes hot and cold without any work. | Minik bir kapıcı, iş yapmadan sıcak ile soğuk üretir.
S A box of gas has a wall with a small door. A clever being lets fast molecules to the right and slow ones to the left. | Gaz dolu kutunun ortasında küçük kapılı bir duvar var. Akıllı bir varlık hızlı molekülleri sağa, yavaşları sola geçirir.
C One side gets hot, the other cold, without work. The second law forbids exactly that. | İş yapılmadan bir yan ısınır, öbürü soğur. İkinci yasa tam da bunu yasaklar.
A The demon has to remember what it saw. Its memory fills up, and wiping one bit costs at least $k_BT\ln 2$ of heat. That pays back everything it gained. | Cin gördüğünü aklında tutmalıdır. Belleği dolar; tek bir biti silmek en az $k_BT\ln 2$ ısıya mal olur. Bu, bütün kazancı geri öder.
W James Clerk Maxwell, letter to Peter Tait, 11 December 1867. Leo Szilard 1929, Rolf Landauer 1961, later Charles Bennett. | James Clerk Maxwell, Peter Tait'e mektup, 11 Aralık 1867. Leo Szilard 1929, Rolf Landauer 1961, sonra Charles Bennett.
U Information is physical. It sets the lowest energy a computer step can cost. | Bilgi fizikseldir. Bir bilgisayar adımının en düşük enerji bedelini bu belirler.
X L,Lx,Ti ; phys-3.5 info-1.1 ; gas

@gibbs he s
T The Gibbs paradox | Gibbs paradoksu
H Mix gas with the same gas: has the disorder grown? | Gazı aynı gazla karıştır: düzensizlik arttı mı?
S Pull out the wall between two different gases. They mix, the entropy grows. Now take the same gas on both sides. | İki farklı gaz arasındaki duvarı çek. Karışırlar, entropi artar. Şimdi iki yana da aynı gazı koy.
C Count the molecules as individuals and the entropy grows here too. But nothing has changed: put the wall back and all is as before. | Molekülleri tek tek birey sayarsan entropi burada da artar. Oysa hiçbir şey değişmemiştir: duvarı geri koy, her şey eskisi gibidir.
A Equal molecules are not individuals. Swapping two of them gives no new state, so one divides by the number of swaps, $N!$. Then the sum comes out right. | Eş moleküller birey değildir. İkisinin yerini değiştirmek yeni bir durum vermez; bu yüzden değiştirme sayısına, $N!$ sayısına bölünür. Hesap o zaman tutar.
W Josiah Willard Gibbs, 1876. | Josiah Willard Gibbs, 1876.
U A first hint of quantum mechanics: two electrons are not similar, they are the same. | Kuantumun ilk ipuçlarından: iki elektron benzer değil, tıpatıp aynıdır.
X L,Tg ; qm-5.5 phys-3.5 ; swap

@losch he s
T Loschmidt's paradox | Loschmidt paradoksu
H Every law runs backwards too. Why does no egg unbreak? | Her yasa geriye de işler. Kırılan yumurta neden toparlanmaz?
S Film the collision of two molecules and play it backwards: nobody notices. The laws do not know the direction of time. | İki molekülün çarpışmasını filme al, geri oynat: kimse fark etmez. Yasalar zamanın yönünü bilmez.
C A gas is nothing but such collisions. Yet its disorder only grows. | Gaz, bu çarpışmalardan başka bir şey değildir. Yine de düzensizliği hep artar.
A Going back is allowed but hopelessly unlikely: every molecule would need exactly the reversed speed. There are vastly more disordered states than ordered ones. The direction comes from the start, which was very orderly. | Geri dönmek yasak değil, umutsuzca olasılıksızdır: her molekülün hızı tam tersine dönmelidir. Düzensiz durumlar, düzenlilerden akıl almaz ölçüde çoktur. Yön başlangıçtan gelir: başlangıç çok düzenliydi.
W Johann Loschmidt against Ludwig Boltzmann, 1876. | Johann Loschmidt, Ludwig Boltzmann'a karşı, 1876.
U Entropy is a count of possibilities. Why the universe started in such order is still open. | Entropi, olanakların sayısıdır. Evrenin neden bu kadar düzenli başladığı hâlâ açık.
X L,Th ; phys-3.5 ; gas

@zerm he s
T Zermelo's paradox | Zermelo paradoksu
H Wait long enough and the coffee heats up again. | Yeterince bekle, kahve yeniden ısınsın.
S A theorem of mechanics says: a closed system comes back as close as you like to its starting state, if you wait long enough. | Mekaniğin bir teoremi şöyle der: kapalı bir sistem, yeterince beklersen başlangıç durumuna istediğin kadar yaklaşır.
C Then entropy must fall again one day. The second law says never. | O zaman entropi bir gün yeniden düşmelidir. İkinci yasa asla der.
A Both are right on their scale. For a thimble of gas the waiting time is so long that the age of the universe is nothing beside it. The second law is a law of enormous chances. | İkisi de kendi ölçeğinde doğrudur. Bir yüksük gaz için bekleme süresi öyle uzundur ki evrenin yaşı yanında hiç kalır. İkinci yasa, devasa olasılıkların yasasıdır.
W Ernst Zermelo against Ludwig Boltzmann, 1896. | Ernst Zermelo, Ludwig Boltzmann'a karşı, 1896.
U With a few particles the return can be seen. In small quantum systems it is called a revival. | Birkaç parçacıkta geri dönüş görülebilir. Küçük kuantum sistemlerinde adı canlanmadır.
X Th ; phys-3.5 dyn-1.1 ; box2

@ratch he s
T The ratchet in the heat bath | Isı banyosundaki cırcır
H A tiny wheel that can turn only one way should run for free. | Yalnız bir yöne dönebilen minik çark bedavaya çalışmalı.
S Molecules kick a small paddle wheel at random. A ratchet lets it turn one way only. | Moleküller küçük bir pervaneyi rastgele iter. Cırcır, onun yalnız bir yana dönmesine izin verir.
C So chance would lift a weight, without any fuel. | Öyleyse rastlantı, yakıtsız bir ağırlık kaldırır.
A The spring of the ratchet is shaken by heat too. It jumps open just as often as the wheel is pushed. At one temperature nothing is gained; only a temperature difference makes it run. | Cırcırın yayı da ısıyla titrer. Çark ne kadar itilirse yay da o kadar sık açılır. Tek sıcaklıkta kazanç yoktur; ancak sıcaklık farkı onu çalıştırır.
W Marian Smoluchowski, 1912; made famous by Richard Feynman. | Marian Smoluchowski, 1912; Richard Feynman ünlü yaptı.
U Motor proteins in your cells work like such a ratchet, but they are paid with chemical energy. | Hücrelerindeki motor proteinler böyle bir cırcır gibi çalışır, ama bedeli kimyasal enerjiyle ödenir.
X L,Ti ; phys-3.5 phys-2.5 ; gas

@mpemba he d
T The Mpemba effect | Mpemba etkisi
H Hot water can freeze before cold water. | Sıcak su soğuk sudan önce donabilir.
S Two equal cups go into the freezer, one hot, one cold. Sometimes the hot one has ice first. | İki eşit bardak buzluğa girer, biri sıcak, biri soğuk. Bazen sıcak olan önce donar.
C The hot one must first become as cold as the other was. So it should always be behind. | Sıcak olan önce öbürünün sıcaklığına inmelidir. Öyleyse hep geride kalmalıdır.
A Not settled for water. Evaporation, currents, dissolved gas, frost under the cup and supercooling have all been proposed, and some careful experiments find no effect at all. In small controlled systems a shortcut of this kind has been seen. | Su için kesinleşmedi. Buharlaşma, akımlar, çözünmüş gaz, bardağın altındaki kırağı ve aşırı soğuma önerildi; dikkatli bazı deneyler ise hiç etki bulmadı. Küçük, denetimli sistemlerde böyle bir kestirme görüldü.
W The pupil Erasto Mpemba and Denis Osborne, 1969. Aristotle, Francis Bacon and Descartes had already written about it. | Öğrenci Erasto Mpemba ile Denis Osborne, 1969. Aristoteles, Francis Bacon ve Descartes da yazmıştı.
U “At the same temperature” does not mean “in the same state”. | “Aynı sıcaklıkta” demek “aynı durumda” demek değildir.
X L,Tm,Tq ; phys-3.5

@kauz he o
T Kauzmann's paradox | Kauzmann paradoksu
H Cool a liquid far enough and it would be more orderly than its crystal. | Sıvıyı yeterince soğut: kristalinden daha düzenli olur.
S Some liquids can be cooled below freezing without becoming a crystal. Their entropy falls faster than that of the crystal. | Bazı sıvılar kristalleşmeden donma noktasının altına indirilebilir. Entropileri kristalinkinden hızlı düşer.
C Extend the curve and a disordered liquid would have less disorder than the perfect crystal. | Eğriyi uzatırsan düzensiz sıvının düzensizliği, kusursuz kristalinkinden az çıkar.
A In practice the liquid gets stiff and becomes glass before that point. Whether there is a real transition hidden underneath is not known. What glass is counts as an open question of physics. | Uygulamada sıvı, o noktadan önce katılaşıp cam olur. Altında gerçek bir geçiş saklı mı, bilinmiyor. Camın ne olduğu, fiziğin açık sorularındandır.
W Named after Walter Kauzmann. | Adını Walter Kauzmann'dan alır.
U Window glass, plastics, medicines that dissolve faster as a glass. | Pencere camı, plastik, cam halinde daha hızlı çözünen ilaçlar.
X L ; phys-3.5

@heatd he s
T The heat death that has not come | Gelmeyen ısı ölümü
H If the universe is eternal, everything should long be lukewarm. | Evren sonsuzdan beri varsa her şey çoktan ılık olmalıydı.
S Heat flows from hot to cold until all is equal. Then nothing more can happen. | Isı, her şey eşitlenene dek sıcaktan soğuğa akar. Sonra artık hiçbir şey olamaz.
C An eternal universe would have reached that state long ago. But stars shine. | Sonsuzdan beri var olan bir evren bu duruma çoktan varmış olurdu. Ama yıldızlar parlıyor.
A The universe has not been there forever. It started hot and dense 13.8 billion years ago and still expands. The question turns round: why was the beginning so orderly? | Evren sonsuzdan beri var değil. 13.8 milyar yıl önce sıcak ve yoğun başladı, hâlâ genişliyor. Soru tersine döner: başlangıç neden bu kadar düzenliydi?
W Rudolf Clausius spoke of the heat death in 1867. | Rudolf Clausius ısı ölümünden 1867'de söz etti.
U A thought about steam engines gave a hint that the world has a beginning. | Buhar makinesi üzerine bir düşünce, dünyanın bir başlangıcı olduğuna işaret etti.
X L,Tp,A ; phys-3.5 cosmos-3.1 ; expand
`;
