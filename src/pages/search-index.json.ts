import { sitePath } from "../lib/site";
import type { APIRoute } from "astro";
import { getPublishedArticles, articlePath, articleStatus, STATUS_LABEL } from "../lib/articles";

/** Markdown / MDX の本文から、検索に要る文字だけを残す */
function plainText(src: string): string {
  return src
    .replace(/^\s*(?:import|export)\s.*$/gm, " ") // MDX の import / export
    .replace(/```[^\n]*\n?/g, " ") // コードフェンスの記号（中身は残す）
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1") // 画像は代替テキスト
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // リンクは文字列だけ
    .replace(/<\/?[A-Za-z][^>]*>/g, " ") // HTML / JSX タグ
    .replace(/\{[^{}]*\}/g, " ") // MDX の式
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, "") // 見出し・引用・箇条
    .replace(/^\s*\|?\s*:?-{3,}.*$/gm, " ") // 表の区切り行
    .replace(/[*_~`|\\]/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const GET: APIRoute = async () => {
  // 公開ビルドでは下書き・未来日を含めない。dev:drafts のときだけ含め、状態を付ける
  const articles = await getPublishedArticles();
  const items = articles.map((a) => {
    const status = articleStatus(a);
    const d = a.data;
    return {
      u: sitePath(articlePath(a)),
      t: d.title,
      c: d.category,
      g: d.tags,
      // 題名・分野・タグ以外の検索対象（副題・キッカー・要約・リード・本文）
      x: [d.subtitle, d.kicker, d.description, d.lead, d.teaser, plainText(a.body ?? "")]
        .filter(Boolean)
        .join(" "),
      ...(status ? { s: STATUS_LABEL[status] } : {}),
    };
  });

  return new Response(JSON.stringify({ articles: items }), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
