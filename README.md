# İzmit ve Umuttepe

İzmit Çarşı ve Umuttepe Kampüsü’nde gezinti oyunu. WebGL destekli bir tarayıcı gerekir.

Çevrim içi oyun için sunucunun adresini açıp oyuncu adını gir. Sohbet, ortak sinema yayını ve başka oyuncuların araçlarına binme sunucu bağlantısı gerektirir.

## A Kapısı açık hava sineması

Umuttepe Peronlar yakınında **Sinema** düğmesine veya **B** tuşuna bas. YouTube bağlantısını yapıştır ve **Herkes için başlat** seçeneğini kullan. Canlı yayın izliyorsan **Canlı yayın** kutusunu işaretle. Ekrana bakan oyuncular aynı yayına katılır. Herkes **Sesi aç** ile kendi sesini yönetir. **Ekrana bak** görüntüyü ortalar, **Geri dön** veya **Esc** oyuna döndürür. **F** tam ekranı, **P** oyun müziğini, **Y** video sesini açar veya kapatır. **− / +** video görünürken video seviyesini, diğer zamanlarda oyun müziği seviyesini ayarlar.

Peronlara yakın oyuncular yayını değiştirebilir veya **Yayını kapat** ile bitirebilir. Sunucu yeniden başladığında seçim sıfırlanır. Video doğrudan YouTube oynatıcısından gelir. Başka sitelerde oynatılmasına izin verilen videolar gerekir.

## İnternete açma

### 1. GitHub deposunu hazırla

