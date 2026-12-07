// Every page URL ends in a slash. Cloudflare serves the prerendered
// /article/<id>/index.html at /article/<id>/ and 308-redirects the slash-less
// form, so internal links, canonicals and sitemaps must all use the slashed
// URL — otherwise Google sees each canonical pointing at a redirect.
export const articlePath = (id: string) => `/article/${id}/`;
export const categoryPath = (slug: string) => `/category/${slug}/`;
