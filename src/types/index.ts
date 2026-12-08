export interface Article {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: Category;
  imageUrl: string;
  imageWidth?: number;
  imageHeight?: number;
  // Describes what the photo shows (not the headline) — used for alt text and captions.
  imageAlt?: string;
  imageCredit?: string;
  imageSourceUrl?: string;
  imageLicenseUrl?: string;
  author: string;
  publishedAt: string;
  // Optional 24h IST time of publication, e.g. '22:00'. Defaults to 09:00.
  publishedTime?: string;
  // Set when a story is revised after publication (same formats as above).
  // Drives dateModified in JSON-LD and lastmod in the sitemaps.
  updatedAt?: string;
  updatedTime?: string;
  readTime: string;
  isFeatured?: boolean;
  isTrending?: boolean;
  // Fast-moving story: gets the "Developing" label and leads the ticker.
  isBreaking?: boolean;
  // PR / partner content. Listed in its own section and on section fronts,
  // but never in the homepage lead package, ticker, Top Stories or Most Read.
  isPromoted?: boolean;
  // Language of the story when it isn't English, e.g. 'hi' for Hindi. Sets
  // lang on the article, inLanguage/og:locale and the news sitemap language.
  language?: 'hi';
  // Search topics for this story (meta keywords + article:tag).
  tags?: string[];
  // 3–4 one-line takeaways: "Key points" box on the article and under the homepage lead.
  highlights?: string[];
  // Headline figures for the homepage "In Numbers" band, e.g. { value: '6.00%', label: 'RBI repo rate…' }.
  stats?: { value: string; label: string }[];
  // Dated milestones for a developing story, oldest first ("Dec 4": "Toll reaches 15").
  timeline?: { date: string; text: string }[];
  // Reporting this story relies on, shown under the article.
  sources?: { name: string; url: string }[];
}

export type Category =
  | 'india'
  | 'politics'
  | 'world'
  | 'business'
  | 'technology'
  | 'science'
  | 'health'
  | 'sports'
  | 'cricket'
  | 'education'
  | 'bollywood';

// Editorial desks group sections in navigation and the footer.
export type Desk = 'News' | 'World' | 'Business' | 'Science & Tech' | 'Sport' | 'Culture';

export interface CategoryInfo {
  id: Category;
  name: string;
  slug: string;
  color: string;
  desk: Desk;
  description: string;
}
