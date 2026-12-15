# arcahmet.github.io

Küçük ama işe yarayan projeler: tarayıcıda çalışan oyunlar ve araçlar.

🔗 **Site:** https://arcahmet.github.io

Her proje tek bir HTML dosyasıdır. Kurulum veya derleme gerekmez. Ortak görünüm `assets/` klasöründen gelir.
Site bir PWA'dır: telefona/bilgisayara uygulama olarak kurulabilir ve bir kez açılan sayfalar çevrimdışı da çalışır.

## Oyunlar

| Proje | Açıklama |
|---|---|
| [Tetris](https://arcahmet.github.io/tetris.html) | Klasik Tetris, retro arcade tarzında |
| [Void Sweeper](https://arcahmet.github.io/minesweeper.html) | Mayın tarlası, üç zorluk seviyesi |
| [Kelime](https://arcahmet.github.io/wordle.html) | Türkçe Wordle: 5 harfli kelimeyi 6 denemede bul |
| [Sudoku](https://arcahmet.github.io/sudoku.html) | Sudoku üretici ve çözücü, dört zorluk seviyesi |
| [2048](https://arcahmet.github.io/2048.html) | Kaydır ve birleştir, 2048'e ulaş |
| [Adam Asmaca](https://arcahmet.github.io/adam-asmaca.html) | Türkçe kelimelerle adam asmaca |
| [Yılan](https://arcahmet.github.io/yilan.html) | Klasik yılan oyunu; klavye, kaydırma ve ekran tuşları |
| [Hafıza Kartları](https://arcahmet.github.io/hafiza.html) | Eşleri bul; üç zorluk, dört kart teması |
| [10 Parmak Hız Testi](https://arcahmet.github.io/klavye-hiz.html) | Türkçe kelimelerle yazma hızı (WPM) ve doğruluk |
| [XOX](https://arcahmet.github.io/xox.html) | Bilgisayara karşı veya iki kişilik; zor seviye yenilmez |
| [Sayı Oyunları](https://arcahmet.github.io/sayi-oyunlari.html) | Hedef Sayı (6 sayıyla hedefe ulaş) ve Sayı Tahmin |

## Araçlar

| Proje | Açıklama |
|---|---|
| [Doğum Haritası](https://arcahmet.github.io/dogum-haritasi.html) | Gezegen konumları, evler ve kişisel analiz |
| [Beck Testleri](https://arcahmet.github.io/beck-testleri.html) | Beck Depresyon ve Anksiyete Envanterleri |
| [IQ Test](https://arcahmet.github.io/iq-test.html) | Görsel mantık sorularından oluşan test |
| [Pomodoro](https://arcahmet.github.io/pomodoro.html) | Odaklanma zamanlayıcısı, görev listesi ve istatistik |
| [Bioritm](https://arcahmet.github.io/bioritm.html) | Fiziksel, duygusal ve zihinsel döngü grafiği |
| [Renk Paleti](https://arcahmet.github.io/renk-paleti.html) | 5 farklı modda palet oluştur, hex kodlarını kopyala |
| [Şifre Üretici](https://arcahmet.github.io/sifre-uretici.html) | Güçlü şifre ve parola cümlesi üretici, entropi ve kırılma süresi |
| [Subnet Hesaplayıcı](https://arcahmet.github.io/subnet-hesaplayici.html) | IPv4 subnet hesabı, binary görünüm, alt ağlara bölme |
| [QR Kod Üretici](https://arcahmet.github.io/qr-kod.html) | Link, Wi-Fi, kartvizit, e-posta, SMS için QR; PNG/SVG, Wi-Fi kartı |
| [Metin Araçları](https://arcahmet.github.io/metin-araclari.html) | Base64, URL, JSON, harf dönüştürme, satır işlemleri, hash, JWT |
| [Birim Çevirici](https://arcahmet.github.io/birim-cevirici.html) | MB/MiB, bant genişliği (Mbps ↔ MB/s), indirme süresi |
| [Tarih Hesaplayıcı](https://arcahmet.github.io/tarih-hesaplayici.html) | Gün ve iş günü farkı, tarihe gün ekleme, resmi tatiller (.ics) |

> **Not:** Beck testleri ve IQ testi yalnızca bilgi amaçlıdır; tıbbi veya psikolojik teşhis yerine geçmez.
>
> Tarih Hesaplayıcı'daki dini bayram tarihleri 2020–2026 için Diyanet takviminden alınmıştır; diğer yıllar hesaplanmış **tahmini** tarihlerdir.

## Yerelde çalıştırma

```bash
git clone https://github.com/arcahmet/arcahmet.github.io.git
cd arcahmet.github.io
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini aç.

## Ortak dosyalar

| Dosya | Görevi |
|---|---|
| `assets/style.css` | Renkler, açık/koyu tema, butonlar, paneller (yeni sayfalar için) |
| `assets/site.js` | Ana sayfa butonu, tema düğmesi, kopyalama/toast, service worker kaydı |
| `sw.js` | Çevrimdışı önbellek (PWA) |
| `manifest.webmanifest` | Uygulama adı, ikonlar, kısayollar |
| `assets/vendor/qrcode.js` | qrcode-generator v2.0.4 (MIT) |

## Yeni proje ekleme

1. Projeyi tek bir `.html` dosyası olarak köke koy. Başlangıç için yeni araçlardan birini (ör. `birim-cevirici.html`) kopyalamak en kolayı.
2. `<html lang="tr" data-theme="dark">` kullan, `<head>` içine favicon, meta, `manifest.webmanifest`, `assets/style.css` bağlantılarını ve tema betiğini ekle.
3. `</body>` öncesine `<script src="assets/site.js" defer></script>` ekle (ana sayfa butonu ve tema düğmesi otomatik gelir).
4. `sw.js` içindeki `PRECACHE` listesine dosyayı ekle ve `VERSION` değerini değiştir. **Unutulursa kullanıcılar eski sürümü görmeye devam edebilir.**
5. `index.html` içindeki ilgili bölüme kart ekle (`data-cat`, `data-keys`, `data-added="YYYY-AA-GG"`; 30 gün boyunca "Yeni" etiketi görünür).
6. Bu README'deki tabloya bir satır ekle.
