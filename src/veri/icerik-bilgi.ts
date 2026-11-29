/**
 * SSS ve duyurular için türetilen listeler (sayfalar, ana sayfa özetleri ve RSS aynı kaynaktan beslenir).
 */
import type { DuyuruT, SssT } from "./semalar";
import type { Veri } from "./yukle";
import { yerTutucuMu } from "./yardimci";

export const SSS_KATEGORI: Record<SssT["kategori"], string> = {
  basvuru: "Başvuru",
  program: "Program",
  belge: "Katılım belgesi",
  genel: "Genel",
};

/** Ortak + aktif yıl SSS'si (aynı id'de yıl kaydı kazanır); cevabı yer tutucu olan soru YAYIMLANMAZ */
export function sssListesi(v: Veri): SssT[] {
  const yil = v.yillar[v.site.aktifYil]?.sss ?? [];
  const harita = new Map<string, SssT>();
  for (const s of [...v.sssOrtak, ...yil]) harita.set(s.id, s);
  return [...harita.values()].filter((s) => !yerTutucuMu(s.cevap.tr) && !yerTutucuMu(s.soru.tr)).sort((a, b) => a.sira - b.sira);
}

export const DUYURU_TUR: Record<DuyuruT["tur"], string> = { genel: "Genel", basvuru: "Başvuru", program: "Program", acil: "Önemli" };

export type YilDuyurusu = DuyuruT & { yil: number };

/** Tüm yılların duyuruları: yeni yıl önce; yıl içinde sabitlenenler önce, sonra tarih (yeni → eski) */
export function duyuruListesi(v: Veri): YilDuyurusu[] {
  return Object.values(v.yillar)
    .flatMap((y) => y.duyurular.map((d) => ({ ...d, yil: y.yil })))
    .sort((a, b) => b.yil - a.yil || Number(b.sabit) - Number(a.sabit) || Date.parse(b.tarih) - Date.parse(a.tarih));
}
