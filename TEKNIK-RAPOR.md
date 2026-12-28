# İzmit ve Umuttepe teknik teslim raporu

## Arayüz ve kontroller

- Bilgisayarda isimler sol üstte, son 12 kısa mesaj ve giriş alanı sol altta, mini harita sağ altta. Kaydırarak 50 mesaja kadar geçmiş görüntülenir. Eski satırlar okunurken yeni mesajlar ekranı aşağı çekmez.
- Mobilde mini harita çizilmez. Sağ üstte harita, müzik, tam ekran, kamera ve ayarlar bulunur. Kullanılamayan kamera geçişi araçtayken gizlenir. Sohbet önizlemesi dikeyde dört, yatayda üç kısa satıra kadar gösterir. Çevrim içi sayısına dokununca isimler aşağı açılır. Sohbet, isim listesi ve Koş aynı yarı saydam zemini kullanır.
- Joystick sol alt bölgede, genişliğin %46’sı ve yüksekliğin alttan %56’sı içinde ilk temas noktasında belirir. Sağdaki uzun pedal tek başına gaz verir ve hızlandırır. Soldaki geniş pedal fren yapar. Joystick ile yön ve geri vites korunur.
- Bilgisayarda oyun alanına tıklandığında fare kilidi istenir. Esc ile serbest bırakılır. Desteklenmeyen tarayıcılarda sürükleme kullanılabilir. Paneller açılınca hareket girdileri temizlenir. Kapatınca oyun alanına yeniden tıklanabilir.
- M haritayı açıp kapatır. P müziği, F tam ekranı, C kamerayı değiştirir. Enter veya T sohbeti açar. Enter gönderir, Esc yazmayı bitirir. Metin girişinde oyun kısayolları işlemez.
- Düşük, orta ve yüksek seçenekleri piksel yoğunluğunu, gölge çözünürlüğünü ve uzaktaki detayları değiştirir. Gölge, görüş, fare hassasiyeti, HUD ölçeği ve opaklığı ile FPS tercihi tarayıcıda saklanır. Telefonlarda başlangıçta orta kalite ve gölgeler kapalı seçilir. Tam ekran ve yatay yön izni cihazın tarayıcısına bağlıdır.
- 33 binme düğmesi üstte ve kompakt. Her iki yönde yolculuk beş saniye sürer. Durakta otobüsü bekleme, varışta inme ve hedef sahneyi yükleme bu süreye dahil değildir.

## Mimari, korunan özellikler ve düzeltmeler

Tek Node.js sunucusu, çevrim içi giriş, kullanıcı adı, ortak sohbet, mevcut ölçekler ve koordinatlar, işyerleri, Analiz katları, NPC rotaları, çevre etkileşimleri, araçlar, yolcu koltukları, tramvay, otobüs ve hızlı ulaşım korunur. Yeni bir servis veya bağımlılık eklenmedi.

- İzmit haritası, asansör ve öğretmen sohbetinin ortak açılış işlevi strict mode altında silinmiş drag değişkenine yazıyordu. Ortak girdi sıfırlama işlevi kullanıldı.
- İzmit, Umuttepe ve yolculuk sahnesi ayrı yaşam döngülerine sahip. Umuttepe veri dosyaları ve kodu ilk ziyarette istenir. Geçişte eski sahne, NPC’ler, fizik indeksleri, yerel dokular, gölge hedefleri ve GPU nesneleri bırakılır. Karakter, ortak materyaller, istemci kodu ve oturum korunur. Statik dosyalar ETag ile doğrulanır. İlk karede görülen negatif zaman adımı engellendi.
- Sunucu hareketleri oda bazında gönderir. İsim listesi ve 50 mesajlık sohbet ortaktır. Değişiklikler onay numarasıyla izlenir. Yanıt kaybında tam bölge bilgisi yenilenir. 125 oyun biriminden uzaktaki oyuncuların hareket güncelleme aralığı en az 330 ms olur. Trafik aynı adım boyunca paylaşılır, boş bölgenin trafik simülasyonu ilerletilmez. Yaya ve hayvan konumları ortak saate dayanır.
- İstemci mesajları düz metin olarak yazar. Sunucu mesajı 200 karakterle ve oturum başına 650 ms aralıkla sınırlar. Oturum kimliği, tekrar kullanılan oyuncu numarasının eski balonları devralmasını önler. Balonlar aynı bölge ve katta 32 birim içinde gösterilir, en fazla üç tanesi tutulur, 7 saniyede silinir. Balonlar ayrı bir ağ mesajı üretmez.
- Mevcut instancing korunur. Kamera dışında kalan hareketli gruplar örnek tamponlarına kopyalanmaz. Uzaktaki NPC güncellemeleri seyreltilir, tabelalar ve temas gölgeleri mesafeye göre çizilir. Gizli sekmede çizim durur ve ağ yoklaması seyrelir.

