/**
 * Saati henüz belli olmayan tarihler: veride "2027-12-22" (yalnızca gün) yazılabilir,
 * saat belliyse "2027-12-22T10:00:00+03:00". Bu yardımcılar ikisini de güvenle karşılaştırır.
 * Tarayıcıda da kullanılır (Zod yok).
 */
export const saatliMi = (s: string): boolean => s.includes("T");
/** Günün başı (yalnızca tarihse 00:00, Türkiye saati) */
export const basZaman = (s: string): string => (saatliMi(s) ? s : `${s}T00:00:00+03:00`);
/** Günün sonu (yalnızca tarihse 23:59:59, Türkiye saati) */
export const sonZaman = (s: string): string => (saatliMi(s) ? s : `${s}T23:59:59+03:00`);
/** Türkiye saatine göre takvim günü: "2027-12-22" */
export const gunTR = (s: string): string =>
  saatliMi(s) ? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date(s)) : s;
