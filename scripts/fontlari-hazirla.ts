/**
 * Fontları siteyle birlikte barındırmak için hazırlar.
 * Fontsource paketlerinden YALNIZCA latin ve latin-ext alt kümelerini (Türkçe için yeterli)
 * src/assets/fonts/ klasörüne kopyalar ve src/styles/fonts.css dosyasını üretir.
 * Google'a hiçbir istek gitmez (KVKK). Font paketi güncellenince: npm run fontlar
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const KOK = process.cwd();
const PAKETLER = ["@fontsource-variable/inter", "@fontsource-variable/plus-jakarta-sans"];
const ALT_KUMELER = ["latin", "latin-ext"];
const HEDEF = join(KOK, "src/assets/fonts");
mkdirSync(HEDEF, { recursive: true });

const bloklar: string[] = [];
for (const paket of PAKETLER) {
  const css = readFileSync(join(KOK, "node_modules", paket, "wght.css"), "utf8");
  const re = /\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g;
  for (const [, ad, govde] of css.matchAll(re)) {
    const altKume = ALT_KUMELER.find((k) => ad.endsWith(`-${k}-wght-normal`));
    if (!altKume) continue;
    const dosya = /url\(\.\/files\/([^)]+)\)/.exec(govde)?.[1];
    if (!dosya) throw new Error(`${paket}: ${ad} için dosya bulunamadı`);
    copyFileSync(join(KOK, "node_modules", paket, "files", dosya), join(HEDEF, dosya));
    const yeniGovde = govde.replace(/url\(\.\/files\/([^)]+)\)/, `url("../assets/fonts/$1")`);
    bloklar.push(`/* ${ad} */\n@font-face {${yeniGovde}}`);
  }
}

if (bloklar.length !== PAKETLER.length * ALT_KUMELER.length) {
  throw new Error(`Beklenen ${PAKETLER.length * ALT_KUMELER.length} font bloğu, bulunan ${bloklar.length}`);
}

writeFileSync(
  join(KOK, "src/styles/fonts.css"),
  `/* OTOMATİK ÜRETİLDİ: scripts/fontlari-hazirla.ts — elle düzenlemeyin.\n` +
    `   Yalnızca latin + latin-ext (ğ ü ş ı İ ö ç dahil). Kaynak: ${PAKETLER.join(", ")} */\n\n` +
    bloklar.join("\n\n") +
    "\n",
);
console.log(`✔ ${bloklar.length} @font-face bloğu yazıldı → src/styles/fonts.css`);
