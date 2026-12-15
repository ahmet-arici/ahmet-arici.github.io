# arcahmet.github.io

Küçük ama işe yarayan projeler: tarayıcıda çalışan oyunlar ve araçlar.

🔗 **Site:** https://arcahmet.github.io

Her proje tek bir HTML dosyasıdır. Kurulum, derleme veya sunucu gerekmez. Dosyayı tarayıcıda açmak yeterli.

## Oyunlar

| Proje | Açıklama |
|---|---|
| [Tetris](https://arcahmet.github.io/tetris.html) | Klasik Tetris, retro arcade tarzında |
| [Void Sweeper](https://arcahmet.github.io/minesweeper.html) | Mayın tarlası, üç zorluk seviyesi |
| [Kelime](https://arcahmet.github.io/wordle.html) | Türkçe Wordle: 5 harfli kelimeyi 6 denemede bul |
| [Sudoku](https://arcahmet.github.io/sudoku.html) | Sudoku üretici ve çözücü, dört zorluk seviyesi |
| [2048](https://arcahmet.github.io/2048.html) | Kaydır ve birleştir, 2048'e ulaş |
| [Adam Asmaca](https://arcahmet.github.io/adam-asmaca.html) | Türkçe kelimelerle adam asmaca |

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

> **Not:** Beck testleri ve IQ testi yalnızca bilgi amaçlıdır; tıbbi veya psikolojik teşhis yerine geçmez.

## Yerelde çalıştırma

```bash
git clone https://github.com/arcahmet/arcahmet.github.io.git
cd arcahmet.github.io
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini aç.

## Yeni proje ekleme

1. Projeyi tek bir `.html` dosyası olarak köke koy.
2. `<head>` içine favicon ve meta etiketlerini ekle (mevcut sayfalardan kopyalanabilir).
3. Sayfaya ana sayfa butonunu ekle (`ahm-home` bloğu).
4. `index.html` içindeki ilgili bölüme bir kart ekle.
5. Bu README'deki tabloya bir satır ekle.
