// ESA/Hubble 原版を一度だけ配信用に変換する。手順は docs/newsroom.md を参照。
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const source = process.argv[2];
if (!source) throw new Error("Usage: node scripts/prepare-field.mjs heic0406a.tif");
const dir = "public/field/heic0406a";
const meta = await sharp(source).metadata();
assert.equal(meta.width, 6200);
assert.equal(meta.height, 6200);
assert.equal(meta.format, "tiff");
await mkdir(dir, { recursive: true });
const { data, info } = await sharp(source).toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
const frame = () => sharp(data, { raw: info });
await frame().resize(1920).webp({quality: 92, smartSubsample: true}).toFile(dir + "/preview.webp");
// 原画と等倍、タイルの境界が小数座標でも隙間が出ないよう右と下を1画素重ねる。
for (let y = 0; y < 8; y++) {
  for (let x = 0; x < 8; x++) {
    await frame().extract({ left: x*775, top: y*775, width: x===7 ? 775 : 776, height: y===7 ? 775 : 776 })
      .webp({quality: 96, smartSubsample: true}).toFile(`${dir}/${x}-${y}.webp`);
  }
}
