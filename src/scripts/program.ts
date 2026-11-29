/**
 * Program sayfası etkileşimleri (JS kapalıysa program yine eksiksiz görünür):
 * 1) Gün sekmeleri  2) Yazdır düğmesi  3) Etkinlik günü "şu an / sıradaki" vurgusu
 */
const oturumlar = [...document.querySelectorAll<HTMLElement>("[data-oturum]")];

// ── 1) Gün sekmeleri (WAI-ARIA tabs; JS yoksa bütün günler görünür) ──────────
const sekmeAlani = document.querySelector<HTMLElement>("[data-gun-sekmeler]");
const sekmeler = [...document.querySelectorAll<HTMLButtonElement>("[data-gun-sekme]")];
const paneller = [...document.querySelectorAll<HTMLElement>("[data-gun]")];
const bugunTR = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());

function sekmeSec(gun: string, odakla = false) {
  for (const s of sekmeler) {
    const secili = s.dataset.gunSekme === gun;
    s.setAttribute("aria-selected", String(secili));
    s.tabIndex = secili ? 0 : -1;
    if (secili) {
      if (odakla) s.focus();
      s.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
  for (const p of paneller) p.hidden = p.dataset.gun !== gun;
}

if (sekmeAlani && sekmeler.length > 1) {
  sekmeAlani.hidden = false;
  for (const p of paneller) {
    p.setAttribute("role", "tabpanel");
    p.setAttribute("aria-labelledby", `sekme-${p.dataset.gun}`);
    p.tabIndex = 0;
  }
  // Açılışta: adres #oturum-id ya da #panel-gün ise o gün; etkinlik günüyse bugün; değilse ilk gün
  const hedefEl = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  const hedefGun = hedefEl?.closest<HTMLElement>("[data-gun]")?.dataset.gun;
  const bugunVar = paneller.some((p) => p.dataset.gun === bugunTR);
  sekmeSec(hedefGun ?? (bugunVar ? bugunTR : sekmeler[0].dataset.gunSekme!));
  if (hedefEl) hedefEl.scrollIntoView();

  // Sayfa açıkken adres değişirse (#oturum-id) ilgili günü aç
  window.addEventListener("hashchange", () => {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const gun = el?.closest<HTMLElement>("[data-gun]")?.dataset.gun;
    if (gun) {
      sekmeSec(gun);
      el!.scrollIntoView();
    }
  });

  sekmeler.forEach((s, i) => {
    s.addEventListener("click", () => {
      sekmeSec(s.dataset.gunSekme!);
      // Sekme çubuğu yapışıkken günün başına dön (gün başlığı çubuğun altında görünsün)
      const panel = document.getElementById(`panel-${s.dataset.gunSekme}`);
      const ust = sekmeAlani.getBoundingClientRect().bottom;
      if (panel && panel.getBoundingClientRect().top < ust) panel.scrollIntoView({ block: "start" });
    });
    s.addEventListener("keydown", (e) => {
      const son = sekmeler.length - 1;
      const yeni = e.key === "ArrowRight" ? (i === son ? 0 : i + 1) : e.key === "ArrowLeft" ? (i === 0 ? son : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? son : null;
      if (yeni === null) return;
      e.preventDefault();
      sekmeSec(sekmeler[yeni].dataset.gunSekme!, true);
    });
  });
}

// ── 2) Yazdır ───────────────────────────────────────────────────────────────
const yazdir = document.querySelector<HTMLButtonElement>("[data-yazdir]");
if (yazdir) {
  yazdir.hidden = false;
  yazdir.addEventListener("click", () => window.print());
}

// ── 3) Şu an / sıradaki (yalnızca programın günü bugünse) ────────────────────
const gunTR = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(d);
const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let ilkKaydirma = true;

function guncelle() {
  const simdi = new Date();
  const bugun = gunTR(simdi);
  // Yalnızca saati belli oturumlar (saat "belirlenecek" olanlarda data-baslangic yok)
  const bugunkuler = oturumlar.filter((el) => el.dataset.baslangic && el.dataset.bitis && gunTR(new Date(el.dataset.baslangic)) === bugun);
  if (!bugunkuler.length) return;
  const n = simdi.getTime();
  let suAn: HTMLElement | null = null;
  let siradaki: HTMLElement | null = null;
  for (const el of bugunkuler) {
    const b = Date.parse(el.dataset.baslangic!);
    const s = Date.parse(el.dataset.bitis!);
    el.removeAttribute("data-durum");
    if (n >= s) el.dataset.durum = "gecti";
    else if (n >= b) suAn = el;
    else if (!siradaki && el.dataset.tur !== "ara") siradaki = el;
  }
  for (const el of bugunkuler) {
    const rozet = el.querySelector<HTMLElement>("[data-durum-rozet]");
    if (rozet) rozet.hidden = true;
  }
  const isaretle = (el: HTMLElement | null, d: "simdi" | "siradaki", metin: string) => {
    if (!el) return;
    el.dataset.durum = d;
    const rozet = el.querySelector<HTMLElement>("[data-durum-rozet]");
    if (rozet) {
      rozet.textContent = metin;
      rozet.hidden = false;
    }
  };
  isaretle(suAn, "simdi", "Şu an");
  if (siradaki) {
    const dk = Math.max(1, Math.round((Date.parse((siradaki as HTMLElement).dataset.baslangic!) - n) / 60000));
    isaretle(siradaki, "siradaki", dk <= 90 ? `Sıradaki · ${dk} dk sonra` : "Sıradaki");
  }
  // Sayfa ilk açıldığında şu anki (yoksa sıradaki) oturuma kaydır — adres çubuğunda #bağlantı yoksa
  const hedef = suAn ?? siradaki;
  if (ilkKaydirma && hedef && !location.hash) {
    hedef.scrollIntoView({ block: "center", behavior: azHareket ? "auto" : "smooth" });
  }
  ilkKaydirma = false;
}

guncelle();
setInterval(guncelle, 60_000);

export {}; // modül kapsamı: değişkenler diğer betiklerle çakışmasın
