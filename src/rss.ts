import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getReleasedArticles, articlePath } from './lib/articles';
import { SITE, sitePath } from './lib/site';

export const GET: APIRoute = async ({ site }) => {
  if (!site) return new Response(null, { status: 404 });
  const articles = await getReleasedArticles();
  return rss({
    site: new URL(sitePath('/'), site),
    title: SITE.name,
    description: SITE.description,
    customData: '<language>ja</language>',
    trailingSlash: false,
    items: articles.map((article) => ({
      title: article.data.title,
      description: article.data.description,
      pubDate: article.data.publishedAt,
      categories: [article.data.category],
      link: new URL(sitePath(articlePath(article)), site).href,
    })),
  });
};
