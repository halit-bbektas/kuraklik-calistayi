/**
 * Kişi adı, avatar, sıralama ve metin yardımcıları.
 * Derleme sırasında çalışır; aynı kurallar her sayfada geçerlidir.
 */
import type { KisiT, KurulT, Metin } from "./semalar";

export const TR = "tr-TR";

/** Çevrilebilir metinden istenen dili döndürür; yoksa Türkçeye düşer. */
export const m = (metin: Metin | null | undefined, dil: "tr" | "en" = "tr"): string =>
  metin ? (dil === "en" && metin.en ? metin.en : metin.tr) : "";

/** "Doç. Dr. Ayşe YILMAZ" (soyad tr-TR kuralıyla büyük harf: i→İ) */
export const gorunenAd = (k: KisiT): string =>
  `${k.unvan ? `${k.unvan} ` : ""}${k.ad} ${k.soyad.toLocaleUpperCase(TR)}`;

/** Avatar harfleri: ilk ad + SON soyad, en fazla 2 harf.
 *  "Ayşe" + "Yılmaz" → "AY" · "Zeynep" + "Arslan Koç" → "ZA" */
export const avatarHarf = (k: KisiT): string => {
  const ilkAd = k.ad.trim().split(/\s+/)[0] ?? "";
  const sonSoyad = k.soyad.trim().split(/\s+/).at(-1) ?? "";
  return (ilkAd.charAt(0) + sonSoyad.charAt(0)).toLocaleUpperCase(TR);
};

/** Fotoğrafı olmayan kişi için id'den deterministik avatar renk sınıfı: "avatar--r0" … "avatar--r5".
 *  Sınıflar CSS'te tanımlı (hepsinde beyaz metin ≥6:1). Satır içi style kullanılmaz (CSP style-src 'self'). */
export const AVATAR_RENK_SAYISI = 6;
export const avatarRenkSinifi = (id: string): string => {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `avatar--r${h % AVATAR_RENK_SAYISI}`;
};

/** Akademik unvan sırası (küçük = önce). Listede olmayan unvanlar sona gider. */
export const UNVAN_SIRASI = [
  "Prof. Dr.",
  "Doç. Dr.",
  "Dr. Öğr. Üyesi",
  "Öğr. Gör. Dr.",
  "Dr.",
  "Öğr. Gör.",
  "Arş. Gör. Dr.",
  "Arş. Gör.",
  "Uzm.",
];
const ROL_SIRASI = ["baskan", "baskan-yardimcisi", "sekreter", "uye"];
const unvanSira = (u = "") => {
  const i = UNVAN_SIRASI.indexOf(u.trim());
  return i < 0 ? 99 : i;
};

/** Kurul üyelerini sıralar: rol → unvan → soyad → ad (Türkçe alfabe). "elle" ise JSON sırası korunur. */
export function uyeleriSirala(kurul: KurulT, kisiler: Map<string, KisiT>) {
  const uyeler = kurul.uyeler
    .map((u) => ({ ...u, kisi: kisiler.get(u.kisiId) }))
    .filter((u): u is typeof u & { kisi: KisiT } => Boolean(u.kisi));
  if (kurul.siralama === "elle") return uyeler;
  return uyeler.sort(
    (a, b) =>
      ROL_SIRASI.indexOf(a.rol) - ROL_SIRASI.indexOf(b.rol) ||
      unvanSira(a.kisi.unvan) - unvanSira(b.kisi.unvan) ||
      a.kisi.soyad.localeCompare(b.kisi.soyad, TR) ||
      a.kisi.ad.localeCompare(b.kisi.ad, TR),
  );
}

/** Arama için Türkçe karakter normalleştirme: "yilmaz" ↔ "YILMAZ" eşleşir. */
const TR_HARF: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
export const aramaMetni = (s: string): string =>
  s
    .toLocaleLowerCase(TR)
    .replace(/[çğıöşü]/g, (c) => TR_HARF[c] ?? c)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Metin henüz doldurulmamış bir yer tutucu mu? ("[E-POSTA]") */
export const yerTutucuMu = (s: string | null | undefined): boolean => !s || /\[[^\]]*\](?!\()/.test(s);

/** Ziyaretçiye gösterilebilir bilgi mi? Yer tutucu ya da boşsa null (arayüz "yakında açıklanacak" der). */
export const bilinen = (metin: Metin | null | undefined, dil: "tr" | "en" = "tr"): string | null => {
  const s = m(metin, dil).trim();
  return s && !yerTutucuMu(s) ? s : null;
};

/**
 * Logolar için eşit optik ağırlık: yükseklik = √(A / oran), genişlik = yükseklik × oran.
 * Böylece yuvarlak, dikey ve yatay logolar aynı yükseklikte değil, aynı görsel alanda görünür.
 */
export function optikBoyut(oran: number, alan: number, olcek = 1, enAz = 24, enCok = 64) {
  const h = Math.min(enCok, Math.max(enAz, Math.sqrt(alan / oran) * olcek));
  return { genislik: Math.round(h * oran), yukseklik: Math.round(h) };
}

/** "17 Aralık 2026" ve "09:30" biçimleri (Türkiye saatiyle) */
export const tarihYaz = (iso: string, dil: "tr" | "en" = "tr") =>
  new Intl.DateTimeFormat(dil === "tr" ? TR : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  }).format(new Date(iso));
