/**
 * Etkinlik aşaması: yakinda → basvuruAcik → sonGunler → kontenjanDoldu → basvuruKapandi → etkinlikGunu → arsiv
 * Hem derlemede (HTML hazır gelir) hem tarayıcıda (sayfa açılınca yeniden hesaplanır) kullanılır.
 * Bu dosya yalnızca TİP içe aktarır; tarayıcı paketine Zod girmez.
 */
import type { Asama, EtkinlikT } from "./semalar";
import { basZaman, sonZaman } from "./zaman";

export type AsamaGirdisi = {
  baslangic: string | null;
  bitis: string | null;
  acilis: string | null;
  kapanis: string | null;
  formVar: boolean; // açılış tarihi yokken form linki yayımlandıysa başvuru açık sayılır
  kontenjanDoldu: boolean;
  sonGunUyarisi: number;
  modZorla: Asama | null;
};

export const asamaGirdisi = (e: EtkinlikT): AsamaGirdisi => ({
  baslangic: e.baslangic && basZaman(e.baslangic),
  bitis: e.bitis && sonZaman(e.bitis),
  acilis: e.basvuru.acilis,
  kapanis: e.basvuru.kapanis,
  formVar: Boolean(e.basvuru.formUrl && !/\[[^\]]*\]/.test(e.basvuru.formUrl)),
  kontenjanDoldu: e.basvuru.kontenjanDoldu,
  sonGunUyarisi: e.basvuru.sonGunUyarisi,
  modZorla: e.modZorla,
});

/** Türkiye saatine göre takvim günü: "2026-12-10" */
const gunTR = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(d);

export function asama(g: AsamaGirdisi, simdi: Date = new Date()): Asama {
  if (g.modZorla) return g.modZorla; // elle sabitleme (acil durum)
  if (!g.baslangic || !g.bitis) return "yakinda"; // tarih henüz yok
  const n = simdi.getTime();
  const t = (s: string) => new Date(s).getTime();
  if (n > t(g.bitis)) return "arsiv";
  const bugun = gunTR(simdi);
  if (bugun >= gunTR(new Date(g.baslangic)) && bugun <= gunTR(new Date(g.bitis))) return "etkinlikGunu";
  if (g.acilis ? n < t(g.acilis) : !g.formVar) return "yakinda";
  if (g.kapanis && n > t(g.kapanis)) return "basvuruKapandi";
  if (g.kontenjanDoldu) return "kontenjanDoldu";
  if (g.kapanis && t(g.kapanis) - n <= g.sonGunUyarisi * 864e5) return "sonGunler";
  return "basvuruAcik";
}

