/**
 * src/assets altındaki görseller (derlemede astro:assets ile AVIF/WebP'ye çevrilir, boyutlandırılır).
 * Kişi fotoğrafı: src/assets/kisiler/<yıl>/<dosya>  (kisiler.json → foto: "<dosya>")
 */
import type { ImageMetadata } from "astro";

const KISI_FOTOLARI = import.meta.glob<{ default: ImageMetadata }>("/src/assets/kisiler/*/*.{jpg,jpeg,png,webp,avif}", {
  eager: true,
});

/** Kişinin fotoğrafı (yoksa null → baş harf avatarı) */
export function kisiFotosu(yil: number, dosya: string | null): ImageMetadata | null {
  if (!dosya) return null;
  return KISI_FOTOLARI[`/src/assets/kisiler/${yil}/${dosya}`]?.default ?? null;
}
