import { sitePath } from "../lib/site";
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => {
  // SITE_URL を設定した公開ビルドだけクロールを許可する。OAI-SearchBot もこれで許可される
  const body =
    site && import.meta.env.PROD
      ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL(sitePath("/sitemap-index.xml"), site).href}\n`
      : "User-agent: *\nDisallow: /\n";
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
