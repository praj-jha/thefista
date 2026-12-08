import type { Article, CategoryInfo } from '../types';
import { SITE, absoluteImage, absoluteUrl, toISODate } from './config';
import type { SeoData } from './types';
import { imageSrcSet, imageVariant } from '../lib/images';
import { articlePath, categoryPath } from '../lib/paths';

// Google recommends 16:9, 4:3 and 1:1 article images (each ≥ 50k pixels).
function articleImageNodes(article: Article) {
  const credit = {
    ...(article.imageAlt ? { caption: article.imageAlt } : {}),
    ...(article.imageCredit ? { creditText: article.imageCredit } : {}),
    ...(article.imageLicenseUrl ? { license: article.imageLicenseUrl } : {}),
    ...(article.imageSourceUrl ? { acquireLicensePage: article.imageSourceUrl } : {}),
  };
  const wide = {
    '@type': 'ImageObject',
    url: absoluteImage(article.imageUrl),
    ...(article.imageWidth ? { width: article.imageWidth, height: article.imageHeight } : {}),
    ...credit,
  };
  const extra = (['4x3', '1x1'] as const).flatMap((variant) => {
    const url = imageVariant(article, variant);
    return url ? [{ '@type': 'ImageObject', url: absoluteImage(url), ...credit }] : [];
  });
  return [wide, ...extra];
}

// ---- Reusable JSON-LD nodes ---------------------------------------------

function organizationNode() {
  return {
    '@type': 'NewsMediaOrganization',
    '@id': `${SITE.url}/#organization`,
    name: SITE.name,
    url: `${SITE.url}/`,
    logo: {
      '@type': 'ImageObject',
      url: SITE.logo,
      width: SITE.logoSize,
      height: SITE.logoSize,
    },
    sameAs: [
      'https://twitter.com/thefista',
      'https://www.facebook.com/thefista',
      'https://www.instagram.com/thefista',
    ],
  };
}

function websiteNode() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE.url}/#website`,
    url: `${SITE.url}/`,
    name: SITE.name,
    description: SITE.description,
    publisher: { '@id': `${SITE.url}/#organization` },
    inLanguage: SITE.language,
  };
}

function breadcrumbNode(items: { name: string; url: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

// ---- Page builders -------------------------------------------------------

export function buildHomeSeo(): SeoData {
  const title = `${SITE.name} — India's Trusted News Platform`;
  return {
    title,
    description: SITE.description,
    canonical: absoluteUrl('/'),
    image: SITE.defaultImage,
    imageWidth: 1200,
    imageHeight: 630,
    ogType: 'website',
    keywords:
      'India news, cricket news, politics, business, health, Bollywood, education, technology, breaking news India',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@graph': [organizationNode(), websiteNode()],
      },
    ],
  };
}

export function buildCategorySeo(category: CategoryInfo, articles: Article[]): SeoData {
  const url = absoluteUrl(categoryPath(category.slug));
  const title = `${category.name} News — Latest ${category.name} Updates | ${SITE.name}`;
  const description = `Latest ${category.name.toLowerCase()} news, analysis and updates from India and around the world, curated by ${SITE.name}.`;

  return {
    title,
    description,
    canonical: url,
    image: absoluteImage(articles[0]?.imageUrl),
    imageAlt: articles[0]?.imageAlt,
    imageWidth: articles[0]?.imageWidth,
    imageHeight: articles[0]?.imageHeight,
    ogType: 'website',
    keywords: `${category.name} news, India ${category.name.toLowerCase()}, latest ${category.name.toLowerCase()}`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${url}#collection`,
        url,
        name: title,
        description,
        isPartOf: { '@id': `${SITE.url}/#website` },
        publisher: { '@id': `${SITE.url}/#organization` },
        inLanguage: SITE.language,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: articles.slice(0, 15).map((a, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: absoluteUrl(articlePath(a.id)),
            name: a.title,
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        ...breadcrumbNode([
          { name: 'Home', url: `${SITE.url}/` },
          { name: category.name, url },
        ]),
      },
    ],
  };
}

export function buildArticleSeo(article: Article, category?: CategoryInfo): SeoData {
  const url = absoluteUrl(articlePath(article.id));
  const image = absoluteImage(article.imageUrl);
  const published = toISODate(article.publishedAt, article.publishedTime);
  const modified = article.updatedAt ? toISODate(article.updatedAt, article.updatedTime) : published;
  const sectionName = category?.name || article.category;

  const newsArticle = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    '@id': `${url}#article`,
    headline: article.title,
    description: article.excerpt,
    image: articleImageNodes(article),
    datePublished: published,
    dateModified: modified,
    articleSection: sectionName,
    ...(article.tags?.length ? { keywords: article.tags.join(', ') } : {}),
    inLanguage: article.language ?? SITE.language,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    author: {
      '@type': 'Person',
      name: article.author,
    },
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: SITE.name,
      logo: { '@type': 'ImageObject', url: SITE.logo, width: SITE.logoSize, height: SITE.logoSize },
    },
    isAccessibleForFree: true,
  };

  return {
    title: `${article.title} | ${SITE.name}`,
    description: article.excerpt,
    canonical: url,
    image,
    imageAlt: article.imageAlt || article.title,
    imageWidth: article.imageWidth,
    imageHeight: article.imageHeight,
    preloadImage: article.imageUrl,
    preloadImageSrcSet: imageSrcSet(article),
    preloadImageSizes: '(min-width: 1024px) 780px, 100vw',
    ogType: 'article',
    ...(article.language ? { locale: `${article.language}_IN` } : {}),
    publishedTime: published,
    modifiedTime: modified,
    author: article.author,
    section: sectionName,
    tags: article.tags,
    keywords: [...(article.tags ?? []), sectionName, 'India news', SITE.name].join(', '),
    jsonLd: [
      newsArticle,
      {
        '@context': 'https://schema.org',
        ...breadcrumbNode([
          { name: 'Home', url: `${SITE.url}/` },
          { name: sectionName, url: absoluteUrl(categoryPath(category?.slug || article.category)) },
          { name: article.title, url },
        ]),
      },
    ],
  };
}

export function buildNotFoundSeo(path: string): SeoData {
  return {
    title: `Page Not Found | ${SITE.name}`,
    description: 'The page you are looking for could not be found.',
    canonical: absoluteUrl(path),
    ogType: 'website',
    robots: 'noindex, follow',
  };
}
