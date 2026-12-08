export interface MetaTag {
  name?: string;
  property?: string;
  content: string;
}

export interface SeoData {
  title: string;
  description: string;
  canonical: string;
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  // Hero image to preload for LCP (prerendered head only).
  preloadImage?: string;
  preloadImageSrcSet?: string;
  preloadImageSizes?: string;
  ogType?: 'website' | 'article';
  // Open Graph locale when it differs from the site default (e.g. hi_IN).
  locale?: string;
  robots?: string;
  keywords?: string;
  // Article-specific
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  tags?: string[];
  // Structured data blocks (JSON-LD)
  jsonLd?: Record<string, unknown>[];
}

// Mutable collector used during server-side render to capture head data.
export interface SeoCollector {
  data: SeoData | null;
}
