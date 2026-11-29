/**
 * Arayüz metinleri (TR/EN). İçerik metinleri JSON'daki { tr, en } alanlarından gelir; burada yalnızca
 * kabuk (header, footer, düğmeler) metinleri var. Yeni dil: buraya bir sözlük + site.json → diller.
 */
export type Dil = "tr" | "en";

export const SOZLUK = {
  tr: {
    icerigeAtla: "İçeriğe atla",
    anaSayfa: "ana sayfa",
    anaMenu: "Ana menü",
    menuAc: "Menüyü aç",
    menuKapat: "Menüyü kapat",
    basvur: "Başvur",
    menu: { anaSayfa: "Ana sayfa", program: "Program", konusmacilar: "Konuşmacılar", kurullar: "Kurullar", basvuru: "Başvuru" },
    alt: { duyurular: "Duyurular", sss: "Sık sorulan sorular", iletisim: "İletişim" },
    footer: { iletisim: "İletişim", baglantilar: "Bağlantılar", takip: "Takip edin", iletisimYakinda: "İletişim bilgileri yakında eklenecek." },
    logo: { katki: "Katkı veren", destekleyen: "Destekleyen", baslik: "Katkı verenler ve destekleyenler" },
    yeniSekme: "(yeni sekmede açılır)",
    dilDegistir: "English",
  },
  en: {
    icerigeAtla: "Skip to content",
    anaSayfa: "home",
    anaMenu: "Main menu",
    menuAc: "Open menu",
    menuKapat: "Close menu",
    basvur: "Register",
    menu: { anaSayfa: "Home", program: "Programme", konusmacilar: "Speakers", kurullar: "Committees", basvuru: "Registration" },
    alt: { duyurular: "Announcements", sss: "FAQ", iletisim: "Contact" },
    footer: { iletisim: "Contact", baglantilar: "Links", takip: "Follow", iletisimYakinda: "Contact details will be added soon." },
    logo: { katki: "Contributors", destekleyen: "Supported by", baslik: "Contributors and supporters" },
    yeniSekme: "(opens in a new tab)",
    dilDegistir: "Türkçe",
  },
} as const;

export const s = (dil: Dil) => SOZLUK[dil];
