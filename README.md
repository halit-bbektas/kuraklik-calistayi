# KAEÜ Çevresel Sürdürülebilirlik ve Öğrenci Katılımı Çalıştayı — web sitesi

Statik site: **Astro + JSON**. Veritabanı, sunucu kodu ve admin paneli yok.
İçerik yalnızca `data/` klasöründeki JSON dosyalarından gelir. **Tasarıma ve HTML'e dokunmadan** içerik değiştirilebilir.
Sunucuya yalnızca `npm run build:yayin` komutunun çıktısı olan **`dist/`** klasörü yüklenir.

---

## 1. Komutlar

| Komut | Ne yapar |
|---|---|
| `npm install` | Bağımlılıkları kurar (ilk sefer) |
| `npm run dev` | Geliştirme sunucusu: http://localhost:4321 (kaydettikçe yenilenir) |
| `npm run dogrula` | Veriyi doğrular. Yer tutucular uyarı, gerçek hatalar hata olarak raporlanır |
| `npm run dogrula -- --ayrinti` | Uyarıların tam listesi |
| `npm run dogrula:yayin` | Yayın kontrolü: `[ ]`, `[ALAN_ADI]`, eksik tarih ve dosyalar, eskimiş PDF **hata** sayılır |
| `npm run dogrula:tubitak` | TÜBİTAK 2223-B md. 4.1.7 zorunlu alanları (aktif yıl). Destek girilmişse md. 8.5 (logo ve ibare) da aranır |
| `npm run build` | Doğrulama + derleme + sunucu dosyaları (`.htaccess`, `robots.txt`) |
| `npm run build:yayin` | **Sunucuya yüklenecek sürüm.** Yayın doğrulamasından geçmezse derlemez |
| `npm run preview -- --port 4329` | `dist/` klasörünü yerel olarak sunar. Kapatmak için: `npx astro preview stop` |
| `npm run pdf` | Program PDF'lerini sitenin kendi sayfasından üretir → `public/docs/<yıl>/program.pdf` |
| `npm run yeni-yil -- 2027` | Yeni yıl klasörünü açar ve aktif yılı değiştirir (bkz. §5) |
| `npm run sema-uret` / `sema-kontrol` | VS Code şema dosyalarını üretir / güncel mi diye bakar |
| `npm run test:arayuz` | Arayüz ve erişilebilirlik testi: sistemdeki Chrome + axe, 140'a yakın kontrol. Önce `build` ve `preview` çalışıyor olmalı |
| `npm run test:tip` | TypeScript tip denetimi |
| `npm run fontlar` / `npm run doku` | Font dosyalarını ve hero dokusunu yeniden üretir (nadiren gerekir) |

---

## 2. İçerik nerede?

```
data/
├─ site.json          ← ALAN ADI (alanAdi), tabanYol, aktifYil, diller, iletişim, sosyal medya
├─ ortak/             ← yıldan bağımsız
│  ├─ logolar.json    ← kurum logoları (dosya, oran, link)
│  └─ sss.json        ← sık sorulan sorular
└─ <yıl>/             ← her çalıştay yılı (şu an 2026: Kuraklık ve Sürdürülebilir Su Yönetimi Öğrenci Çalıştayı)
   ├─ etkinlik.json   ← ad, konu/amaç/kapsam, tarih, mekan, başvuru, önemli tarihler, paydaşlar, destek
   ├─ program.json    ← salonlar ve oturumlar
   ├─ kisiler.json    ← kişiler (kurul üyeleri, konuşmacılar, moderatörler) — TEK KAYNAK
   ├─ kurullar.json   ← kurullar ve üyeleri (kisiId ile)
   ├─ duyurular.json  ← duyurular
   └─ sss.json        ← (isteğe bağlı) bu yıla özel sorular
public/
├─ logolar/           ← logo dosyaları (tercihen SVG)
├─ docs/<yıl>/        ← indirilebilir belgeler (PDF)
└─ og/<yıl>.png       ← paylaşım görseli (1200×630)
src/assets/
└─ kisiler/<yıl>/     ← kişi fotoğrafları (kare, en az 800 px; derlemede AVIF/WebP'ye çevrilir)
```

### Yer tutucu kuralı

| Durum | Yazım |
|---|---|
| Bilinmeyen metin | `"[SALON]"` gibi köşeli parantezli yer tutucu |
| Bilinmeyen tarih ya da sayı | `null` |
| Bilinmeyen ya da uygulanamaz mekan parçası | `null` |

