/**
 * TEK KAYNAK: tüm JSON veri dosyalarının şeması.
 * - Derleme öncesi doğrulama (scripts/dogrula.ts) ve site üretimi (src/veri/yukle.ts) bunu kullanır.
 * - VS Code otomatik tamamlama için JSON Schema dosyaları buradan üretilir (npm run sema-uret).
 *
 * Yer tutucu kuralı:
 *   - Metin alanı henüz bilinmiyorsa:   "[SALON]", "[ ]" gibi köşeli parantezli metin
 *   - Tarih / sayı bilinmiyorsa:         null
 *   Geliştirmede uyarı verir; `npm run dogrula:yayin` hata verir.
 */
import { z } from "zod";

z.config(z.locales.tr()); // Zod hata mesajları Türkçe

// ── Temel tipler ────────────────────────────────────────────────────────────
/** Köşeli parantezli yer tutucu: "[SALON]", "[ ]". Markdown linki "[metin](url)" sayılmaz. */
export const YER_TUTUCU = /\[[^\]]*\](?!\()/;
const yerTutucu = z.string().regex(/^\[[^\]]*\]$/, "Yer tutucu [ ] biçiminde olmalı");

/** Editör notu her nesneye eklenebilir; sitede gösterilmez. */
const notAlani = { _not: z.string().optional() };
function nesne<T extends Record<string, z.ZodType>>(alanlar: T) {
  // strictObject: yanlış yazılmış alan adı (ör. "baslk") sessizce kaybolmaz, hata verir
  return z.strictObject({ ...alanlar, ...notAlani });
}

/** Çevrilebilir metin: Türkçe zorunlu, İngilizce opsiyonel. */
export const L = z.strictObject({ tr: z.string().min(1), en: z.string().min(1).optional() });

/** ISO 8601 tarih-saat, Türkiye saati: 2026-12-10T09:30:00+03:00 */
export const ISO = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+03:00$/, "Tarih-saat '2026-12-10T09:30:00+03:00' biçiminde olmalı")
  .refine((s) => !Number.isNaN(Date.parse(s)), "Geçersiz tarih");
/** Yalnızca gün (saat henüz belli değil): 2027-12-22 */
export const GUN = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih '2027-12-22' biçiminde olmalı")
  .refine((s) => !Number.isNaN(Date.parse(s)), "Geçersiz tarih");
/** Tarih-saat ya da (saat belirlenmemişse) yalnızca gün */
export const TARIH = z.union([ISO, GUN]);

export const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id yalnızca küçük harf, rakam ve tire içerebilir");
/** public/ klasörüne göre yol: "/logolar/kaeu.svg" */
const Yol = z.string().startsWith("/", "Yol '/' ile başlamalı (public/ klasörüne göre)");
const Url = z.union([z.url(), yerTutucu]);
const Eposta = z.union([z.email(), yerTutucu]);

// ── data/site.json ──────────────────────────────────────────────────────────
export const Site = nesne({
  alanAdi: z
    .string()
    .refine((s) => s.includes("[ALAN_ADI]") || URL.canParse(s), "Geçerli bir URL ya da 'https://[ALAN_ADI]' olmalı")
    .refine((s) => !s.endsWith("/"), "Sonunda '/' olmamalı"),
  tabanYol: z.string().startsWith("/").default("/"),
  siteAdi: L,
  kisaAd: L,
  aktifYil: z.number().int().min(2026),
  diller: z.array(z.enum(["tr", "en"])).min(1).default(["tr"]),
  kurum: nesne({ ad: L, url: z.url() }),
  iletisim: nesne({
    eposta: Eposta,
    telefonlar: z.array(z.string().regex(/^0\d{10}$/, "Telefon 03862804060 biçiminde (11 hane) olmalı")).default([]),
    adres: L,
    sorumlular: z.array(nesne({ adSoyad: z.string(), gorev: L, eposta: Eposta, telefon: z.string().optional() })),
  }),
  sosyal: z
    .array(nesne({ ag: z.enum(["x", "instagram", "linkedin", "youtube", "facebook"]), url: z.url() }))
    .default([]),
  etiket: z.string().optional(),
});

