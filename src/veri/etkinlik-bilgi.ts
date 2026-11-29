/**
 * Etkinlikten türetilen, birden fazla bileşende kullanılan bilgiler (tek yerde hesaplanır).
 */
import type { EtkinlikT, SiteT } from "./semalar";
import { tamUrl } from "./seo";
import type { TakvimOlayi } from "./takvim";
import { bilinen, m, saatYaz, tarihAraligiYaz } from "./yardimci";
import { saatliMi } from "./zaman";

/** "Salon, Bina, Yerleşke" — yalnızca bilinen parçalar */
export const yerMetni = (e: EtkinlikT): string | null =>
  [bilinen(e.mekan.salon), bilinen(e.mekan.bina), bilinen(e.mekan.yerleske)].filter(Boolean).join(", ") || null;

/** "09:30–17:00" */
export const saatAraligi = (e: EtkinlikT): string | null =>
  e.baslangic && e.bitis && saatliMi(e.baslangic) && saatliMi(e.bitis) ? `${saatYaz(e.baslangic)}–${saatYaz(e.bitis)}` : null;

/** "22–24 Aralık 2027" (tek günse "22 Aralık 2027"); tarih yoksa null */
export const tarihAraligi = (e: EtkinlikT, dil: "tr" | "en" = "tr"): string | null =>
  e.baslangic ? tarihAraligiYaz(e.baslangic, e.bitis, dil) : null;

/** Tarih ve saat belliyse takvim olayı; değilse null */
export function etkinlikTakvimOlayi(site: SiteT, e: EtkinlikT): TakvimOlayi | null {
  if (!e.baslangic || !e.bitis) return null;
  const yer = [yerMetni(e), bilinen(e.mekan.adres)].filter(Boolean).join(", ") || m(site.kurum.ad);
  return {
    id: `${e.yil}-calistay`,
    baslik: m(e.ad),
    baslangic: e.baslangic,
    bitis: e.bitis,
    tumGun: !saatliMi(e.baslangic) || !saatliMi(e.bitis),
    yer,
    aciklama: bilinen(e.ozet) ?? undefined,
    url: tamUrl(site, "/"),
  };
}
