/**
 * data/ klasöründeki JSON dosyalarını okur ve şemaya göre doğrular.
 * - Astro sayfaları `veriyiAl()` kullanır: sorun varsa derleme durur.
 * - scripts/dogrula.ts `veriyiOku()` kullanır: sorunları listeler, durmaz.
 * Yollar proje köküne göredir (Astro ve betikler kökten çalıştırılır).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { z } from "zod";
import * as S from "./semalar";

export const KOK = process.cwd();
export const VERI_KLASORU = join(KOK, "data");

export type YilVerisi = {
  yil: number;
  etkinlik: S.EtkinlikT;
  program: S.ProgramT;
  kisiler: S.KisiT[];
  kurullar: S.KurulT[];
  duyurular: S.DuyuruT[];
  sss: S.SssT[];
};

export type Veri = {
  site: S.SiteT;
  logolar: S.LogoT[];
  sssOrtak: S.SssT[];
  yillar: Record<number, YilVerisi>;
};

/** Zod yolunu okunur hale getirir: ["oturumlar", 3, "baslik"] → "oturumlar[3].baslik" */
export function yolYaz(yol: PropertyKey[]): string {
  return (
    yol.map((p, i) => (typeof p === "number" ? `[${p}]` : `${i ? "." : ""}${String(p)}`)).join("") || "(kök)"
  );
}

export function yilKlasorleri(): number[] {
  return readdirSync(VERI_KLASORU, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d{4}$/.test(d.name))
    .map((d) => Number(d.name))
    .sort((a, b) => a - b);
}

function dosyaOku<T extends z.ZodType>(
  sema: T,
  goreliYol: string,
  sorunlar: string[],
  varsayilan?: z.input<T>,
): z.output<T> | undefined {
  const tam = join(VERI_KLASORU, goreliYol);
  let ham: unknown;
  if (!existsSync(tam)) {
    if (varsayilan === undefined) {
      sorunlar.push(`data/${goreliYol} → dosya bulunamadı (zorunlu)`);
      return undefined;
    }
    ham = varsayilan;
  } else {
    try {
      ham = JSON.parse(readFileSync(tam, "utf8"));
    } catch (h) {
      sorunlar.push(`data/${goreliYol} → JSON sözdizimi hatası: ${(h as Error).message}`);
      return undefined;
    }
  }
  const sonuc = sema.safeParse(ham);
  if (!sonuc.success) {
    for (const s of sonuc.error.issues) sorunlar.push(`data/${goreliYol} → ${yolYaz(s.path)}: ${s.message}`);
    return undefined;
  }
  return sonuc.data;
}

/** Bütün veriyi okur; şema sorunlarını `sorunlar` dizisinde döndürür. */
export function veriyiOku(): { veri: Veri | null; sorunlar: string[] } {
  const sorunlar: string[] = [];
  const site = dosyaOku(S.Site, "site.json", sorunlar);
  const logolar = dosyaOku(S.Logolar, "ortak/logolar.json", sorunlar);
  const sssOrtak = dosyaOku(S.Sss, "ortak/sss.json", sorunlar, []);

  const yillar: Record<number, YilVerisi> = {};
  for (const yil of yilKlasorleri()) {
    const etkinlik = dosyaOku(S.Etkinlik, `${yil}/etkinlik.json`, sorunlar);
    const program = dosyaOku(S.Program, `${yil}/program.json`, sorunlar, { salonlar: [], oturumlar: [] });
    const kisiler = dosyaOku(S.Kisiler, `${yil}/kisiler.json`, sorunlar);
    const kurullar = dosyaOku(S.Kurullar, `${yil}/kurullar.json`, sorunlar);
    const duyurular = dosyaOku(S.Duyurular, `${yil}/duyurular.json`, sorunlar, []);
    const sss = dosyaOku(S.Sss, `${yil}/sss.json`, sorunlar, []);
    if (etkinlik && program && kisiler && kurullar && duyurular && sss) {
      yillar[yil] = { yil, etkinlik, program, kisiler, kurullar, duyurular, sss };
    }
  }

  // Ortak dosyalar geçerliyse KISMİ veri döner (geçersiz yıllar hariç); böylece doğrulama betiği
  // şema hatalarıyla birlikte çapraz kontrolleri de tek seferde raporlayabilir.
  // veriyiAl() ise herhangi bir sorun varsa derlemeyi durdurur.
  if (!site || !logolar || !sssOrtak) return { veri: null, sorunlar };
  return { veri: { site, logolar, sssOrtak, yillar }, sorunlar };
}

let onbellek: Veri | null = null;

/** Astro sayfaları için: veri geçersizse derlemeyi anlaşılır bir hatayla durdurur. */
export function veriyiAl(): Veri {
  if (onbellek) return onbellek;
  const { veri, sorunlar } = veriyiOku();
  if (!veri || sorunlar.length) {
    throw new Error(
      `Veri doğrulaması başarısız (${sorunlar.length} sorun). Ayrıntı için: npm run dogrula\n` +
        sorunlar.slice(0, 10).map((s) => `  ✖ ${s}`).join("\n"),
    );
  }
  onbellek = veri;
  return veri;
}

/** Aktif yılın verisi */
export function aktifYil(): YilVerisi {
  const v = veriyiAl();
  const y = v.yillar[v.site.aktifYil];
  if (!y) throw new Error(`site.json → aktifYil=${v.site.aktifYil}, ama data/${v.site.aktifYil}/ bulunamadı`);
  return y;
}
