/**
 * Header davranışı:
 * - Mobil menü: aç/kapat, Esc, link tıklaması, masaüstüne geçişte otomatik kapanma
 * - Menü açıkken sayfanın geri kalanı `inert` (klavye ve ekran okuyucu menüde kalır)
 * - Kaydırınca header gölgesi
 */
const ust = document.querySelector<HTMLElement>("[data-ust]");
const dugme = document.querySelector<HTMLButtonElement>("[data-menu-dugme]");
const menu = document.getElementById("ana-menu");
const etiket = document.querySelector<HTMLElement>("[data-menu-etiket]");
const masaustu = window.matchMedia("(min-width: 1024px)");

const arkaPlan = () => document.querySelectorAll<HTMLElement>("main, footer, [data-ust-bant]");
const acikMi = () => dugme?.getAttribute("aria-expanded") === "true";

function ac() {
  if (!dugme || !menu) return;
  // Panel header'ın GERÇEK alt kenarından başlasın (üst bant varken header aşağıda olur;
  // aksi halde panel kapatma düğmesini örter). CSSOM ile atanır → CSP style-src ile uyumlu.
  const alt = ust?.getBoundingClientRect().bottom ?? 0;
  document.documentElement.style.setProperty("--menu-ust", `${Math.max(0, Math.round(alt))}px`);
  dugme.setAttribute("aria-expanded", "true");
  if (etiket) etiket.textContent = dugme.dataset.kapatMetin ?? "Menüyü kapat";
  document.documentElement.classList.add("menu-acik");
  arkaPlan().forEach((el) => (el.inert = true));
  menu.querySelector<HTMLElement>("a")?.focus();
}

function kapat(odagiGeriVer = true) {
  if (!dugme || !acikMi()) return;
  dugme.setAttribute("aria-expanded", "false");
  if (etiket) etiket.textContent = dugme.dataset.acMetin ?? "Menüyü aç";
  document.documentElement.classList.remove("menu-acik");
  arkaPlan().forEach((el) => (el.inert = false));
  if (odagiGeriVer) dugme.focus();
}

dugme?.addEventListener("click", () => (acikMi() ? kapat() : ac()));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && acikMi()) kapat();
});
menu?.addEventListener("click", (e) => {
  if ((e.target as HTMLElement).closest("a")) kapat(false);
});
masaustu.addEventListener("change", (e) => {
  if (e.matches) kapat(false);
});

// Kaydırınca gölge (rAF ile seyreltilmiş)
let bekliyor = false;
const golgeGuncelle = () => {
  ust?.toggleAttribute("data-kaydirildi", window.scrollY > 4);
  bekliyor = false;
};
window.addEventListener(
  "scroll",
  () => {
    if (!bekliyor) {
      bekliyor = true;
      requestAnimationFrame(golgeGuncelle);
    }
  },
  { passive: true },
);
golgeGuncelle();

export {}; // modül kapsamı: değişkenler diğer betiklerle çakışmasın
