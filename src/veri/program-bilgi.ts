/**
 * Program verisinden türetilen bilgiler (program sayfası, takvim dosyaları, PDF tek kaynaktan beslenir).
 */
import type { EtkinlikT, OturumT, ProgramT, SiteT } from "./semalar";
import { yerMetni } from "./etkinlik-bilgi";
import { tamUrl } from "./seo";
import type { TakvimOlayi } from "./takvim";
import { bilinen, haftaGunuYaz, m, saatYaz, tarihYaz } from "./yardimci";
import { basZaman, gunTR, saatliMi } from "./zaman";

/** Oturum türünün görsel karşılığı: ikon (Lucide) ve renk ailesi (OturumKarti'daki .tur-* sınıfları) */
export const TUR_GORSEL: Record<OturumT["tur"], { ikon: string; renk: "mavi" | "yesil" | "turkuaz" | "amber" | "gri" }> = {
  kayit: { ikon: "clipboard-check", renk: "gri" },
  acilis: { ikon: "flag", renk: "amber" },
  oturum: { ikon: "presentation", renk: "mavi" },
  panel: { ikon: "messages-square", renk: "mavi" },
  atolye: { ikon: "lightbulb", renk: "yesil" },
  ara: { ikon: "coffee", renk: "gri" },
  kapanis: { ikon: "flag-triangle-right", renk: "amber" },
  arazi: { ikon: "map", renk: "turkuaz" },
  diger: { ikon: "calendar", renk: "mavi" },
};

/** Saati belli oturum (başlangıç ve bitiş saati var) */
export const zamanli = (o: OturumT): o is OturumT & { bitis: string } => saatliMi(o.baslangic) && Boolean(o.bitis);

/** Takvime eklenebilecek oturumlar: aralar hariç, saati belli olanlar */
export const takvimlik = (o: OturumT) => o.tur !== "ara" && zamanli(o);

/** Türkiye saatine göre takvim günü: "2027-12-22" */
export const gunAnahtari = (s: string) => gunTR(s);

/** "10:00–11:00" · saat belli değilse saatNotu ya da "Saat belirlenecek" */
export const oturumSaati = (o: OturumT): string =>
  zamanli(o) ? `${saatYaz(o.baslangic)}–${saatYaz(o.bitis)}` : saatliMi(o.baslangic) ? saatYaz(o.baslangic) : (bilinen(o.saatNotu) ?? "Saat belirlenecek");

/** Günün başlığı (program.json → gunler), ör. "Açılış, Farkındalık ve Problem Belirleme" */
export const gunAltBasligi = (program: ProgramT, gun: string): string | null =>
  bilinen(program.gunler.find((g) => g.tarih === gun)?.baslik);

/** Oturumları güne göre gruplar (saate göre; saati belli olmayanlar dosyadaki sırasıyla günün başında) */
export function gunlereBol(program: ProgramT): { gun: string; oturumlar: OturumT[] }[] {
  const sirali = [...program.oturumlar].sort((a, b) => Date.parse(basZaman(a.baslangic)) - Date.parse(basZaman(b.baslangic)));
  const harita = new Map<string, OturumT[]>();
  for (const o of sirali) harita.set(gunAnahtari(o.baslangic), [...(harita.get(gunAnahtari(o.baslangic)) ?? []), o]);
  return [...harita].map(([gun, oturumlar]) => ({ gun, oturumlar }));
}

/** "17 Aralık 2026, Perşembe" (parçalardan; ICU sürümüne göre değişen sıraya güvenmez) */
export const gunBasligi = (iso: string) => `${tarihYaz(iso)}, ${haftaGunuYaz(iso)}`;

export function oturumTakvimOlayi(site: SiteT, e: EtkinlikT, program: ProgramT, o: OturumT): TakvimOlayi | null {
  if (!zamanli(o)) return null; // saati belli olmayan oturum takvime eklenemez
  const salon = program.salonlar.find((s) => s.id === o.salonId);
  const yer = [salon ? m(salon.ad) : null, yerMetni(e), bilinen(e.mekan.adres)].filter(Boolean).join(", ") || m(site.kurum.ad);
  return {
    id: `${e.yil}-${o.id}`,
    baslik: `${m(o.baslik)} · ${m(e.kisaAd)}`,
    baslangic: o.baslangic,
    bitis: o.bitis,
    yer,
    aciklama: bilinen(o.aciklama) ?? undefined,
    url: tamUrl(site, `/${e.yil}/program/#${o.id}`),
  };
}
