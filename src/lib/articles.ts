import { getCollection, type CollectionEntry } from "astro:content";

export type Article = CollectionEntry<"articles">;

function isReleased(a: Article, now: Date): boolean {
  return !a.data.draft && a.data.publishedAt.getTime() <= now.getTime();
}

function sortNewest(list: Article[]): Article[] {
  return list.sort(
    (a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime() || a.id.localeCompare(b.id),
  );
}

/**
 * 公開済みだけ（下書きと未来日を除く）。dev:drafts でも必ず除外する。
 * RSS・llms.txt など外部向けの出力はこちらを使う。
 */
export async function getReleasedArticles(now: Date = new Date()): Promise<Article[]> {
  return sortNewest(await getCollection("articles", (a) => isReleased(a, now)));
}

/**
 * 画面用。通常は公開済みだけ、dev:drafts（PREVIEW_DRAFTS=1 の開発時）は下書き・未来日も含める。
 * 新しい順に並べる。
 */
export async function getPublishedArticles(now: Date = new Date()): Promise<Article[]> {
  // 本番ビルド（import.meta.env.PROD）では環境変数に関係なく必ず除外する
  const preview = import.meta.env.DEV && !import.meta.env.PROD && process.env.PREVIEW_DRAFTS === "1";
  return sortNewest(await getCollection("articles", (a) => preview || isReleased(a, now)));
}

export type ArticleStatus = "draft" | "scheduled" | null;

/** 公開前の状態。下書きを優先し、次に未来日（予約）。公開済みは null */
export function articleStatus(a: Article, now: Date = new Date()): ArticleStatus {
  if (a.data.draft) return "draft";
  if (a.data.publishedAt.getTime() > now.getTime()) return "scheduled";
  return null;
}

export const STATUS_LABEL = { draft: "下書き", scheduled: "公開予約" } as const;

export function articlePath(entry: Article | string): string {
  const id = typeof entry === "string" ? entry : entry.id;
  return `/${id}.html`;
}

/** 特集枠：featured の最新。なければ最新記事 */
export function pickFeatured(articles: Article[]): Article | undefined {
  return articles.find((a) => a.data.featured) ?? articles[0];
}

/** 新着：除外IDを除いた全件を、先頭 limit 件と残りに分ける */
export function splitLatest(
  articles: Article[],
  exclude: string[] = [],
  limit = 12,
): { latest: Article[]; older: Article[] } {
  const rest = articles.filter((a) => !exclude.includes(a.id));
  return { latest: rest.slice(0, limit), older: rest.slice(limit) };
}

/** 新着：除外IDを除いた先頭 limit 件 */
export function pickLatest(articles: Article[], exclude: string[] = [], limit = 12): Article[] {
  return articles.filter((a) => !exclude.includes(a.id)).slice(0, limit);
}

/**
 * 関連：frontmatter の related（公開済みのものだけ）を優先し、
 * 足りなければ同じカテゴリ、さらに新着で補う。
 */
export function pickRelated(self: Article, articles: Article[], limit = 3): Article[] {
  const byId = new Map(articles.map((a) => [a.id, a]));
  const out: Article[] = [];
  const push = (a: Article | undefined) => {
    if (a && a.id !== self.id && !out.includes(a) && out.length < limit) out.push(a);
  };
  self.data.related.forEach((id) => push(byId.get(id)));
  articles.filter((a) => a.data.category === self.data.category).forEach(push);
  articles.forEach(push);
  return out;
}

export function kickerOf(a: Article): string {
  return a.data.kicker ?? a.data.category;
}
