import type { Article } from "./articles";
import { articlePath } from "./articles";
import { SITE, absoluteUrl } from "./site";

const publisher = (site?: URL) => ({
  "@type": "Organization",
  "@id": absoluteUrl("/#publisher", site),
  name: SITE.name,
  url: absoluteUrl("/", site),
  publishingPrinciples: absoluteUrl("/about.html", site),
});

export function siteJsonLd(site?: URL) {
  return {
    "@context": "https://schema.org", "@type": "WebSite",
    "@id": absoluteUrl("/#website", site),
    url: absoluteUrl("/", site), name: SITE.name,
    description: SITE.description, inLanguage: SITE.lang, publisher: publisher(site)
  };
}
export function aboutJsonLd(site?: URL) {
  return {
    "@context": "https://schema.org", "@type": "AboutPage",
    name: "SIDEREALについて", url: absoluteUrl("/about.html",site),
    inLanguage: SITE.lang, mainEntity: publisher(site)
  };
}

export function guideJsonLd(site: URL | undefined, terms: {id:string;name:string;description:string}[]) {
  return {
    "@context":"https://schema.org", "@type":"DefinedTermSet",
    name:"天文用語ガイド", url:absoluteUrl("/glossary.html",site), inLanguage:SITE.lang,
    publisher:publisher(site),
    hasDefinedTerm:terms.map(t=>({
      "@type":"DefinedTerm", name:t.name, description:t.description,
      url:absoluteUrl("/glossary.html#"+t.id,site)
    }))
  };
}
export function articleJsonLd(entry: Article, site: URL | undefined, src = entry.data.cover?.src) {
  const d = entry.data;
  const url = absoluteUrl(articlePath(entry),site);
  return {
    "@context":"https://schema.org", "@type":"Article",
    headline: d.subtitle ? d.title + "　" + d.subtitle : d.title,
    description:d.description,
    datePublished:d.publishedAt.toISOString(),
    dateModified:(d.updatedAt ?? d.publishedAt).toISOString(),
    inLanguage:SITE.lang, articleSection:d.category, keywords:d.tags,
    author: { "@type":"Organization", name:d.author ?? SITE.editor, url:absoluteUrl("/about.html",site) },
    publisher:publisher(site),
    isPartOf: { "@type":"WebSite", "@id":absoluteUrl("/#website",site), name:SITE.name, url:absoluteUrl("/",site) },
    url, mainEntityOfPage:url,
    image:src ? absoluteUrl(src,site) : undefined,
  };
}
