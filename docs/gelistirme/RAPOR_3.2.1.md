# Trading Interview 3.2.1: arayüz düzeltmesi

## Oyun ekranı
Oyun başlayınca ekran, orijinal TradingInterview mobil uygulamasındaki düzene geçiyor. Ekranda yalnızca şunlar var:
- büyük soru ve altında "?" çizgisi,
- büyük tuş takımı (DEL kırmızı, OK mavi),
- solda ✕ (bitirmeden önce bir kez sorar), Koç ve Özel modlarda ⏸,
- sağda SÜRE ve SKOR.

Bu düzene geçen oyunlar: zihinden matematik ve matematik testleri, diziler ve dizi testleri, firma testleri, türev alıştırmaları. Çoktan seçmeli sorularda şıklar büyük düğmelerde gösteriliyor ve 1–4 tuşlarıyla seçilebiliyor. Firma testlerinde soru şeridi var, taslak cevaplar korunuyor ve teslim için onay isteniyor.

Diğer oyunlarda (piyasa yapıcılık, bilişsel) oyun başlayınca menüler, başlık ve sekmeler çekiliyor; tahta tüm ekranı alıyor. "Menüleri göster" bunları geri getiriyor.

## Gezinme
- Sol menü altı uzun liste yerine beş bölümden oluşuyor: Bugün, Oyunlar, Öğren, İlerleme, AI koç. Ayarlar en altta.
- Aynı anda tek bölüm açık kalıyor. Bulunduğun sayfanın bölümü kendiliğinden açılıyor.
- Sistem sayfaları (Genel, Temalar, Kısayollar, Çalışma alanları, AI sağlayıcıları, Yedek) Ayarlar içinde sekme olarak duruyor.
- Üst çubukta tema, yoğunluk, tam ekran, odak ve kısayollar tek bir Görünüm menüsünde toplandı.
- Oyun sayfasındaki dört düzen düğmesi de tek bir Görünüm menüsüne alındı.

## Çalışmayan düğmeler (bulunan ve düzeltilen)
- Telefon menüsü açılınca kapatılamıyordu. Artık Esc ve ✕ ile kapanıyor.
- AI paneli açık kaldığında sağdaki düğmelerin üstünü örtüyordu, telefonda bütün sayfayı kapatıyordu. Esc artık paneli kapatıyor ve dar ekranda panel kendiliğinden açılmıyor.
- Açılır menüler dışarı tıklayınca ya da Esc ile kapanıyor.
- "Seçimi vurgula" düğmesi hiçbir şey seçili değilken tepkisizdi. Artık ne yapılacağını söylüyor.

## Tarama sonuçları
107 ekranın her birinde görünen her kontrole otomatik olarak tıklandı. Sonuçlar:

| Ortam | Kontrol | Tepkisiz | Hata |
|---|---|---|---|
| Masaüstü web 1440×900 | 2.414 | 0 | 0 |
| Fold kapalı 390×860 (benzetim) | 2.108 | 0 | 0 |
| Fold açık 904×1086 (benzetim) | 2.370 | 0 | 0 |
| Electron masaüstü kabuğu (Linux derlemesi, Windows ile aynı kod) | 2.416 | 0 | 0 |

Tek bulgu: "Cevap kaydını temizle" düğmesi silmeden önce sistem onay penceresi açıyor. Bu bilerek böyle bırakıldı.

## Test durumu
- 137 birim testi geçti.
- Akış testleri geçti:
  - Fold geçişinde taslak "1/" korunuyor.
  - Firma testinde seçim korunuyor ve tek teslim yapılıyor.
  - Dizi testi soru şeridi çalışıyor.
  - Türev alıştırmasında geri bildirim kartı geliyor.
  - Koç modunda duraklatma saati durduruyor.
- Windows .exe bu ortamda çalıştırılarak denenmedi.
- APK derlenmedi.
