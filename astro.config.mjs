// @ts-check
import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Alan adı TEK yerden gelir: data/site.json → alanAdi
const site = JSON.parse(readFileSync(new URL("./data/site.json", import.meta.url), "utf8"));
const yerTutucu = String(site.alanAdi).includes("[");
// Alan adı belli olana kadar geçici bir değer kullanılır; `npm run build:yayin` yer tutucu varken durur.
const alan = yerTutucu ? "https://example.invalid" : site.alanAdi;

export default defineConfig({
  site: alan,
  base: site.tabanYol ?? "/",
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "never" }, // CSP: satır içi stil yok
  // CSP (script-src 'self'): küçük betikler ve varlıklar da satır içine gömülmesin, harici dosya olsun
  vite: { build: { assetsInlineLimit: 0 } },
  i18n: {
    defaultLocale: "tr",
    locales: ["tr", "en"],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: "tr", locales: { tr: "tr-TR", en: "en-US" } },
      // Sitemap'e girmeyenler: yıl yönlendirme sayfaları, noindex sayfalar, kapalıyken /en/
      filter: (sayfa) => {
        const p = new URL(sayfa).pathname.slice((site.tabanYol ?? "/").length - 1);
        if (/^\/20\d{2}\/$/.test(p) || p === "/404/") return false;
        if (p.startsWith("/en/") && !(site.diller ?? []).includes("en")) return false;
        return true;
      },
    }),
  ],
});
