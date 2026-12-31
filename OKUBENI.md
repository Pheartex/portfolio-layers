# Portfolyo 3: Katman

**Açmak için:** `Baslat.bat` dosyasına çift tıkla (adres: http://localhost:5200). Telefonda bakmak için aynı Wi-Fi'de, pencerede sonunda "Wi-Fi" yazan adresi aç.

Sitenin tek fikri var: her iş katmanlardan oluşur. Açılışta ad sekiz kata ayrılır, her kat bir proje. Projeler de aynı yolla, ham veriden bitmiş işe dört katman hâlinde açık başlar; kaydırınca tek kareye kapanır. Kapalıyken sağdaki adlar katmanlar arasında geçirir. Üst çubuktaki "Tüm projeler" her yerden açılır; bütün işleri tek ekranda listeler ve seçilene doğrudan götürür. Yazdırınca beyaz zeminde tek sayfalık CV çıkar.

Önceki siteler olduğu gibi duruyor: `..` klasörü "Sahneyi kes", `../v2` "Açılan CV".

| Ne | Nerede |
|---|---|
| Metinler, projeler, neon renkler | `icerik.js`. Türkçe ve İngilizce yan yana; iki sayfa da buradan üretilir |
| Görünüm | `src/stil.css` |
| Açılıştaki ve sayfa sonundaki ad | `src/acilis.js` |
| Proje sahneleri | `src/proje.js` |
| "Tüm projeler" listesi | `src/dizin.js`; satırları `icerik.js` üretir |
| Çizim döngüsü | `src/dongu.js`. Yalnızca bir şey değişirken çizer |
| Harflerin çizgisi | `src/ad.js`; yeniden üretmek için `python araclar/ad.py` |
| Yazı ailesi | `src/yazi/` (Geologica, SIL OFL). Yeni harf gerekirse `python araclar/yazi.py` |
| Katman görselleri | `public/katman/`; aşağıya bak |
| HADAL, Işın İzleyici ve önceki portfolyonun buradaki kopyaları | `public/isler/`. O projeler yeniden derlenince `node araclar/siteler.mjs` |
| CV'ler (telefon numarasız) | `public/cv/` |
| Yayına hazır hâli | `npm run build` ile `yayin/` içine çıkar; klasör olduğu gibi bir sunucuya konabilir |

## Katmanlar nereden geliyor
Hepsi projenin kendi verisinden üretildi; ham hâlleri `araclar/katman/ham/` içinde.

| Proje | Üreten |
|---|---|
| Son Dilim, İstanbul Racer, HADAL, Önceki portfolyo | `araclar/katman/pasta.js`, `racer.js`, `hadal.js`, `sahne.js`. Site açıkken `/araclar/katman/uret.html?is=racer&yaz=1` |
| Borsa Veri Hattı, Netlik, Mini Otel | `python araclar/katman/veri.py <geçici klasör>` |
| Işın İzleyici | `araclar/katman/isin.c` (veri, programın kendi kaynağından) ve `isin.py` (çizim); nasıl çalıştırılacağı dosyaların başında |
| Site boyuna indirme, harf dolguları | `python araclar/gorsel.py` |

Yeni proje eklemek: ham klasörüne `ad-1.png` (en ham), `ad-2.png`, `ad-3.png`, `ad-son.png` koy, `gorsel.py` içindeki iki listeye ve `icerik.js` içindeki `P` listesine ekle. Açılış, liste ve sayfa sonu kendini ayarlar. Listedeki şerit için `gorsel.py` içindeki "Tüm projeler" sözlüğüne de bir satır gerekir (`dizin-<id>.webp`, 540×180).

Sayfa uzamasın istersen projeye `yalniz:1` yaz: kaydırma bölümü ve açılıştaki katı olmaz, yalnızca "Tüm projeler" listesinde görünür. Ona `id, ad, n, kisa, arac, zaman` ve varsa `bag` yeter. Açılışta ve üst çubukta sekiz addan fazlası sıkışır; dokuzuncudan sonrası için bu yol daha iyi.

## Ölçümler (31 Aralık 2026, yayın derlemesi, RTX 4060, 1440×900, 144 Hz)
- İlk açılışta 0,9 MB iniyor. Açıldıktan sonra kalan resimler arkada sırayla iniyor, toplam 4 MB; veri tasarrufu açıksa yalnızca gerekenler iniyor. Kod 8 KB (sıkıştırılmış); dışarıdan kütüphane yok.
- Bir projeye tıklanınca resimleri o anda öne alınıyor: 1,2 MB/s'lik yavaş bağlantıda bile sayfa projeye varmadan hazır.
- Sayfa dururken hiç kare çizilmiyor.
- Bütün sayfa 11 saniyede kaydırılırken 1.585 karenin hiçbiri 20 ms'yi aşmadı (en uzunu 8 ms).

## Kalanlar
- Gerçek telefonda deneme.
- Yayın. Sunucu `isler/isin/` için `Cross-Origin-Opener-Policy: same-origin` ve `Cross-Origin-Embedder-Policy: require-corp` gönderirse Işın İzleyici daha az bellek kullanır; göndermezse de çalışır. Adres belli olunca `index.html` ve `en/index.html` içindeki `hreflang` bağlantıları tam adrese çevrilmeli.

## Kurallar
- Borsa Veri Hattı: strateji, getiri ve parametre yazılmaz; yalnızca mimari. Grafikteki fiyatlar uydurma ve bu sayfada yazıyor.
- Netlik'in gerçek soruları paylaşılamaz; katmanlarda okunabilen soru yok.
- Ferrari, Lamborghini ve Karayel R modelleri kullanılmaz; görünen araba Lodos.
- Sayfa altındaki OpenStreetMap ve Copernicus atfı kalmalı.
