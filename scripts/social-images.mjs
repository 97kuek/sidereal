// サイト用原版から、SNSに渡す軽い画像を生成。天体全体や写真の縁を欠かさない。
import sharp from "sharp";
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, sep } from "node:path";
import assert from "node:assert/strict";
if (process.env.SITE_URL) {
  const site = new URL(process.env.SITE_URL);
  const base = site.pathname.replace(/\/*$/, "/");
  await mkdir("dist/social", {recursive:true});
  await sharp("dist/planets/heic1917a.jpg").resize(96,96,{fit:"contain",background:"#000"}).png().toFile("dist/social/icon.png");
  const entries = (await readdir("dist")).filter(f=>f.endsWith(".html"));
  for (const name of entries) {
    const path = "dist/"+name;
    const html = await readFile(path,"utf8");
    const tag = html.match(/<meta property="og:image" content="([^"]+)"/);
    assert(tag, name + " missing OG source");
    const src = new URL(tag[1]);
    assert(src.origin===site.origin && src.pathname.startsWith(base));
    const file = resolve("dist",decodeURIComponent(src.pathname.slice(base.length)));
    assert(file.startsWith(resolve("dist")+sep));
    const out = "social/"+name.replace(/\.html$/, ".jpg");
    const meta = await sharp(file).metadata();
    const ratio = meta.width / meta.height;
    await sharp(file).resize(1200,630,{
      fit: ratio>1.28 && ratio<2.15 ? "cover" : "contain", background:"#080809"
    }).jpeg({quality:91,mozjpeg:true}).toFile("dist/"+out);
    const url = new URL(base+out,site.origin).href;
    await writeFile(path,html.replace(tag[0],tag[0].replace(tag[1],url)));
  }
  console.log("Generated social images:", entries.length);
}
