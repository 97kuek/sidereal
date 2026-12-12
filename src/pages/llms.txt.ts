import type { APIRoute } from "astro";
import { getReleasedArticles, articlePath, type Article } from "../lib/articles";
import { SITE, isoDay, sitePath } from "../lib/site";

/** 改行・連続空白を1つの空白にまとめる */
function oneLine(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** Markdown のリンク文字列用。記号をバックスラッシュでエスケープ */
function escapeText(s: string): string {
  return oneLine(s).replace(/[\\`*_[\]<>]/g, "\\$&");
}

/** Markdown のリンク先用。空白と括弧をパーセントエンコード */
function escapeUrl(s: string): string {
  return encodeURI(s).replace(/\(/g, "%28").replace(/\)/g, "%29");
}

export const GET: APIRoute = async ({ site }) => {
  // 下書き・未来日は dev:drafts でも含めない
  const articles = await getReleasedArticles();
  const href = (a: Article) => (site ? new URL(sitePath(articlePath(a)), site).href : articlePath(a));
  const item = (a: Article) =>
    `- [${escapeText(a.data.title)}](${escapeUrl(href(a))}): ${isoDay(a.data.publishedAt)} ${escapeText(a.data.description)}`;

  const featured = articles.filter((a) => a.data.featured);
  const rest = articles.filter((a) => !a.data.featured);
  const sections: [string, Article[]][] = [
    ["特集", featured],
    ["解説", rest],
  ];

  const lines = [`# ${SITE.name}`, "", `> ${escapeText(SITE.description)}`];
  for (const [heading, list] of sections) {
    if (list.length === 0) continue;
    lines.push("", `## ${heading}`, "", ...list.map(item));
  }

  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
