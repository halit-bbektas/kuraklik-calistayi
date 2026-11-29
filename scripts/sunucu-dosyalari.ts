/**
 * Derlemeden sonra (postbuild) sunucu dosyalarını dist/ içine üretir:
 *   dist/.htaccess         Apache 2.4 ayarları (üniversite sunucusu: Windows + Apache 2.4.58)
 *   dist/_astro/.htaccess  Hash'li dosyalar için 1 yıllık önbellek
 *   dist/robots.txt        Sitemap adresiyle
 * Alan adı ve taban yol data/site.json'dan okunur (site alt klasöre de kurulabilir: tabanYol "/calistay/").
 *
 * GÜVENLİK İLKESİ: Modüle bağlı her kural <IfModule> içinde. Sunucuda modül kapalıysa blok atlanır,
 * site 500 hatası vermez. Yalnızca AllowOverride FileInfo gerektiren yönergeler kullanılır
 * (Spor Danışmanlığı sisteminin .htaccess'i aynı sunucuda bunlarla çalışıyor).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const KOK = process.cwd();
const DIST = join(KOK, "dist");
if (!existsSync(DIST)) {
  console.error("✖ dist/ yok. Önce: npm run build");
  process.exit(1);
}
const site = JSON.parse(readFileSync(join(KOK, "data/site.json"), "utf8")) as { alanAdi: string; tabanYol?: string };
const taban = (site.tabanYol ?? "/").replace(/\/?$/, "/"); // "/" veya "/calistay/"

// İçerik Güvenlik Politikası: yalnızca kendi dosyalarımız + harici form ve video çerçeveleri
const CSP = [
  "default-src 'self'",
  "img-src 'self' data:",
  "style-src 'self'",
  "script-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src https://docs.google.com https://forms.office.com https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

// /<yıl>/ adresleri: aktif yıl → ana sayfa, geçmiş yıllar → /<yıl>/hakkinda/ (yalnızca TAM adres eşleşir;
// /<yıl>/program/ gibi alt sayfalar etkilenmez). mod_alias yoksa blok atlanır, sayfa içi yedek yönlendirme çalışır.
const yillar = readdirSync(join(KOK, "data"), { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^\d{4}$/.test(d.name))
  .map((d) => Number(d.name));
const aktifYil = (site as { aktifYil?: number }).aktifYil;
const kac = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); // düzenli ifade özel karakterleri
const yonlendirmeler = yillar
  .map((y) => `  RedirectMatch 301 ^${kac(taban)}${y}/?$ ${taban}${y === aktifYil ? "" : `${y}/hakkinda/`}`)
  .join("\n");

const htaccess = `# OTOMATİK ÜRETİLDİ: scripts/sunucu-dosyalari.ts — elle düzenlemeyin (her derlemede yeniden yazılır).
# Statik site: PHP, veritabanı veya Node gerekmez. Apache 2.4 · taban yol: ${taban}

# Bulunamayan sayfa
ErrorDocument 404 ${taban}404.html

# Yıl adresleri (gerçek 301)
<IfModule mod_alias.c>
${yonlendirmeler}
</IfModule>

# Doğru dosya türleri (eski mime.types dosyalarında eksik olabilir)
<IfModule mod_mime.c>
  AddType font/woff2 .woff2
  AddType image/avif .avif
  AddType image/webp .webp
  AddType image/svg+xml .svg
  AddType text/calendar .ics
  AddType application/manifest+json .webmanifest
  AddCharset utf-8 .html .css .js .xml .txt .ics .json .svg
</IfModule>

# Sıkıştırma
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript application/json image/svg+xml application/xml text/xml text/plain text/calendar
</IfModule>

# Güvenlik başlıkları ve önbellek
<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Content-Security-Policy "${CSP}"
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains" env=HTTPS
  Header always unset X-Powered-By
  <FilesMatch "\\.(html|xml|txt|ics)$">
    Header set Cache-Control "public, max-age=300, must-revalidate"
  </FilesMatch>
  <FilesMatch "\\.(png|jpe?g|svg|ico|pdf|docx)$">
    Header set Cache-Control "public, max-age=86400"
  </FilesMatch>
</IfModule>
`;

const astroHtaccess = `# OTOMATİK ÜRETİLDİ — hash'li dosya adları: içerik değişirse ad da değişir, uzun önbellek güvenli.
<IfModule mod_headers.c>
  Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
`;

const sitemap = site.alanAdi.includes("[") ? `${site.alanAdi}${taban}sitemap-index.xml  # [ALAN_ADI] henüz girilmedi` : `${site.alanAdi}${taban}sitemap-index.xml`;
const robots = `User-agent: *\nAllow: ${taban}\n\nSitemap: ${sitemap}\n`;

writeFileSync(join(DIST, ".htaccess"), htaccess);
if (existsSync(join(DIST, "_astro"))) writeFileSync(join(DIST, "_astro/.htaccess"), astroHtaccess);
writeFileSync(join(DIST, "robots.txt"), robots);
console.log(`✔ dist/.htaccess, dist/_astro/.htaccess, dist/robots.txt üretildi (taban yol: ${taban})`);
