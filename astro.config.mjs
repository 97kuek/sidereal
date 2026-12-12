import { defineConfig } from 'astro/config';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

const url = process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined;
const site = url?.origin;
const base = (url?.pathname ?? '/').replace(/\/+$/, '');

export default defineConfig({
  site,
  base: base || '/',
  output: 'static',
  devToolbar: { enabled: false },
  build: { format: 'file' },
  integrations: [
    mdx(),
    {
      name: 'sidereal-project-links',
      hooks: {
        // Astroは生成するアセットを補正する。原稿・コンポーネントが持つサイト内URLも揃える。
        async 'astro:build:done'({ dir }) {
          if (!base) return;
          for (const name of await readdir(dir)) {
            if (!name.endsWith('.html')) continue;
            const file = new URL(name, dir);
            const html = await readFile(file, 'utf8');
            const result = html.replace(/(\s(?:src|href)=")(\/(?!\/)[^"]*)"/g, (_, attr, path) =>
              attr + (path.startsWith(base + '/') ? path : base + path) + '"');
            await writeFile(file, result);
          }
        }
      }
    },
    ...(site ? [sitemap({
      // Astro の動的ルートを、配信する .html と同じ URL に揃える。
      serialize(item) {
        const url = new URL(item.url);
        if (url.pathname !== base + '/' && url.pathname !== base && !url.pathname.endsWith('.html')) {
          url.pathname = url.pathname.replace(/\/$/, '') + '.html';
        }
        return { ...item, url: url.href };
      },
    }), {
      name: 'sidereal-feed',
      hooks: {
        'astro:config:setup'({ injectRoute }) {
          injectRoute({ pattern: '/rss.xml', entrypoint: './src/rss.ts' });
        },
      },
    }] : []),
  ],
});
