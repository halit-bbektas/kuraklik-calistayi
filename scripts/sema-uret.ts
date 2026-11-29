/**
 * src/veri/semalar.ts → schemas/*.schema.json
 * VS Code, .vscode/settings.json eşleşmesiyle data/ dosyalarında otomatik tamamlama ve anlık hata gösterir.
 *
 *   npm run sema-uret      Şema dosyalarını yeniden yazar (şema değişince)
 *   npm run sema-kontrol   Yalnızca kontrol eder; dosyalar güncel değilse çıkış kodu 1 (CI için)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { SEMALAR } from "../src/veri/semalar";

const KONTROL = process.argv.includes("--kontrol");
const HEDEF = join(process.cwd(), "schemas");
mkdirSync(HEDEF, { recursive: true });

const eski: string[] = [];
for (const [ad, sema] of Object.entries(SEMALAR)) {
  // io: "input" → varsayılan değeri olan alanlar JSON'da zorunlu görünmez
  const json = z.toJSONSchema(sema, { io: "input", target: "draft-7", unrepresentable: "any" });
  const icerik = `${JSON.stringify({ title: `${ad}.json`, ...json }, null, 2)}\n`;
  const dosya = join(HEDEF, `${ad}.schema.json`);
  const mevcut = existsSync(dosya) ? readFileSync(dosya, "utf8").replace(/\r\n/g, "\n") : "";
  if (KONTROL) {
    if (mevcut !== icerik) eski.push(`schemas/${ad}.schema.json`);
  } else {
    writeFileSync(dosya, icerik);
    console.log(`✔ schemas/${ad}.schema.json`);
  }
}

if (KONTROL) {
  if (eski.length) {
    console.error(`✖ Şema dosyaları güncel değil (${eski.join(", ")}). Çalıştırın: npm run sema-uret`);
    process.exit(1);
  }
  console.log("✔ Şema dosyaları güncel");
}
