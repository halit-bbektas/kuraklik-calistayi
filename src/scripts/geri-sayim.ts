/**
 * "Çalıştaya N gün kaldı" — yalnızca etkinlikten ÖNCE görünür; günü geldiğinde ya da geçtiğinde
 * kendiliğinden gizli kalır (bayat "00:00" sayaç sorunu olmaz). Saniye saymaz, hareket içermez.
 */
const gunTR = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(d);
const gunSayisi = (s: string) => Date.parse(`${s}T00:00:00Z`) / 864e5;

document.querySelectorAll<HTMLElement>("[data-geri-sayim]").forEach((el) => {
  const hedef = el.dataset.hedef;
  if (!hedef) return;
  const fark = Math.round(gunSayisi(gunTR(new Date(hedef))) - gunSayisi(gunTR(new Date())));
  if (fark > 0) {
    el.textContent = `Çalıştaya ${fark} gün kaldı`;
    el.hidden = false;
  }
});

export {}; // modül kapsamı: değişkenler diğer betiklerle çakışmasın