// ── data/ortak/logolar.json ─────────────────────────────────────────────────
export const Logolar = z.array(
  nesne({
    id: Id,
    ad: L,
    dosya: Yol,
    /** `dosya` hangi zemin için hazırlanmış? Beyaz logo → "koyu" (açık zeminde koyu kapsül içinde gösterilir) */
    dosyaKoyu: Yol.nullable().default(null), // koyu zemin (footer) için resmî monokrom varyant
    url: Url.nullable().default(null), // null = web adresi yok, logo link olmadan gösterilir
    oran: z.number().positive(), // genişlik / yükseklik → optik denge hesabı
    optikOlcek: z.number().positive().default(1),
    kullanimNotu: z.string().optional(),
  }),
);

// ── sss.json (data/ortak/ ve data/<yıl>/) ───────────────────────────────────
export const Sss = z.array(
  nesne({
    id: Id,
    kategori: z.enum(["basvuru", "program", "belge", "genel"]),
    soru: L,
    cevap: L, // Markdown-lite: [metin](url), **kalın**
    sira: z.number().int(),
    anaSayfa: z.boolean().default(false),
  }),
);

// ── data/<yıl>/etkinlik.json ────────────────────────────────────────────────
export const ASAMALAR = [
  "yakinda",
  "basvuruAcik",
  "sonGunler",
  "kontenjanDoldu",
  "basvuruKapandi",
  "etkinlikGunu",
  "arsiv",
] as const;

export const Etkinlik = nesne({
  yil: z.number().int(),
  sira: z.number().int().positive().optional(), // kaçıncı çalıştay; yoksa numara gösterilmez
  ad: L,
  /** Başlıkta vurgulanacak kısım (ad'ın içinde birebir geçmeli), ör. "Çevresel Sürdürülebilirlik ve Öğrenci Katılımı" */
  adVurgu: L.optional(),
  /** Başlığın altındaki slogan, ör. "Su Güvenliği, Gençlik Katılımı ve Ortak Çözümler" */
  altBaslik: L.optional(),
  kisaAd: L,
  ozet: L, // konu (2223-B md. 4.1.7)
  amac: L, // amaç (4.1.7)
  kapsam: L, // kapsam (4.1.7)
  altTemalar: z.array(nesne({ baslik: L, aciklama: L.optional(), ikon: z.string().optional() })).default([]),
  ska: z.array(z.number().int().min(1).max(17)).default([]),
  cerceve: z.array(nesne({ ad: L, url: z.url().optional() })).default([]),
  baslangic: TARIH.nullable(), // tarih (4.1.7); saat belli değilse yalnızca gün
  bitis: TARIH.nullable(),
  mekan: nesne({
    // yer (4.1.7); null = bilinmiyor/uygulanamaz, "[ ]" = doldurulacak
    yerleske: L.nullable(),
    bina: L.nullable(),
    salon: L.nullable(),
    adres: L.nullable(),
    koordinat: z.tuple([z.number(), z.number()]).nullable().default(null),
  }),
  katilimBicimi: z.enum(["yuz-yuze", "cevrim-ici", "karma"]),
  destek: nesne({
    kurum: z.string(),
    program: z.string(),
    projeNo: z.string().nullable(),
    ibare: L, // 2223-B md. 8.5
  }).optional(),
  paydaslar: z.array(
    nesne({ logoId: Id, rol: z.enum(["duzenleyen", "katki", "destekleyen"]), aciklama: L.optional() }),
  ),
  basvuru: nesne({
    acilis: ISO.nullable(),
    kapanis: ISO.nullable(),
    kontenjanDoldu: z.boolean().default(false),
    sonGunUyarisi: z.number().int().min(0).default(3),
    belge: L.optional(),
    formUrl: Url.nullable(),
    gomulu: z.boolean().default(false),
    roller: z.array(
      nesne({
        id: z.enum(["ogrenci", "akademisyen", "idari", "konusmaci"]),
        baslik: L,
        kosullar: z.array(L),
        onDoldurulmusUrl: Url.nullable().default(null),
        belgeler: z.array(nesne({ ad: L, dosya: Yol })).default([]),
      }),
    ),
    bildiri: nesne({
      var: z.boolean(),
      sonTarih: ISO.nullable().default(null),
      aciklama: L.optional(),
      gonderimUrl: Url.nullable().default(null),
    }),
  }),
  onemliTarihler: z.array(nesne({ tarih: TARIH.nullable(), baslik: L })).default([]),
  etkinlikGunu: nesne({
    canliYayinUrl: z.url().nullable().default(null),
    wifiNotu: L.optional(), // şifre YAZILMAZ
    ekBilgi: L.optional(),
  }).optional(),
  modZorla: z.enum(ASAMALAR).nullable().default(null),
  ogGorseli: Yol,
});

