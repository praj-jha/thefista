// Prerender every route to a static HTML file and generate sitemaps.
// Runs after `vite build` (client) and `vite build --ssr` (server).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const serverEntry = path.join(root, 'dist-server', 'entry-server.js');
const SITE_URL = 'https://thefista.in';

const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
const { render, getRoutes, getSitemapEntries, getNewsEntries } = await import(pathToFileURL(serverEntry).href);

const xml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Every prerendered page must carry these in its static HTML, because that is
// what Googlebot indexes first. A miss fails the build instead of shipping.
const problems = [];
function verifyPage(route, page) {
  const canonical = page.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const expected = `${SITE_URL}${route}`;
  const checks = [
    [/<title>[^<]{10,}<\/title>/.test(page), 'missing <title>'],
    [canonical === expected, `canonical is ${canonical ?? 'missing'}, expected ${expected}`],
    [/<meta name="description" content="[^"]{50,}"/.test(page), 'missing or short meta description'],
    [/<meta property="og:image" content="https:\/\//.test(page), 'missing absolute og:image'],
    [!/<meta name="robots" content="[^"]*noindex/.test(page), 'page is noindex'],
    [/<div id="root"><[^>]/.test(page), 'body was not prerendered'],
  ];
  if (route.startsWith('/article/')) {
    checks.push(
      [(page.match(/<h1[\s>]/g) || []).length === 1, 'article must have exactly one <h1>'],
      [page.includes('"@type":"NewsArticle"'), 'missing NewsArticle JSON-LD'],
      [page.includes('"@type":"BreadcrumbList"'), 'missing BreadcrumbList JSON-LD'],
      [/<meta property="article:published_time"/.test(page), 'missing article:published_time'],
    );
  }
  for (const [ok, message] of checks) if (!ok) problems.push(`${route}: ${message}`);
}

// ---- 1. Prerender routes -------------------------------------------------
const routes = getRoutes();
let count = 0;

for (const route of routes) {
  const { html, head } = render(route);

  const page = template
    .replace(
      /<!--seo-start-->[\s\S]*?<!--seo-end-->/,
      `<!--seo-start-->\n    ${head}\n    <!--seo-end-->`
    )
    .replace('<div id="root"></div>', `<div id="root">${html}</div>`);

  const outPath =
    route === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, route, 'index.html');

  verifyPage(route, page);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, page);
  count++;
}

if (problems.length) {
  console.error(`✗ ${problems.length} prerendered page problem(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}

// ---- 2. sitemap.xml ------------------------------------------------------
const urls = getSitemapEntries()
  .map(
    (e) => `  <url>
    <loc>${SITE_URL}${e.path}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority.toFixed(1)}</priority>${(e.images || [])
      .map((src) => `\n    <image:image>\n      <image:loc>${src}</image:loc>\n    </image:image>`)
      .join('')}
  </url>`
  )
  .join('\n');

fs.writeFileSync(
  path.join(distDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`
);

// ---- 3. news-sitemap.xml (articles published within the last 2 days) -----
const now = Date.now();
const TWO_DAYS = 1000 * 60 * 60 * 48;
const newsEntries = getNewsEntries();

const newsItems = newsEntries
  .filter((a) => now - Date.parse(a.published) <= TWO_DAYS)
  .map(
    (a) => `  <url>
    <loc>${SITE_URL}${a.path}</loc>
    <news:news>
      <news:publication>
        <news:name>The Fista</news:name>
        <news:language>${a.language}</news:language>
      </news:publication>
      <news:publication_date>${a.published}</news:publication_date>
      <news:title>${xml(a.title)}</news:title>
    </news:news>
  </url>`
  )
  .join('\n');

fs.writeFileSync(
  path.join(distDir, 'news-sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${newsItems}
</urlset>
`
);

// ---- 4. rss.xml (latest 30 stories, for Google News and feed readers) ----
const rssItems = newsEntries
  .slice(0, 30)
  .map(
    (a) => `    <item>
      <title>${xml(a.title)}</title>
      <link>${SITE_URL}${a.path}</link>
      <guid isPermaLink="true">${SITE_URL}${a.path}</guid>
      <description>${xml(a.description)}</description>
      <category>${xml(a.section)}</category>
      <dc:creator>${xml(a.author)}</dc:creator>
      <pubDate>${new Date(a.published).toUTCString()}</pubDate>
      <media:content url="${xml(a.image)}" medium="image" />
    </item>`
  )
  .join('\n');

fs.writeFileSync(
  path.join(distDir, 'rss.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>The Fista</title>
    <link>${SITE_URL}/</link>
    <description>News, analysis and opinion from India and the world.</description>
    <language>en-in</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>
`
);

console.log(`✓ Prerendered ${count} routes`);
console.log(`✓ sitemap.xml (${getSitemapEntries().length} urls) + news-sitemap.xml (${newsItems ? newsItems.split('<url>').length - 1 : 0} urls) + rss.xml`);
