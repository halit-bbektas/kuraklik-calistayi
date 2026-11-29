/**
 * Kurullar: isim/kurum araması (Türkçe karakter duyarsız: "yilmaz" ↔ "YILMAZ") ve kurum/bölüm filtresi.
 * JS kapalıysa araç gizli kalır, tüm liste görünür.
 */
import { aramaMetni } from "../veri/yardimci";

const arac = document.querySelector<HTMLElement>("[data-kurul-arac]");
if (arac) {
  // Araç baştan görünür (JS ile sonradan açılması sayfayı kaydırıyordu, CLS); JS yalnızca işlev ekler
  // Kurum/bölüm filtreleri: mobilde "Filtrele" ile açılır, masaüstünde her zaman açık
  const ek = arac.querySelector<HTMLDetailsElement>("[data-arac-ek]");
  const genis = window.matchMedia("(min-width: 768px)");
  const ekGuncelle = () => {
    if (ek && genis.matches) ek.open = true;
  };
  ekGuncelle();
  genis.addEventListener("change", ekGuncelle);
  const kutu = arac.querySelector<HTMLInputElement>("[data-ara-kutusu]");
  const kurumSec = arac.querySelector<HTMLSelectElement>("[data-kurum-sec]");
  const bolumSec = arac.querySelector<HTMLSelectElement>("[data-bolum-sec]");
  const temizle = arac.querySelector<HTMLButtonElement>("[data-temizle]");
  const durum = document.querySelector<HTMLElement>("[data-sonuc-durum]");
  const sonucYok = document.querySelector<HTMLElement>("[data-sonuc-yok]");
  const kartlar = [...document.querySelectorAll<HTMLElement>("[data-kisi]")];
  const kurullar = [...document.querySelectorAll<HTMLElement>("[data-kurul]")];

  const uygula = () => {
    const q = aramaMetni(kutu?.value.trim() ?? "");
    const kurum = kurumSec?.value ?? "";
    const bolum = bolumSec?.value ?? "";
    const filtreVar = Boolean(q || kurum || bolum);
    let gorunen = 0;
    for (const k of kartlar) {
      const uyar =
        (!q || (k.dataset.ara ?? "").includes(q)) &&
        (!kurum || k.dataset.kurum === kurum) &&
        (!bolum || k.dataset.bolum === bolum);
      k.hidden = !uyar;
      if (uyar) gorunen++;
    }
    // Filtre varken eşleşmesi olmayan kurulu gizle
    for (const s of kurullar) s.hidden = filtreVar && !s.querySelector("[data-kisi]:not([hidden])");
    if (sonucYok) sonucYok.hidden = gorunen > 0;
    if (durum) durum.textContent = filtreVar ? `${gorunen} sonuç gösteriliyor` : "";
  };

  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  kutu?.addEventListener("input", () => {
    clearTimeout(zamanlayici);
    zamanlayici = setTimeout(uygula, 120);
  });
  kurumSec?.addEventListener("change", uygula);
  bolumSec?.addEventListener("change", uygula);
  temizle?.addEventListener("click", () => {
    if (kutu) kutu.value = "";
    if (kurumSec) kurumSec.value = "";
    if (bolumSec) bolumSec.value = "";
    uygula();
    kutu?.focus();
  });
}

export {};
