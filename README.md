<div align="center">

# ⚡ Devre Kur

**TTL lojik devre raporunu yükle, breadboard'u aşama aşama kur, arızayı ölçerek bul.**

![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-2ea44f)
![Kurulum gerektirmez](https://img.shields.io/badge/kurulum-gerekmez-0E7C80)
![Çevrimdışı çalışır](https://img.shields.io/badge/internet-gerekmez-1D62D6)
![Yapay zekâ isteğe bağlı](https://img.shields.io/badge/yapay%20zek%C3%A2-iste%C4%9Fe%20ba%C4%9Fl%C4%B1-8B5CF6)

[**Uygulamayı aç**](#hızlı-başlangıç) · [Ne yapar?](#ne-yapar) · [Rapor biçimi](#rapor-biçimi) · [SSS](#sık-sorulan-sorular)

<img src="docs/img/harita.png" alt="Kablo haritası: bir sinyale tıklayınca bütün bağlantıları vurgulanıyor" width="900">

</div>

---

## Neden?

Lojik laboratuvarında 10–15 entegreli bir devreyi breadboard'a kurmak saatler sürer. Bir kablo tek bir pin kayınca devre çalışmaz ve hatanın nerede olduğunu bulmak kurmaktan uzun sürer.

Devre Kur, raporunuzdaki pin tablolarından şunları otomatik çıkarır: hangi entegrenin nereye takılacağı, hangi kablonun hangi pinden hangi pine gideceği, her aşamadan sonra hangi pinde kaç volt ölçmeniz gerektiği. Devre çalışmazsa, ölçtüğünüz değerlerden sorunlu kabloyu bulur.

## Hızlı başlangıç

| Yol | Ne yapacaksınız |
|---|---|
| 🌐 **Tarayıcıdan** | Deponun **GitHub Pages** bağlantısını açın (sağdaki *About* kutusunda). |
| 💾 **İndirerek** | Yeşil **Code → Download ZIP**, ZIP'i açın, `index.html`'e çift tıklayın. İnternet gerekmez. |

Sonra:

1. **Proje** sekmesinde raporunuzu (`.docx`) ya da tablonuzu (`.csv`) sürükleyin. Denemek için **Örnek projeyi aç**'a basın.
2. **Kurulum** sekmesinde aşamaları sırayla yapın, her maddeyi işaretleyin, her aşamanın sonundaki testi yapın.
3. Bir şey tutmazsa **Arıza bulma** sekmesine geçin.

## Ne yapar?

### 📋 Aşama aşama kurulum

Entegreler numara sırasıyla kartlara yerleştirilir, kartlar üstten alta dizilir (Panel, B1, B2…). Her aşamada yerleşim, besleme, 100 nF kondansatörler, sabit bağlantılar ve sinyal kabloları ayrı ayrı işaretlenir. Kablolar **yalnızca pin adıyla** yazılır (`U3-1 ↔ U9-8`); delik harfi ya da numarası yoktur. İşaretleriniz tarayıcıda saklanır.

<img src="docs/img/kurulum.png" alt="Kurulum sekmesi: aşama 4'ün işaretlenmiş maddeleri" width="800">

### ✅ Her aşamanın testi

Her aşamanın sonunda, o ana kadar takılı entegrelerle hangi pinde **0 V**, **5 V** ya da **arada** (henüz bağlanmamış giriş) görmeniz gerektiği listelenir. Son aşamada devre saatle simüle edilir ve gerçek devrede göreceğiniz olaylar zaman çizelgesi olarak verilir.

<img src="docs/img/sistem-testi.png" alt="Sistem testi: CALL2 senaryosunun zaman çizelgesi" width="800">

### 🗺️ Tıklanabilir kablo haritası

Bütün kartlar ve kablolar tek ekranda, aşama renkleriyle. Bir pine tıklayın ya da sinyal adını yazın: o hattın bütün kabloları ve gittiği bütün pinler vurgulanır.

### 🔍 Arıza bulma

Bir senaryo seçin (ör. "RESET, sonra CALL2"), ölçtüğünüz değerleri **0 V / 5 V / Arada** düğmeleriyle girin ve **Kontrol et**'e basın. Uygulama:

- sinyal akışında ilk yanlış pini bulur,
- gerekirse ölçmeniz gereken yeni pinleri tabloya ekler (o çıkışın girişleri, beslemesi, kablonun geçtiği ara pinler),
- sonunda **"Sorunlu kablo: U9-6 → U11-2"** ya da **"U12 entegresini değiştirin"** gibi bir sonuç verir.

<img src="docs/img/ariza.png" alt="Arıza bulma: ölçülen değerler ve sonuç" width="800">

### 🎛️ Simülatör

Butonlara basın, anahtarları çevirin, saati çalıştırın. LED'ler ve 7 segment gösterge, devre doğru kurulduğunda ne yapacaksa onu yapar. **Pin ölç** kutusuna `U4-2` yazıp o pinin değerini görebilirsiniz.

<img src="docs/img/simulator.png" alt="Simülatör: ön panel, LED'ler ve gösterge" width="800">

### 📘 Entegreler

Projede kullanılan her entegrenin bacak bağlantı şeması, açıklaması ve doğruluk tablosu.

## Rapor biçimi

| Dosya | Ne okunur |
|---|---|
| **`.docx`** | Başlığında **Pin** ve **Sinyal** sütunları olan tablolar. Tablonun üstünde `U1 -- 74LS74` gibi bir başlık olmalı. *IC / Tip / Blok* tablosu varsa aşamalar oradan alınır. Butonlar, LED'ler ve gösterge tahmin edilir; Proje sekmesinden düzeltilebilir. |
| **`.csv`** | Uygulamanın şablonu ([`sablon.csv`](sablon.csv)). Excel'de doldurulabilir. |
| **`.json`** | Uygulamadan dışa aktarılan proje. |

### CSV şablonu

```csv
#proje=Projemin adı
#saat_hz=4
Parça;Tip;Pin;Sinyal;Aşama;Not
U1;74LS74;1;RESET';3;
U1;;2;GND;;
U1;;3;CLK;;
U2;74LS08;1;Q0;4;
RESET;buton;;RESET';2;
SAAT;saat;;CLK;2;
LED_Q;led;;Q0';2;
```

- **Entegre satırları:** `Parça` = U1, U2…; `Tip` ilk satırda yeterli; `Pin` = bacak numarası; `Sinyal` = hattın adı. **Aynı hattaki bütün pinlere aynı adı yazın.** Sabit bağlantılar `GND` ya da `+5 V`. VCC/GND pinlerini yazmasanız da otomatik eklenir.
- **`Aşama`:** entegrenin hangi aşamada kurulacağı. Boş bırakılırsa her kart bir aşama olur.
- **Panel parçaları:** `Tip` olarak şunlardan biri yazılır:

  | Tip | Anlamı |
  |---|---|
  | `buton` | basılınca 0 |
  | `buton+` | basılınca 1 |
  | `anahtar` | 0 ya da 1 konumlu anahtar |
  | `led` | sinyal 0 iken yanar |
  | `led+` | sinyal 1 iken yanar |
  | `saat` | dış saat girişi |
  | `gosterge-anot` / `gosterge-katot` | 7 segment gösterge; `Pin` sütununa segment harfi a–g yazılır |

Tam bir örnek: [`ornekler/proje-d-asansor.csv`](ornekler/proje-d-asansor.csv) (4 katlı asansör kontrolcüsü, 14 lojik entegre + 555).

### Raporum okunmadı

Uygulamada **Proje → "yapay zekâ ile dönüştür"** bölümünü açın:

- **Claude API anahtarıyla:** anahtarınızı girip raporu (PDF, .docx, fotoğraf) seçin. Uygulama raporu Claude'a okutur ve tabloyu kendisi yükler.
  - Anahtarı [console.anthropic.com](https://console.anthropic.com)'dan alırsınız. API, Claude.ai aboneliğinden ayrıdır ve kullandıkça ücretlidir.
  - Anahtar yalnızca sizin tarayıcınızda kalır.
- **Anahtarsız:** hazır promptu kopyalayıp herhangi bir yapay zekâ sohbetine raporunuzla birlikte verin, çıkan tabloyu uygulamaya yapıştırın. Prompt: [`docs/yapay-zeka-promptu.md`](docs/yapay-zeka-promptu.md).

Yapay zekâ yalnızca bu dönüştürme adımında kullanılır. Kurulum, harita, arıza bulma ve simülatör tamamen kurallarla çalışır.

## Desteklenen entegreler

| Grup | Entegreler |
|---|---|
| Kapılar | 7400, 7402, 7404, 7408, 7410, 7411, 7420, 7421, 7427, 7430, 7432, 7486 |
| Flip-flop | 7474, 74112 |
| Kod çözücü / MUX | 74138, 74139, 74151, 74153, 74157 |
| Gösterge sürücü | 7447 (ortak anot), 7448 (ortak katot) |
| Aritmetik | 7483, 74283, 7485 |
| Sayıcı / yazmaç | 7490, 7493, 74161, 74163, 74194 |
| Saat | 555 (NE555, LM555) |

`74LS`, `74HC`, `74HCT`, `SN74…` önekleri tanınır. Kütüphanede olmayan bir entegre kurulum listesinde ve haritada görünür ama simüle edilmez.

## Sık sorulan sorular

**Pin numaralarını nasıl sayarım?**
Çentik solda olacak şekilde tutun. Alt sıra soldan sağa 1, 2, 3…; üst sıra soldan sağa en büyük numaradan geriye (14 pinlide 14, 13, 12…). En sık hata, üst sıradaki bir kabloyu bir pin kaydırmaktır.

**"Arada" ne demek?**
Multimetrede 0,8 V ile 2,4 V arası. Bir TTL girişi hiçbir yere bağlı değilse genelde 1,4–1,8 V görürsünüz. 2,2–2,5 V gibi değerler iki çıkışın aynı hatta çakıştığını gösterir.

**Arıza bulurken saati neden durduruyoruz?**
Saat çalışırken değerler saniyede birkaç kez değişir ve multimetre sabit bir şey göstermez. Uygulama hangi kabloyu çıkarıp saat girişini GND'ye bağlayacağınızı söyler. Saat girişini boşta bırakmayın: parazitten sahte darbe alır.

**Verilerim bir yere gidiyor mu?**
Hayır. Yalnızca "Claude'a okut" düğmesini kullanırsanız rapor Anthropic'e gönderilir.

**Yeni bir entegre nasıl eklenir?**
`js/chips.js` dosyasında bir entegre tanımı şunlardan oluşur:
- bacak adları,
- VCC ve GND pinleri,
- çıkış pinleri,
- bir `eval` fonksiyonu (çıkışları girişlerden hesaplar),
- sıralı entegreler için `clocks` listesi.

Dosyanın başında biçim anlatılıyor; benzer bir entegreyi kopyalayıp değiştirmek en kolayı.

## Proje yapısı

```
index.html             uygulama
css/app.css            görünüm (açık/koyu tema)
js/chips.js            entegre kütüphanesi
js/sim.js              mantık simülatörü
js/import.js           CSV / JSON / DOCX okuyucu ve tablo kontrolleri
js/layout.js           yerleşim, kablo ağaçları, aşamalar, kontrol listesi
js/analysis.js         beklenen değerler, senaryolar, arıza bulma mantığı
js/app.js              Proje, Kurulum, Entegreler sekmeleri
js/map.js              kablo haritası
js/fault.js            arıza bulma sekmesi
js/simui.js            simülatör sekmesi
js/ai.js               isteğe bağlı Claude API dönüştürme
js/data.js             gömülü örnek proje, şablon ve prompt
vendor/jszip.min.js    .docx okumak için
```

Derleme adımı yok. Dosyaları değiştirip `index.html`'i yeniden açmanız yeterli.

## Lisans

[MIT](LICENSE). JSZip kendi lisansıyla (MIT veya GPLv3) dağıtılır.