1. ZIP dosyasını bir klasöre çıkar. [GitHub'da yeni depo aç](https://github.com/new). Ad olarak **izmit-umuttepe** kullanabilirsin. Başlangıçta depoyu Private seçebilirsin.
2. **Create repository** düğmesine bas. Boş depoda **uploading an existing file** bağlantısını kullan. Mevcut depoda **Add file → Upload files** seçeneğini aç.
3. Çıkardığın klasörün içindeki dosyaları birlikte sürükle ve **Commit changes** ile kaydet. Depoyu açtığında **Dockerfile**, **server.js**, **world.js**, **traffic-server.js**, **package.json** ve **izmit.html** doğrudan ana dizinde görünmeli. ZIP dosyasını tek başına yüklemek oyunu çalıştırmaz.

[GitHub dosya yükleme kılavuzu](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository) · [GitHub Pages statik site hizmeti](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

### 2. Tek bir Render sunucusu aç

1. [Render panelinde](https://dashboard.render.com/) **New → Web Service** seç. GitHub hesabını bağla, oyun deposuna erişim ver ve depoyu seç.
2. Servise benzersiz bir ad ver. Ana dalı seç, genellikle main olur. Root Directory alanını boş bırak.
3. **Language / Runtime** alanında **Docker** seç. Depo kökündeki Dockerfile otomatik olarak node server.js komutunu çalıştırır. Özel Docker Command alanını boş bırak.
4. İstersen mevcut seçeneklerden Free ile başla. Sunucuyu **tek kopya** çalıştır. Sağlık denetimi için **/health** yolunu kullanabilirsin. PORT değerini platform sağlar.
5. Kapasiteyi aşağıdaki gibi ayarla veya otomatik yük kontrolünü kullan. **Create Web Service** ya da **Deploy Web Service** ile dağıtımı başlat.
6. Durum **Live** olduğunda paneldeki HTTPS bağlantısını aç. Arkadaşlarına aynı onrender.com bağlantısını gönder. Herkes adını seçip Oyuna başla düğmesine bastığında aynı dünyaya katılır. Ek oda, ikinci servis veya ayrı bir site gerekmez.

[Render Web Services](https://render.com/docs/web-services) · [Docker dağıtımı](https://render.com/docs/docker) · [Ücretsiz servislerin çalışma koşulları](https://render.com/docs/free)

Free servis 15 dakika trafik almazsa uykuya geçebilir. Sonraki açılış yaklaşık bir dakika sürebilir. Sunucu yeniden başlarsa bellekteki oturumlar sıfırlanır. Güncelleme için aynı depoya yeni dosyaları kaydet. Otomatik dağıtım kapalıysa panelde Manual Deploy ile son değişikliği yayınla.

### 3. Kapasite ve doğrulama

GitHub Pages statik içerik yayınlar. Oyunun Node.js süreci Render üzerinde çalışır. Render planından çıkarılabilen sabit bir eşzamanlı oyuncu sayısı yoktur.

- Barındırma hizmetinin verdiği veya yük testinde ölçtüğün kapasite varsa Render → Environment altında **HOST_CAPACITY** değişkenine bu tam sayıyı gir. Sunucu kapasitenin %90’ını aşağı yuvarlar. Örneğin 20 için 18, 50 için 45 kişi alır. Bu sayılar plan garantisi değildir.
- Bu değişken yoksa sabit oyuncu sınırı uygulanmaz. Node.js olay döngüsü doluluğu veya tahmini bellek kullanımı %90’a ulaşırsa yeni bağlantılar geçici olarak reddedilir. Bu koruma, bant genişliğini veya gerçek oyuncu kapasitesini ölçmez.
- Adresin sonuna **/health** eklediğinde players bağlı kişi sayısını, limit ayarlanan sınırı, busy yük durumunu gösterir. limit değeri null ise sayı sınırı girilmemiştir.
- İki farklı sekmeyle dene. Sol üstte iki oyuncunun da adı görünmeli. İki sekmeyi Umuttepe’ye götür. Sürücü V ile araç alsın. Yolcu duran aracın yanına yürüyüp G tuşuna bassın. En fazla üç yolcu binebilir. Tekrar G ile inilir.
- Oyun bağlantısına erişebilen herkes katılabilir. Özel depo, sunucu bağlantısını gizli yapmaz. Hesap, parola veya kalıcı kayıt yoktur. Bağlantısı kesilen kişinin yeri yaklaşık 15 saniye sonra yeniden kullanılabilir.

## Bilgisayarında çalıştırma

Node.js 20 veya üstü kurulu bir bilgisayarda proje klasöründe aşağıdaki komutu çalıştır. Ek paket gerekmez.

    node server.js

[Yerel oyunu aç](http://localhost:8080). Terminal açık kaldığı sürece sunucu çalışır. Durdurmak için Ctrl+C kullan. Bağlantı koptuğunda oyun duraklar ve otomatik yeniden bağlanmayı bekler.

## Arayüz ve haritalar

Sağ üstteki ayar düğmesinden grafik kalitesini, gölgeleri, görüş mesafesini, fare hassasiyetini, HUD boyutunu ve opaklığını, FPS göstergesini ve tam ekranı ayarlayabilirsin. Görüntü ve kontrol ayarları tarayıcıda saklanır. Mobilde ses seviyesi de bu menüdedir. Tam ekran ve yatay yön tarayıcının iznine bağlıdır.

İzmit ve Umuttepe aynı sunucudaki ayrı bölgelerdir. İsim listesi ve sohbet ortaktır. PC'de sohbet sol altta, mini harita sağ alttadır. Mobilde sol üstteki çevrim içi sayısına dokunarak isim listesini açıp kapatabilirsin. Harita simgesiyle büyük haritayı açabilirsin. Baş üstü mesajları aynı bölgede yakındaki oyuncularda 7 saniye görünür. Sunucu son 50 mesajı bellekte tutar.

Bölge geçişleri için `regions.js`, şehir kurulumu için `city.js`, arayüz için `hud.js` ve `hud.css` de dağıtıma dahil edilmelidir. Tüm oyun dosyalarını aynı dizinde tut. Yerel yük testi için yalnızca kendi bilgisayarında `node bench.cjs` çalıştırabilirsin.

## Kontroller

Telefon ve tablette sol alt alana dokunup parmağını kaydırarak yürü veya araç sür. Çubuk ilk dokunduğun yerde belirir ve parmağını kaldırınca kaybolur. Kamerayı çevirmek için oyun alanını tek parmakla sürükle. Yürürken iki parmakla kamera mesafesini ayarlayabilir, Kamera düğmesiyle bakış açısını değiştirebilirsin. Sağdaki uzun gaz pedalı tek başına hızlandırır. Soldaki geniş pedal fren yapar. Çubukla direksiyonu kontrol et, geri gitmek için aşağı çek. Kamera düğmesi üst sıradadır. 33 yolculuğu iki yönde de 5 saniye sürer. Varışta in düğmesi etkinleşir.

| Tuş | İşlev |
| --- | --- |
| W A S D veya yön tuşları | Yürü veya sür |
| Shift | Yürürken koş, gaz verirken hızlan |
| Oyun alanına tıkla | Fareyle bak. Esc ile imleci bırak. Q ve E ile de dönebilirsin |
| V | Kampüste araca bin veya in |
| G | Duran başka bir araca yolcu olarak bin veya in |
| C | Kamera değiştir. Araçta kendi koltuğundan bak veya dış kameraya geç |
| Boşluk | Fren |
| M | Bulunduğun bölgenin haritasını aç veya kapat |
| Enter veya T | Sohbeti aç. Enter ile gönder, Esc ile yazmayı bırak |
| R | Yakındaki nesneyle etkileşim veya otobüse binme |
| P | Müzik |
| F | Tam ekrana geç veya çık |

Araçta bir sürücü ve üç yolcu için ayrı koltuklar var. Bir yolcu inince diğer yolcular yerlerinde kalır. Telefonda üst sıradaki kamera simgesiyle araç içini görebilirsin. Görüntüyü sürükleyerek etrafına bakabilirsin.

Umuttepe’de dört araç ringlerde, en fazla on iki araç da diğer yollarda sırayla hareket eder. Yan yol seferleri arasında kısa aralar vardır. Haritada yolları veya engelleri değiştirirsen `REBUILD_TRAFFIC_PLAN=1` ortam değişkeniyle `node game.test.js` çalıştırarak `traffic-plan.js` dosyasını yenileyebilirsin. Sunucu ve istemci aynı güzergâh dosyasını kullanır.

Kampüs haritasında yatay mesafeler kaynak verinin %72’sidir. 33 peronu A Kapısı’nın dışındadır. Asfalt ve çimen aynı hız ayarını kullanır. Araç bir NPC’ye temas ettiğinde hızını korur. Açık alan varsa NPC 2–3 metre ötede oturur halde yere iner, ayağa kalkıp rotasına döner. Bina, duvar, araç ve diğer oyuncu çarpışmaları ayrı işlenir.

Ortak sunucu kampüs trafiğini, çarşı araçlarını, tramvayları, 33 otobüsünü, yolcu koltuklarını ve NPC temas olaylarını paylaşır. Yaya rotaları, hayvanlar ve sahil hareketleri ortak saate göre hesaplanır. Oyuncu hareketleri cihazdan bildirilir. Ağ gecikmesi küçük görüntü farklarına yol açabilir.

`node --test` komutu sunucu, kapı geçişleri, araç hareketi ve NPC animasyonu için otomatik testleri çalıştırır. Veri kaynakları ve önceki sürüm notları [WP09.txt](WP09.txt) içindedir. Harita verileri © OpenStreetMap katkıcıları, ODbL 1.0. Yükseklik kaynağı Copernicus DEM. İlgili lisans dosyalarını ve kaynak notlarını dağıtımda koru.
