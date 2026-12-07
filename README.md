# The Fista — thefista.in

A news site built with React 19, Vite and Tailwind v4. Every page is **prerendered to static HTML** for SEO. Cloudflare deploys it automatically on every push to `main`.

## ➡️ Publishing an article? Read [PUBLISHING.md](PUBLISHING.md) first.

It is the checklist every article must pass. Most of its rules are enforced by `npm run build`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server |
| `npm run check` | Run the pre-publish article checks only |
| `npm run build` | Type-check → client build → SSR build → article checks → prerender every route + `sitemap.xml`, `news-sitemap.xml`, `rss.xml` → page checks |
| `npm run preview` | Serve `dist/`. Open URLs **with** a trailing slash, e.g. `/article/<id>/` |
| `npm run indexnow` | After deploying, submit recently changed URLs to IndexNow (Bing, Yandex…) |

## Where things live

- `src/data/articles.ts`: all articles and sections. There is no CMS. Add an object to `articles` and rebuild.
- `src/types/index.ts`: the `Article` fields, including the flags `isBreaking`, `isFeatured`, `isTrending` and `isPromoted` (PR content).
- `src/pages/HomePage.tsx`: front page. The lead package, ticker, Top Stories, The Latest and Most Read use editorial news only. PR pieces show in their sections lower down.
- `src/components/Header.tsx` and `news.tsx`: masthead, scrolling headline ticker, shared story blocks.
- `src/seo/`: titles, canonicals, Open Graph and JSON-LD (`NewsArticle`, `BreadcrumbList`, `CollectionPage`).
- `src/lib/paths.ts`: URL helpers. Every URL ends in `/`.
- `scripts/check-articles.mjs`: pre-publish rules (see PUBLISHING.md).
- `scripts/prerender.mjs`: static HTML, sitemaps, RSS and per-page SEO checks.
- `scripts/indexnow.mjs`: IndexNow submission.
- `public/images/articles/`: self-hosted article images and their renditions.
