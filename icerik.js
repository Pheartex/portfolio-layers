// Sitenin bütün metinleri. Her metin yan yana iki dilde: t('Türkçe','English'). İki sayfa da buradan üretilir (vite.config.js).
// Yeni proje: P listesine ekle. yalniz:1 yazılan proje kaydırma bölümü almaz, yalnızca "Tüm projeler" listesinde görünür; ona id, ad, n, kisa, arac, zaman ve varsa bag yeter.
// Kurallar: Borsa Veri Hattı'nda strateji, getiri ve parametre yazılmaz. Netlik'in gerçek soruları gösterilmez.
export const EPOSTA='erturkahmet936@gmail.com',GITHUB='https://github.com/Pheartex',LINKEDIN='https://www.linkedin.com/in/ahmet-ert%C3%BCrk-b03803381/';

export function sayfa(dil){
  const en=dil==='en',t=(a,b)=>en?b:a,kok=en?'../':'',cv=kok+(en?'cv/Ahmet-Erturk-CV-EN.pdf':'cv/Ahmet-Erturk-CV.pdf'),cvDiger=kok+(en?'cv/Ahmet-Erturk-CV.pdf':'cv/Ahmet-Erturk-CV-EN.pdf'),K=kok+'katman/',trAd=en?' lang="tr"':'';
  // kat: üstten alta [ad, bir satır]; serit: yığın açıkken görüntünün görünen dilimi (yükseklik oranı); en×boy: görüntünün ölçüsü
  const HEPSI=[
  {id:'son-dilim',ad:'Son Dilim',tr:1,n:'#ff4fa0',w:900,h:1440,serit:[.155,.60],kisa:t('Pasta kesme oyunu, 45 bölüm','Cake-cutting game, 45 levels'),
    ozet:t('Pastayı keserek çileği böceklerden koruduğun oyun. Android’de ve tarayıcıda çalışıyor.','You protect a strawberry from insects by cutting the cake. Runs on Android and in the browser.'),
    alt:t('Son Dilim’den bir kare: kesilen dilim, üstündeki üç karıncayla pastadan kayıyor','A frame from Son Dilim: the cut slice slides off the cake with three ants on it'),
    kat:[[t('Oyun','Game'),t('Kesikten hemen sonraki kare','The frame right after the cut')],[t('Ağ','Mesh'),t('Kesik düzleminden kodla kurulan gövde','The body, built in code from the cutting plane')],['Bot',t('Puanlanan 120 aday kesik; kalın olanı seçilen','120 candidate cuts scored; the thick one is chosen')],[t('Kural','Rules'),t('Oyunun hesap yaptığı hâli: bir çember, bir doğru','What the game computes on: a circle and a line')]],
    metin:[[t('Kurallar Unity’yi tanımıyor','The rules don’t know Unity'),t('Oyun kuralları ayrı bir C# katmanında duruyor. 150’den fazla otomatik test, oyunu hiç açmadan bu katmanı deniyor.','The game rules sit in a separate C# layer. Over 150 automated tests run against it without ever opening the game.')],
      [t('Pasta her kesikte yeniden kuruluyor','The cake is rebuilt with every cut'),t('Hazır parça yok. Kesik düzlemi neresinden geçerse geçsin krema, kat ve iç yüz o düzleme göre hesaplanıyor.','There are no ready-made pieces. Wherever the cutting plane goes, the icing, the layers and the inner face are computed from it.')],
      [t('Zorluğu botlar ölçüyor','Bots measure the difficulty'),t('Farklı ustalıkta botlar her bölümü yüzlerce kez oynuyor. Bölümleri bu sonuçlara göre ayarlıyorum.','Bots of different skill play each level hundreds of times, and I tune the levels from the results.')]],
    arac:'Unity 6, C#, Blender',zaman:t('Aralık 2026’dan beri','Since December 2026'),bag:['https://pheartex.itch.io/son-dilim-deneme-73',t('Oyunu oyna','Play the game')],
    ek:[['son-dilim-a',640,1024,t('Kesik çizilirken: bıçağın yolu pastanın üstünde','Drawing the cut across the cake')],['son-dilim-b',640,1024,t('Düz bir kesikten sonra pastanın kalan yarısı','The half that is left after a clean cut')]]},
  {id:'istanbul-racer',ad:'İstanbul Racer',tr:1,n:'#ff9d1c',w:1600,h:900,serit:[.154,.783],kisa:t('Gerçek sahilde yarış, 126 FPS','Racing on a real coast, 126 FPS'),
    ozet:t('Ortaköy’den Bebek’e 5,25 km gerçek sahilde geçen açık dünya yarış oyunu.','An open-world racing game set on 5.25 km of the real Bosphorus coast, from Ortaköy to Bebek.'),
    alt:t('İstanbul Racer’dan kuş bakışı kare: Ortaköy Camii, sahildeki evler ve Boğaz','A bird’s-eye frame from İstanbul Racer: Ortaköy Mosque, the houses on the shore and the Bosphorus'),
    kat:[[t('Oyun','Game'),t('Unity 6, 1080p’de ortalama 126 FPS','Unity 6, 126 FPS on average at 1080p')],[t('Ağ','Mesh'),t('Haritadan üretilen binalar, cami ve köprü','Buildings generated from the map, mosque and bridge')],[t('Arazi','Terrain'),t('Copernicus yükseklik verisi','Copernicus elevation data')],[t('Harita','Map'),t('OpenStreetMap’ten bina izleri ve sahil yolu','Building footprints and the coast road from OpenStreetMap')]],
    metin:[[t('Şehri elle yapmadım, ürettim','The city is generated, not hand-made'),t('Yollar ve 2.825 bina OpenStreetMap’ten, tepeler Copernicus yükseklik verisinden kodla üretiliyor.','Code generates the roads and 2,825 buildings from OpenStreetMap, and the hills from Copernicus elevation data.')],
      [t('Yolu önce bir robot sürüyor','A robot drives it first'),t('Test robotu sahili iki yönde de çarpmadan geçiyor. 10 araç, serbest sürüş, süreli rotalar ve düellolar aynı yolda.','A test robot covers the coast in both directions without a crash. The same road carries 10 cars, free roam, timed routes and duels.')],
      [t('Sürüş hissi ölçülüyor','The driving feel is measured'),t('Sürüşte bir ayarı değiştirdiğimde yüzlerce ölçüm önceki sürümle karşılaştırılıyor. Bozulan şey hemen görünüyor.','When I change how a car drives, hundreds of measurements are compared with the previous version, so anything that breaks shows up at once.')]],
    arac:'Unity 6, C#, Python, Blender',zaman:t('Aralık 2026’dan beri','Since December 2026'),
    ek:[['istanbul-racer-a',1280,720,t('Oyunun garajı: turkuaz Lodos, arkasında Ortaköy Camii ve köprü','The in-game garage: the turquoise Lodos with Ortaköy Mosque and the bridge behind it')],['istanbul-racer-b',1400,788,t('Arnavutköy’de sahil yolu','The coast road in Arnavutköy')]]},
  {id:'hadal',ad:'HADAL',n:'#12e2ff',w:1600,h:900,serit:[.18,.82],kisa:t('Denizin dibine inen site, 10.935 m','A site that sinks 10,935 m'),
    ozet:t('Kaydırdıkça deniz yüzeyinden 10.935 metreye inen gerçek zamanlı 3B site.','A real-time 3D site that sinks from the surface to 10,935 metres as you scroll.'),
    alt:t('HADAL’dan bir kare: iniş aracı, balina iskeletinin kaburgaları arasında','A frame from HADAL: the lander between the ribs of a whale skeleton'),
    kat:[[t('Site','Site'),t('Tarayıcının çizdiği kare','The frame the browser draws')],[t('Işık','Light'),t('Aynı karenin eş parlaklık eğrileri','Lines of equal brightness in that frame')],[t('Ağ','Mesh'),t('Blender’da Python koduyla üretilen iskelet ve araç','Skeleton and lander, generated in Blender with Python')],[t('Taban','Sea floor'),t('Deniz tabanının eş yükselti eğrileri','Contour lines of the sea floor')]],
    metin:[[t('Modelleri kod üretiyor','Code makes the models'),t('Bütün 3B modeller Blender’da çalışan Python betiklerinden çıkıyor. Dokular açılışta ekran kartında hesaplanıyor, resim dosyası inmiyor.','Every 3D model comes from Python scripts running in Blender. Textures are computed on the graphics card at start-up, so no image files are downloaded.')],
      [t('Tek bir su hesabı var','There is one water model'),t('Işık soğurma, bulanıklık ve gölge aynı modelden geliyor. Her malzeme onu kullandığı için derinlik her yerde tutarlı.','Light absorption, haze and shadow come from the same model. Every material uses it, so depth reads the same everywhere.')],
      [t('Kaliteyi kare süresi belirliyor','Frame time sets the quality'),t('Site yavaşladığını ölçerse kendini hafifletiyor. RTX 4060’ta, 1440×810’da karelerin %95’i 5,3 milisaniyenin altında.','If the site measures itself slowing down, it lightens the load. On an RTX 4060 at 1440×810, 95% of frames take under 5.3 milliseconds.')]],
    arac:'three.js, GLSL, Blender',zaman:t('Aralık 2026','December 2026'),bag:[kok+'isler/hadal/',t('Siteyi aç','Open the site')],
    ek:[['hadal-a',1400,788,t('Dalışın başı: iskelede asılı iniş aracı','The start of the dive: the lander hanging at the pier')],['hadal-b',1400,788,t('Karanlık suda asılı bir küre, içinde deniz feneri','A sphere hanging in dark water with a lighthouse inside')]]},
  {id:'isin-izleyici',ad:t('Işın İzleyici','Ray Tracer'),n:'#5b84ff',w:1600,h:900,serit:[.03,.80],kisa:t('C ile çizilen, bozulabilen resimler','Pictures drawn in C, yours to break'),
    ozet:t('Işığı izleyerek resim çizen C programı. Sitesindeki her düğme programdan bir satır siler, resim bozulur.','A C program that draws pictures by following light. Each button on its site deletes one line, and the picture breaks.'),
    alt:t('Programın çizdiği sarnıç: suda yansıyan sütunlar, kemerler ve ortada cam küre','The cistern drawn by the program: columns and arches reflected in water, with a glass sphere in the middle'),
    kat:[[t('Resim','Picture'),t('1920×1080, piksel başına 256 örnek','1920×1080, 256 samples per pixel')],[t('Işık','Light'),t('28.224 noktada birer ışın yolu','28,224 dots, one light path each')],[t('Kutular','Boxes'),t('579.328 üçgeni saran kutu ağacı','Box tree over 579,328 triangles')],[t('Kod','Code'),t('Işığı izleyen döngü, yol.c','The loop that follows light, yol.c')]],
    metin:[[t('Bir düğme, bir satır','One button, one line'),t('“Güneşi söndür” deyince programdan tek bir satır siliniyor; site gerçek C kodunu tarayıcıda WebAssembly’ye çevirip resmi yeniden çiziyor. Sahnedeki 1.444 satırın hepsi tek tek silinip denendi.','“Switch off the sun” deletes a single line; the site turns the real C code into WebAssembly in the browser and draws the picture again. All 1,444 lines used by the scene were deleted one by one to see what happens.')],
      [t('Hazır kütüphane yok','No ready-made libraries'),t('Kesişim, kırılma, dolaylı ışık ve kutu ağacı C17’nin standart kütüphanesiyle yazıldı. İş parçacıkları için yalnızca OpenMP var.','Intersection, refraction, indirect light and the box tree are written with the C17 standard library. OpenMP is there only for threads.')],
      [t('Kutu ağacı 27 saniyeyi 8,6 milisaniye yaptı','The box tree turned 27 seconds into 8.6 milliseconds'),t('61.440 üçgenli denemede iki yol piksel piksel aynı resmi verdi. 21 test programında 3.390 kontrol var.','In a test with 61,440 triangles, both ways gave the same picture, pixel for pixel. 21 test programs hold 3,390 checks.')]],
    arac:'C17, OpenMP, WebAssembly',zaman:t('Aralık 2026','December 2026'),bag:[kok+'isler/isin/'+(en?'en/':''),t('Resmi boz','Break the picture')],
    ek:[[t('isin-izleyici-a','isin-izleyici-a-en'),1400,788,t('Sitede “Sütunları sil” düğmesine basılınca: kemerler havada, suda yalnızca ayaklar','After pressing “Remove the columns” on the site: the arches hang in the air above the bases')],['isin-izleyici-b',1400,788,t('Silinen her satırın verdiği resim, yan yana','The picture each deleted line gives, side by side')]]},
  {id:'borsa-veri-hatti',ad:t('Borsa Veri Hattı','Stock Data Pipeline'),n:'#2bff7c',w:1600,h:900,serit:[.02,.80],kisa:t('600’den fazla hisse, beş aşama','Over 600 stocks, five stages'),
    ozet:t('Günlük borsa verisini indiren, onaran ve gerçekçi koşullarda test eden Python altyapısı.','A Python system that downloads daily stock data, repairs it and tests on it under realistic conditions.'),
    alt:t('Uydurma bir hissenin onarılmış serisi, mum grafiği ve hacim','The repaired series of a made-up stock, as candles and volume'),
    kat:[[t('Temiz seri','Clean series'),t('Teste hazır günlük fiyat ve hacim','Daily price and volume, ready for testing')],[t('Test motoru','Test engine'),t('Günün izinli aralığı; dolu günlerde işlem yok','The day’s allowed range; no trades on solid days')],[t('Onarım','Repair'),t('Bölünme, virgül hatası ve eksik günler düzeldi','Splits, decimal slips and missing days fixed')],[t('Ham veri','Raw data'),t('Geldiği gibi: sıçramalar ve boş günler','As it arrives: jumps and empty days')]],
    not:t('Grafikteki fiyatlar uydurma.','The prices in the chart are made up.'),
    metin:[[t('Beş aşama, tek hat','Five stages, one line'),t('Paralel indirme, onarım, test motoru, doğrulama ve günlük otomasyon birbirini besliyor. 600’den fazla hisse bu hattan geçiyor.','Parallel download, repair, test engine, validation and daily automation feed one another. Over 600 stocks go through it.')],
      [t('Test motoru piyasa kadar katı','The test engine is as strict as the market'),t('Komisyon ve fiyat kayması düşülüyor. Fiyat tavana ya da tabana kilitlendiğinde işlem yapılmış sayılmıyor.','It deducts commission and slippage. When a price is locked at its daily limit, no trade is counted as made.')],
      [t('Son veri kilitli duruyor','The final data stays locked'),t('Doğrulama ayrı dönemlerde yapılıyor ve her deneme kendiliğinden kaydediliyor. Strateji ve sonuçlar bu sayfada yok, yalnızca mimari var.','Validation runs on separate periods and every run is recorded automatically. The strategy and results are not on this page, only the architecture.')]],
    arac:'Python, pandas, NumPy',zaman:t('Mayıs – Kasım 2026','May – November 2026')},
  {id:'netlik',ad:'Netlik',tr:1,n:'#eaff2e',w:1364,h:853,serit:[.02,.74],kisa:t('25.000’den fazla soru, 209 konu','Over 25,000 questions, 209 topics'),
    ozet:t('PDF kitaplardan soruları ayıklayan bir araç ve onları çözdürüp eksik konuyu gösteren bir Windows uygulaması.','A tool that extracts questions from PDF books, and a Windows app that lets you solve them and shows your weak topics.'),
    alt:t('Netlik uygulamasının analiz ekranı: konulara göre beklenen kayıp soru çubukları','The analysis screen of Netlik: bars of expected lost questions by topic'),
    kat:[[t('Uygulama','App'),t('Hangi konuya çalışacağını gösteren ekran','The screen that shows what to study')],[t('Bağ','Links'),t('Her soru konusuna bağlanır','Each question is linked to its topic')],[t('Yer','Positions'),t('Soru, şık ve cevap anahtarı yerinden bulunur','Questions, options and answer keys found by position')],[t('Sayfa','Page'),t('PDF’ten gelen: yalnızca yeri belli sözcükler','What the PDF gives: words with positions')]],
    not:t('Gerçek sorular paylaşılamadığı için sayfaları bu site için çizdim.','The real questions can’t be shared, so I drew the pages for this site.'),
    metin:[[t('PDF’te soru diye bir şey yok','A PDF has no idea what a question is'),t('Dosyada yalnızca sözcükler ve yerleri var. Araç, satırların konumuna bakıp numarayı, şıkları ve cevap anahtarını birbirine bağlıyor.','The file only holds words and their positions. The tool looks at where the lines sit and links the number, the options and the answer key.')],
      [t('Üç kitap serisi, üç ayrı düzen','Three book series, three layouts'),t('25.000’den fazla soru aynı yöntemle çıktı ve 209 konuya bağlandı.','Over 25,000 questions came out with the same method and were linked to 209 topics.')],
      [t('Uygulama ne çalışacağını söylüyor','The app says what to study'),t('Yanlışların, konunun sınavdaki ağırlığıyla çarpılıyor. En çok soru kaybettiren konu en üstte çıkıyor.','Your mistakes are multiplied by the weight of the topic in the exam. The topic that costs you most comes first.')]],
    arac:'Python, TypeScript, React, Electron',zaman:t('Kasım 2026','November 2026')},
  {id:'mini-otel',ad:t('Mini Otel','Mini Hotel'),n:'#a47bff',w:1475,h:922,serit:[.03,.75],kisa:t('Çakışmayan rezervasyon, 12 test','Bookings that never clash, 12 tests'),
    ozet:t('Çakışan tarihleri ve kapasite aşımını engelleyen rezervasyon uygulaması. Python dersi projesi.','A booking app that blocks overlapping dates and overfull rooms. Python course project.'),
    alt:t('Mini Otel’in oda arama ekranı: 27–30 Aralık için dört uygun oda','The room search screen of Mini Otel: four rooms free for 27–30 December'),
    kat:[[t('Uygulama','App'),t('27–30 Aralık için dört uygun oda','Four rooms free for 27–30 December')],[t('İskelet','Frame'),t('Çalışan pencereden okunan parçalar','Parts read from the running window')],[t('Kural','Rules'),t('20 odanın takvimi; aranan üç gece ortada','The calendar of 20 rooms; the three nights in the middle')],[t('Kayıt','Records'),t('JSON dosyasındaki rezervasyonlar','The bookings in the JSON file')]],
    metin:[[t('Kurallar arayüzden ayrı','The rules live apart from the interface'),t('Tarih, kapasite ve ücret hesabı kendi sınıfında duruyor. 12 birim testi bu sınıfı pencere açmadan deniyor.','Dates, capacity and prices are handled in a class of their own. 12 unit tests check it without opening a window.')],
      [t('Çıkış günü oda boş','A room is free on the day of departure'),t('Aynı gün bir misafir çıkarken yenisi girebiliyor. Beş gece ve üstünde %10 indirim uygulanıyor.','One guest can leave and another arrive on the same day. Five nights or more get 10% off.')],
      [t('Dosya yarım kalmıyor','A file is never left half-written'),t('Kayıt önce geçici dosyaya yazılıyor, sonra asıl dosyanın yerine geçiyor. Program o sırada kapansa bile eski veri duruyor.','Records go to a temporary file first, which then replaces the real one. If the program closes mid-write, the old data is still there.')]],
    arac:'Python, Tkinter',zaman:t('Aralık 2026','December 2026')},
  {id:'onceki-portfolyo',ad:t('Önceki portfolyo','Previous portfolio'),n:'#ff4d3d',w:1600,h:900,serit:[.02,.72],kisa:t('Kesilebilen 3B şehir, 2.825 bina','A 3D city you can slice, 2,825 buildings'),
    ozet:t('Bundan önceki sitem: Boğaz’ın gece maketi üstünde uçuyor, her sahneyi bir çizgiyle kesebiliyorsun.','My site before this one: you fly over a night model of the Bosphorus and can slice any scene with a line.'),
    alt:t('Önceki portfolyodan bir kare: Boğaz sahilinin gece maketi ve köprü','A frame from the previous portfolio: a night model of the Bosphorus coast with the bridge'),
    kat:[[t('Sahne','Scene'),t('Sitenin gece çizdiği kare','The frame the site draws at night')],[t('Çizim','Drawing'),t('Kesiğin altındaki ikinci gölgelendirici','The second shader, seen under the cut')],[t('Ağ','Mesh'),t('Arazi, binalar ve köprünün üçgenleri','Triangles of the terrain, buildings and bridge')],[t('Harita','Map'),t('İstanbul Racer’la aynı harita verisi','The same map data as İstanbul Racer')]],
    metin:[[t('Kesiğin altı resim değil','What’s under the cut is no picture'),t('Sahne iki kez çiziliyor: bir gece ışığıyla, bir de teknik çizim gibi. Kestiğinde ikinci çizim aynı anda, aynı kameradan görünüyor.','The scene is drawn twice: once in night light, once as a technical drawing. Slice it and the second one shows live, from the same camera.')],
      [t('Şehir gerçek ölçüde','The city is at real scale'),t('Arazi, yollar ve 2.825 bina İstanbul Racer’ın verisinden geliyor. Aynı veri burada tarayıcıya sığacak kadar küçültüldü.','The terrain, roads and 2,825 buildings come from İstanbul Racer’s data, packed small enough for a browser.')],
      [t('Yaklaşık 1,1 saniyede açılıyor','It opens in about 1.1 seconds'),t('Siteyi hiç açmamış bir tarayıcıda 3B sahnenin gelme süresi bu. Yavaş cihazda önce yansımalar, sonra çözünürlük düşüyor.','That is how long the 3D scene takes in a browser that has never seen the site. On slow devices reflections drop first, then resolution.')]],
    arac:'three.js, GLSL, Blender',zaman:t('Aralık 2026','December 2026'),bag:[kok+'isler/sahne/'+(en?'en/':''),t('Siteyi aç','Open the site')]}];
  const P=HEPSI.filter(p=>!p.yalniz);

  const dis=a=>/^https?:/.test(a)?' target="_blank" rel="noopener"':'';
  const resim=(p,i,alt='')=>`<img src="${K}${p.id}-${i}.webp" srcset="${K}${p.id}-${i}-k.webp ${p.h>p.w?520:860}w, ${K}${p.id}-${i}.webp ${p.w}w" sizes="(max-width:900px) 100vw, ${p.h>p.w?'560px':'1100px'}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async" alt="${alt}">`;
  const proje=p=>`
<article class="proje${p.h>p.w?' dik':''}" id="${p.id}" tabindex="-1" style="--n:${p.n};--oran:${(p.w/p.h).toFixed(4)}" data-serit="${p.serit}" aria-labelledby="${p.id}-ad">
  <div class="yol"><div class="sahne">
    <div class="bas"><h2 id="${p.id}-ad"${p.tr?trAd:''}>${p.ad}</h2><p>${p.ozet}</p></div>
    <div class="alan">${[3,2,1].map(i=>resim(p,4-i)).join('')}${resim(p,4,p.alt)}<canvas aria-hidden="true"></canvas></div>
    <div class="etiket" role="group" aria-label="${t('Katmanlar','Layers')}">${p.kat.map(([ad,s],i)=>`<button type="button" aria-pressed="${!i}" data-k="${3-i}"><b>${ad}</b><span>${s}</span></button>`).join('')}</div>
    <div class="kunye"><p class="acik" aria-live="polite">${p.kat[0][1]}</p><p>${p.arac}<br>${p.zaman}</p>${p.bag?`<a class="dugme" href="${p.bag[0]}"${dis(p.bag[0])}>${p.bag[1]}</a>`:''}</div>
  </div></div>
  <div class="metin">${p.metin.map(([b,m])=>`<div><h3>${b}</h3><p>${m}</p></div>`).join('')}</div>
  ${p.not?`<p class="not">${p.not}</p>`:''}
  ${p.ek?`<div class="ek">${p.ek.map(([d,w,h,a])=>`<img src="${K}${d}.webp" width="${w}" height="${h}" loading="lazy" fetchpriority="low" decoding="async" alt="${a}">`).join('')}</div>`:''}
</article>`;
  const satir=p=>{const ic=`<img src="${K}dizin-${p.id}.webp" width="540" height="180" loading="lazy" decoding="async" alt=""><i></i><b${p.tr?trAd:''}>${p.ad}</b><span>${p.kisa}</span><small>${p.arac}<br>${p.zaman}</small>`,h=p.yalniz?p.bag?.[0]:'#'+p.id;return `<li style="--n:${p.n}">${h?`<a href="${h}"${dis(h)}>${ic}</a>`:`<div>${ic}</div>`}</li>`};
  const ad=id=>P.find(p=>p.id===id),isbag=id=>{const p=ad(id);return `<a href="#${id}" style="--n:${p.n}"${p.tr?trAd:''}>${p.ad}</a>`};
  const beceri=[['C',['isin-izleyici']],['Python',['istanbul-racer','hadal','borsa-veri-hatti','netlik','mini-otel']],['Unity, C#',['son-dilim','istanbul-racer']],['three.js, GLSL',['hadal','onceki-portfolyo']],['Blender',['son-dilim','istanbul-racer','hadal','onceki-portfolyo']],['JavaScript, HTML, CSS',['hadal','isin-izleyici','onceki-portfolyo']],['TypeScript, React, Electron',['netlik']],['pandas, NumPy',['borsa-veri-hatti']]];

  return {
    baslik:t('Ahmet Ertürk | Bilgisayar mühendisliği öğrencisi','Ahmet Ertürk | Computer engineering student'),
    tanim:t('Bilgisayar mühendisliği öğrencisi Ahmet Ertürk’ün projeleri. Her iş, ham veriden bitmiş hâline katman katman açılıyor.','Projects by Ahmet Ertürk, computer engineering student. Every piece of work opens up layer by layer, from raw data to the finished thing.'),
    govde:`
<a class="atla" href="#projeler">${t('Projelere geç','Skip to projects')}</a>
<header class="ust">
  <a class="ben" href="#bas">Ahmet Ertürk</a>
  <nav class="isler" aria-label="${t('Projeler','Projects')}">${P.map(p=>isbag(p.id)).join('')}</nav>
  <button class="tum-ac" type="button" data-tum aria-haspopup="dialog"><span class="uzun">${t('Tüm projeler','All projects')}</span><span class="kisa">${t('Tümü','All')}</span><span class="tel">${t('Projeler','Projects')}</span></button>
  <nav class="bag" aria-label="${t('Bağlantılar','Links')}"><a class="cv" href="${cv}" download>${t('CV<span> indir</span>','<span>Download </span>CV')}</a><a class="gn" href="${GITHUB}" rel="me noopener" target="_blank">GitHub</a><a class="gn" href="${LINKEDIN}" rel="me noopener" target="_blank">LinkedIn</a><a class="mail" href="mailto:${EPOSTA}">${t('E-posta','Email')}</a>${en?'<a href="../" lang="tr" hreflang="tr" aria-label="Türkçe">TR</a>':'<a href="en/" lang="en" hreflang="en" aria-label="English">EN</a>'}</nav>
</header>
<dialog class="tum" aria-labelledby="tb"><div class="tum-bas"><h2 id="tb">${t('Tüm projeler','All projects')}</h2><button type="button" data-kapat>${t('Kapat','Close')}</button></div>
<ol style="--adet:${HEPSI.length}">${HEPSI.map(satir).join('')}</ol></dialog>
<main>
<section class="acilis" id="bas">
  <canvas aria-hidden="true"></canvas>
  <div class="kim"><h1>Ahmet Ertürk</h1><p>${t('Bilgisayar mühendisliği öğrencisiyim. Oyun, 3B web ve veri araçları yapıyorum. 2027 yazı için staj arıyorum.','I’m a computer engineering student. I make games, 3D websites and data tools. Looking for an internship in summer 2027.')}</p></div>
  <ol class="katlar">${P.map((p,i)=>`<li><a href="#${p.id}" style="--n:${p.n}" data-i="${i}" data-g="${K}ad-${p.id}.webp"><b${p.tr?trAd:''}>${p.ad}</b><span>${p.kisa}</span></a></li>`).join('')}</ol>
</section>
<div id="projeler">${P.map(proje).join('')}
</div>
<section class="beceri" aria-labelledby="bb"><h2 id="bb">${t('Beceriler','Skills')}</h2>
  <dl>${beceri.map(([a,b])=>`<div><dt>${a}</dt><dd>${b.map(isbag).join('')}</dd></div>`).join('')}</dl>
  <p>${t('Bunların yanında Java, Git ve Claude Code. Türkçe ana dilim, İngilizcem B1.','Also Java, Git and Claude Code. Turkish is my native language, my English is B1.')}</p>
</section>
<section class="hakkinda">
  <div><h2>${t('Eğitim','Education')}</h2><p>${t('Marmara Üniversitesi, Bilgisayar Mühendisliği lisans, ikinci sınıf.<br>2025 – 2029 (beklenen)','Marmara University, BSc in Computer Engineering, second year.<br>2025 – 2029 (expected)')}</p></div>
  <div><h2>${t('Nasıl çalışıyorum','How I work')}</h2><p>${t('Projelerde fikir, kapsam ve testler bana ait; kod yapay zekâ destekli (Claude Code). Bu yüzden her projede sonucu ölçen testler ve denemeler var.','The ideas, scope and testing are mine; the code is AI-assisted (Claude Code). That is why every project comes with tests and measurements that check the result.')}</p></div>
  <div><h2>${t('Gönüllülük','Volunteering')}</h2><p>${t('Koşu kulübünün sosyal medya ekibinde tanıtım videoları.<br>Kasım – Aralık 2026','Promotional videos for the running club’s social media team.<br>November – December 2026')}</p></div>
</section>
</main>
<footer class="son" id="iletisim">
  <div class="yaz"><p>${t('2027 yazı için tam zamanlı zorunlu staj arıyorum, en çok 36 iş günü. İstanbul’dayım.','I’m looking for a full-time compulsory internship in summer 2027, up to 36 working days. I’m based in Istanbul.')}</p>
    <a class="posta" href="mailto:${EPOSTA}">${EPOSTA}</a>
    <p class="sira"><a href="${cv}" download>${t('CV indir (PDF)','Download CV (PDF)')}</a><a href="${cvDiger}" download hreflang="${en?'tr':'en'}">${t('İngilizce CV','CV in Turkish')}</a><a href="${GITHUB}" rel="me noopener" target="_blank">GitHub</a><a href="${LINKEDIN}" rel="me noopener" target="_blank">LinkedIn</a></p></div>
  <canvas aria-hidden="true"></canvas>
  <p class="kaynak">${t('Harita verisi © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap katkıcıları</a> (ODbL). Arazi: Copernicus DEM GLO-30, © DLR ve Airbus, ESA. Yazı: Geologica (SIL OFL).','Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL). Terrain: Copernicus DEM GLO-30, © DLR and Airbus, ESA. Typeface: Geologica (SIL OFL).')}</p>
</footer>`};
}
