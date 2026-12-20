# Trading Interview 3.2.0 — Geliştirme raporu

Tarih: 20 Aralık 2026 · Dal: `dev/3.2-gelistirme` (yalnız yerel, uzak depoya gönderilmedi) · Önceki sürüm: 3.1.5

## Kısa özet

- Dört akış (A, B, C, D) uçtan uca çalışıyor. Hepsi test profilleriyle Chromium’da otomatik denendi; gerçek kullanıcı verisine dokunulmadı.
- Ekran denetimindeki 9 P0 maddesinin hepsi kapandı. P1’de 12 madde yapıldı, 9 madde kısmen yapıldı, 16 madde açık. 8 P2 maddesinin hepsi açık.
- Otomatik testler: 25 dosyada 137 test, hepsi geçti (3.1.5’te 99 testti).
- Windows 3.2.0 ZIP üretildi. Uygulama bu ortamda açılamadı (wine çöktü), Windows’ta elle de denenmedi.
- APK üretilemedi: bu ortamda Android SDK yok. Uzak depoya gönderim yasak olduğu için CI ile de derlenmedi.

## Akışlar

**A — Matematik hatası → Bugün kartı → hata turu.**
- Bugün kartı tek bir görev gösteriyor, örneğin “Tam sayı bölme · Son denemede 126 ÷ 21 için 5 yazdın · Çalışmaya başla”.
- Hata turu şu adımlarla ilerliyor:
  - Tekrar sorusu kesin olarak kontrol ediliyor.
  - Kanıt sayılardan geliyor: “5 × 21 = 105. 126’ya ulaşmak için bir 21 daha gerekiyor.”
  - H tuşu hızlı yolu gösteriyor.
  - Ardından üç benzer soru ve bir özet geliyor.
- Kayıt kuralları:
  - Özet ayrı tutuluyor.
  - Tekrar kutusu yalnız bir kez ilerliyor.
  - Sayfa yeniden yüklenince tur kaldığı yerden sürüyor.
  - İlk hata kaydı silinmiyor.
- Taslak (ör. “1/”) şu değişikliklerde korunuyor: Fold 390↔904, koyu tema, dil değişimi. Soru ve süre de aynı kalıyor.

**B — ETF.**
- Seçili sepet çerçeveyle ve “▶ seçili” işaretiyle gösteriliyor.
- Seçim yokken B/S tuşu işlem açmıyor.
- Seçili BANK sepetinde S tuşu tek bir paket üretiyor. Aynı fiyat sürümünde ikinci işlem engelleniyor.
- Paket incelemesi her bacağın fiyatını ve miktarını, brüt ve net tutarı ve fiyat sürümünü gösteriyor.
- “Ters yönde ne olurdu” görünümü yalnız karşılaştırma için.

**C — Firma sınavı.**
- Cevaplar taslak olarak korunuyor ve tek teslimle kesinleşiyor.
- Teslim onayı sayfanın içinde soruluyor, açılır pencere çıkmıyor.
- Süre bitişiyle eşzamanlı tıklama yarışında tek kayıt oluşuyor.
- Sayaç (“Soru 1 / 15 · k cevaplı”) ve puan kuralı (“doğru +1 · yanlış −1 · boş 0”) düz metin olarak görünüyor.
- Doğru, Yanlış ve Boş ayrı alanlarda gösteriliyor. 9 doğru, 4 yanlış, 2 boş = 5 testi geçiyor.

**D — Bulmaca laboratuvarı.**
- Akış sırası: hipotez yazılır → ipucu alınır → aracın dersi ya da bağlantılı kurs paragrafı açılır (paragraf vurgulanır, “← Soruya dön” düğmesi çıkar) → formülle kısa alıştırma yapılır → not karta dönüştürülür → geri dönülür.
- Geri dönüşte şunlar korunuyor: soru, hipotez, açılan ipucu, arama, filtre ve liste kaydırma konumu.
- Yardımla çözülen bulmaca “tekrar” sayılıyor, bağımsız çözüm sayılmıyor. Aynı aracı kullanan yeni bir bulmacayla yeniden ölçüm öneriliyor.
- Kurs bağlantısı yalnız aracın kendi ailesindeki kursta aranıyor. Yanlış bağlantı vermek yerine bağlantı verilmiyor.
- Akış dış istekler kesilmişken çalıştı: dış istek sayısı 0.

## P0 (9/9 kapandı)

| Ekran | Yapılan |
|---|---|
| 30 AI sağlayıcıları | Sınav kilidi artık AI aktarım katmanında. Referans sınavı sürerken hiçbir pencereden istek oluşmuyor. Sahte anahtar istek gövdesinde, yedekte ve log’da bulunmuyor. AI’nın puan yazabileceği bir eylem yok. |
| 31 Yedekleme | Aynı yedek iki kez yüklenince ikinci seferde 0 yeni kayıt geliyor ve bu ekranda söyleniyor. Yarım dosya hiçbir şeyi değiştirmiyor. Depo dolarsa anlık görüntü geri konuyor. |
| 43 ETF | Akış B. |
| 43 ETF kurulum | 1¢ ve 5¢ fiyat ızgarası, 100 çarpanının bir kez uygulanması test edildi. “Toplamları göster” ile oynanan tur yardımlı kaydediliyor ve en iyi skor olamıyor. |
| 44 Kart piyasası | Kotasyon nötr renkte. Panel altında “siz bu fiyattan SATARSINIZ/ALIRSINIZ” notu var. Düğmelerde fiil, fiyat ve nakit etkisi yazıyor. Pas bakiyeyi değiştirmiyor. |
| 45 Citadel ve kurulumu | Akış C. |
| 46 Opsiyon MM | Gamma sorusuna şunlar yazıldı: sözleşme çarpanı 1, birim dolar, ±hareket, yalnız ikinci derece terim, “toplam K/Z değildir”. 1000 × 0,1 × ±5 → 1.250. |
| 51 Kaydedilen sorular | Cevaplar pratikte gizli. 144/14 = 72/7 ve 3/21 = 1/7 sadeleştirmeleri gösteriliyor. 1/x = x/144 için alan x > 0 (−12 de denklemi sağlıyor). |

