/**
 * Taban yolu ve menü tanımları. Üst menü: Ana sayfa, Program, Konuşmacılar, Kurullar, Başvuru.
 * Sayfalar sonraki adımlarda eklendikçe linkler canlanır.
 */

/** Site bir alt klasöre kurulursa (site.json → tabanYol) linkler bozulmasın. */
export const yol = (p: string): string => `${import.meta.env.BASE_URL.replace(/\/$/, "")}${p}`;

import { s, type Dil } from "../i18n/sozluk";
import type { EtkinlikT } from "./semalar";

/** "Başvur" düğmelerinin hedefi: form linki varsa doğrudan Google Form (yeni sekme), yoksa başvuru sayfası. */
export const basvuruHedefi = (e: EtkinlikT, yil: number) => {
  const form = e.basvuru.formUrl;
  return form && !/\[[^\]]*\]/.test(form)
    ? { href: form, harici: true, nitelik: { target: "_blank", rel: "noopener noreferrer" } }
    : { href: yol(`/${yil}/basvuru/`), harici: false, nitelik: {} };
};

export type MenuOgesi = { etiket: string; href: string };

export const anaMenu = (yil: number, dil: Dil = "tr"): MenuOgesi[] => {
  const t = s(dil).menu;
  return [
    { etiket: t.anaSayfa, href: yol(dil === "en" ? "/en/" : "/") },
    { etiket: t.program, href: yol(`/${yil}/program/`) },
    { etiket: t.konusmacilar, href: yol(`/${yil}/konusmacilar/`) },
    { etiket: t.kurullar, href: yol(`/${yil}/kurullar/`) },
    { etiket: t.basvuru, href: yol(`/${yil}/basvuru/`) },
  ];
};

/** Footer'da üst menüyü TEKRARLAMAYAN bağlantılar */
export const altMenu = (dil: Dil = "tr"): MenuOgesi[] => {
  const t = s(dil).alt;
  return [
    { etiket: t.duyurular, href: yol("/duyurular/") },
    { etiket: t.sss, href: yol("/sss/") },
    { etiket: t.iletisim, href: yol("/iletisim/") },
  ];
};

/** Geçerli sayfa bu menü öğesinin altında mı? (aria-current için) */
export const aktifMi = (href: string, gecerli: string): boolean =>
  href === yol("/") || href === yol("/en/") ? gecerli === href : gecerli.startsWith(href);
