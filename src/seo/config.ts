// Central SEO configuration for The Fista.
export const SITE = {
  name: 'The Fista',
  // Trailing-slash-free base. All canonical URLs are built from this.
  url: 'https://thefista.in',
  locale: 'en_IN',
  language: 'en',
  twitter: '@thefista',
  publisher: 'The Fista Media Group',
  // Square "Fi" mark — Google shows schema logos and favicons in square/round slots.
  logo: 'https://thefista.in/icon-512.png',
  logoSize: 512,
  // 1200x630 full-wordmark card for link previews when a page has no image.
  defaultImage: 'https://thefista.in/og-default.png',
  description:
    "The Fista is India's trusted news platform — credible, in-depth coverage of cricket, politics, business, health, Bollywood, education and technology.",
  foundingLocation: 'New Delhi, India',
} as const;

// Absolute URL helper. Always ends in a slash to match the URLs the host
// actually serves (see src/lib/paths.ts).
export function absoluteUrl(path = '/'): string {
  if (path.startsWith('http')) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE.url}${clean.endsWith('/') ? clean : `${clean}/`}`;
}

// Resolve an image path (local like /prj.png or already absolute) to absolute.
export function absoluteImage(src?: string): string {
  if (!src) return SITE.defaultImage;
  if (src.startsWith('http')) return src;
  return `${SITE.url}${src.startsWith('/') ? src : `/${src}`}`;
}

// Convert a display date ("Sep 11, 2026") plus an optional 24h IST time
// ("22:00") into an ISO-8601 timestamp.
export function toISODate(display: string, time = '09:00'): string {
  const parsed = new Date(`${display} ${time}:00 GMT+0530`);
  if (isNaN(parsed.getTime())) return new Date().toISOString();
  return parsed.toISOString();
}
