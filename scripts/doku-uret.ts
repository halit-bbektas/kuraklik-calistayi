/**
 * Hero arka planı için dekoratif eş yükselti (topoğrafya) dokusu → src/assets/doku/topografya.svg
 * Bağımlılıksız ve deterministik (sabit tohum). Gerçek harita verisi DEĞİLDİR; istenirse ileride
 * Kırşehir / Kızılırmak havzasının gerçek eş yükselti çizgileriyle değiştirilebilir.
 * Kullanım: npm run doku
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const G = 1200; // genişlik
const Y = 720; // yükseklik
let tohum = 20261210;
const rastgele = () => ((tohum = (tohum * 1664525 + 1013904223) >>> 0) / 2 ** 32);

type Tepe = { x: number; y: number; r0: number; adim: number; halka: number; dalga: [number, number, number][] };
const tepeler: Tepe[] = [
  { x: 980, y: 140, r0: 26, adim: 30, halka: 11 },
  { x: 160, y: 620, r0: 34, adim: 34, halka: 9 },
  { x: 640, y: 470, r0: 20, adim: 26, halka: 7 },
].map((t) => ({
  ...t,
  // [frekans, genlik, faz] — halka dışa doğru büyüdükçe dalga belirginleşir
  dalga: [
    [2, 0.1 + rastgele() * 0.06, rastgele() * Math.PI * 2],
    [3, 0.06 + rastgele() * 0.05, rastgele() * Math.PI * 2],
    [5, 0.03 + rastgele() * 0.03, rastgele() * Math.PI * 2],
  ] as [number, number, number][],
}));

const NOKTA = 64;
const yollar: string[] = [];
for (const t of tepeler) {
  for (let i = 0; i < t.halka; i++) {
    const r = t.r0 + i * t.adim;
    const pts: string[] = [];
    for (let k = 0; k < NOKTA; k++) {
      const a = (k / NOKTA) * Math.PI * 2;
      const sapma = t.dalga.reduce((s, [f, g, faz]) => s + g * Math.sin(f * a + faz + i * 0.18), 0);
      const rr = r * (1 + sapma);
      pts.push(`${(t.x + rr * Math.cos(a)).toFixed(1)} ${(t.y + rr * Math.sin(a) * 0.78).toFixed(1)}`);
    }
    yollar.push(`<path d="M${pts.join("L")}Z"/>`);
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G} ${Y}" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#0158a4" stroke-width="1" stroke-linejoin="round" opacity=".14">${yollar.join("")}</g></svg>\n`;
mkdirSync(join(process.cwd(), "src/assets/doku"), { recursive: true });
writeFileSync(join(process.cwd(), "src/assets/doku/topografya.svg"), svg);
console.log(`✔ src/assets/doku/topografya.svg (${yollar.length} halka, ${(svg.length / 1024).toFixed(1)} KB)`);
