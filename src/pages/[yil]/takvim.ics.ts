/**
 * /<yıl>/takvim.ics — etkinliğin takvim dosyası (derlemede statik üretilir; JS gerekmez).
 * Yalnızca tarihi belli olan yıllar için üretilir.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { veriyiAl } from "../../veri/yukle";
import { etkinlikTakvimOlayi } from "../../veri/etkinlik-bilgi";
import { icsUret } from "../../veri/takvim";

export const getStaticPaths = (() => {
  const v = veriyiAl();
  return Object.values(v.yillar)
    .map((y) => ({ yil: y.yil, olay: etkinlikTakvimOlayi(v.site, y.etkinlik) }))
    .filter((x) => x.olay)
    .map((x) => ({ params: { yil: String(x.yil) }, props: { olay: x.olay! } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(icsUret([props.olay]), { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
