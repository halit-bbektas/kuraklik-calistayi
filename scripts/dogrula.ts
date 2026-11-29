/**
 * Veri doğrulama (her derlemeden önce otomatik çalışır: npm run build → prebuild).
 *
 *   npm run dogrula            Şema + çapraz kontroller. Yer tutucular UYARI.
 *   npm run dogrula:yayin      Yayın kontrolü: yer tutucu, [ALAN_ADI], eksik tarih/dosya = HATA.
 *   npm run dogrula:tubitak    TÜBİTAK 2223-B md. 4.1.7 + 8.5 zorunlu alanları (aktif yıl) = HATA.
 *
 * Çıkış kodu: hata varsa 1 (derleme durur), yoksa 0.
 */
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { YER_TUTUCU } from "../src/veri/semalar";
import type { Metin } from "../src/veri/semalar";
import { KOK, veriyiOku, yilKlasorleri, yolYaz, type Veri, type YilVerisi } from "../src/veri/yukle";
import { basZaman, gunTR, saatliMi, sonZaman } from "../src/veri/zaman";

const YAYIN = process.argv.includes("--yayin");
const TUBITAK = process.argv.includes("--tubitak");
const AYRINTI = process.argv.includes("--ayrinti");

const hatalar: string[] = [];
const uyarilar: string[] = [];
const hata = (s: string) => hatalar.push(s);
const uyari = (s: string) => uyarilar.push(s);
/** Yayın kipinde hata, geliştirmede uyarı */
const yayindaHata = (s: string) => (YAYIN ? hata(s) : uyari(s));

// ── 1. Şema ─────────────────────────────────────────────────────────────────
const { veri, sorunlar } = veriyiOku();
sorunlar.forEach(hata);
if (!veri) bitir();
const v = veri as Veri;

// ── Yardımcılar ─────────────────────────────────────────────────────────────
const ms = (iso: string) => new Date(iso).getTime();
/** Yalnızca gün olan tarihler ("2027-12-22") için gün başı/sonu */
const msBas = (s: string) => ms(basZaman(s));
const msSon = (s: string) => ms(sonZaman(s));
const bos = (x: Metin | null | undefined) => !x || YER_TUTUCU.test(x.tr) || !x.tr.trim();
const publicDosya = (yol: string) => existsSync(join(KOK, "public", yol));

function benzersiz(dosya: string, idler: string[]) {
  const gorulen = new Set<string>();
  for (const id of idler) {
    if (gorulen.has(id)) hata(`${dosya} → id "${id}" birden fazla kez kullanılmış`);
    gorulen.add(id);
  }
}

/** Nesnedeki bütün metinleri gezip yer tutucuları bulur. */
function yerTutuculariBul(dugum: unknown, dosya: string, yol: PropertyKey[] = []) {
  if (typeof dugum === "string") {
    if (YER_TUTUCU.test(dugum)) yayindaHata(`${dosya} → ${yolYaz(yol)}: yer tutucu kaldı ("${dugum}")`);
  } else if (Array.isArray(dugum)) {
    dugum.forEach((x, i) => yerTutuculariBul(x, dosya, [...yol, i]));
  } else if (dugum && typeof dugum === "object") {
    for (const [k, x] of Object.entries(dugum)) if (k !== "_not") yerTutuculariBul(x, dosya, [...yol, k]);
  }
}

// ── 2. Ortak dosyalar ───────────────────────────────────────────────────────
if (v.site.alanAdi.includes("[ALAN_ADI]")) yayindaHata(`data/site.json → alanAdi: alan adı henüz girilmemiş ([ALAN_ADI])`);
if (!yilKlasorleri().includes(v.site.aktifYil)) hata(`data/site.json → aktifYil=${v.site.aktifYil}, ama data/${v.site.aktifYil}/ klasörü yok`);
const { alanAdi: _alan, ...siteGeriKalan } = v.site; // alanAdi yukarıda ayrıca raporlandı
yerTutuculariBul(siteGeriKalan, "data/site.json");

