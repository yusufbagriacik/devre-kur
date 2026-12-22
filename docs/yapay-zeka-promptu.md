# Raporu tabloya çevirme promptu

Raporunuz uygulamanın okuyamadığı bir biçimdeyse (PDF, eski .doc, el yazısı tablo, farklı düzen) bu metni Claude, ChatGPT ya da başka bir yapay zekâ sohbetine yapıştırın ve raporunuzu ekleyin. Çıkan tabloyu uygulamada **Proje → Yapıştırarak yükle** kutusuna yapıştırın ya da `.csv` dosyası olarak kaydedip yükleyin.

```
Ekteki rapor bir TTL lojik devresinin breadboard kurulumunu anlatıyor. Bütün bağlantıları aşağıdaki biçimde TEK bir CSV tablosuna çevir. Yalnızca CSV'yi bir kod bloğu içinde ver, başka açıklama yazma.

Biçim (ayırıcı noktalı virgül):
#proje=<projenin adı>
#saat_hz=<saat frekansı, bilinmiyorsa 4>
Parça;Tip;Pin;Sinyal;Aşama;Not

Kurallar:
1. Her entegrenin her bağlı pini için bir satır: Parça = U1, U2 … ; Tip = entegre adı (ör. 74LS74, 74LS153, NE555), yalnızca o entegrenin ilk satırında yazılabilir; Pin = bacak numarası; Sinyal = o pine bağlı hattın adı.
2. Aynı hatta bağlı bütün pinlere AYNI sinyal adını yaz (büyük/küçük harf ve ' işareti dahil). Aktif düşük sinyaller ' ile biter (ör. RESET', CLR0').
3. Sabit bağlantılar: GND ya da +5 V yaz. Boş pinleri yazma.
4. Aşama: raporda kurulum sırası/blok varsa entegrenin aşama numarası (ör. 3, 4, 5); yoksa boş bırak.
5. Panel parçaları için ayrı satırlar (Pin boş, yalnızca 7 segment göstergede segment harfi):
   - Butonlar: Tip = buton (basılınca 0 veren, pull-up'lı) ya da buton+ (basılınca 1 veren). Sinyal = butonun bağlandığı hat.
   - Anahtarlar: Tip = anahtar.
   - LED'ler: Tip = led (sinyal 0 iken yanan; LED'in kısa bacağı sinyalde) ya da led+ (sinyal 1 iken yanan).
   - Saat girişi dışarıdan geliyorsa: Tip = saat.
   - 7 segment gösterge: her segment için bir satır, Tip = gosterge-anot ya da gosterge-katot, Pin = a…g, Sinyal = o segmenti süren hat.
   Panel parçalarının Aşama sütununa 2 yaz.
6. 555 zamanlayıcının direnç/kondansatör bağlantılarını Not sütununa yaz; 2 ve 6. pinler için aynı sinyal adını kullan.
7. Rapordan emin olamadığın bir bağlantı varsa Not sütununa "KONTROL ET" yaz; uydurma.
```

Yapay zekâ hata yapabilir. Yükledikten sonra uygulamanın **Kontrol** bölümündeki uyarılara bakın: tek pinde geçen sinyal, iki çıkışın aynı hatta olması, süreni olmayan hat gibi uyarılar genelde dönüştürme hatasıdır.
