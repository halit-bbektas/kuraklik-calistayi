/** /<yıl>/program.ics — tüm programın takvim dosyası (aralar hariç). Oturumu olan yıllar için üretilir. */
import type { APIRoute, GetStaticPaths } from "astro";
import { veriyiAl } from "../../veri/yukle";
import { oturumTakvimOlayi, takvimlik } from "../../veri/program-bilgi";
import { icsUret } from "../../veri/takvim";

export const getStaticPaths = (() => {
  const v = veriyiAl();
  return Object.values(v.yillar)
    .filter((y) => y.program.oturumlar.some(takvimlik))
    .map((y) => ({
      params: { yil: String(y.yil) },
      props: {
        olaylar: y.program.oturumlar
          .filter(takvimlik)
          .map((o) => oturumTakvimOlayi(v.site, y.etkinlik, y.program, o))
          .filter((x): x is NonNullable<typeof x> => x !== null),
      },
    }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(icsUret(props.olaylar), { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