benzersiz("data/ortak/logolar.json", v.logolar.map((l) => l.id));
v.logolar.forEach((l, i) => {
  if (!publicDosya(l.dosya)) hata(`data/ortak/logolar.json → [${i}].dosya: public${l.dosya} bulunamadı`);
  if (l.dosyaKoyu && !publicDosya(l.dosyaKoyu)) hata(`data/ortak/logolar.json → [${i}].dosyaKoyu: public${l.dosyaKoyu} bulunamadı`);
  if (!l.dosya.endsWith(".svg")) uyari(`data/ortak/logolar.json → ${l.id}: SVG değil (${l.dosya}); vektör dosya istenmeli`);
});
yerTutuculariBul(v.logolar, "data/ortak/logolar.json");
benzersiz("data/ortak/sss.json", v.sssOrtak.map((s) => s.id));
const logoIdleri = new Set(v.logolar.map((l) => l.id));

// İngilizce açıksa temel alanların çevirisi var mı? (çeviri olmayan alan İngilizce sayfada gösterilmez)
if (v.site.diller.includes("en")) {
  const ae = v.yillar[v.site.aktifYil]?.etkinlik;
  if (!v.site.siteAdi.en) uyari("data/site.json → siteAdi.en yok (İngilizce açık)");
  if (ae && !ae.ad.en) uyari(`data/${v.site.aktifYil}/etkinlik.json → ad.en yok (İngilizce sayfada site adı kullanılır)`);
  if (ae && !ae.ozet.en) uyari(`data/${v.site.aktifYil}/etkinlik.json → ozet.en yok (İngilizce sayfada "ayrıntılar Türkçe" notu çıkar)`);
}

// ── 3. Yıllar ───────────────────────────────────────────────────────────────
for (const y of Object.values(v.yillar)) yilDogrula(y);

