/**
 * Arayüz duman testi (sistemdeki Chrome ile; tarayıcı indirmez).
 *   1) npm run build && npm run preview -- --port 4329
 *   2) npm run test:arayuz            (adres: TEST_URL, varsayılan http://127.0.0.1:4329/)
 * Ekran görüntüleri: tests/ciktilar/
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright-core";

const URL_ = process.env.TEST_URL ?? "http://127.0.0.1:4329/";
const CIKTI = join(process.cwd(), "tests/ciktilar");
mkdirSync(CIKTI, { recursive: true });
const AXE = readFileSync(join(process.cwd(), "node_modules/axe-core/axe.min.js"), "utf8");

let basarisiz = 0;
const kontrol = (ad: string, kosul: boolean, ayrinti = "") => {
  console.log(`${kosul ? "✔" : "✖"} ${ad}${ayrinti ? ` — ${ayrinti}` : ""}`);
  if (!kosul) basarisiz++;
};

async function axeTara(page: Page, etiket: string, haricKurallar: string[] = []) {
  // addScriptTag satır içi <script> ekler → sitenin CSP'si (script-src 'self') engeller.
  // evaluate geliştirici protokolüyle çalışır, CSP'den etkilenmez; sitenin CSP'si de açık kalır.
  await page.evaluate(`${AXE}\n;void 0`);
  const sonuc = await page.evaluate(async (haric) => {
    const rules = Object.fromEntries(haric.map((id) => [id, { enabled: false }]));
    // @ts-expect-error axe sayfaya enjekte edildi
    const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"], rules });
    return r.violations.map((v: { id: string; impact: string; nodes: unknown[]; help: string }) => `${v.impact}: ${v.id} (${v.nodes.length}) ${v.help}`);
  }, haricKurallar);
  kontrol(`axe WCAG 2.2 AA + best-practice (${etiket})`, sonuc.length === 0, sonuc.join(" | ") || "ihlal yok");
}

const tarayici = await chromium.launch({ channel: "chrome", headless: true });

// ── Masaüstü 1280 ───────────────────────────────────────────────────────────
{
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  const hatalar: string[] = [];
  page.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto(URL_, { waitUntil: "networkidle" });

  kontrol("lang=tr", (await page.getAttribute("html", "lang")) === "tr");
  kontrol("tek h1", (await page.locator("h1").count()) === 1);
  kontrol("menüde 5 öğe görünür (Ana sayfa ilk)", (await page.locator(".menu__link:visible").count()) === 5 && (await page.locator(".menu__link").first().innerText()).trim() === "Ana sayfa");
  kontrol("ana sayfada 'Ana sayfa' aktif işaretli", (await page.locator('.menu__link[aria-current="page"]').count()) === 1 && (await page.locator('.menu__link[aria-current="page"]').innerText()).trim() === "Ana sayfa");
  kontrol("sitede Ulaşım ve Arşiv linki yok", (await page.locator('a[href$="/ulasim/"], a[href*="/arsiv/"]').count()) === 0);
  kontrol("menü düğmesi masaüstünde gizli", !(await page.locator("[data-menu-dugme]").isVisible()));
  const asama = await page.getAttribute("html", "data-asama");
  const ctaGorunur = await page.locator(".ust__cta").isVisible();
  kontrol("Başvur düğmesi aşamaya uygun", ctaGorunur === ["basvuruAcik", "sonGunler"].includes(asama ?? ""), `aşama=${asama}, görünür=${ctaGorunur}`);
  const logolar = await page.locator(".logo-seridi img").evaluateAll((els) =>
    els.map((e) => ({ w: e.getAttribute("width"), h: e.getAttribute("height"), alt: e.getAttribute("alt") })),
  );
  kontrol("logolarda width/height/alt var", logolar.every((l) => l.w && l.h && l.alt), `${logolar.length} logo`);
  kontrol("footer'da 'Düzenleyen' logo grubu yok", (await page.getByText("Düzenleyen", { exact: true }).count()) === 0);
  kontrol("TÜBİTAK desteği girilmeden TÜBİTAK logosu yok", (await page.locator('.logo-seridi img[alt="TÜBİTAK"]').count()) === 0);
  kontrol("Destek ibaresi yalnızca belliyse görünür (0 ya da 1)", (await page.locator(".destek").count()) <= 1);
  kontrol("hero h1 içinde", (await page.locator(".hero h1").count()) === 1);
  const rozetler = await page.locator(".rozet:visible").count();
  kontrol("tam olarak 1 durum rozeti görünür", rozetler === 1, `${rozetler}`);
  const ctaSayisi = await page.locator(".hero__eylemler .buton:visible").count();
  kontrol("hero'da 1–2 CTA görünür", ctaSayisi >= 1 && ctaSayisi <= 2, `${ctaSayisi}`);
  const seritOge = await page.locator(".bilgi__liste dt").count();
  kontrol("bilgi şeridi: 6 öğe ya da (bilgi yoksa) hiç", seritOge === 6 || seritOge === 0, `${seritOge}`);
  const sayfaMetni = await page.locator("body").innerText();
  const yt = sayfaMetni.match(/\[[^\]]*\]/g);
  kontrol("ana sayfada [yer tutucu] görünmüyor", !yt, yt?.join(", ") ?? "");
  // Takvim dosyası: sayfada link varsa geçerli bir .ics olmalı
  const icsHref = await page.locator('a[href$="takvim.ics"]').first().getAttribute("href").catch(() => null);
  if (icsHref) {
    const yanit = await page.request.get(new URL(icsHref, URL_).toString());
    const metin = await yanit.text();
    kontrol(
      ".ics dosyası geçerli",
      yanit.ok() && metin.startsWith("BEGIN:VCALENDAR") && metin.includes("BEGIN:VEVENT") && metin.includes("\r\n"),
      `${yanit.status()} ${yanit.headers()["content-type"]}`,
    );
  } else {
    console.log("· .ics kontrolü atlandı (etkinlik tarihi henüz yok)");
  }

  await page.keyboard.press("Tab");
  const ilkOdak = await page.evaluate(() => document.activeElement?.textContent?.trim());
  kontrol("ilk Tab → 'İçeriğe atla'", ilkOdak === "İçeriğe atla", String(ilkOdak));
  await page.screenshot({ path: join(CIKTI, "masaustu-ust.png") });

  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);
  kontrol("kaydırınca header gölgesi", await page.locator("[data-ust][data-kaydirildi]").isVisible());
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.locator("footer").screenshot({ path: join(CIKTI, "masaustu-footer.png") });
  await axeTara(page, "masaüstü");
  kontrol("konsol hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await page.close();
}

// ── Mobil 360 ───────────────────────────────────────────────────────────────
{
  const ctx = await tarayici.newContext({
    viewport: { width: 360, height: 740 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: "networkidle" });

  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  kontrol("360 px'te yatay taşma yok", tasma <= 0, `${tasma}px`);
  const headerH = await page.locator("[data-ust]").evaluate((e) => e.getBoundingClientRect().height);
  kontrol("mobil header ≤ 64 px", headerH <= 64, `${headerH}px`);
  kontrol("menü kapalıyken gizli", !(await page.locator("#ana-menu").isVisible()));
  const dugmeBoyut = await page.locator("[data-menu-dugme]").boundingBox();
  kontrol("menü düğmesi ≥ 44×44", !!dugmeBoyut && dugmeBoyut.width >= 44 && dugmeBoyut.height >= 44);
  await page.screenshot({ path: join(CIKTI, "mobil-ust.png") });

  await page.locator("[data-menu-dugme]").click();
  kontrol("menü açıldı (aria-expanded=true)", (await page.getAttribute("[data-menu-dugme]", "aria-expanded")) === "true");
  kontrol("menü paneli görünür", await page.locator("#ana-menu").isVisible());
  kontrol("arka plan inert", await page.evaluate(() => (document.querySelector("main") as HTMLElement).inert));
  kontrol("odak ilk menü linkinde", await page.evaluate(() => document.activeElement?.classList.contains("menu__link") ?? false));
  // Menü açıkken kapatma düğmesi panelin altında kalmamalı (üst bant varken yaşanan hata)
  const dugmeUstte = await page.locator("[data-menu-dugme]").evaluate((d) => {
    const r = d.getBoundingClientRect();
    const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!ust && d.contains(ust);
  });
  kontrol("menü açıkken kapatma düğmesi tıklanabilir", dugmeUstte);
  await page.screenshot({ path: join(CIKTI, "mobil-menu-acik.png") });
  // Menü açıkken main bilinçli olarak inert → "tek main" ve "h1 var" sayfa kuralları geçici olarak anlamsız
  await axeTara(page, "mobil menü açık", ["landmark-one-main", "page-has-heading-one"]);

  await page.keyboard.press("Escape");
  kontrol("Esc ile kapandı", (await page.getAttribute("[data-menu-dugme]", "aria-expanded")) === "false");
  kontrol("odak menü düğmesine döndü", await page.evaluate(() => document.activeElement?.hasAttribute("data-menu-dugme") ?? false));
  kontrol("inert kaldırıldı", !(await page.evaluate(() => (document.querySelector("main") as HTMLElement).inert)));

  // Link tıklanınca menü kapanmalı (sayfa geçişini engelleyerek test et)
  await page.locator("[data-menu-dugme]").click();
  await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault(), { capture: true }));
  await page.locator(".menu__link").first().click();
  kontrol("link tıklanınca menü kapandı", (await page.getAttribute("[data-menu-dugme]", "aria-expanded")) === "false");

  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.locator("footer").screenshot({ path: join(CIKTI, "mobil-footer.png") });
  await page.evaluate(() => window.scrollTo(0, 0)); // kaydırılmış konumda sabit header'ın örttüğü linkler axe'i yanıltır
  await axeTara(page, "mobil");
  await ctx.close();
}

// ── Telefon: en dar ekran (320 px), kaydırmalı günler, yan yana düğmeler ─────
{
  const ctx = await tarayici.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  for (const s of ["", "2026/program/", "2026/basvuru/", "2026/hakkinda/", "2026/kurullar/", "2026/konusmacilar/", "sss/", "iletisim/"]) {
    await p.goto(new URL(s, URL_).toString(), { waitUntil: "networkidle" });
    const tasma = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    kontrol(`[320 px] /${s} yatay taşma yok`, tasma <= 0, `${tasma}px`);
  }
  // Tablet ve küçük masaüstü (768 / 1024 px)
  for (const w of [768, 1024]) {
    await p.setViewportSize({ width: w, height: 900 });
    for (const s of ["", "2026/program/", "2026/basvuru/", "2026/kurullar/", "2026/konusmacilar/"]) {
      await p.goto(new URL(s, URL_).toString(), { waitUntil: "networkidle" });
      const tasma = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      kontrol(`[${w} px] /${s} yatay taşma yok`, tasma <= 0, `${tasma}px`);
    }
  }
  await p.setViewportSize({ width: 320, height: 640 });
  await p.goto(URL_, { waitUntil: "networkidle" });
  const serit = await p.locator(".akis-gunler--cok").evaluate((e) => ({ kaydir: e.scrollWidth > e.clientWidth, snap: getComputedStyle(e).scrollSnapType }));
  kontrol("[telefon] program günleri yana kaydırılıyor", serit.kaydir && serit.snap.includes("x"), JSON.stringify(serit));
  const [d1, d2] = await p.locator(".hero__eylemler .buton:visible").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  kontrol("[telefon] giriş düğmeleri yan yana", d1 !== undefined && d2 !== undefined && Math.abs(d1 - d2) < 2);
  kontrol("[telefon] uzun metinlerde 'Devamını oku' linkleri", (await p.locator(".devami:visible").count()) === 3);
  const govde = await p.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  kontrol("[telefon] gövde yazısı en az 16 px", govde >= 16, `${govde}px`);
  await axeTara(p, "telefon 320 px ana sayfa");
  await ctx.close();
}

// ── Program ve kurullar (aktif yılın gerçek verisiyle) ───────────────────────
// Veri yoksa boş durum; veri varsa sayıya bağlı olmayan genel davranış testleri.
const AKTIF = "2026";
{
  const P = new URL(`${AKTIF}/program/`, URL_).toString();
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  const hatalar: string[] = [];
  page.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
  await page.goto(P, { waitUntil: "networkidle" });
  kontrol("[program] h1 = Program", (await page.locator("h1").innerText()).trim() === "Program");
  const toplam = await page.locator("[data-oturum]").count();
  if (!toplam) {
    kontrol("[program] boş durum metni", await page.getByText("Program henüz yayımlanmadı").isVisible());
  } else {
    kontrol("[program] tek toplu liste: tür filtresi ve tür etiketleri yok", (await page.locator("[data-filtre]").count()) === 0 && (await page.locator(".oturum .tur").count()) === 0);
    kontrol("[program] 19 oturum sayfada (3 güne bölünmüş)", (await page.locator("[data-oturum]").count()) === 19);
    // Gün sekmeleri (WAI-ARIA tabs)
    kontrol("[sekmeler] tablist + 3 tab, ilk gün seçili", (await page.locator('[role="tablist"] [role="tab"]').count()) === 3 && (await page.locator('[role="tab"][aria-selected="true"]').getAttribute("data-gun-sekme")) === "2026-12-22");
    kontrol("[sekmeler] yalnızca seçili günün paneli görünür", (await page.locator('[role="tabpanel"]:visible').count()) === 1 && (await page.locator("#g1-kayit").isVisible()) && !(await page.locator("#g2-kayit").isVisible()));
    await page.locator('[role="tab"]').nth(1).click();
    kontrol("[sekmeler] tıklayınca 2. gün açılır", (await page.locator("#g2-co-design").isVisible()) && !(await page.locator("#g1-kayit").isVisible()));
    await page.locator('[role="tab"][aria-selected="true"]').press("ArrowRight");
    kontrol("[sekmeler] → tuşuyla 3. gün, odak sekmede", (await page.locator("#g3-arazi").isVisible()) && (await page.evaluate(() => document.activeElement?.getAttribute("role"))) === "tab");
    await page.keyboard.press("Home");
    kontrol("[sekmeler] Home tuşuyla 1. gün", await page.locator("#g1-kayit").isVisible());
    kontrol("[sekmeler] panel sekmeyle etiketli", (await page.locator("#panel-2026-12-22").getAttribute("aria-labelledby")) === "sekme-2026-12-22");
    await page.goto(P + "#g3-arazi", { waitUntil: "networkidle" });
    kontrol("[sekmeler] #oturum-id adresi o günü açar", (await page.locator("#g3-arazi").isVisible()) && (await page.locator('[role="tab"][aria-selected="true"]').getAttribute("data-gun-sekme")) === "2026-12-24");
    await page.goto(P, { waitUntil: "networkidle" });
    kontrol("[zaman çizelgesi] oturumlarda nokta ve tür ikonu", (await page.locator("#g1-acilis .oturum__nokta").count()) === 1 && (await page.locator("#g1-acilis .oturum__ikon").count()) === 1);
    const ics = await page.request.get(new URL("../program.ics", P).toString());
    const icsMetin = await ics.text();
    const vevent = (icsMetin.match(/BEGIN:VEVENT/g) ?? []).length;
    kontrol("[program] program.ics: yalnızca saati belli 12 oturum (aralar ve saati belirsizler hariç)", ics.ok() && vevent === 12, `${vevent}`);
    kontrol("[program] 3 gün, gün başlıkları", (await page.locator("[data-gun]").count()) === 3 && (await page.locator(".gun__alt").first().innerText()).includes("Problem Belirleme"));
    kontrol("[program] saati belirsiz oturumda 'Saat belirlenecek'", (await page.locator("#g3-sempozyum .oturum__saat").innerText()).trim() === "Saat belirlenecek");
    kontrol("[program] arazi çalışmasında 'Öğleden sonra'", (await page.locator("#g3-arazi .oturum__saat").innerText()).trim() === "Öğleden sonra");
    kontrol("[program] saati belirsiz oturumda takvim linki yok", (await page.locator("#g3-arazi .oturum__takvim").count()) === 0);
    const tumGun = await (await page.request.get(new URL("../takvim.ics", P).toString())).text();
    kontrol("[takvim] etkinlik tüm gün: 22–24 Aralık (bitiş hariç 25)", tumGun.includes("DTSTART;VALUE=DATE:20261222") && tumGun.includes("DTEND;VALUE=DATE:20261225"));
    await page.emulateMedia({ media: "print" });
    kontrol("[program] baskıda header/footer gizli", !(await page.locator("header.ust").isVisible()) && !(await page.locator("footer.alt").isVisible()));
    await page.emulateMedia({ media: "screen" });
  }
  const pMetin = await page.locator("main").innerText();
  kontrol("[program] [yer tutucu] görünmüyor", !/\[[^\]]*\]/.test(pMetin));
  kontrol("[program] destek kesinleşmeden TÜBİTAK logosu yok", (await page.locator('.logo-seridi img[alt="TÜBİTAK"]').count()) === 0);
  await axeTara(page, "program masaüstü");
  kontrol("[program] konsol hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await page.close();

  const ctx = await tarayici.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mob = await ctx.newPage();
  await mob.goto(P, { waitUntil: "networkidle" });
  const tasma = await mob.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  kontrol("[program] 360 px'te yatay taşma yok", tasma <= 0, `${tasma}px`);
  await axeTara(mob, "program mobil");
  await ctx.close();

  // Etkinlik günü simülasyonu: 22 Aralık 2026 10:45 → açılış şu an, ilk davetli konuşma sıradaki
  const ctx2 = await tarayici.newContext({ viewport: { width: 1280, height: 900 } });
  const gun = await ctx2.newPage();
  await gun.clock.install({ time: new Date("2026-12-22T10:45:00+03:00") });
  await gun.goto(P, { waitUntil: "networkidle" });
  kontrol("[program] etkinlik günü: açılış 'şu an', ilk davetli konuşma 'sıradaki'",
    (await gun.getAttribute("#g1-acilis", "data-durum")) === "simdi" && (await gun.getAttribute("#g1-davetli-1", "data-durum")) === "siradaki");
  kontrol("[program] etkinlik günü: biten kayıt oturumu 'geçti'", (await gun.getAttribute("#g1-kayit", "data-durum")) === "gecti");
  kontrol("[aşama] 22 Aralık'ta 'Çalıştay bugün'", (await gun.getAttribute("html", "data-asama")) === "etkinlikGunu");
  await gun.goto(new URL("../", P).toString(), { waitUntil: "networkidle" });
  await gun.clock.setFixedTime(new Date("2026-12-24T22:00:00+03:00"));
  await gun.reload({ waitUntil: "networkidle" });
  kontrol("[aşama] 24 Aralık akşamı hâlâ etkinlik günü (yalnızca gün olan bitiş, gün sonu sayılır)", (await gun.getAttribute("html", "data-asama")) === "etkinlikGunu");
  await ctx2.close();
}

{
  const K = new URL(`${AKTIF}/kurullar/`, URL_).toString();
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  const hatalar: string[] = [];
  page.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
  await page.goto(K, { waitUntil: "networkidle" });
  const say = (s: string) => page.locator(s).count();
  kontrol("[kurullar] tek h1, Yönetim Üst ve Düzenleme kurulları", (await say("h1")) === 1 && (await say("[data-kurul]")) === 2 && (await page.getByText("Bilim Kurulu").count()) === 0);
  const kart = await say("[data-kisi]");
  if (!kart) {
    kontrol("[kurullar] her kurulda 'yakında açıklanacak'", (await page.getByText("Kurul üyeleri yakında açıklanacak.").count()) === (await say("[data-kurul]")));
  } else {
    await page.locator("#kurul-ara").fill("xyzbulunmaz");
    await page.locator("[data-sonuc-yok]").waitFor({ state: "visible", timeout: 3000 }).catch(() => {});
    kontrol("[kurullar] eşleşme yoksa uyarı görünür", await page.locator("[data-sonuc-yok]").isVisible());
    await page.locator("[data-temizle]").click();
    kontrol("[kurullar] Temizle → tüm kartlar", (await say("[data-kisi]:not([hidden])")) === kart);
  }
  const metin = await page.locator("main").innerText();
  kontrol("[kurullar] [yer tutucu] görünmüyor", !/\[[^\]]*\]/.test(metin));
  const idler = await page.locator("[id]").evaluateAll((els) => els.map((e) => e.id));
  kontrol("[kurullar] yinelenen id yok", new Set(idler).size === idler.length);
  await axeTara(page, "kurullar masaüstü");
  kontrol("[kurullar] konsol hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await page.close();

  const ctx = await tarayici.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mob = await ctx.newPage();
  await mob.goto(K, { waitUntil: "networkidle" });
  const tasma = await mob.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  kontrol("[kurullar] 360 px'te yatay taşma yok", tasma <= 0, `${tasma}px`);
  await mob.screenshot({ path: join(CIKTI, "kurullar-mobil.png") });
  await axeTara(mob, "kurullar mobil");
  await ctx.close();
}

// ── Konuşmacılar ────────────────────────────────────────────────────────────
// Program verisinde konuşmacı varsa (TEST_KONUSMACI_YIL) pencere davranışı, yoksa boş durum test edilir.
{
  const yil = process.env.TEST_KONUSMACI_YIL ?? "2026";
  const S = new URL(`${yil}/konusmacilar/`, URL_).toString();
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  const hatalar: string[] = [];
  page.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
  await page.goto(S, { waitUntil: "networkidle" });
  kontrol(`[konuşmacılar ${yil}] tek h1`, (await page.locator("h1").count()) === 1);
  const kartSayisi = await page.locator("[data-modal-ac]").count();
  if (!kartSayisi) {
    kontrol(`[konuşmacılar ${yil}] boş durum metni`, await page.getByText("Konuşmacılar yakında açıklanacak").isVisible());
    kontrol(`[konuşmacılar ${yil}] programdaki konuşma oturumları listeleniyor (2)`, (await page.locator(".bekleyen__kart").count()) === 2 && ((await page.locator(".bekleyen__kart").first().getAttribute("href")) ?? "").endsWith("/program/#g1-davetli-1"));
  } else {
    const ilk = page.locator("[data-modal-ac]").first();
    const id = await ilk.getAttribute("data-modal-ac");
    await ilk.click();
    kontrol(`[konuşmacılar] kart → pencere açıldı`, await page.locator("dialog.konusmaci-dialog[open]").isVisible());
    kontrol(`[konuşmacılar] adres #${id} oldu`, page.url().endsWith(`#${id}`));
    kontrol(`[konuşmacılar] odak pencerede`, await page.evaluate(() => !!document.activeElement?.closest("dialog[open]")));
    await page.waitForTimeout(500); // açılış animasyonu (320 ms) bitsin; yarı saydam an kontrastı yanıltır
    await axeTara(page, "konuşmacı penceresi açık");
    await page.keyboard.press("Escape");
    kontrol(`[konuşmacılar] Esc ile kapandı, odak karta döndü`,
      !(await page.locator("dialog[open]").count()) && (await page.evaluate(() => document.activeElement?.getAttribute("data-modal-ac"))) === id);
    kontrol(`[konuşmacılar] kapanınca #adres temizlendi`, !page.url().includes("#"));
    // Doğrudan bağlantı (program sayfasından gelen #kisi-id)
    await page.goto(`${S}#${id}`, { waitUntil: "networkidle" });
    kontrol(`[konuşmacılar] #kisi-id ile doğrudan açılır`, await page.locator("dialog[open]").isVisible());
    // JS kapalıyken biyografiler sayfada görünür
    const ctxJs = await tarayici.newContext({ javaScriptEnabled: false });
    const jsYok = await ctxJs.newPage();
    await jsYok.goto(S);
    kontrol(`[konuşmacılar] JS kapalıyken ayrıntılar sayfada`, await jsYok.locator(`article#${id}`).isVisible());
    await ctxJs.close();
    // Mobil: tam ekran pencere, taşma yok
    const ctx = await tarayici.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const mob = await ctx.newPage();
    await mob.goto(`${S}#${id}`, { waitUntil: "networkidle" });
    const pg = await mob.locator("dialog[open]").boundingBox();
    kontrol(`[konuşmacılar] mobilde pencere tam ekran`, !!pg && pg.width >= 359);
    await mob.screenshot({ path: join(CIKTI, "konusmaci-pencere-mobil.png") });
    await ctx.close();
  }
  await axeTara(page, `konuşmacılar ${yil}`);
  kontrol(`[konuşmacılar ${yil}] konsol hatası yok`, hatalar.length === 0, hatalar.join(" | "));
  await page.close();
}

// ── Başvuru ve sabit CTA ────────────────────────────────────────────────
// Başvuru açık mı, sayfanın kendi aşamasından okunur (form linki yayımlandıysa ve kapanış geçmediyse açık).
{
  let acik = false;
  const B = new URL("2026/basvuru/", URL_).toString();
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  const hatalar: string[] = [];
  page.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
  await page.goto(B, { waitUntil: "networkidle" });
  kontrol("[başvuru] tek h1", (await page.locator("h1").count()) === 1);
  kontrol("[başvuru] 1 durum rozeti", (await page.locator(".rozet:visible").count()) === 1);
  acik = ["basvuruAcik", "sonGunler"].includes((await page.getAttribute("html", "data-asama")) ?? "");
  const rolSayisi = await page.locator(".rol-karti").count();
  kontrol("[başvuru] öğrenci çalıştayı: 1 rol kartı (Öğrenci)", rolSayisi === 1 && (await page.locator(".rol-karti").innerText()).includes("Öğrenci"));
  const metin = await page.locator("main").innerText();
  kontrol("[başvuru] [yer tutucu] görünmüyor", !/\[[^\]]*\]/.test(metin), metin.match(/\[[^\]]*\]/g)?.join(", ") ?? "");
  kontrol("[başvuru] ücret, kontenjan, son başvuru, KVKK ve 'Başvurudan sonra' yok; e-posta iletişimde", !/KVKK|Başvurudan sonra/.test(metin) && (await page.locator('.basvuru__yan a[href^="mailto:"]').count()) === 1 && !/Katılım ücreti|Kontenjan|Son başvuru/.test(metin));
  const ctalar = await page.locator(".rol-karti__cta:visible").count();
  if (acik) {
    kontrol("[başvuru] açıkken rol düğmeleri görünür", ctalar === rolSayisi, `${ctalar}`);
    const hedef = await page.locator(".rol-karti__cta").first().getAttribute("target");
    kontrol("[başvuru] form yeni sekmede açılır", hedef === "_blank");
    const href = (await page.locator(".rol-karti__cta").first().getAttribute("href")) ?? "";
    kontrol("[başvuru] düğme katılım formuna gidiyor", href.startsWith("https://docs.google.com/forms/d/e/1FAIpQLSdA9MYbvbi9eJS0SSsy2ZWYB5ZXhIxJh42cdqO2Ln7_2_jMtw/"), href);
  } else {
    kontrol("[başvuru] yakında: form düğmesi yok, bilgi mesajı var", ctalar === 0 && (await page.locator(".mesaj:visible").count()) === 1);
  }
  await axeTara(page, "başvuru masaüstü");
  kontrol("[başvuru] konsol hatası yok", hatalar.length === 0, hatalar.join(" | "));
  await page.close();

  const ctx = await tarayici.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mob = await ctx.newPage();
  await mob.goto(URL_, { waitUntil: "networkidle" });
  const cubuk = await mob.locator("[data-sabit-cta]").isVisible();
  kontrol(`[sabit CTA] ana sayfada ${acik ? "görünür" : "gizli"}`, cubuk === acik);
  if (acik) {
    await mob.screenshot({ path: join(CIKTI, "sabit-cta-mobil.png") });
    await mob.locator("footer").scrollIntoViewIfNeeded();
    const altBosluk = await mob.evaluate(() => parseFloat(getComputedStyle(document.body).paddingBottom));
    kontrol("[sabit CTA] sayfa sonu çubuğun altında kalmıyor (body padding)", altBosluk >= 72, `${altBosluk}px`);
    await mob.locator("[data-menu-dugme]").click();
    kontrol("[sabit CTA] mobil menü açıkken gizli", !(await mob.locator("[data-sabit-cta]").isVisible()));
  }
  await mob.goto(B, { waitUntil: "networkidle" });
  kontrol("[sabit CTA] başvuru sayfasında üretilmez", (await mob.locator("[data-sabit-cta]").count()) === 0);
  const tasma = await mob.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  kontrol("[başvuru] 360 px'te taşma yok", tasma <= 0, `${tasma}px`);
  await mob.screenshot({ path: join(CIKTI, "basvuru-mobil.png"), fullPage: true, clip: { x: 0, y: 0, width: 360, height: 1600 } });
  await axeTara(mob, "başvuru mobil");
  await ctx.close();

}

// ── İletişim ────────────────────────────────────────────────────────────────
{
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(new URL("iletisim/", URL_).toString(), { waitUntil: "networkidle" });
  const iMetin = await page.locator("main").innerText();
  kontrol("[iletişim] tek h1, yer tutucu yok", (await page.locator("h1").count()) === 1 && !/\[[^\]]*\]/.test(iMetin));
  await axeTara(page, "iletişim");
  await page.close();
  const ctx = await tarayici.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mob = await ctx.newPage();
  await mob.goto(new URL("iletisim/", URL_).toString(), { waitUntil: "networkidle" });
  const tasma = await mob.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  kontrol("[iletisim/] 360 px'te taşma yok", tasma <= 0, `${tasma}px`);
  await ctx.close();
}

// ── SSS, duyurular, RSS ─────────────────────────────────────────────────────
// TEST_DUYURU=1 → 2026'ya geçici 2 duyuru eklenmiş kabul edilir.
{
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(new URL("sss/", URL_).toString(), { waitUntil: "networkidle" });
  const sorular = await page.locator("[data-sss]").count();
  kontrol("[SSS] 4 soru", sorular === 4, `${sorular}`);
  const sMetin = await page.locator("main").innerText();
  kontrol("[SSS] [yer tutucu] görünmüyor", !/\[[^\]]*\]/.test(sMetin));
  await page.locator("#sss-kimler-katilabilir summary").press("Enter");
  kontrol("[SSS] klavyeyle (Enter) açılır", await page.locator("#sss-kimler-katilabilir").evaluate((d) => (d as HTMLDetailsElement).open));
  kontrol("[SSS] cevaptaki iç link çalışır biçimde", (await page.locator('#sss-kimler-katilabilir a[href$="/2026/basvuru/"]').count()) === 1);
  await page.goto(new URL("sss/#sss-kimler-katilabilir", URL_).toString(), { waitUntil: "networkidle" });
  kontrol("[SSS] #sss-id ile soru açılır", await page.locator("#sss-kimler-katilabilir").evaluate((d) => (d as HTMLDetailsElement).open));
  await axeTara(page, "SSS");

  await page.goto(new URL("duyurular/", URL_).toString(), { waitUntil: "networkidle" });
  kontrol("[duyurular] tek h1", (await page.locator("h1").count()) === 1);
  const kart = await page.locator(".duyuru").count();
  const rss = await page.request.get(new URL("duyurular/rss.xml", URL_).toString());
  const rssMetin = await rss.text();
  const oge = (rssMetin.match(/<item>/g) ?? []).length;
  kontrol("[RSS] geçerli akış", rss.ok() && rssMetin.includes('<rss version="2.0"') && (rss.headers()["content-type"] ?? "").includes("xml"));
  kontrol("[RSS] head'de akış linki yalnızca duyuru varken", (await page.locator('link[type="application/rss+xml"]').count()) === (oge > 0 ? 1 : 0));
  kontrol("[duyurular] boşken footer'da Duyurular linki yok", oge > 0 || (await page.locator('footer a[href$="/duyurular/"]').count()) === 0);
  if (process.env.TEST_DUYURU === "1") {
    kontrol("[duyurular] 2 duyuru; sabitlenen önce", kart === 2 && (await page.locator(".duyuru").first().locator(".tur--sabit").count()) === 1);
    kontrol("[RSS] 2 öğe", oge === 2, `${oge}`);
    await page.goto(URL_, { waitUntil: "networkidle" });
    kontrol("[duyurular] üst bant: ustBant'lı duyuru görünür", await page.locator("[data-ust-bant]").isVisible());
  } else {
    kontrol("[duyurular] boş durum", kart === 0 && (await page.getByText("Henüz duyuru yayımlanmadı").isVisible()));
    kontrol("[RSS] öğe yok", oge === 0);
  }
  await page.goto(new URL("duyurular/", URL_).toString(), { waitUntil: "networkidle" });
  await axeTara(page, "duyurular");
  await page.close();
}

// ── Kaldırılan sayfalar ─────────────────────────────────────────────────────
{
  const page = await tarayici.newPage();
  for (const s of ["ulasim/", "arsiv/", `arsiv/${AKTIF}/`]) {
    const r = await page.request.get(new URL(s, URL_).toString());
    kontrol(`[kaldırıldı] /${s} yok (404)`, r.status() === 404, `${r.status()}`);
  }
  await page.close();
}

// ── Ana sayfa bölümleri ve Hakkında ─────────────────────────────────────────
{
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(URL_, { waitUntil: "networkidle" });
  kontrol("[ana sayfa] tek yılda 'Çalıştay serisi' bölümü yok", (await page.locator("#seri").count()) === 0);
  for (const id of ["tanitim", "program-ozet", "kurullar-ozet", "basvuru-ozet"])
    kontrol(`[ana sayfa] '${id}' bölümü var`, (await page.locator(`#${id}`).count()) === 1);
  const h2ler = await page.locator("main h2:visible").count();
  kontrol("[ana sayfa] tek h1, bölüm başlıkları h2", (await page.locator("h1").count()) === 1 && h2ler >= 5, `h2: ${h2ler}`);
  const sira = await page.locator("main h1, main h2, main h3, main h4").evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => Number(e.tagName[1])));
  const atlama = sira.some((d, i) => i > 0 && d - sira[i - 1] > 1);
  kontrol("[ana sayfa] başlık düzeyi atlanmıyor", !atlama, sira.join(","));
  kontrol("[ana sayfa] 5 tematik alan", (await page.locator("section[aria-labelledby=tanitim] .temalar li").count()) === 5);
  kontrol("[ana sayfa] banner: KAEÜ ve UNİKOP logoları + alt başlık", (await page.locator(".hero__logolar img").count()) === 2 && (await page.locator(".hero__alt-baslik").innerText()).includes("Su Güvenliği"));
  kontrol("[ana sayfa] tarih kartı 22–24 Aralık", (await page.locator(".tarih-karti__gun").innerText()).trim() === "22–24");
  kontrol("[ana sayfa] 3 günlük program özeti", (await page.locator(".akis-gun").count()) === 3);
  kontrol("[ana sayfa] SSS özetinde 4 soru", (await page.locator("#sss-ozet ~ * details, section[aria-labelledby=sss-ozet] details").count()) === 4);
  kontrol("[ana sayfa] footer'da 'Son güncelleme' ve '(.ics)' yok", !/Son güncelleme|\(\.ics\)|yeni sekmede açılır\./.test(await page.locator("body").innerText()));
  await axeTara(page, "ana sayfa (tam)");
  await page.goto(new URL("2026/hakkinda/", URL_).toString(), { waitUntil: "networkidle" });
  const hMetin = await page.locator("main").innerText();
  kontrol("[hakkında] tek h1, konu/amaç/kapsam bölümleri, yer tutucu yok",
    (await page.locator("h1").count()) === 1 && (await page.locator("#konu, #amac, #kapsam").count()) === 3 && !/\[[^\]]*\]/.test(hMetin));
  kontrol("[hakkında 2026] destek kesinleşmeden 'Destek' kutusu yok", (await page.locator("#destek").count()) === 0);
  await axeTara(page, "hakkında 2026");
  await page.close();
  const ctx = await tarayici.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mob = await ctx.newPage();
  for (const s of ["", "2026/hakkinda/"]) {
    await mob.goto(new URL(s, URL_).toString(), { waitUntil: "networkidle" });
    const tasma = await mob.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    kontrol(`[/${s}] 360 px'te taşma yok`, tasma <= 0, `${tasma}px`);
  }
  await mob.goto(URL_, { waitUntil: "networkidle" });
  await mob.screenshot({ path: join(CIKTI, "ana-sayfa-mobil.png"), fullPage: true });
  await ctx.close();
}

// ── İngilizce yapı ──────────────────────────────────────────────────────────
// TEST_EN=1 → site.json diller ["tr","en"] yapılmış kabul edilir.
{
  const page = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(URL_, { waitUntil: "networkidle" });
  const hreflang = await page.locator('link[rel="alternate"][hreflang]').count();
  const secici = await page.locator(".dil-secici").count();
  if (process.env.TEST_EN === "1") {
    kontrol("[EN] TR ana sayfada hreflang tr/en/x-default", hreflang === 3, `${hreflang}`);
    kontrol("[EN] dil seçici → /en/", secici === 1 && ((await page.locator(".dil-secici").getAttribute("href")) ?? "").endsWith("/en/"));
    await page.goto(new URL("2026/program/", URL_).toString(), { waitUntil: "networkidle" });
    kontrol("[EN] İngilizcesi olmayan sayfada hreflang/dil seçici yok",
      (await page.locator('link[rel="alternate"][hreflang]').count()) === 0 && (await page.locator(".dil-secici").count()) === 0);
    await page.goto(new URL("en/", URL_).toString(), { waitUntil: "networkidle" });
    kontrol("[EN] /en/: lang=en, tek h1", (await page.getAttribute("html", "lang")) === "en" && (await page.locator("h1").count()) === 1);
    kontrol("[EN] menü İngilizce", (await page.locator(".menu__link").first().innerText()).trim() === "Programme");
    kontrol("[EN] dil seçici → Türkçe", ((await page.locator(".dil-secici").innerText()).trim()) === "Türkçe");
    kontrol("[EN] çevirisi olmayan içerik için 'Turkish only' notu", await page.getByText("currently available in Turkish only").isVisible());
    const enMetin = await page.locator("main").innerText();
    kontrol("[EN] [yer tutucu] görünmüyor", !/\[[^\]]*\]/.test(enMetin));
    await axeTara(page, "EN özet sayfası");
  } else {
    kontrol("[EN kapalı] hreflang ve dil seçici yok", hreflang === 0 && secici === 0);
    await page.goto(new URL("en/", URL_).toString(), { waitUntil: "networkidle" });
    kontrol("[EN kapalı] /en/ ana sayfaya yönlenir", new URL(page.url()).pathname === new URL(URL_).pathname);
  }
  await page.close();
}

await tarayici.close();
console.log(basarisiz ? `\n✖ ${basarisiz} kontrol başarısız\n` : "\n✔ Tüm kontroller geçti\n");
process.exit(basarisiz ? 1 : 0);
