/**
 * Yeni çalıştay yılı açar:  npm run yeni-yil -- 2027        (aktif yılı da 2027 yapar)
 *                           npm run yeni-yil -- 2027 --aktif-yapma
 *
 * Aktif yılın klasörünü (data/<aktifYil>/) temel alır ve BİLİNMEYENİ ÖNCEKİ YILDAN TAŞIMAZ:
 * - etkinlik.json: tarihler, başvuru bilgileri, form linkleri, önemli tarih değerleri → null / [ ];
 *   konu/amaç/kapsam → [ ] (yeni yılın teması); TÜBİTAK desteği ve logosu çıkarılır (her yıl yeniden kesinleşir)
 * - kurullar.json: kurullar korunur, ÜYELER BOŞALTILIR (resmî liste her yıl teyit edilmeli — 2223-B 4.1.7)
 * - kisiler.json: kolaylık için kopyalanır (davetli=false); kurula/programa eklenmedikçe görünmez.
 *   Fotoğraflar src/assets/kisiler/<yeni>/ içine kopyalanır.
 * - program.json, duyurular.json: boş; sss.json (varsa) kopyalanır.
 * Önceki yılların hiçbir dosyasına dokunulmaz.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const KOK = process.cwd();
const VERI = join(KOK, "data");
const arg = process.argv.slice(2);
const yeni = Number(arg.find((a) => /^\d{4}$/.test(a)));
const aktifYap = !arg.includes("--aktif-yapma");

const oku = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const yaz = (p: string, v: unknown) => writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);
const dur = (m: string): never => {
  console.error(`✖ ${m}`);
  process.exit(1);
};

if (!yeni) dur("Kullanım: npm run yeni-yil -- <yıl>   (ör. npm run yeni-yil -- 2027)");
const yillar = readdirSync(VERI).filter((d) => /^\d{4}$/.test(d)).map(Number);
if (yillar.includes(yeni)) dur(`data/${yeni}/ zaten var. Mevcut veriyi korumak için işlem yapılmadı.`);
if (yeni <= Math.max(...yillar)) dur(`Yeni yıl (${yeni}) mevcut en son yıldan (${Math.max(...yillar)}) büyük olmalı.`);

const sitePath = join(VERI, "site.json");
const site = oku(sitePath);
const kaynakYil: number = site.aktifYil;
const K = join(VERI, String(kaynakYil));
const H = join(VERI, String(yeni));
mkdirSync(H, { recursive: true });

// ── etkinlik.json ───────────────────────────────────────────────────────────
const e = oku(join(K, "etkinlik.json"));
const yerTutucu = (s: string) => ({ tr: `[${s}]` });
e._not = `${yeni} İSKELETİ (npm run yeni-yil ile ${kaynakYil}'den üretildi): bilinmeyenler null ya da [ ]. Ad, SKA ve çerçeve ${kaynakYil}'den taşındı; teyit edilecek. TÜBİTAK desteği kesinleşince 'destek' alanı ve paydaslar'a tubitak eklenecek.`;
e.yil = yeni;
if (typeof e.sira === "number") e.sira += 1; // numara verilmemişse verilmez
if (e.kisaAd?.tr) e.kisaAd.tr = String(e.kisaAd.tr).replace(String(kaynakYil), String(yeni));
if (e.kisaAd?.en) e.kisaAd.en = String(e.kisaAd.en).replace(String(kaynakYil), String(yeni));
e.ozet = yerTutucu(`Konu: ${yeni} çalıştayının konusu`);
e.amac = yerTutucu("Amaç");
e.kapsam = yerTutucu("Kapsam");
e.altTemalar = [];
e.baslangic = null;
e.bitis = null;
e.mekan = { yerleske: yerTutucu("YERLEŞKE"), bina: yerTutucu("BİNA"), salon: yerTutucu("SALON"), adres: yerTutucu("ADRES"), koordinat: null };
delete e.destek;
e.paydaslar = (e.paydaslar ?? []).filter((p: { logoId: string }) => p.logoId !== "tubitak");
const b = e.basvuru ?? {};
Object.assign(b, { acilis: null, kapanis: null, kontenjanDoldu: false, formUrl: null });
b.belge = yerTutucu("Katılım belgesi bilgisi");
b.roller = (b.roller ?? []).map((r: Record<string, unknown>) => ({ ...r, kosullar: [yerTutucu("Koşul")], onDoldurulmusUrl: null }));
b.bildiri = { var: false, _not: "Bildiri/özet alınıp alınmayacağı teyit edilecek." };
e.basvuru = b;
e.onemliTarihler = (e.onemliTarihler ?? []).map((t: Record<string, unknown>) => ({ ...t, tarih: null }));
e.etkinlikGunu = undefined;
e.modZorla = null;
e.ogGorseli = `/og/${yeni}.png`;
yaz(join(H, "etkinlik.json"), e);

// ── kisiler.json (+ fotoğraflar) ────────────────────────────────────────────
const kisiler = oku(join(K, "kisiler.json")).map((k: Record<string, unknown>) => ({ ...k, davetli: false }));
yaz(join(H, "kisiler.json"), kisiler);
const fotoK = join(KOK, "src/assets/kisiler", String(kaynakYil));
const fotoH = join(KOK, "src/assets/kisiler", String(yeni));
mkdirSync(fotoH, { recursive: true });
let foto = 0;
for (const k of kisiler as { foto?: string | null }[])
  if (k.foto && existsSync(join(fotoK, k.foto))) {
    copyFileSync(join(fotoK, k.foto), join(fotoH, k.foto));
    foto++;
  }

// ── kurullar, program, duyurular, sss ───────────────────────────────────────
const kurullar = oku(join(K, "kurullar.json")).map((k: Record<string, unknown>) => ({
  ...k,
  _not: "Resmî liste gelince üyeler kisiler.json'dan kisiId ile eklenecek.",
  uyeler: [],
}));
yaz(join(H, "kurullar.json"), kurullar);
yaz(join(H, "program.json"), { salonlar: [], oturumlar: [] });
yaz(join(H, "duyurular.json"), []);
if (existsSync(join(K, "sss.json"))) copyFileSync(join(K, "sss.json"), join(H, "sss.json"));

// ── site.json ───────────────────────────────────────────────────────────────
if (aktifYap) {
  site.aktifYil = yeni;
  yaz(sitePath, site);
}

console.log(`✔ data/${yeni}/ oluşturuldu (${kaynakYil} temel alındı).`);
console.log(`  · etkinlik.json: tarihler/başvuru sıfırlandı, konu/amaç/kapsam [ ], TÜBİTAK çıkarıldı`);
console.log(`  · kurullar.json: ${kurullar.length} kurul, üyeler boş · kisiler.json: ${kisiler.length} kişi (${foto} fotoğraf kopyalandı)`);
console.log(`  · program.json ve duyurular.json boş`);
console.log(aktifYap ? `  · site.json → aktifYil = ${yeni}` : "  · site.json değiştirilmedi (--aktif-yapma)");
console.log(`\nSonraki adımlar: data/${yeni}/etkinlik.json'u doldurun → npm run dogrula:tubitak → npm run build`);
console.log(`${kaynakYil} sayfaları /${kaynakYil}/... adreslerinde kalmaya devam eder.`);
