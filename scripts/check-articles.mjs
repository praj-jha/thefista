// Pre-publish checks for every article in src/data/articles.ts.
// Runs in `npm run build` (after the SSR build, before prerendering) and on
// its own via `npm run check`. Errors fail the build; warnings are printed.
// The rules are documented in PUBLISHING.md — keep the two in sync.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { getArticlesForChecks } = await import(pathToFileURL(path.join(root, 'dist-server', 'entry-server.js')).href);
const { articles, categories } = getArticlesForChecks();

// Articles published before this date predate the checklist; their misses
// are reported as warnings instead of failing the build.
const STRICT_FROM = Date.parse('2026-12-07T00:00:00+05:30');
const MAX_HERO_BYTES = 300 * 1024; // WhatsApp skips link previews above ~300KB.

const verbose = process.argv.includes('--verbose');
const errors = [];
const warnings = [];
const legacy = new Set();

const toMs = (date, time = '09:00') => new Date(`${date} ${time}:00 GMT+0530`).getTime();
const words = (html) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const publicFile = (src) => path.join(root, 'public', src.replace(/^\//, ''));

const seenIds = new Set();
const seenTitles = new Set();

for (const a of articles) {
  const strict = toMs(a.publishedAt, a.publishedTime) >= STRICT_FROM;
  const fail = (msg) => errors.push(`${a.id}: ${msg}`);
  const rule = (msg) => {
    if (strict) errors.push(`${a.id}: ${msg}`);
    else if (verbose) warnings.push(`${a.id}: ${msg}`);
    else legacy.add(a.id);
  };

  // URL
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.id)) fail('id must be lowercase-kebab-case (it becomes the URL)');
  if (a.id.length > 90) rule(`id is ${a.id.length} chars; keep URLs under 90`);
  if (seenIds.has(a.id)) fail('duplicate id');
  seenIds.add(a.id);

  // Headline and standfirst
  if (a.title.length < 30 || a.title.length > 110) fail(`title is ${a.title.length} chars; must be 30–110`);
  if (a.title.length > 70 && strict) warnings.push(`${a.id}: title is ${a.title.length} chars; Google truncates around 60–70 in results, so make sure the keyword comes first`);
  if (seenTitles.has(a.title.toLowerCase())) fail('duplicate title');
  seenTitles.add(a.title.toLowerCase());
  if (a.excerpt.length < 70 || a.excerpt.length > 165) rule(`excerpt is ${a.excerpt.length} chars; must be 70–165 (it is the meta description Google shows)`);

  // Taxonomy and byline
  if (!categories.includes(a.category)) fail(`unknown category "${a.category}"`);
  if (!a.author?.trim()) fail('missing author');
  if (!/^\d+ min read$/.test(a.readTime)) fail(`readTime "${a.readTime}" must look like "4 min read"`);

  // Dates
  const published = toMs(a.publishedAt, a.publishedTime);
  if (!/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(a.publishedAt) || isNaN(published)) fail(`publishedAt "${a.publishedAt}" must look like "Dec 7, 2026"`);
  if (a.publishedTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.publishedTime)) fail(`publishedTime "${a.publishedTime}" must be 24h IST like "13:30"`);
  if (published > Date.now() + 10 * 60 * 1000) fail('publish date/time is in the future');
  if (!a.publishedTime) rule('set publishedTime (24h IST) so Google shows the right time');
  if (a.updatedAt) {
    const updated = toMs(a.updatedAt, a.updatedTime);
    if (isNaN(updated) || updated < published) fail('updatedAt must be a valid date on or after publishedAt');
  }

  // Image
  if (!a.imageUrl.startsWith('/')) fail('imageUrl must be self-hosted under public/');
  else if (!fs.existsSync(publicFile(a.imageUrl))) fail(`image file not found: public${a.imageUrl}`);
  else {
    const bytes = fs.statSync(publicFile(a.imageUrl)).size;
    if (bytes > MAX_HERO_BYTES) rule(`hero image is ${Math.round(bytes / 1024)}KB; keep it under 300KB`);
    const local = a.imageUrl.match(/^(\/images\/articles\/.+)\.jpg$/);
    if (!local) rule('hero should be /images/articles/<id>.jpg with -800, -4x3 and -1x1 renditions');
    else for (const v of ['800', '4x3', '1x1']) {
      if (!fs.existsSync(publicFile(`${local[1]}-${v}.jpg`))) fail(`missing rendition ${local[1]}-${v}.jpg`);
    }
  }
  if (!a.imageWidth || !a.imageHeight) fail('set imageWidth and imageHeight');
  else if (a.imageWidth < 1200) rule(`image is ${a.imageWidth}px wide; Google Discover needs at least 1200px`);
  if (!a.imageAlt?.trim()) rule('missing imageAlt (describe the photo, not the headline)');
  if (!a.imageCredit?.trim()) rule('missing imageCredit');
  // PR pieces may use the client's own handout image, credited to the client.
  else if (a.imageCredit !== 'The Fista' && !a.isPromoted && (!a.imageSourceUrl || !a.imageLicenseUrl)) {
    rule('third-party photos need imageSourceUrl and imageLicenseUrl');
  }

  // Body
  if (/<h1[\s>]/i.test(a.content)) fail('content must not contain <h1> (the headline is the only h1)');
  if (/<script/i.test(a.content)) fail('content must not contain <script>');
  if (/lorem ipsum|\bTODO\b|\bTBD\b|\[insert/i.test(a.content)) fail('content contains placeholder text');
  const count = words(a.content);
  if (count < 300) rule(`body is ${count} words; news stories need at least 300`);
  for (const [tag] of a.content.matchAll(/<a\s[^>]*href="https?:\/\/(?!thefista\.in)[^"]*"[^>]*>/gi)) {
    if (a.isPromoted && !/rel="[^"]*(sponsored|nofollow)/i.test(tag)) {
      fail(`outbound link in promoted content needs rel="sponsored": ${tag}`);
    }
  }

  // Sourcing — editorial news must say where its facts come from.
  if (!a.isPromoted && !a.sources?.length) rule('add at least one entry to sources');
  for (const s of a.sources ?? []) if (!/^https:\/\//.test(s.url)) fail(`source URL must be https: ${s.url}`);
  if (!a.tags?.length) rule('add 3–6 tags (the search phrases readers will use)');

  // Promoted content must not take headline slots.
  if (a.isPromoted && a.isBreaking) fail('promoted content cannot be marked isBreaking');
}

if (!articles.some((a) => !a.isPromoted && a.isFeatured)) {
  errors.push('no editorial article is marked isFeatured — the homepage needs a non-PR lead story');
}

for (const w of warnings) console.warn(`  ⚠ ${w}`);
if (legacy.size) console.warn(`  ⚠ ${legacy.size} stories published before the checklist miss some rules (run \`npm run check -- --verbose\` to list them)`);
if (errors.length) {
  console.error(`\n✗ ${errors.length} article check(s) failed:\n  ${errors.join('\n  ')}\n\nSee PUBLISHING.md for the rules.`);
  process.exit(1);
}
console.log(`✓ ${articles.length} articles passed pre-publish checks`);
