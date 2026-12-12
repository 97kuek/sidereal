import { readFile } from "node:fs/promises";
import { imageMetadata } from "astro/assets/utils";
import webb from "../../docs/webb-sources.json";
import hubble from "../../docs/hubble-sources.json";
import solar from "../../docs/solar-sources.json";
import type { ImageMetadata } from "astro";

export const CC_BY = "https://creativecommons.org/licenses/by/4.0/";
export const photos = [...webb, ...hubble, ...solar];
export const agencies = [
  { id: "eso", label: "ESO" },
  { id: "esa-webb", label: "ESA/Webb" },
  { id: "esa-hubble", label: "ESA/Hubble" },
  { id: "nasa", label: "NASA" },
  { id: "jpl", label: "NASA/JPL" },
] as const;
export function agencyOf(terms: string) {
  if (terms.includes("eso.org")) return agencies[0];
  if (terms.includes("esawebb.org")) return agencies[1];
  if (terms.includes("esahubble.org")) return agencies[2];
  if (terms.includes("jpl.nasa.gov")) return agencies[4];
  return agencies[3];
}

// 用語ガイドの掲載写真は原版と縮小版を分ける。資料室全体を参照するのは校正時だけ。
const publishedPhotos = import.meta.glob<ImageMetadata>("../assets/{guide,stories}/*.jpg", { import: "default" });
const library = import.meta.env.DEV
  ? import.meta.glob<ImageMetadata>("../../library/photos/*.jpg", { import: "default" })
  : {};
export async function photoFor(slug: string) {
  const record = photos.find((photo) => photo.slug === slug);
  if (!record) throw new Error(`写真台帳に未登録: ${slug}`);
  const meta = await publishedPhotos["../assets/stories/"+slug+".jpg"]?.() ?? await publishedPhotos[`../assets/guide/${slug}.jpg`]?.() ?? await library[`../../library/photos/${slug}.jpg`]?.();
  const original = meta?.src ?? `/assets/${slug}.jpg`;
  const agency = agencyOf(record.terms);
  // 読み込み前から写真の縦横比を確保し、本文の位置を保つ。
  const { width, height } = meta ?? await imageMetadata(await readFile("public" + original), original);
  // 一覧は撮影者のクレジットまで。観測チームの全員の氏名は個別記事に残す。
  const shortCredit = record.credit.split(" The original observations of ")[0];
  return { ...record, shortCredit, meta, original, width, height, agency, ccBy: agency.id.startsWith("esa") || agency.id === "eso" };
}
