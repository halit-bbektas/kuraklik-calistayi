/**
 * SEO yardımcıları: tam URL üretimi ve schema.org JSON-LD.
 * Alan adı tek kaynaktan gelir: data/site.json → alanAdi.
 */
import type { EtkinlikT, SiteT } from "./semalar";
import { YER_TUTUCU } from "./semalar";
import { m } from "./yardimci";

/** "/2026/program/" → "https://[ALAN_ADI]/2026/program/" (tabanYol dahil) */
export function tamUrl(site: SiteT, goreliYol: string): string {
  const taban = site.tabanYol.replace(/\/$/, "");
  const p = goreliYol.startsWith("/") ? goreliYol : `/${goreliYol}`;
  return `${site.alanAdi}${taban}${p}`;
}

const dolu = (s: string | undefined | null): s is string => Boolean(s && !YER_TUTUCU.test(s));

/** schema.org/Event — tarih veya yer eksikse null (yanlış veri yayımlamaktansa hiç yayımlamamak) */
export function etkinlikJsonLd(site: SiteT, e: EtkinlikT): Record<string, unknown> | null {
  const adres = m(e.mekan.adres);
  if (!e.baslangic || !e.bitis || !dolu(adres)) return null;
  const yerAdi = [m(e.mekan.salon), m(e.mekan.bina), m(e.mekan.yerleske)].filter(dolu).join(", ") || m(site.kurum.ad);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: m(e.ad),
    description: dolu(m(e.ozet)) ? m(e.ozet) : undefined,
    inLanguage: "tr",
    startDate: e.baslangic,
    endDate: e.bitis,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode:
      e.katilimBicimi === "cevrim-ici"
        ? "https://schema.org/OnlineEventAttendanceMode"
        : e.katilimBicimi === "karma"
          ? "https://schema.org/MixedEventAttendanceMode"
          : "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: yerAdi,
      address: { "@type": "PostalAddress", streetAddress: adres, addressLocality: "Kırşehir", addressCountry: "TR" },
      ...(e.mekan.koordinat
        ? { geo: { "@type": "GeoCoordinates", latitude: e.mekan.koordinat[0], longitude: e.mekan.koordinat[1] } }
        : {}),
    },
    image: [tamUrl(site, e.ogGorseli)],
    organizer: { "@type": "Organization", name: m(site.kurum.ad), url: site.kurum.url },
    url: tamUrl(site, "/"),
  };
}

export function kurumJsonLd(site: SiteT): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: m(site.siteAdi),
    alternateName: m(site.kisaAd),
    url: tamUrl(site, "/"),
    inLanguage: "tr",
    publisher: { "@type": "Organization", name: m(site.kurum.ad), url: site.kurum.url },
  };
}
