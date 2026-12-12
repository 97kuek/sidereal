import { readFileSync, readdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const origin = new URL(process.env.SITE_URL || 'http://localhost').origin;
const root = new URL(process.env.SITE_URL || origin);
root.pathname = root.pathname.replace(/\/+$/, '') + '/';
const files = readdirSync('dist').filter(name => name.endsWith('.html'));
const articleFiles = files.filter(n => n !== "index.html" && n !== "glossary.html" && n !== "about.html");
const read = name => readFileSync('dist/' + name, 'utf8');
const html = new Map(files.map(name => [name, read(name)]));
assert(html.has('index.html') && html.has('about.html') && html.has('glossary.html'));
const published = ["pillars-of-creation.html","infrared-color.html","daytime-moon.html","mars-sunset.html","twinkling-stars.html","moon-illusion.html","winter-sun.html","iss-shadow.html","shooting-stars.html","star-trails.html","earthrise-orbit.html","rover-selfie.html"];
for (const article of published) assert(html.has(article), 'Missing article: ' + article);
for (const file of ["earthrise.mp4","earthrise-poster.jpg","mars-wind.mp3","sunset-1.png","sunset-2.png","sunset-3.png","sunset-4.png"]) {
  assert(existsSync('dist/media/'+file),file);
  assert([...html.values()].some(body=>body.includes('/media/'+file)),'Unused media: '+file);
}
const sitemap = process.env.SITE_URL ? read('sitemap-0.xml') : '';
const rss = process.env.SITE_URL ? read('rss.xml') : '';
for (const [name, body] of html) {
  const url = new URL(name === 'index.html' ? '' : name, root);
  if (process.env.SITE_URL) {
    assert(body.includes('rel="canonical" href="' + url.href + '"'), name + ' canonical');
    assert(sitemap.includes('<loc>' + url.href + '</loc>'), name + ' sitemap');
    const social = 'social/' + name.replace(/\.html$/, '.jpg');
    assert(body.includes('property="og:image" content="' + new URL(social,root).href + '"') && existsSync('dist/' + social), name+' share image');
    const schema = JSON.parse(body.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? 'null');
    assert.equal(schema?.url,url.href,name + ' JSON-LD');
    assert.equal((schema.publisher || schema.mainEntity)?.url,root.href,name + ' publisher');
    if (articleFiles.includes(name)) assert(rss.includes('<link>' + url.href + '</link>'), name + ' RSS');
  } else {
    assert(body.includes('name="robots" content="noindex"'), name + ' robots');
  }
  for (const [, value] of body.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) {
    const link = new URL(value, url);
    if (link.origin !== origin) continue;
    assert(link.pathname.startsWith(root.pathname), name + ' base ' + value);
    const target = decodeURIComponent(link.pathname.slice(root.pathname.length)) || 'index.html';
    assert(existsSync('dist/' + target), name + ' → ' + value);
    if (link.hash && html.has(target)) {
      const id = decodeURIComponent(link.hash.slice(1));
      assert(html.get(target).includes('id="' + id + '"'), name + ' → ' + value);
    }
  }
}
console.log('Verified ' + files.length + ' pages and their internal links.');

const index = JSON.parse(read('search-index.json')).articles;
assert.deepEqual(index.map(a => a.u).sort(), articleFiles.map(n => root.pathname + n).sort(), 'search visibility');
for (const a of index) {
  assert(!a.s && a.t && a.x && Array.isArray(a.g), 'search fields: ' + a.u);
}
const robots = read('robots.txt');
const guide = read('llms.txt');
assert(guide.startsWith('# SIDEREAL\n'));
const listed = [...guide.matchAll(/^- \[.*?\]\(([^)]+)\)/gm)].map(([, url]) => url);
const articles = articleFiles.map(n =>
  process.env.SITE_URL ? new URL(n, root).href : '/' + n);
assert.deepEqual(listed.sort(), articles.sort(), 'llms.txt');
if (process.env.SITE_URL) {
  assert(robots.includes('Allow: /') && robots.includes('Sitemap: ' + root.href + 'sitemap-index.xml'));
  assert.equal((rss.match(/<item>/g) || []).length, articles.length);
} else {
  assert(robots.includes('Disallow: /'));
  assert(!existsSync('dist/rss.xml') && !existsSync('dist/sitemap-index.xml'));
}
console.log('Verified robots.txt and llms.txt (' + listed.length + ' articles).');

// 編集部用の画面と素材台帳は静的配信に含めない。
assert(!existsSync("dist/desk") && !existsSync("dist/library"));
for (const [file, body] of html) {
  assert(!body.includes("/desk/photos") && !body.includes("/library/photos/"), file);
  assert(!body.includes("**"), file + " Markdownの強調記号が残っています");
}
for (const [name, body] of html) {
  const matches = [...body.matchAll(/<h2[^>]*>次に読む<\/h2>/g)];
  assert(matches.length <= 1, name + ' 次に読むの重複');
}
assert(read("index.html").includes('/field/heic0406a/preview.webp'));
