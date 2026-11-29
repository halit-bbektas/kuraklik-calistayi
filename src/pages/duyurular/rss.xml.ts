/** /duyurular/rss.xml — RSS 2.0 akışı (son 30 duyuru; tüm yıllar). Derlemede statik üretilir. */
import type { APIRoute } from "astro";
import { veriyiAl } from "../../veri/yukle";
import { tamUrl } from "../../veri/seo";
import { duyuruListesi } from "../../veri/icerik-bilgi";
import { m } from "../../veri/yardimci";

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Markdown-lite işaretlerini sade metne indir (RSS açıklaması için) */
const sade = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, "");

export const GET: APIRoute = () => {
  const v = veriyiAl();
  const liste = duyuruListesi(v)
    .sort((a, b) => Date.parse(b.tarih) - Date.parse(a.tarih))
    .slice(0, 30);
  const sayfa = tamUrl(v.site, "/duyurular/");
  const ogeler = liste
    .map((d) => {
      const link = `${sayfa}#duyuru-${d.id}`;
      return `    <item>
      <title>${xml(m(d.baslik))}</title>
      <link>${xml(link)}</link>
      <guid isPermaLink="false">${xml(`${d.yil}-${d.id}`)}</guid>
      <pubDate>${new Date(d.tarih).toUTCString()}</pubDate>
      <description>${xml(sade(m(d.metin)))}</description>
    </item>`;
    })
    .join("\n");
  const govde = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(`${m(v.site.kisaAd)} — Duyurular`)}</title>
    <link>${xml(sayfa)}</link>
    <atom:link href="${xml(tamUrl(v.site, "/duyurular/rss.xml"))}" rel="self" type="application/rss+xml" />
    <description>${xml(m(v.site.siteAdi))} duyuruları</description>
    <language>tr</language>
${ogeler}
  </channel>
</rss>
`;
  return new Response(govde, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};