function yilDogrula(y: YilVerisi) {
  const d = `data/${y.yil}`;
  const e = y.etkinlik;
  const aktif = y.yil === v.site.aktifYil;

  if (e.yil !== y.yil) hata(`${d}/etkinlik.json → yil=${e.yil}, ama klasör ${y.yil}`);
  if (e.adVurgu && !e.ad.tr.includes(e.adVurgu.tr))
    hata(`${d}/etkinlik.json → adVurgu: "${e.adVurgu.tr}" etkinlik adının içinde birebir geçmiyor`);

  // Kişiler
  benzersiz(`${d}/kisiler.json`, y.kisiler.map((k) => k.id));
  const kisiler = new Set(y.kisiler.map((k) => k.id));
  y.kisiler.forEach((k, i) => {
    if (k.foto && !existsSync(join(KOK, "src/assets/kisiler", String(y.yil), k.foto)))
      hata(`${d}/kisiler.json → [${i}].foto: src/assets/kisiler/${y.yil}/${k.foto} bulunamadı`);
  });

  // Kurullar
  benzersiz(`${d}/kurullar.json`, y.kurullar.map((k) => k.id));
  for (const kurul of y.kurullar) {
    const gorulen = new Set<string>();
    if (!kurul.uyeler.length) uyari(`${d}/kurullar.json → "${kurul.id}" kurulunda üye yok`);
    kurul.uyeler.forEach((u, i) => {
      if (!kisiler.has(u.kisiId)) hata(`${d}/kurullar.json → ${kurul.id}.uyeler[${i}]: kisiId "${u.kisiId}" kisiler.json'da yok`);
      if (gorulen.has(u.kisiId)) hata(`${d}/kurullar.json → ${kurul.id}: "${u.kisiId}" iki kez eklenmiş`);
      gorulen.add(u.kisiId);
    });
  }
  for (const zorunlu of ["duzenleme"]) {
    if (!y.kurullar.some((k) => k.id === zorunlu))
      (aktif && TUBITAK ? hata : uyari)(`${d}/kurullar.json → "${zorunlu}" kurulu tanımlı değil (2223-B md. 4.1.7)`);
  }

  // Program
  const p = y.program;
  benzersiz(`${d}/program.json (salonlar)`, p.salonlar.map((s) => s.id));
  benzersiz(`${d}/program.json (oturumlar)`, p.oturumlar.map((o) => o.id));
  const salonlar = new Set(p.salonlar.map((s) => s.id));
  p.oturumlar.forEach((o, i) => {
    const yer = `${d}/program.json → oturumlar[${i}] (${o.id})`;
    if (o.bitis && !saatliMi(o.baslangic)) hata(`${yer}: başlangıç saati yokken bitiş saati girilmiş`);
    if (o.bitis && saatliMi(o.baslangic) && ms(o.bitis) <= ms(o.baslangic)) hata(`${yer}: bitiş, başlangıçtan sonra olmalı`);
    if (o.salonId && !salonlar.has(o.salonId)) hata(`${yer}: salonId "${o.salonId}" tanımlı değil`);
    for (const id of o.moderatorler) if (!kisiler.has(id)) hata(`${yer}: moderatör "${id}" kisiler.json'da yok`);
    for (const k of o.konusmacilar) if (!kisiler.has(k.kisiId)) hata(`${yer}: konuşmacı "${k.kisiId}" kisiler.json'da yok`);
    if (o.sunumDosyasi && !publicDosya(o.sunumDosyasi)) hata(`${yer}: sunumDosyasi public${o.sunumDosyasi} bulunamadı`);
    if (e.baslangic && e.bitis && (msBas(o.baslangic) < msBas(e.baslangic) || msSon(o.bitis ?? o.baslangic) > msSon(e.bitis)))
      hata(`${yer}: oturum, etkinlik tarihlerinin (etkinlik.json) dışında`);
  });
  // Konuşmacının biyografisi var mı? (konuşmacı penceresinde gösterilir)
  const konusmaciIdleri = new Set(p.oturumlar.flatMap((o) => o.konusmacilar.map((k) => k.kisiId)));
  for (const k of y.kisiler)
    if ((konusmaciIdleri.has(k.id) || k.davetli) && !k.biyografi)
      uyari(`${d}/kisiler.json → "${k.id}" konuşmacı ama biyografisi yok`);

  // Aynı salonda çakışma
  const salonaGore = new Map<string, typeof p.oturumlar>();
  for (const o of p.oturumlar) if (o.salonId && o.bitis && saatliMi(o.baslangic)) salonaGore.set(o.salonId, [...(salonaGore.get(o.salonId) ?? []), o]);
  for (const [salon, liste] of salonaGore) {
    const sirali = [...liste].sort((a, b) => ms(a.baslangic) - ms(b.baslangic));
    for (let i = 1; i < sirali.length; i++)
      if (ms(sirali[i].baslangic) < ms(sirali[i - 1].bitis!))
        hata(`${d}/program.json → "${sirali[i - 1].id}" ile "${sirali[i].id}" aynı salonda (${salon}) çakışıyor`);
  }
  // Etkinlik saatleri = programın ilk ve son oturumu (sayfalar arası saat çelişkisini engeller)
  // Saatler belirsizse (yalnızca gün) en azından ilk ve son GÜN eşleşmeli.
  if (p.oturumlar.length && e.baslangic && e.bitis) {
    const hepsiSaatli = saatliMi(e.baslangic) && saatliMi(e.bitis) && p.oturumlar.every((o) => saatliMi(o.baslangic) && o.bitis);
    if (hepsiSaatli) {
      const ilk = Math.min(...p.oturumlar.map((o) => ms(o.baslangic)));
      const son = Math.max(...p.oturumlar.map((o) => ms(o.bitis!)));
      if (ilk !== ms(e.baslangic)) hata(`${d}: etkinlik.json başlangıcı (${e.baslangic}) programın ilk oturumuyla aynı değil`);
      if (son !== ms(e.bitis)) hata(`${d}: etkinlik.json bitişi (${e.bitis}) programın son oturumuyla aynı değil`);
    } else {
      const gunler = p.oturumlar.map((o) => gunTR(o.baslangic)).sort();
      if (gunler[0] !== gunTR(e.baslangic)) hata(`${d}: etkinlik.json başlangıç günü programın ilk günüyle aynı değil`);
      if (gunler[gunler.length - 1] !== gunTR(e.bitis)) hata(`${d}: etkinlik.json bitiş günü programın son günüyle aynı değil`);
    }
  }
  for (const g of p.gunler)
    if (!p.oturumlar.some((o) => gunTR(o.baslangic) === g.tarih)) uyari(`${d}/program.json → gunler: ${g.tarih} için oturum yok`);

  // Program PDF'i varsa güncel mi? (PDF, JSON'dan npm run pdf ile üretilir)
  const pdf = join(KOK, "public/docs", String(y.yil), "program.pdf");
  if (existsSync(pdf)) {
    const pdfZaman = statSync(pdf).mtimeMs;
    const kaynakZaman = Math.max(
      ...[...["program.json", "etkinlik.json", "kisiler.json"].map((f) => join(KOK, "data", String(y.yil), f)), join(KOK, "data/site.json")]
        .filter(existsSync)
        .map((f) => statSync(f).mtimeMs),
    );
    if (pdfZaman < kaynakZaman) yayindaHata(`public/docs/${y.yil}/program.pdf eski (program verisi değişmiş): npm run pdf`);
  }

  // Etkinlik
  if (e.baslangic && e.bitis && msSon(e.bitis) <= msBas(e.baslangic)) hata(`${d}/etkinlik.json → bitiş, başlangıçtan sonra olmalı`);
  if (e.destek && !e.paydaslar.some((pd) => pd.logoId === "tubitak"))
    uyari(`${d}/etkinlik.json → destek girilmiş ama paydaslar'da tubitak yok (md. 8.5: logo zorunlu)`);
  if (!e.destek && e.paydaslar.some((pd) => pd.logoId === "tubitak"))
    uyari(`${d}/etkinlik.json → paydaslar'da tubitak var ama destek bilgisi yok (destek kesinleşmeden logo gösterilmemeli)`);
  e.paydaslar.forEach((pd, i) => {
    if (!logoIdleri.has(pd.logoId)) hata(`${d}/etkinlik.json → paydaslar[${i}]: logoId "${pd.logoId}" logolar.json'da yok`);
  });
  const b = e.basvuru;
  if (b.acilis && b.kapanis && ms(b.kapanis) <= ms(b.acilis)) hata(`${d}/etkinlik.json → basvuru: kapanış, açılıştan sonra olmalı`);
  if (b.kapanis && e.baslangic && ms(b.kapanis) > ms(e.baslangic)) uyari(`${d}/etkinlik.json → basvuru.kapanis etkinlik başladıktan sonra`);
  b.roller.forEach((r, i) =>
    r.belgeler.forEach((bl, j) => {
      if (!publicDosya(bl.dosya)) yayindaHata(`${d}/etkinlik.json → basvuru.roller[${i}].belgeler[${j}]: public${bl.dosya} bulunamadı`);
    }),
  );
  if (!publicDosya(e.ogGorseli)) yayindaHata(`${d}/etkinlik.json → ogGorseli: public${e.ogGorseli} bulunamadı`);

  // Aktif yıl: yayın için tarihler zorunlu
  if (aktif) {
    if (!e.baslangic || !e.bitis) yayindaHata(`${d}/etkinlik.json → baslangic/bitis henüz girilmemiş (null)`);
    if (!(e.basvuru.formUrl && !YER_TUTUCU.test(e.basvuru.formUrl)) && (!b.acilis || !b.kapanis)) yayindaHata(`${d}/etkinlik.json → basvuru.acilis/kapanis henüz girilmemiş (null)`);
    if (!b.formUrl) yayindaHata(`${d}/etkinlik.json → basvuru.formUrl henüz girilmemiş`);
  }

  // Duyurular, SSS
  benzersiz(`${d}/duyurular.json`, y.duyurular.map((x) => x.id));
  benzersiz(`${d}/sss.json`, y.sss.map((x) => x.id));

  // Yer tutucular (tüm dosyalar)
  yerTutuculariBul(e, `${d}/etkinlik.json`);
  yerTutuculariBul(y.kisiler, `${d}/kisiler.json`);
  yerTutuculariBul(y.kurullar, `${d}/kurullar.json`);
  yerTutuculariBul(p, `${d}/program.json`);
  yerTutuculariBul(y.duyurular, `${d}/duyurular.json`);

  // TÜBİTAK 2223-B md. 4.1.7 ve 8.5 (yalnızca aktif yıl)
  if (aktif && TUBITAK) {
    const t = (s: string) => hata(`TÜBİTAK 4.1.7/8.5 → ${d}: ${s}`);
    if (bos(e.ad)) t("etkinlik adı eksik");
    if (bos(e.ozet)) t("konu (ozet) eksik");
    if (bos(e.amac)) t("amaç eksik");
    if (bos(e.kapsam)) t("kapsam eksik");
    if (!e.baslangic || !e.bitis) t("tarih eksik");
    if (bos(e.mekan.salon) || bos(e.mekan.adres)) t("yer (salon ve adres) eksik");
    for (const id of ["duzenleme"]) {
      const kurul = y.kurullar.find((k) => k.id === id);
      if (!kurul?.uyeler.length) t(`"${id}" kurulunun üyesi yok`);
    }
    const kurulKisileri = new Set(y.kurullar.flatMap((k) => k.uyeler.map((u) => u.kisiId)));
    for (const k of y.kisiler)
      if (kurulKisileri.has(k.id) && (YER_TUTUCU.test(JSON.stringify(k)) || !k.unvan))
        t(`kurul üyesi "${k.id}" bilgileri eksik (unvan veya yer tutucu)`);
    // md. 8.5 (logo + ibare) yalnızca destek KESİNLEŞİP "destek" alanı girildiyse aranır;
    // başvuru aşamasında desteklenmeyen bir etkinlikte TÜBİTAK logosu gösterilmemelidir.
    if (e.destek && bos(e.destek.ibare)) t("TÜBİTAK destek ibaresi eksik (md. 8.5)");
    if (e.destek && !e.paydaslar.some((pd) => pd.logoId === "tubitak")) t("TÜBİTAK logosu paydaslar listesinde yok (md. 8.5)");
  }
}

