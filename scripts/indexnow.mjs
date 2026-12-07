// Tell Bing, Yandex, Seznam and other IndexNow engines about new or updated
// URLs. Run after the deploy is live (~1 min after pushing to main):
//
//   npm run indexnow                      # pages modified in the last 48h, plus home and their sections
//   npm run indexnow -- /article/some-id/  # specific paths or full URLs
//
// Google does not support IndexNow — use Search Console → URL Inspection →
// Request indexing for the same URLs (see PUBLISHING.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'thefista.in';
const SITE_URL = `https://${HOST}`;
const KEY = 'c970348b28d94d1c838a0457aedd3ff1';

function recentFromSitemap() {
  const sitemap = fs.readFileSync(path.join(root, 'dist', 'sitemap.xml'), 'utf-8');
  const cutoff = Date.now() - 1000 * 60 * 60 * 48;
  return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)]
    .filter(([, , lastmod]) => Date.parse(lastmod) >= cutoff)
    .map(([, loc]) => loc);
}

const args = process.argv.slice(2);
const urls = args.length
  ? args.map((u) => (u.startsWith('http') ? u : `${SITE_URL}${u.startsWith('/') ? u : `/${u}`}`))
  : recentFromSitemap();

if (!urls.length) {
  console.log('Nothing modified in the last 48 hours — pass URLs explicitly to submit them.');
  process.exit(0);
}

// Only submit URLs that are actually live, so engines don't crawl a 404
// while the deploy is still rolling out.
const live = [];
for (const url of urls) {
  const res = await fetch(url, { method: 'HEAD', redirect: 'manual' });
  if (res.status === 200) live.push(url);
  else console.warn(`  ⚠ skipping ${url} (HTTP ${res.status}${res.headers.get('location') ? ` → ${res.headers.get('location')}` : ''})`);
}
if (!live.length) {
  console.error('✗ None of the URLs are live yet. Wait for the deploy to finish and run again.');
  process.exit(1);
}

const res = await fetch('https://api.indexnow.org/IndexNow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE_URL}/${KEY}.txt`, urlList: live }),
});
console.log(`${res.status === 200 || res.status === 202 ? '✓' : '✗'} IndexNow responded ${res.status} for ${live.length} URL(s):`);
for (const url of live) console.log(`  ${url}`);
if (res.status !== 200 && res.status !== 202) process.exit(1);
