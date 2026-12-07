/**
 * Program PDF'i: dist/ içindeki program sayfasını sistemdeki Chrome ile baskı görünümünde PDF'e basar.
 * Çıktı: public/docs/<yıl>/program.pdf (sonraki derlemeye girer ve sayfada "PDF" linki görünür).
 * PDF de aynı JSON'dan üretilir; program değişince yeniden üretilmelidir (doğrulama eskiyse uyarır).
 *
 * Kullanım: npm run pdf   (= derle → PDF üret → yeniden derle)
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright-core";

const KOK = process.cwd();
const DIST = join(KOK, "dist");
const site = JSON.parse(readFileSync(join(KOK, "data/site.json"), "utf8")) as { tabanYol?: string; alanAdi: string };
// PDF'teki site içi linkler yerel sunucuya değil gerçek alan adına gitmeli; alan adı yoksa link kaldırılır
const alanAdi = site.alanAdi.includes("[") ? null : site.alanAdi.replace(/\/$/, "");
const taban = (site.tabanYol ?? "/").replace(/\/?$/, "/");

const TUR: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
};

// Basit statik sunucu (yalnızca dist/ içinden, yalnızca yerel)
const sunucu = createServer((istek, yanit) => {
  let yol = decodeURIComponent((istek.url ?? "/").split("?")[0]);
  if (yol.startsWith(taban)) yol = `/${yol.slice(taban.length)}`;
  let dosya = normalize(join(DIST, yol));
  if (!dosya.startsWith(DIST)) {
    yanit.writeHead(403).end();
    return;
  }
  if (existsSync(dosya) && statSync(dosya).isDirectory()) dosya = join(dosya, "index.html");
  if (!existsSync(dosya)) {
    yanit.writeHead(404).end();
    return;
  }
  yanit.writeHead(200, { "Content-Type": TUR[extname(dosya)] ?? "application/octet-stream" });
  createReadStream(dosya).pipe(yanit);
});

await new Promise<void>((r) => sunucu.listen(0, "127.0.0.1", r));
const adres = sunucu.address();
const port = typeof adres === "object" && adres ? adres.port : 0;

const yillar = (await import("node:fs")).readdirSync(join(KOK, "data")).filter((d) => /^\d{4}$/.test(d));
const tarayici = await chromium.launch({ channel: "chrome", headless: true });
let uretilen = 0;
try {
  for (const yil of yillar) {
    const program = JSON.parse(readFileSync(join(KOK, "data", yil, "program.json"), "utf8")) as { oturumlar: unknown[] };
    if (!program.oturumlar?.length) continue;
    const sayfa = await tarayici.newPage();
    await sayfa.goto(`http://127.0.0.1:${port}${taban}${yil}/program/`, { waitUntil: "networkidle" });
    await sayfa.emulateMedia({ media: "print" });
    await sayfa.evaluate((alan) => {
      for (const a of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
        const u = new URL(a.href);
        if (u.origin !== location.origin) continue;
        if (alan) a.href = alan + u.pathname + u.search + u.hash;
        else a.removeAttribute("href");
      }
    }, alanAdi);
    const hedefKlasor = join(KOK, "public/docs", yil);
    mkdirSync(hedefKlasor, { recursive: true });
    await sayfa.pdf({
      path: join(hedefKlasor, "program.pdf"),
      format: "A4",
      printBackground: false,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: `<div style="font-size:8pt;width:100%;padding:0 14mm;display:flex;justify-content:space-between;color:#555;font-family:sans-serif"><span>${yil} Çalıştay Programı</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
      margin: { top: "14mm", bottom: "18mm", left: "14mm", right: "14mm" },
    });
    await sayfa.close();
    const kb = Math.round(statSync(join(hedefKlasor, "program.pdf")).size / 1024);
    console.log(`✔ public/docs/${yil}/program.pdf (${kb} KB)`);
    uretilen++;
  }
} finally {
  await tarayici.close();
  sunucu.close();
}
if (!uretilen) console.log("· Oturumu olan yıl yok; PDF üretilmedi.");
