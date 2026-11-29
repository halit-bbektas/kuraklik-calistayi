/**
 * Takvim: .ics (RFC 5545) ve Google Takvim linki.
 * Derlemede statik dosya üretmek için de, tarayıcıda tek oturum için de kullanılır (tarayıcıda Zod yok).
 */

export type TakvimOlayi = {
  id: string; // benzersiz: "2026-calistay", "2026-oturum-1"
  baslik: string;
  baslangic: string; // ISO, +03:00
  bitis: string;
  tumGun?: boolean; // saat belli değil: "2027-12-22" … "2027-12-24" (son gün dahil)
  yer: string;
  aciklama?: string;
  url: string;
};

const p2 = (n: number) => String(n).padStart(2, "0");
/** UTC biçimi: 20261210T063000Z */
export const utc = (d: Date) =>
  `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}${p2(d.getUTCSeconds())}Z`;

/** Tüm gün olayı için tarih: "2027-12-22" → "20271222"; bitiş RFC 5545'te hariç olduğundan +1 gün */
const gunDamga = (s: string, ekGun = 0) => {
  const d = new Date(`${s.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ekGun);
  return `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}`;
};

/** Metin kaçışı: \ ; , ve satır sonu */
const kac = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Satır katlama: 75 oktet sınırı (Türkçe karakterler UTF-8'de 2 bayt) */
function katla(satir: string): string {
  const enc = new TextEncoder();
  let cikti = "";
  let parca = "";
  let n = 0;
  for (const ch of satir) {
    const b = enc.encode(ch).length;
    if (n + b > 74) {
      cikti += `${parca}\r\n `;
      parca = "";
      n = 1;
    }
    parca += ch;
    n += b;
  }
  return cikti + parca;
}

const alanAdiHost = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return "calistay.invalid"; // [ALAN_ADI] henüz girilmemişken
  }
};

export function icsUret(olaylar: TakvimOlayi[], damga: Date = new Date()): string {
  const s = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KAEU Calistay//TR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const o of olaylar) {
    s.push(
      "BEGIN:VEVENT",
      `UID:${o.id}@${alanAdiHost(o.url)}`,
      `DTSTAMP:${utc(damga)}`,
      o.tumGun ? `DTSTART;VALUE=DATE:${gunDamga(o.baslangic)}` : `DTSTART:${utc(new Date(o.baslangic))}`,
      o.tumGun ? `DTEND;VALUE=DATE:${gunDamga(o.bitis, 1)}` : `DTEND:${utc(new Date(o.bitis))}`,
      katla(`SUMMARY:${kac(o.baslik)}`),
      katla(`LOCATION:${kac(o.yer)}`),
      katla(`DESCRIPTION:${kac([o.aciklama, o.url].filter(Boolean).join("\n\n"))}`),
      katla(`URL:${o.url}`),
      "END:VEVENT",
    );
  }
  s.push("END:VCALENDAR");
  return `${s.join("\r\n")}\r\n`;
}

export const googleTakvimUrl = (o: TakvimOlayi) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: o.baslik,
    dates: o.tumGun
      ? `${gunDamga(o.baslangic)}/${gunDamga(o.bitis, 1)}`
      : `${utc(new Date(o.baslangic))}/${utc(new Date(o.bitis))}`,
    details: [o.aciklama, o.url].filter(Boolean).join("\n\n"),
    location: o.yer,
    ctz: "Europe/Istanbul",
  })}`;