// ── data/<yıl>/kisiler.json ─────────────────────────────────────────────────
export const Kisi = nesne({
  id: Id, // öneri: soyad-ad (küçük harf, Türkçe karaktersiz)
  unvan: z.string().default(""), // "Prof. Dr.", "Doç. Dr.", "Dr. Öğr. Üyesi" …
  ad: z.string().min(1), // "Demet Hayriye"
  soyad: z.string().min(1), // "Yılmaz" (ekranda büyük harfe çevrilir)
  kurum: L.optional(),
  birim: L.optional(),
  bolum: L.optional(),
  foto: z.string().nullable().default(null), // src/assets/kisiler/<yıl>/ içindeki dosya adı
  orcid: z
    .string()
    .regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/, "ORCID 0000-0000-0000-0000 biçiminde olmalı")
    .nullable()
    .default(null),
  yokAkademik: z.url().nullable().default(null),
  scholar: z.url().nullable().default(null),
  biyografi: L.optional(),
  davetli: z.boolean().default(false),
});
export const Kisiler = z.array(Kisi);

// ── data/<yıl>/kurullar.json ────────────────────────────────────────────────
export const KURUL_ROLLERI = ["baskan", "baskan-yardimcisi", "sekreter", "uye"] as const;
export const Kurullar = z.array(
  nesne({
    id: Id, // "duzenleme" zorunlu; yenileri serbest
    ad: L,
    aciklama: L.optional(),
    sira: z.number().int(),
    siralama: z.enum(["unvan-soyad", "elle"]).default("unvan-soyad"),
    uyeler: z.array(nesne({ kisiId: Id, rol: z.enum(KURUL_ROLLERI).default("uye") })),
  }),
);

// ── data/<yıl>/program.json ─────────────────────────────────────────────────
export const Program = nesne({
  /** Gün başlıkları (isteğe bağlı): { tarih: "2027-12-22", baslik: "Açılış, Farkındalık ve Problem Belirleme" } */
  gunler: z.array(nesne({ tarih: GUN, baslik: L })).default([]),
  salonlar: z.array(nesne({ id: Id, ad: L, kapasite: z.number().int().positive().nullable().default(null) })),
  oturumlar: z.array(
    nesne({
      id: Id,
      baslangic: TARIH, // saat belirlenmemişse yalnızca gün: "2027-12-22"
      bitis: ISO.nullable().default(null), // saat belirlenmemişse null
      saatNotu: L.optional(), // saat yerine gösterilir, ör. "Öğleden sonra"
      tur: z.enum(["kayit", "acilis", "oturum", "panel", "atolye", "ara", "kapanis", "arazi", "diger"]),
      baslik: L,
      aciklama: L.optional(),
      salonId: Id.optional(),
      moderatorler: z.array(Id).default([]),
      konusmacilar: z.array(nesne({ kisiId: Id, konu: L.optional() })).default([]),
      sunumDosyasi: Yol.optional(),
    }),
  ),
});

// ── data/<yıl>/duyurular.json ───────────────────────────────────────────────
export const Duyurular = z.array(
  nesne({
    id: Id,
    tarih: ISO,
    baslik: L,
    metin: L,
    tur: z.enum(["genel", "basvuru", "program", "acil"]),
    sabit: z.boolean().default(false),
    ustBant: z.boolean().default(false),
    bitis: ISO.nullable().default(null),
    link: z.string().nullable().default(null),
  }),
);

// ── Tipler ──────────────────────────────────────────────────────────────────
export type Metin = z.infer<typeof L>;
export type SiteT = z.infer<typeof Site>;
export type LogoT = z.infer<typeof Logolar>[number];
export type SssT = z.infer<typeof Sss>[number];
export type EtkinlikT = z.infer<typeof Etkinlik>;
export type KisiT = z.infer<typeof Kisi>;
export type KurulT = z.infer<typeof Kurullar>[number];
export type ProgramT = z.infer<typeof Program>;
export type OturumT = ProgramT["oturumlar"][number];
export type DuyuruT = z.infer<typeof Duyurular>[number];
export type Asama = (typeof ASAMALAR)[number];

/** Şema adı → şema (JSON Schema üretimi ve dosya eşleşmesi için) */
export const SEMALAR = {
  site: Site,
  logolar: Logolar,
  sss: Sss,
  etkinlik: Etkinlik,
  program: Program,
  kisiler: Kisiler,
  kurullar: Kurullar,
  duyurular: Duyurular,
} as const;
