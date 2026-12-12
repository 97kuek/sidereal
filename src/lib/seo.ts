import type { Article } from "./articles";
import { articlePath } from "./articles";
import { SITE, absoluteUrl } from "./site";

/** Article の JSON-LD。URL系は Astro.site があるときだけ入れる */
export function articleJsonLd(entry: Article, site: URL | undefined, src = entry.data.cover?.src): Record<string, unknown> {
  const d = entry.data;
  const url = absoluteUrl(articlePath(entry), site);
  const image = src ? absoluteUrl(src, site) : undefined;
  const org = { "@type": "Organization", name: SITE.name, ...(site ? { url: site.href } : {}) };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: d.subtitle ? `${d.title}　${d.subtitle}` : d.title,
    description: d.description,
    datePublished: d.publishedAt.toISOString(),
    dateModified: (d.updatedAt ?? d.publishedAt).toISOString(),
    inLanguage: SITE.lang,
    articleSection: d.category,
    author: { "@type": "Organization", name: d.author ?? SITE.editor },
    publisher: org,
    ...(url ? { url, mainEntityOfPage: url } : {}),
    ...(image ? { image } : {}),
  };
}