const tarihParcasi = (iso: string, secenek: Intl.DateTimeFormatOptions, dil: "tr" | "en" = "tr") =>
  new Intl.DateTimeFormat(dil === "tr" ? TR : "en-GB", { ...secenek, timeZone: "Europe/Istanbul" }).format(new Date(iso));
/** "24 Kasım" */
export const gunAyYaz = (iso: string, dil: "tr" | "en" = "tr") => tarihParcasi(iso, { day: "numeric", month: "long" }, dil);
/** "10" */
export const gunYaz = (iso: string) => tarihParcasi(iso, { day: "numeric" });
/** "Aralık 2026" */
export const ayYilYaz = (iso: string, dil: "tr" | "en" = "tr") => tarihParcasi(iso, { month: "long", year: "numeric" }, dil);
/** "Perşembe" */
export const haftaGunuYaz = (iso: string, dil: "tr" | "en" = "tr") => tarihParcasi(iso, { weekday: "long" }, dil);
/** "22–24 Aralık 2027" · "30 Kasım – 2 Aralık 2027" · tek günse "22 Aralık 2027" */
export function tarihAraligiYaz(bas: string, bit: string | null, dil: "tr" | "en" = "tr"): string {
  if (!bit || tarihYaz(bas, dil) === tarihYaz(bit, dil)) return tarihYaz(bas, dil);
  const ayYil = (s: string) => tarihParcasi(s, { month: "long", year: "numeric" }, dil);
  const gun = (s: string) => tarihParcasi(s, { day: "numeric" }, dil);
  if (ayYil(bas) === ayYil(bit)) return `${gun(bas)}–${gun(bit)} ${ayYil(bit)}`;
  return `${gunAyYaz(bas, dil)} – ${tarihYaz(bit, dil)}`;
}
export const saatYaz = (iso: string) =>
  new Intl.DateTimeFormat(TR, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date(iso));

/**
 * Güvenli mini Markdown (SSS cevapları, duyurular): önce HTML kaçırılır, sonra yalnızca
 * # başlık, paragraf, "- " liste, **kalın** ve [metin](url) desteklenir. URL yalnızca
 * http(s), mailto, tel, kök-göreli (/…) ve #… olabilir; diğerleri "#" olur (javascript: vb. engellenir).
 * @param ustDuzey  "#" karşılığı başlık düzeyi (sayfada h1 varsa 2)
 * @param onEk      kök-göreli linklerin önüne eklenecek taban yol (site alt klasördeyse)
 */
export function mdLite(md: string, ustDuzey = 2, onEk = ""): string {
  const kac = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const satirIci = (s: string) =>
    kac(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_t, metin: string, url: string) => {
        const dis = /^https?:/i.test(url);
        const guvenli = /^(https?:|mailto:|tel:|\/|#)/i.test(url) ? (url.startsWith("/") ? `${onEk}${url}` : url) : "#";
        return dis
          ? `<a href="${guvenli}" target="_blank" rel="noopener noreferrer">${metin}<span class="sr-only"> (yeni sekmede açılır)</span></a>`
          : `<a href="${guvenli}">${metin}</a>`;
      });
  return md
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((blok) => blok.trim())
    .filter(Boolean)
    .map((blok) => {
      const baslik = /^(#{1,6})\s+(.+)$/.exec(blok);
      if (baslik) {
        const d = Math.min(6, ustDuzey - 1 + baslik[1].length);
        return `<h${d}>${satirIci(baslik[2])}</h${d}>`;
      }
      const satirlar = blok.split("\n");
      if (satirlar.every((s) => /^\s*[-*]\s+/.test(s)))
        return `<ul>${satirlar.map((s) => `<li>${satirIci(s.replace(/^\s*[-*]\s+/, ""))}</li>`).join("")}</ul>`;
      return `<p>${satirIci(satirlar.join(" "))}</p>`;
    })
    .join("\n");
}

/** "03862804060" → "0386 280 40 60" (ekranda okunur biçim) */
export const telefonYaz = (t: string): string => t.replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
/** "03862804060" → "tel:+903862804060" */
export const telefonLinki = (t: string): string => `tel:+90${t.replace(/\D/g, "").replace(/^0/, "")}`;

/** Oturum başlığı, konuşmacının kendi adı mı? ("Gürsel Erul" ↔ Gürsel ERUL) — öyleyse ad tekrar yazılmaz. */
export const baslikKisiAdiMi = (baslik: string, k: KisiT): boolean =>
  aramaMetni(baslik).replace(/\s+/g, " ").trim() === aramaMetni(gorunenAd(k));