- Ziyaretçi sitede **hiçbir zaman `[ ]` görmez**: bilinmeyen bilgi için "yakında açıklanacak" (geçmiş yıllarda "belirtilmemiş") yazar ya da o bölüm gizlenir.
- Doğrulama betiği eksikleri her derlemede uyarı olarak hatırlatır. `build:yayin` bunlar varken durur.

### Tarih biçimi
Her tarih **Türkiye saatiyle** yazılır: `"2026-12-22T10:00:00+03:00"`.

**Saat henüz belli değilse yalnızca gün** yazılır: `"2026-12-22"`. Oturumda bu durumda `"bitis": null` olur ve sitede "Saat belirlenecek" görünür. Yerine başka bir ifade için `"saatNotu": { "tr": "Öğleden sonra" }` eklenir. Saati belli olmayan oturum takvim dosyalarına girmez; etkinliğin kendisi takvime tüm gün olarak eklenir.

**Etkinliğin başlangıç ve bitişi, programın ilk ve son oturumuyla birebir aynı olmalı;** değilse doğrulama hata verir.

### VS Code
Klasörü VS Code'da açınca `data/` içindeki JSON dosyalarında alan adları otomatik tamamlanır ve hatalar yazarken altı çizili görünür. Bu, `.vscode/settings.json` ve `schemas/` klasörü sayesinde çalışır.

---

## 3. Sık işlemler

### Kurul üyesi eklemek
1. `data/<yıl>/kisiler.json` dosyasına kişiyi ekle:
   ```json
   { "id": "yilmaz-ayse", "unvan": "Doç. Dr.", "ad": "Ayşe", "soyad": "Yılmaz",
     "kurum": { "tr": "Kırşehir Ahi Evran Üniversitesi" }, "bolum": { "tr": "Çevre Mühendisliği" },
     "orcid": "0000-0000-0000-0000" }
   ```
   - `id`: soyad-ad, küçük harf, Türkçe karaktersiz, tire ile.
   - Soyad normal yazılır; sitede kendiliğinden BÜYÜK harfe çevrilir.
2. `data/<yıl>/kurullar.json` dosyasında ilgili kurulun `uyeler` dizisine `{ "kisiId": "yilmaz-ayse" }` ekle. Başkan ya da sekreter için `"rol": "baskan"` veya `"rol": "sekreter"`.
3. Sıralama (rol → unvan → soyad, Türkçe alfabe) ve avatar kendiliğinden oluşur.

### Fotoğraf eklemek
`src/assets/kisiler/<yıl>/yilmaz-ayse.jpg` dosyasını koy ve kişinin kaydına `"foto": "yilmaz-ayse.jpg"` yaz. Fotoğraf yoksa baş harf avatarı (AY) görünür.

### Yeni kurul (ör. Danışma Kurulu)
`kurullar.json` dizisine `{ "id": "danisma", "ad": { "tr": "Danışma Kurulu" }, "sira": 3, "uyeler": [] }` ekle. Sayfa ve ana sayfa özeti kendiliğinden güncellenir.

`duzenleme` kurulu zorunludur. Başka kurullar aynı biçimde eklenebilir.

### Oturum ve konuşmacı eklemek
1. Konuşmacıyı `kisiler.json` dosyasına ekle. Biyografi `"biyografi": { "tr": "…" }` alanına yazılır; paragraflar boş satırla ayrılır.
2. `program.json → oturumlar` dizisine ekle:
   ```json
   { "id": "oturum-1", "baslangic": "2026-12-22T11:00:00+03:00", "bitis": "2026-12-22T11:30:00+03:00",
     "tur": "oturum", "baslik": { "tr": "I. Oturum: …" }, "salonId": "ana-salon",
     "moderatorler": ["celik-mehmet"], "konusmacilar": [{ "kisiId": "demir-zeynep", "konu": { "tr": "…" } }] }
   ```
   - `tur` şunlardan biri olabilir: `kayit`, `acilis`, `oturum`, `panel`, `atolye`, `ara`, `kapanis`, `arazi`, `diger`.
   - Gün başlıkları `program.json → gunler` dizisinde: `{ "tarih": "2026-12-22", "baslik": { "tr": "Açılış, Farkındalık ve Problem Belirleme" } }`.
   - Salonlar `program.json → salonlar` dizisinde tanımlanır.
3. **Konuşmacılar sayfası, programdan kendiliğinden oluşur**; ayrı bir liste tutulmaz. Program yayımlanmadan önce davetli bir konuşmacıyı göstermek için kişiye `"davetli": true` yaz.
4. Takvim dosyaları (`.ics`) kendiliğinden üretilir. Program değişince PDF'i yenile: `npm run pdf`. Yenilenmezse doğrulama "PDF eski" der.