## Yerel sunucu ölçümleri

Her hücre önce → sonra sırasındadır. Node.js 24.24.0, yalnızca 127.0.0.1, her senaryo ayrı sunucu süreci. Oyuncular dönüşümlü olarak iki bölgeye yerleştirildi. Üçte bire yakını sabit, kalanı hareketliydi. 75 ms arayla 14 ısınma turu ve 60 ölçüm turu uygulandı. Üç koşunun ortancaları alındı.

| Oyuncu | CPU, tek çekirdek % | Süreç RSS, MiB | JSON, KiB/sn | İstek ve yanıt çifti/sn |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 2,77 → 2,42 | 56,78 → 54,54 | 9,65 → 7,96 | 13,29 → 13,30 |
| 5 | 4,85 → 6,59 | 59,52 → 60,96 | 81,09 → 47,30 | 66,49 → 66,59 |
| 10 | 8,30 → 9,02 | 62,31 → 62,39 | 248,82 → 104,93 | 133,16 → 133,01 |
| 15 | 9,72 → 9,34 | 61,69 → 61,39 | 505,93 → 175,15 | 199,75 → 199,65 |
| 20 | 9,36 → 8,67 | 62,63 → 62,11 | 849,38 → 246,43 | 266,06 → 266,52 |

CPU süresi process.cpuUsage ile ölçüldü. RSS ölçüm sonundaki süreç belleğidir. Trafik iki yöndeki JSON gövdeleridir. HTTP başlıkları, TLS, statik indirmeler ve tarayıcı grafikleri bu ölçümün dışındadır. Karşılaştırma aynı istek yüküyle yapıldığı için gerçek istemcinin sabit dururken konumu atlaması bu tabloya yansımaz. 20 oyuncuda JSON hacmi %71 azaldı. CPU ve RSS her senaryoda düşmedi. Özellikle 5 ve 10 oyuncuda CPU ortancası yükseldi. Bu ölçümler Render kapasite garantisi vermez.

## Yerel tarayıcı ölçümleri

Aynı bilgisayarda Chrome, Intel Arc 130V, 960 × 540, cihaz piksel oranı 1, bir istemci, sabit başlangıç konumları, varsayılan masaüstü kalite ayarı. Her sahnede 1,5 saniye bekleme ve bellek toplama ardından yaklaşık 6,5 saniye kare sayımı yapıldı. Bunlar tek koşunun örnekleridir. Çizim çağrıları son kareye aittir. JS belleği tarayıcının kullanılan JavaScript yığınıdır. GPU belleğinin bayt miktarı veya toplam sekme RAM’i ölçülmedi.

| Sahne | FPS | JS yığını, MiB | Çizim çağrısı | Geometri / doku sayısı |
| --- | ---: | ---: | ---: | ---: |
| İzmit | 60,1 → 60,2 | 19,6 → 16,8 | 341 → 230 | 54 / 65 → 51 / 50 |
| Umuttepe | 60,1 → 60,1 | 49,1 → 37,8 | 563 → 490 | 457 / 180 → 309 / 69 |
| İzmit’e dönüş | 60,1 → 60,1 | 48,7 → 19,2 | 362 → 255 | 457 / 184 → 51 / 54 |

Sayfa başlangıcından isim ekranına 1.763 → 1.701 ms, hızlı geçiş tetiklemesinden kampüsün etkin olmasına 2.586 → 2.335 ms, İzmit’e dönüşe 3 → 950 ms ölçüldü. Bunlar otomasyonun ekran durumunu kontrol ettiği sürelerdir. İlk tamamen çizilmiş kareyi ayrı ölçmedik. Dönüş, önceki sürümün bellekte tuttuğu İzmit sahnesini yeniden kurduğu için uzadı. FPS yaklaşık 60’ta kaldı.