Sınır durumları:
- E01–E06 kesin aritmetik ve tek kayıt kurallarıyla karşılandı. E04 için 2.000 üretilmiş soruda eşdeğer şık çıkmadı.
- E07 yedekte, E08 laboratuvarda karşılandı: olasılık toplamı 0,9 olan dağılım reddediliyor, sessizce normalleştirilmiyor.

## P1’de yapılanlar

- Tek puanlı beceri hem en güçlü hem en zayıf diye sıralanmıyor.
- Sayılar dile göre yazılıyor: TR 1.071, EN 1,071. Kategorilerin İngilizce adları isteğe bağlı.
- Bag with Shapes sorusuna okuma notu eklendi: birleşim okumasında 40, kesişim okumasında 50.
- Beklenen değer laboratuvarında sütun başlıkları ve toplam satırı var; varsayılan örnek 0,5 / 27,25 veriyor.
- AI durum listesi gerçek durumu yazıyor: “AI kapalı”, “Anahtar kayıtlı değil”.
- Kategori sayfasındaki önizleme paneli artık eski kategorinin oyununu göstermiyor (33, 34, 35).
- Diziler: süreler 12:30 / 25:00 olarak gösteriliyor. Toplam kuralı son adımı sayılarla veriyor (11 + 19 + 36 = 66).
- Fold açıkken ray daraltıldı. Git düğmesi simgeye indi ve EN/TR ile çakışmıyor. Sayaçlar 2×2 diziliyor.
- Telefonda ilk ekranda tek görev var. Sayaçlar iki sütunlu. Menüde arama ve doğrudan Ayarlar var.
- Telefonda tek “Gönder” düğmesi ve etiketli “boşluk” tuşu var.
- Kart oyunu kurulumunda tam destenin ortalaması yazıyor: As 14 iken 8, As 1 iken 7.

## Açık kalanlar

Madde madde liste `takip.csv` içinde, “Açık” ve “Kısmen” durumuyla.

- Günlük plan sırasını koruma.
- Kurs sayılarını uzlaştırma (171 / 66 / 237).
- Make Me a Market: birim ve adımlar.
- Hafıza oyununda izle/hatırla aşamaları.
- Komut paleti.
- Analiz ve beceri haritası.
- Temalar.
- Raporlar.
- P2 maddelerinin tamamı.

## Platform sonuçları

| Platform | Ne yapıldı | Sonuç |
|---|---|---|
| Web derlemesi (Chromium, headless) | Akış A, A5, B, C, D ve ekran testleri | Geçti, sayfa hatası 0 |
| Telefon 360×800 ve 390×860 | Chromium dokunmatik benzetimi | Geçti (benzetim) |
| Fold açık 904×1086 | Chromium dokunmatik benzetimi | Geçti (benzetim) |
| Android gerçek cihaz / APK | — | **Denenemedi**: APK derlenmedi (Android SDK yok, uzak CI kullanılmadı) |
| Windows | `electron-builder --win dir` → ZIP | **Paketlendi, çalıştırılarak denenmedi**: wine altında açılmadı |

## Ölçümler (Chromium headless, 2 çekirdekli sunucu)

Tuşa basmadan sonraki ekran çizimine kadar geçen süre, Integers oyununda 80 tuş ve 40–80 gönderim üzerinden ölçüldü.

| Ekran | Tuş p50 / p95 | Gönder p50 / p95 |
|---|---|---|
| Masaüstü 1920×1080 | 11,9 / 32,9 ms | 16,4 / 30,7 ms |
| Telefon 390×860 (benzetim) | 10,3 / 30,4 ms | 22,7 / 33,2 ms |
| Fold 904×1086 (benzetim) | 7,7 / 31,7 ms | 15,4 / 31,4 ms |

Bunlar sunucu ölçümüdür, gerçek telefon değerleri değildir. Ham veri: `olcumler_gecikme.json`.

## Güvenlik ve kapsam kuralları

- Hiçbir şey uzak depoya gönderilmedi ve yayınlanmadı. Tüm değişiklikler yerel `dev/3.2-gelistirme` dalında: 25 commit.
- Testler yalnız ayrılmış test profilleriyle yapıldı: boş, 89 cevap, yarım, büyük, eski yedek, çevrimdışı. Gerçek veriye dokunulmadı.
- Fikstürler (`fixture.etf`, `fixture.similar`) yalnız test profillerinde var.
- Kod, log, yedek ve ekran görüntülerinde anahtar yok. Testteki “sahte anahtar” yalnız bellek içi test deposunda.
- Tüm işlemler SIM. Canlı hesap, emir, veri aboneliği, ücretli servis ya da arka plan çağrısı eklenmedi.
- Doğrulanmamış gerçek firma eşiği ilan edilmedi.
- Bu ZIP imzasız deneme paketidir, imzalı güncelleme değildir.

## Dosyalar

- `takip.csv`: 54 ekranın tamamı. Durum, kök neden, değişen dosya, test, Android, Windows ve kanıt sütunları var.
- `once_sonra/`: 18 ekran için paketteki referans görüntüsü ile 3.2.0 görüntüsü yan yana.
- `sonra/`: 3.2.0 ekran görüntüleri.
- `test_ciktisi.txt`, `olcumler_gecikme.json`.
