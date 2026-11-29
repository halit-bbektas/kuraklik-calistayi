/**
 * Konuşmacı penceresi (yerel <dialog>):
 * - Sayfadaki her biyografi <dialog> içine taşınır (JS yoksa sayfada görünür kalır)
 * - Kart tıklanınca açılır; adres #kisi-id olur (paylaşılabilir). #kisi-id ile gelinirse doğrudan açılır
 * - Esc, kapat düğmesi ya da arka plana tıklama kapatır; odak tetikleyen karta döner
 * - showModal: odak pencerede kalır, sayfa ekran okuyucuya kapalıdır (yerel davranış)
 */
const detaylar = document.querySelector<HTMLElement>("[data-detaylar]");

if (detaylar) {
  const pencereler = new Map<string, HTMLDialogElement>();
  let tetikleyici: HTMLElement | null = null;

  for (const makale of detaylar.querySelectorAll<HTMLElement>("[data-detay]")) {
    const pencere = document.createElement("dialog");
    pencere.className = "konusmaci-dialog";
    const baslikId = makale.getAttribute("aria-labelledby");
    if (baslikId) pencere.setAttribute("aria-labelledby", baslikId);
    pencere.append(makale);
    document.body.append(pencere);
    pencereler.set(makale.id, pencere);

    const kapat = makale.querySelector<HTMLButtonElement>("[data-modal-kapat]");
    if (kapat) {
      kapat.hidden = false;
      kapat.addEventListener("click", () => pencere.close());
    }
    // Arka plana (pencerenin dışına) tıklayınca kapan
    pencere.addEventListener("click", (e) => {
      if (e.target === pencere) pencere.close();
    });
    pencere.addEventListener("close", () => {
      if (location.hash === `#${makale.id}`) history.replaceState(null, "", location.pathname + location.search);
      (tetikleyici ?? document.querySelector<HTMLElement>(`[data-modal-ac="${makale.id}"]`))?.focus();
      tetikleyici = null;
    });
  }
  detaylar.hidden = true; // içerik artık pencerelerde

  const ac = (id: string, kaynak?: HTMLElement) => {
    const pencere = pencereler.get(id);
    if (!pencere || pencere.open) return;
    pencereler.forEach((p) => p.open && p.close());
    tetikleyici = kaynak ?? document.querySelector<HTMLElement>(`[data-modal-ac="${id}"]`);
    pencere.showModal();
    pencere.scrollTop = 0;
    if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
  };

  document.querySelectorAll<HTMLAnchorElement>("[data-modal-ac]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      ac(a.dataset.modalAc!, a);
    }),
  );

  const adrestenAc = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && pencereler.has(id)) ac(id);
  };
  adrestenAc();
  window.addEventListener("hashchange", adrestenAc);
}

export {};
