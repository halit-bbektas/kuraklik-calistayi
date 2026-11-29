/** Üst bant: kapatılınca hatırlanır; bitiş tarihi geçmişse kendiliğinden gizlenir. */
const bant = document.querySelector<HTMLElement>("[data-ust-bant]");

if (bant) {
  const anahtar = `ustbant-kapali:${bant.dataset.id}`;
  const gizle = () => {
    bant.hidden = true;
  };
  try {
    if (localStorage.getItem(anahtar)) gizle();
  } catch {
    /* gizli sekme vb.: localStorage yoksa bant görünür kalır */
  }
  const bitis = bant.dataset.bitis;
  if (bitis && Date.parse(bitis) < Date.now()) gizle();

  bant.querySelector("[data-ust-bant-kapat]")?.addEventListener("click", () => {
    gizle();
    try {
      localStorage.setItem(anahtar, "1");
    } catch {
      /* yok say */
    }
    // Odak kaybolmasın: header'daki marka linkine taşı
    document.querySelector<HTMLElement>("[data-ust] a")?.focus();
  });
}

export {}; // modül kapsamı: değişkenler diğer betiklerle çakışmasın
