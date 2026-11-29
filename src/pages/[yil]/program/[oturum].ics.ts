/** /<yıl>/program/<oturum-id>.ics — tek oturumun takvim dosyası (statik; JS gerekmez). */
import type { APIRoute, GetStaticPaths } from "astro";
import { veriyiAl } from "../../../veri/yukle";
import { oturumTakvimOlayi, takvimlik } from "../../../veri/program-bilgi";
import { icsUret } from "../../../veri/takvim";

export const getStaticPaths = (() => {
  const v = veriyiAl();
  return Object.values(v.yillar).flatMap((y) =>
    y.program.oturumlar.filter(takvimlik).map((o) => ({
      params: { yil: String(y.yil), oturum: o.id },
      props: { olay: oturumTakvimOlayi(v.site, y.etkinlik, y.program, o)! }, // takvimlik → saati belli
    })),
  );
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(icsUret([props.olay]), { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