## Test sonuçları ve sınırlar

- JavaScript sözdizimi kontrolleri ve Node testleri geçti. 10 testte kapılar, araç hareketi, çarpışma, NPC toparlanması, geç katılım, dokunmatik çubuk, Analiz, tramvay, otobüs, yolculuk süresi, yolcular, metin sınırları, oda değişimi, uzak oyuncular, kayıp yanıt, zaman aşımı ve statik dosya erişimi denetlendi.
- Yerel Chrome testinde 1366 × 768 masaüstünde M ile iki büyük harita, Pointer Lock, yatay ve dikey fare hareketi, Esc, Enter ile gönderim, yazarken W ve M engeli, 16 mesajla kaydırma, balon sınırı ve kaybolma, ayarlar, tekrar bölge geçişi, sürücünün ayrılması ve bağlantı kesilip geri gelmesi denendi. Konum ve sohbet testi için gerçek istemciyle birlikte yerel API üzerinden test oyuncuları kullanıldı.
- Dokunma emülasyonunda 320 × 568, 390 × 844, 844 × 390, 768 × 1024 ve 1024 × 768 boyutları kullanıldı. Kamera, oyuncu sayısının değişmesi, aşağı açılan isim listesi, joystick, eşzamanlı sürükleme, gaz, fren, tam ekran giriş ve çıkışı, mobil haritalar denendi. Kampüsten dönüşte varış kontrolü yaklaşık 5,09 saniyede etkin görüldü. İki yöndeki süre Node testinde 4,99 ve 5,00 saniye sınırlarında doğrulandı. Tarayıcıda gidiş için otobüsün durması ve varış zamanı test sırasında ileri alındı.
- Telefon emülasyonu fiziksel cihazın GPU’sunu, sanal klavyesini, Safari’nin adres çubuğunu ve işletim sisteminin yön iznini tam olarak temsil etmez. Fiziksel iOS ve Android üzerinde doğrulama yapılmadı.
- Docker komutu bu bilgisayarda bulunmadığından imaj oluşturulmadı. Dockerfile kopyalama deseni CSS için genişletildi. Node başlangıcı, statik dosyalar, önbellek doğrulaması ve HTTP uçları yerelde denendi. Canlı Render yük testi, GitHub push ve dağıtım yapılmadı.
- Mevcut Three.js klasik dağıtımı başlatılırken eski yükleme biçimi uyarısı veriyor. Sürüm ve yükleme modeli korunmuştur. Oyuncu konumları hâlâ istemciden bildirilir. Sunucu yeniden başlarsa bellekteki geçmiş ve oturum numaraları sıfırlanır.

## Dosyalar

| Grup | Dosyalar |
| --- | --- |
| Yeni çalışma dosyaları | `city.js`, `regions.js`, `hud.js`, `hud.css` |
| Güncellenen istemci | `izmit.html`, `izmit.js`, `online.js`, `analiz.js`, `sahil.js`, `environment.js`, `campus.js`, `campus-detail.js`, `campus-life.js`, `transit.js` |
| Yeniden yüklenebilir harita verileri | `umuttepe-dem.js`, `umuttepe-osm.js`, `umuttepe-trees.js` |
| Sunucu ve paketleme | `server.js`, `traffic-server.js`, `Dockerfile` |
| Testler ve belgeler | `bench.cjs`, `game.test.js`, `server.test.js`, `README.md`, `TEKNIK-RAPOR.md` |

Üç harita verisi dosyasında yalnızca yeniden yüklemeyi sağlayan değişken tanımı değişti. Koordinatlar, ölçüler ve veri dizileri korunmuştur. Yeni sürümü dağıtırken istemci, veri dosyaları ve sunucuyu birlikte güncelle.

## Çalıştırma

Node.js 20 veya yenisiyle PowerShell’de aşağıdaki komutları çalıştır. Paket kurulumu gerekmez.

```powershell
Set-Location -LiteralPath 'C:\GPT-Deneme\izmit umuttee'
node --test
node server.js
```

[Yerel oyunu aç](http://localhost:8080). Sunucuyu durdurmak için Ctrl+C kullan. Ayrı bir terminalde `node bench.cjs` yerel test sunucularını kendi açıp kapatır. Harici bir hedefe bağlanmaz.

