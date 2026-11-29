/**
 * Sayfa açıldığında etkinlik aşamasını tarayıcı saatine göre yeniden hesaplar.
 * Böylece site yeniden derlenmeden "başvuru açık → kapandı → etkinlik bitti" geçişleri kendiliğinden olur.
 * Girdi, derlemede <html data-asama-girdisi='{...}'> olarak yazılır.
 */
import { asama, type AsamaGirdisi } from "../veri/asama";

const html = document.documentElement;
try {
  const girdi = JSON.parse(html.dataset.asamaGirdisi ?? "null") as AsamaGirdisi | null;
  if (girdi) html.dataset.asama = asama(girdi);
} catch {
  /* bozuk veri: derleme anındaki aşama geçerli kalır */
}
