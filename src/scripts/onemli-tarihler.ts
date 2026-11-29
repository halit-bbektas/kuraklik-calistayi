/** Önemli tarihler: geçenleri "gecti", ilk gelecek tarihi "siradaki" olarak işaretler (tarayıcı saatiyle). */
document.querySelectorAll<HTMLElement>("[data-onemli-tarihler]").forEach((liste) => {
  const simdi = Date.now();
  let siradakiBulundu = false;
  for (const li of liste.querySelectorAll<HTMLElement>("[data-tarih]")) {
    const t = li.dataset.tarih ? Date.parse(li.dataset.tarih) : NaN;
    if (Number.isNaN(t)) continue;
    if (t < simdi) li.dataset.durum = "gecti";
    else if (!siradakiBulundu) {
      siradakiBulundu = true;
      li.dataset.durum = "siradaki";
      const rozet = li.querySelector<HTMLElement>("[data-tarih-durum]");
      if (rozet) {
        const gun = Math.ceil((t - simdi) / 864e5);
        rozet.textContent = gun <= 1 ? "Sıradaki · bugün/yarın" : `Sıradaki · ${gun} gün sonra`;
        rozet.hidden = false;
      }
    }
  }
});

export {};
