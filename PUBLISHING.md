# Publishing checklist — The Fista

Every article must clear this list before it is pushed to `main` (pushing deploys to thefista.in within about a minute).

**The build enforces most of these rules automatically.** `npm run build` runs `scripts/check-articles.mjs` before prerendering and stops if a rule fails. Rules marked 🤖 are checked by the script. Rules marked 👤 need a person to check them.

> No setup can guarantee a #1 ranking on Google. These rules make sure every article is **crawlable, indexable, eligible for Top Stories / Google News / Discover, and trusted**. That is everything you control. Where you rank after that depends on how original, fast and authoritative the story is compared with other outlets covering it.

---

## 1. Before writing: what goes where

| Type | Flags | Where it appears |
|---|---|---|
| **Hot / breaking news** (today's biggest story) | `isFeatured: true`, `isBreaking: true` | Homepage lead, "Developing" label, first in the top ticker |
| **Regular news** | `isFeatured` and/or `isTrending` as needed | Lead package, Top Stories, The Latest, Most Read, ticker |
| **PR / partner / paid content** | `isPromoted: true` | **Only** its own section page and that section's block lower on the homepage. Never in the lead, ticker, Top Stories, The Latest or Most Read. |

- 👤 The homepage lead must always be real news, never PR. 🤖 The build fails if no non-PR story is featured.
- 👤 Only one story should be `isBreaking` at a time. Remove the flag when the story stops developing.
- 🤖 PR content can't be marked `isBreaking`.

## 2. Accuracy and sourcing (Google News trust signals)

- 👤 **Every fact must come from a real, checkable source.** Never invent quotes, figures, scores or events. Made-up news is the quickest way to get a site removed from Google News and marked as low quality.
- 🤖 Editorial stories must list their sources in `sources: [{ name, url }]`. They are shown under the article.
- 👤 When sources disagree (for example, death tolls), give both figures and say who reported which.
- 👤 Use attribution: "police said", "according to the RBI".
- 👤 For developing stories, set `updatedAt` / `updatedTime` each time you change the figures. Don't edit silently.
- 👤 **PR content must be honest about what it is.** Google's policies require paid content to be identifiable as such, and links in it must carry `rel="sponsored"`. 🤖 The build fails on PR outbound links without `rel="sponsored"` or `rel="nofollow"`.

## 3. Article fields (`src/data/articles.ts`)

Add the new article object **at the top** of the `articles` array.

| Field | Rule |
|---|---|
| `id` | 🤖 lowercase-kebab-case, unique, ≤ 90 chars. This becomes the URL `/article/<id>/`. Put the main keyword in it (`odisha-balasore-spurious-liquor-deaths`). **Never change it after publishing.** |
| `title` | 🤖 30–110 chars, unique. 👤 Put the search phrase first ("Odisha Hooch Tragedy: …", "RBI Hikes Repo Rate …"). Google shows about 60–70 chars. Write a clear headline, not clickbait. |
| `excerpt` | 🤖 70–165 chars. This is the meta description and the social preview text. Make it a full sentence with the key fact. |
| `content` | 🤖 At least 300 words, no `<h1>`, no `<script>`, no placeholder text. 👤 Open with a dateline (`<strong>Mumbai:</strong>`) and the key fact in the first sentence. Use `<h2>` subheads phrased like the questions readers search for ("What it means for your home loan EMI"). |
| `category` | 🤖 Must be an existing section. A section appears in the nav only once it has an article. |
| `author` | 🤖 Required. Use a real name or a named desk. |
| `publishedAt` / `publishedTime` | 🤖 `"Dec 7, 2026"` and 24h IST `"13:30"`. Can't be in the future. 👤 Use the **actual time you push**. |
| `updatedAt` / `updatedTime` | 🤖 Optional. Must be on or after the publish time. This drives `dateModified` and the sitemap `lastmod`. |
| `readTime` | 🤖 `"4 min read"` (about 230 words per minute). |
| `tags` | 🤖 3–6 phrases readers will actually type into Google ("RBI repo rate hike", "home loan EMI"). |
| `sources` | 🤖 Required for editorial news. https links only. |
| `language` | 👤 Set `'hi'` for Hindi stories (leave it out for English). This sets the article's `lang`, the Hindi font, `inLanguage`, `og:locale` and the news-sitemap language. Keep `id` in English kebab-case for clean URLs. Tables go inside `<div class="table-scroll">` so they scroll sideways on phones. |
| `highlights` | 👤 Recommended for every news story. 3–4 one-line takeaways. Shown as **Key points** at the top of the article and under the homepage lead. Google often uses summary lists like this for snippets. |
| `stats` | 👤 Optional. 1–2 headline figures, e.g. `{ value: '6.00%', label: 'RBI repo rate after a 50 bps hike' }`. They fill the homepage **In Numbers** band (shown once 2+ figures exist). Every number must appear in the article text. |
| `timeline` | 👤 For `isBreaking` stories. Dated steps, oldest first (`{ date: 'Dec 6', text: 'Police put the toll at 41' }`). They fill the **Tracking this story** box beside the lead. Add a step each time you update the story. |

The homepage banners fill themselves from these fields. The red **Developing story** banner uses the `isBreaking` story. The **Explainer** banner uses the newest non-breaking story that has `highlights`. Neither is ever placed next to its own section.

## 4. Images

- 🤖 Self-hosted: `public/images/articles/<id>.jpg` at **1600×900** (16:9), plus `-800.jpg` (800×450), `-4x3.jpg` (1200×900) and `-1x1.jpg` (1200×1200). Google uses all three ratios in Top Stories and Discover.
- 🤖 Width at least 1200px (required for large Discover cards). The main file must be **under 300KB**, or WhatsApp won't show a preview.
- 🤖 `imageWidth`, `imageHeight`, `imageAlt` and `imageCredit` are required. Third-party photos also need `imageSourceUrl` and `imageLicenseUrl`. The exception is PR content using the client's own handout image: credit it to the client (e.g. `imageCredit: 'FAIVM'`) and keep their written OK to use it.
- 👤 `imageAlt` describes **what the photo shows**, not the headline.
- 👤 **Only use photos we own or that have a free licence** (Wikimedia Commons, GODL-India, Unsplash). Never take photos from other news sites. That brings DMCA takedowns, and Google removes pages that get them.

Make the renditions from a ≥1920px source with ImageMagick:

```sh
ID=my-article-id; SRC=source.jpg; OUT=public/images/articles
o=(-strip -interlace JPEG -sampling-factor 4:2:0 -quality 76)
magick $SRC -gravity center -crop 16:9 +repage -resize 1600x900^ -extent 1600x900 $o $OUT/$ID.jpg
magick $SRC -gravity center -crop 16:9 +repage -resize 800x450^  -extent 800x450  $o $OUT/$ID-800.jpg
magick $SRC -gravity center -crop 4:3  +repage -resize 1200x900^ -extent 1200x900 $o $OUT/$ID-4x3.jpg
magick $SRC -gravity center -crop 1:1  +repage -resize 1200x1200^ -extent 1200x1200 $o $OUT/$ID-1x1.jpg
```

If the main file comes out over 300KB, lower `-quality` (try 64).

## 5. Build and verify locally

```sh
npm run check     # article rules only (fast)
npm run build     # full build: types → article rules → prerender → page checks
```

The build fails if any prerendered page is missing its `<title>`, a correct slash-ending canonical, a meta description, an absolute `og:image`, or prerendered body HTML. It also fails if a page is accidentally `noindex`. On article pages it additionally requires exactly one `<h1>`, the `NewsArticle` and `BreadcrumbList` JSON-LD, and `article:published_time`.

👤 Then preview it with `npm run preview` and open `http://localhost:4173/article/<id>/` (keep the trailing slash). Check:
- The headline, image and caption look right on mobile width.
- The story shows on the homepage in the right slot, and PR is not in the lead.

## 6. Publish and request indexing

1. Commit and push to `main`. Wait about a minute for Cloudflare to deploy.
2. 👤 Open `https://thefista.in/article/<id>/` and confirm it loads.
3. **Bing, Yandex and other IndexNow engines:** run `npm run indexnow`. It submits every URL modified in the last 48 hours, after checking each one returns 200. To submit specific URLs instead: `npm run indexnow -- /article/<id>/`.
4. **Google** (no API ping exists for normal pages):
   - [Search Console](https://search.google.com/search-console) → **URL Inspection** → paste `https://thefista.in/article/<id>/` **with the trailing slash** → **Request indexing**.
   - Do the same for the homepage `https://thefista.in/` so Google re-crawls the new lead story.
   - Google also reads `news-sitemap.xml` (stories from the last 48 hours), `sitemap.xml` and `rss.xml` automatically. These are already listed in `robots.txt`. Submit them once in Search Console → Sitemaps if they aren't there yet.
5. 👤 Share the link on social media. Early clicks and links help Google find and rank the page faster.

## 7. After publishing

- 👤 For developing stories, update the facts, set `updatedAt` / `updatedTime`, push, and run `npm run indexnow` again.
- 👤 When the story is no longer developing, remove `isBreaking`.
- 👤 Check Search Console → **Pages** weekly for "Crawled – currently not indexed", "Duplicate" or "Page with redirect" errors.
- 👤 Never delete or rename a published article URL. If it's wrong, correct it and add a note at the end of the story.

## Things not to do

- Don't use slash-less internal links like `/article/x`. Use `articlePath(id)` / `categoryPath(slug)` from `src/lib/paths.ts`. The host 308-redirects slash-less URLs, and a canonical that points to a redirect confuses Google.
- Don't remove the `<!--seo-start-->…<!--seo-end-->` markers in `index.html`. The prerender step writes each page's head there.
- Don't publish thin rewrites (under 300 words) or copy text from other sites. Google demotes the whole site for duplicate or thin content, not just the page.
