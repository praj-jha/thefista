import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';
import { SeoCollectorContext } from './seo/Seo';
import { renderHeadToString } from './seo/head';
import { buildNotFoundSeo } from './seo/builders';
import type { SeoCollector } from './seo/types';
import { articles, categories, getActiveCategories, getCategory, getLatestArticles } from './data/articles';
import { absoluteImage, toISODate } from './seo/config';
import type { Article } from './types';
import { articlePath, categoryPath } from './lib/paths';

export interface RenderResult {
  html: string;
  head: string;
}

// Render a single route to an HTML fragment plus its serialised <head>.
export function render(url: string): RenderResult {
  const collector: SeoCollector = { data: null };

  const html = renderToString(
    <StrictMode>
      <SeoCollectorContext.Provider value={collector}>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </SeoCollectorContext.Provider>
    </StrictMode>
  );

  const seo = collector.data ?? buildNotFoundSeo(url);
  return { html, head: renderHeadToString(seo) };
}

// Every route that should be prerendered to a static HTML file.
export function getRoutes(): string[] {
  return [
    '/',
    ...getActiveCategories().map((c) => categoryPath(c.slug)),
    ...articles.map((a) => articlePath(a.id)),
  ];
}

const publishedIso = (a: Article) => toISODate(a.publishedAt, a.publishedTime);
const modifiedIso = (a: Article) => (a.updatedAt ? toISODate(a.updatedAt, a.updatedTime) : publishedIso(a));

// Article metadata for the Google News sitemap and the RSS feed, newest first.
export function getNewsEntries(): { path: string; title: string; description: string; author: string; section: string; image: string; language: string; published: string; modified: string }[] {
  return getLatestArticles().map((a) => ({
    path: articlePath(a.id),
    title: a.title,
    description: a.excerpt,
    author: a.author,
    section: getCategory(a.category)?.name ?? a.category,
    image: absoluteImage(a.imageUrl),
    language: a.language ?? 'en',
    published: publishedIso(a),
    modified: modifiedIso(a),
  }));
}

// Data the sitemap generator needs (path + ISO last-modified timestamp).
export function getSitemapEntries(): { path: string; lastmod: string; priority: number; changefreq: string; images?: string[] }[] {
  const latest = getLatestArticles();
  const newest = (list: Article[]) => list.map(modifiedIso).sort().at(-1) ?? '';
  return [
    { path: '/', lastmod: newest(latest), priority: 1.0, changefreq: 'hourly' },
    ...getActiveCategories().map((c) => ({
      path: categoryPath(c.slug),
      lastmod: newest(latest.filter((a) => a.category === c.id)),
      priority: 0.8,
      changefreq: 'daily',
    })),
    ...latest.map((a) => ({
      path: articlePath(a.id),
      lastmod: modifiedIso(a),
      priority: 0.7,
      changefreq: 'weekly',
      images: [absoluteImage(a.imageUrl)],
    })),
  ];
}

// Raw article data for scripts/check-articles.mjs (the pre-publish checks).
export function getArticlesForChecks() {
  return { articles, categories: categories.map((c) => c.id) };
}
