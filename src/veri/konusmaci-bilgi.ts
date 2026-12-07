/**
 * Konuşmacılar ayrı bir listede tutulmaz; programdan TÜRETİLİR (tek kaynak):
 * - program.json → oturumlar[].konusmacilar / moderatorler
 * - kisiler.json → davetli: true (program yayımlanmadan önce davetli konuşmacıları göstermek için)
 */
import type { KisiT, OturumT, ProgramT } from "./semalar";
import type { YilVerisi } from "./yukle";
import { baslikKisiAdiMi, bilinen, gunAyYaz, m, saatYaz } from "./yardimci";

export type KonusmaciRolu = { tur: "konusmaci" | "moderator"; oturum: OturumT; konu: string | null };
export type Konusmaci = { kisi: KisiT; roller: KonusmaciRolu[]; davetli: boolean };

const sirali = (p: ProgramT) => [...p.oturumlar].sort((a, b) => Date.parse(a.baslangic) - Date.parse(b.baslangic));

export function konusmacilariTuret(y: YilVerisi): Konusmaci[] {
  const kisiler = new Map(y.kisiler.map((k) => [k.id, k]));
  const harita = new Map<string, Konusmaci>();
  const ekle = (id: string, rol?: KonusmaciRolu) => {
    const kisi = kisiler.get(id);
    if (!kisi) return;
    const kayit = harita.get(id) ?? { kisi, roller: [], davetli: kisi.davetli };
    if (rol) kayit.roller.push(rol);
    harita.set(id, kayit);
  };
  for (const o of sirali(y.program)) {
    for (const k of o.konusmacilar) ekle(k.kisiId, { tur: "konusmaci", oturum: o, konu: bilinen(k.konu) });
    for (const id of o.moderatorler) ekle(id, { tur: "moderator", oturum: o, konu: null });
  }
  for (const k of y.kisiler) if (k.davetli) ekle(k.id);

  // Sıra: davetliler önce → programdaki ilk görünüş → soyad
  return [...harita.values()].sort((a, b) => {
    if (a.davetli !== b.davetli) return a.davetli ? -1 : 1;
    const ta = a.roller[0] ? Date.parse(a.roller[0].oturum.baslangic) : Infinity;
    const tb = b.roller[0] ? Date.parse(b.roller[0].oturum.baslangic) : Infinity;
    return ta - tb || a.kisi.soyad.localeCompare(b.kisi.soyad, "tr-TR");
  });
}

/** Kartta kısa rol özeti: "Konuşmacı · I. Oturum" / "Moderatör · II. Oturum" / "Davetli konuşmacı" */
export function rolOzeti(k: Konusmaci, kisalt: (o: OturumT) => string): string {
  if (!k.roller.length) return "Davetli konuşmacı";
  const r = k.roller[0];
  const ek = k.roller.length > 1 ? ` (+${k.roller.length - 1})` : "";
  const yer = oturumEtiketi(r.oturum, k.kisi, kisalt);
  return `${r.tur === "konusmaci" ? "Konuşmacı" : "Moderatör"} · ${yer}${ek}`;
}

/** Oturumun adı kişinin kendi adıysa onu tekrarlamak yerine gün ve saati verir: "22 Aralık, 11:00" */
export function oturumEtiketi(o: OturumT, kisi: KisiT, kisalt: (o: OturumT) => string = (x) => m(x.baslik)): string {
  if (!baslikKisiAdiMi(m(o.baslik), kisi)) return kisalt(o);
  return o.baslangic.includes("T") ? `${gunAyYaz(o.baslangic)}, ${saatYaz(o.baslangic)}` : gunAyYaz(o.baslangic);
}