### Son dakika program değişikliği
1. `program.json`'u düzelt.
2. `duyurular.json` dosyasına bir duyuru ekle: `"tur": "program"`, `"ustBant": true`, `"bitis": "<etkinlik bitişi>"`.
3. `npm run pdf`, ardından `npm run build:yayin`, ardından `dist/` klasörünü yükle.

### Duyuru
`duyurular.json` dosyasına ekle:
```json
{ "id": "basvurular-acildi", "tarih": "2026-12-01T10:00:00+03:00", "tur": "basvuru",
  "baslik": { "tr": "Başvurular açıldı" }, "metin": { "tr": "Son başvuru **[TARİH]**. Ayrıntılar [Başvuru](/2026/basvuru/) sayfasında." },
  "sabit": true, "ustBant": true, "bitis": "2026-12-10T23:59:00+03:00", "link": "/2026/basvuru/" }
```
- `tur` şunlardan biri olabilir: `genel`, `basvuru`, `program`, `acil`.
- `ustBant: true` olan duyuru sitenin en üstünde görünür; `bitis` tarihi geçince kendiliğinden kaybolur.
- Duyurular sayfası ve RSS akışı otomatik güncellenir.
- Duyuruyu silmek yerine `bitis` tarihini geçmişe çekmek önerilir.

### Başvuru
`etkinlik.json → basvuru` altında:
- `formUrl`: katılım formunun linki (Google Forms). Link girildiğinde başvurular açık sayılır.
- `acilis`, `kapanis`: isteğe bağlı. Sitede gösterilmez; girilirse başvuru durumu bu tarihlere göre kendiliğinden değişir (açılmadan önce "yakında", kapanınca "kapandı").
- `belge`: katılım belgesi bilgisi (biliniyorsa başvuru sayfasında görünür).
- `roller[].kosullar`, `roller[].onDoldurulmusUrl`

Başvuruyu elle kapatmak için `"kontenjanDoldu": true` yazılabilir; formun kendisini de form aracından kapatın.

### SSS
`data/ortak/sss.json` dosyasına ekle. **Cevabı `[ ]` olan soru yayımlanmaz.** Ana sayfada görünmesi için `"anaSayfa": true` yaz. Cevapta `**kalın**` ve `[link](/2026/basvuru/)` kullanılabilir.

### Logo
1. `public/logolar/<id>.svg` dosyasını koy.
2. `data/ortak/logolar.json` dosyasına ekle; `oran` = genişlik / yükseklik.
3. `etkinlik.json → paydaslar` dizisine `{ "logoId": "<id>", "rol": "duzenleyen" | "katki" | "destekleyen" }` ekle. Footer şeridinde yalnızca `katki` ve `destekleyen` görünür; ev sahibi üniversite header'da.

### TÜBİTAK desteği kesinleşince
`etkinlik.json` dosyasına şunları ekle:
- `"destek": { "kurum": "TÜBİTAK", "program": "2223-B …", "projeNo": "…", "ibare": { "tr": "<resmî ibare>" } }`
- `paydaslar` dizisine `{ "logoId": "tubitak", "rol": "destekleyen" }`

Destek girilmeden logo gösterilmez; doğrulama bu durumu uyarır (md. 8.5).

### İngilizce sürümü açmak
`site.json → "diller": ["tr", "en"]` yap ve `en` alanlarını doldur (`siteAdi.en`, `etkinlik.ad.en`, `ozet.en`, logo adları). Sonuç:
- `/en/` özet sayfası, dil seçici ve `hreflang` etiketleri açılır.
- Çevirisi olmayan içerik İngilizce sayfada gösterilmez; yerine "ayrıntılar Türkçe" notu çıkar.

### Alan adı
`site.json → "alanAdi": "https://calistay.ornek.org"` (sonunda `/` yok). Canonical, OG, sitemap, RSS, robots ve JSON-LD buradan üretilir.

Site bir alt klasörde yayınlanacaksa `"tabanYol": "/calistay/"` yaz. Alan adı değişince PDF'i de yenile: `npm run pdf`.

---

## 4. Yayın — sunucuya kurulum (Bilgi İşlem için)

Üniversite sunucusuyla (Windows + Apache 2.4.58; Spor Danışmanlığı sisteminin çalıştığı sunucu) **uyumludur**. Aynı Apache sürümünde test edildi:

| Senaryo | Sonuç |
|---|---|
| Tüm modüller açık | ✔ Güvenlik başlıkları (CSP, HSTS…), gzip, 404, doğru MIME, geçmiş yıl adresi (`/<yıl>/`) → 301 → `/<yıl>/hakkinda/` |
| `mod_headers`, `mod_deflate`, `mod_alias` kapalı; yalnızca `AllowOverride FileInfo` | ✔ 500 hatası yok. Sayfa içi yedek yönlendirme çalışır |
| Alt klasörde yayın (`/calistay/`) | ✔ Linkler, fontlar, 404 ve tarayıcı testleri geçti |

PHP, veritabanı ve Node **gerekmez**.

1. `data/site.json → alanAdi` (gerekirse `tabanYol`) doldurulur.
2. `npm run pdf`, ardından `npm run build:yayin`. Bu komut, yer tutucu ya da eksik bilgi varsa **durur**.
3. **Yalnızca `dist/` klasörünün içeriği** sunucuya kopyalanır. `.htaccess` ve `_astro/.htaccess` gizli dosyalardır; kopyalarken atlanmamalarına dikkat edin.
4. Apache'de sitenin klasörü için `AllowOverride FileInfo` (ya da `All`) açık olmalıdır. `mod_headers`, `mod_deflate` ve `mod_alias` önerilir; bunlar kapalıysa site yine çalışır.
5. Site **ayrı bir sanal sunucu (vhost) ya da ayrı bir klasörde** durmalıdır. Spor Danışmanlığı sisteminin `public/` klasörüne konmamalıdır; oradaki Laravel yönlendirmesi bu sitenin sayfalarını yakalar.

İçerik değişince 2. ve 3. adımlar tekrarlanır. Sunucuda derleme yapılmaz.

---

## 5. Yeni yıl

```
npm run yeni-yil -- 2027
```
- Örnek: `npm run yeni-yil -- 2027` → `data/2026/` temel alınarak `data/2027/` oluşturulur. **Bilinmeyen hiçbir şey önceki yıldan doğruymuş gibi taşınmaz:**
  - Tarihler, başvuru bilgileri ve form linkleri sıfırlanır.
  - Konu, amaç ve kapsam `[ ]` olur.
  - TÜBİTAK desteği çıkarılır.
  - Kurulların yapısı korunur, üyeleri boşaltılır.
  - Kişiler kopyalanır; kurula ya da programa eklenmedikçe görünmezler.
  - Program ve duyurular boş başlar.
- `site.json → aktifYil` 2027 olur (istenmiyorsa komuta `--aktif-yapma` ekleyin).
- 2026 sayfaları `/2026/...` adreslerinde **kalmaya devam eder.**

---

## 6. Test ve kalite

- **Testler:** `npm run build`, ardından `npm run preview -- --port 4329` ve başka bir terminalde `npm run test:arayuz`.
  - Testler 360 px mobil ve masaüstünde tek h1, başlık hiyerarşisi, axe WCAG 2.2 AA, klavye, menü, pencere, takvim dosyaları, RSS ve yer tutucu sızıntısını kontrol eder.
  - Ekran görüntüleri `tests/ciktilar/` klasörüne kaydedilir.
  - Geçici senaryolar ortam değişkenleriyle çalıştırılır: `TEST_BASVURU_ACIK`, `TEST_DUYURU`, `TEST_EN`, `TEST_KONUSMACI_YIL`. Bunlar yalnızca ilgili geçici veri hazırlandığında anlamlıdır.
- **CI:** `.github/workflows/derle.yml` her push'ta şunları çalıştırır: şema kontrolü, tip denetimi, doğrulama ve derleme, arayüz testleri. Derlenmiş `dist/` klasörünü indirilebilir çıktı olarak saklar. Sunucuya yükleme yapmaz.

## 7. Sorun giderme

| Belirti | Çözüm |
|---|---|
| `✖ … kisiId "x" kisiler.json'da yok` | Kişiyi önce `kisiler.json` dosyasına ekleyin ya da `id`'yi düzeltin |
| `✖ … Tanınmayan anahtar: "baslk"` | Alan adı yanlış yazılmış (VS Code altını çizer) |
| `✖ … başlangıcı programın ilk oturumuyla aynı değil` | `etkinlik.json → baslangic/bitis` ile programın ilk ve son oturum saatlerini eşitleyin |
| `⚠ program.pdf eski` | `npm run pdf` |
| Önizleme sunucusu "already running" diyor | `npx astro preview stop` |
| Sunucuda 500 hatası | Apache hata kaydına bakın; `AllowOverride FileInfo` kapalı olabilir |

