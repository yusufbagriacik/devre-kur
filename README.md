# Devre Kur

TTL lojik devre projeleri için breadboard kurulum yardımcısı. Kurulum raporunuzu yükleyin; uygulama size şunları hazırlar:

- **Kurulum:** entegreleri numara sırasıyla kartlara yerleştiren, aşama aşama işaretlenebilir kontrol listesi (yerleşim, besleme, 100 nF, sabit bağlantılar, sinyal kabloları). Kablolar yalnızca pin adıyla yazılır (ör. `U3-1 ↔ U9-8`), delik harfi/numarası yoktur.
- **Aşama testleri:** her aşamadan sonra hangi pinde kaç volt görmeniz gerektiği; son aşamada saatle çalışan devrenin zaman çizelgesi.
- **Kablo haritası:** kartlar üstten alta, bütün kablolar çizili. Bir pine tıklayınca o sinyalin bütün bağlantıları vurgulanır.
- **Arıza bulma:** ölçtüğünüz değerleri girin, "Kontrol et"e basın. Uygulama ilk yanlış pini bulur, gerekirse yeni ölçüm ister ve sorunlu kabloyu ya da entegreyi söyler.
- **Simülatör:** butonlara basarak devrenin doğru kurulduğunda ne yapacağını görün.
- **Entegreler:** kullanılan her entegrenin bacak bağlantısı ve doğruluk tablosu.

Yapay zekâ gerekmez. Her şey tarayıcınızda çalışır; yüklediğiniz dosyalar, isteğe bağlı "Claude'a okut" özelliğini kullanmadığınız sürece hiçbir yere gönderilmez.

## Kullanım

**İnternetten:** depo sayfasındaki GitHub Pages bağlantısını açın.

**İndirerek:** yeşil **Code → Download ZIP** düğmesiyle indirin, ZIP'i açın, `index.html` dosyasına çift tıklayın. İnternet bağlantısı gerekmez.

## Hangi dosyaları okur?

| Dosya | Açıklama |
|---|---|
| `.docx` | Kurulum raporu. Başlığında **Pin** ve **Sinyal** sütunları olan tabloları okur; tablonun üstünde `U1 -- 74LS74` gibi bir başlık olmalı. "IC / Tip / Blok" tablosu varsa aşamaları oradan alır. |
| `.csv` | Uygulamanın şablonu (aşağıda). Excel'de doldurulabilir. |
| `.json` | Uygulamadan indirilen proje dosyası. |

## Raporum okunmadı: yapay zekâ ile dönüştürme (isteğe bağlı)

Raporunuz PDF, fotoğraf ya da farklı tablo düzenindeyse uygulamanın **Proje** sekmesindeki **"yapay zekâ ile dönüştür"** bölümünü açın. İki yol var:

1. **Claude API anahtarıyla otomatik:** API anahtarınızı girin, raporu seçin. Uygulama raporu Claude'a okutur ve çıkan tabloyu kendisi yükler.
   - Anahtarı [console.anthropic.com](https://console.anthropic.com) → API Keys bölümünden alırsınız. API, Claude.ai aboneliğinden ayrıdır ve kullandıkça ücretlidir.
   - Anahtar yalnızca sizin tarayıcınızda kalır, istek doğrudan Anthropic'e gider.
   - .pdf, .docx, .txt ve fotoğraf dosyaları gönderilebilir.
2. **Anahtarsız:** "Promptu kopyala" düğmesiyle promptu alın, Claude (ya da başka bir yapay zekâ) sohbetine raporunuzla birlikte yapıştırın, çıkan tabloyu uygulamadaki kutuya yapıştırıp **Yükle**'ye basın. Prompt: [docs/yapay-zeka-promptu.md](docs/yapay-zeka-promptu.md).

Yapay zekâ hata yapabilir. Yükledikten sonra **Kontrol** bölümündeki uyarılara bakın. Uygulamanın geri kalanı (kurulum, harita, arıza bulma, simülatör) yapay zekâ kullanmaz.

## CSV şablonu

[`sablon.csv`](sablon.csv) dosyasını indirip doldurun. Ayırıcı noktalı virgül (`;`), virgül de olur.

```
#proje=Projemin adı
#saat_hz=4
Parça;Tip;Pin;Sinyal;Aşama;Not
U1;74LS74;1;RESET';3;
U1;;2;GND;;
U1;;3;CLK;;
RESET;buton;;RESET';2;
LED_Q;led;;Q0';2;
```

- **Entegre satırları:** Parça = `U1`, `U2`…; Tip yalnızca ilk satırda yeterli; Pin = bacak numarası; Sinyal = hat adı. Aynı hattaki bütün pinlere aynı adı yazın. Sabit bağlantılar `GND` ya da `+5 V`. VCC/GND pinlerini yazmasanız da otomatik eklenir.
- **Aşama:** entegrenin hangi aşamada kurulacağı. Boşsa her kart bir aşama olur.
- **Panel parçaları:** Tip = `buton` (basılınca 0), `buton+` (basılınca 1), `anahtar`, `led` (sinyal 0 iken yanar), `led+` (sinyal 1 iken yanar), `saat`, `gosterge-anot` / `gosterge-katot` (Pin sütununa segment harfi a–g).

Örnek: [`ornekler/proje-d-asansor.csv`](ornekler/proje-d-asansor.csv) (4 katlı asansör, 15 entegre).

## Desteklenen entegreler

7400, 7402, 7404, 7408, 7410, 7411, 7420, 7421, 7427, 7430, 7432, 7447, 7448, 7474, 7483, 7485, 7486, 7490, 7493, 74112, 74138, 74139, 74151, 74153, 74157, 74161, 74163, 74194, 74283, 555. LS/HC/HCT önekleri tanınır (`74LS74` = `7474`).

Kütüphanede olmayan entegreler kurulum listesinde ve haritada görünür ama simüle edilmez. Yeni entegre eklemek için `js/chips.js` dosyasına bacak adlarını ve mantık fonksiyonunu yazmak yeterli; dosyanın başında biçim anlatılıyor.

## Dosya düzeni

```
index.html          uygulama
css/app.css         görünüm
js/chips.js         entegre kütüphanesi
js/sim.js           simülatör
js/import.js        CSV / JSON / DOCX okuyucu, kontroller
js/layout.js        yerleşim, kablolar, aşamalar, kontrol listesi
js/analysis.js      beklenen değerler, senaryolar, arıza bulma mantığı
js/app.js, map.js, fault.js, simui.js   arayüz
js/ai.js            isteğe bağlı: raporu Claude API ile tabloya çevirme
js/data.js          örnek proje, şablon ve prompt (gömülü)
vendor/jszip.min.js .docx okumak için (MIT)
```

## Lisans

MIT. JSZip kendi lisansıyla (MIT/GPLv3) dağıtılır.