bitir();

function bitir(): never {
  const kip = [YAYIN && "yayın", TUBITAK && "TÜBİTAK"].filter(Boolean).join(" + ") || "geliştirme";
  console.log(`\nVeri doğrulaması (${kip} kipi)\n`);
  if (uyarilar.length && AYRINTI) {
    console.log(`⚠  ${uyarilar.length} uyarı:`);
    uyarilar.forEach((s) => console.log(`   ⚠ ${s}`));
    console.log("");
  } else if (uyarilar.length) {
    // Dosya bazında özet: her dosyadan en fazla 2 örnek
    const grup = new Map<string, string[]>();
    for (const s of uyarilar) {
      const dosya = s.split(" → ")[0].split(":")[0];
      grup.set(dosya, [...(grup.get(dosya) ?? []), s]);
    }
    console.log(`⚠  ${uyarilar.length} uyarı (çoğu henüz doldurulmamış [ ] yer tutucuları):`);
    for (const [dosya, liste] of grup) {
      console.log(`   ${dosya}  (${liste.length})`);
      liste.slice(0, 2).forEach((s) => console.log(`      ⚠ ${s.slice(dosya.length).replace(/^ → /, "")}`));
      if (liste.length > 2) console.log(`      … ${liste.length - 2} uyarı daha`);
    }
    console.log(`\n   Tam liste: npm run dogrula -- --ayrinti\n`);
  }
  if (hatalar.length) {
    console.log(`✖  ${hatalar.length} hata:`);
    hatalar.forEach((s) => console.log(`   ✖ ${s}`));
    console.log("\nDerleme durduruldu. Hataları düzeltip tekrar deneyin.\n");
    process.exit(1);
  }
  console.log(`✔  Hata yok${uyarilar.length ? ` (${uyarilar.length} uyarı)` : ""}.\n`);
  process.exit(0);
}
