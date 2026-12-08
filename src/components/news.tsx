import type React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { Article } from '../types';
import { getCategory } from '../data/articles';
import { toISODate } from '../seo/config';
import { imageSrcSet } from '../lib/images';
import { articlePath } from '../lib/paths';

// Shared building blocks for story listings. Each story is a single link so
// the whole block is clickable; headlines pick up the accent on hover via
// the .story-link class.

export function Kicker({ article, className = '' }: { article: Article; className?: string }) {
    return (
        <span className={`kicker ${className}`}>
            {article.isBreaking && <span className="live-badge mr-2 align-[1px]"><span className="w-1.5 h-1.5 rounded-full bg-white breaking-pulse" /> Developing</span>}
            {getCategory(article.category)?.name ?? article.category}
        </span>
    );
}

// Scrolling headline ticker for the top of every page.
export function NewsTicker({ articles }: { articles: Article[] }) {
    if (!articles.length) return null;
    const hasBreaking = articles.some(a => a.isBreaking);
    const items = (hidden: boolean) => articles.map(a => (
        <li key={a.id} className="flex items-center shrink-0">
            <Link to={articlePath(a.id)} tabIndex={hidden ? -1 : undefined} className="group flex items-baseline gap-2 px-5 py-2 text-[14px] text-white/90 hover:text-white">
                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#F0907B]">{getCategory(a.category)?.name ?? a.category}</span>
                <span className="group-hover:underline underline-offset-2">{a.title}</span>
            </Link>
            <span className="w-1.5 h-1.5 bg-primary shrink-0" aria-hidden="true" />
        </li>
    ));
    return (
        <div className="bg-secondary text-white">
            <div className="container-page flex items-stretch">
                <span className="live-badge shrink-0 self-center py-1 -ml-1 sm:ml-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-white breaking-pulse" /> {hasBreaking ? 'Breaking' : 'Latest'}
                </span>
                <div className="ticker flex-1 min-w-0" style={{ '--ticker-duration': `${articles.length * 11}s` } as React.CSSProperties}>
                    <div className="ticker-track">
                        <ul className="flex" aria-label="Latest headlines">{items(false)}</ul>
                        <ul className="flex" aria-hidden="true">{items(true)}</ul>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function StoryMeta({ article, author = true, readTime = false, className = '' }: {
    article: Article;
    author?: boolean;
    readTime?: boolean;
    className?: string;
}) {
    return (
        <p className={`meta ${className}`}>
            {author && <><span className="not-italic font-bold text-neutral-700">{article.author}</span><span className="mx-1.5">·</span></>}
            <time dateTime={toISODate(article.publishedAt, article.publishedTime)}>{article.publishedAt}</time>
            {readTime && <><span className="mx-1.5">·</span>{article.readTime}</>}
        </p>
    );
}

// `sizes` is the rendered width hint for srcset; the default suits cards in a
// multi-column grid. Pass `eager` for images visible on first paint.
export function StoryImage({ article, className = 'aspect-[3/2]', priority = false, eager = false, sizes = '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw' }: {
    article: Article;
    className?: string;
    priority?: boolean;
    eager?: boolean;
    sizes?: string;
}) {
    const srcSet = imageSrcSet(article);
    return (
        <div className={`overflow-hidden bg-neutral-100 ${className}`}>
            <img
                src={article.imageUrl}
                srcSet={srcSet}
                sizes={srcSet ? sizes : undefined}
                alt={article.imageAlt || article.title}
                width={article.imageWidth}
                height={article.imageHeight}
                loading={priority || eager ? 'eager' : 'lazy'}
                decoding={priority ? 'sync' : 'async'}
                fetchPriority={priority ? 'high' : undefined}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
        </div>
    );
}

export function SectionHead({ title, to, as: Tag = 'h2' }: { title: string; to?: string; as?: 'h2' | 'h3' }) {
    return (
        <div className="section-head">
            <Tag className="section-head-title">
                {to ? <Link to={to} className="hover:text-primary transition-colors">{title}</Link> : title}
            </Tag>
            {to && (
                <Link to={to} className="text-[13px] font-bold text-neutral-600 hover:text-primary inline-flex items-center gap-0.5 shrink-0">
                    More <ChevronRight className="w-3.5 h-3.5" />
                </Link>
            )}
        </div>
    );
}

// Image on top, kicker, headline, optional standfirst and meta.
export function StandardStory({ article, size = 'md', excerpt = false, image = true, priority = false, eager = false }: {
    article: Article;
    size?: 'xl' | 'lg' | 'md' | 'sm';
    excerpt?: boolean;
    image?: boolean;
    priority?: boolean;
    eager?: boolean;
}) {
    return (
        <Link to={articlePath(article.id)} lang={article.language} className="story-link group block">
            {image && <StoryImage article={article} priority={priority} eager={eager} className="aspect-[3/2] mb-3" />}
            <Kicker article={article} />
            <h3 className={`headline-${size} mt-2 transition-colors`}>{article.title}</h3>
            {excerpt && <p className="standfirst mt-2 line-clamp-3">{article.excerpt}</p>}
            <StoryMeta article={article} className="mt-2" />
        </Link>
    );
}

// Text on the left, small thumbnail on the right — for dense lists.
export function CompactStory({ article, image = true }: { article: Article; image?: boolean }) {
    return (
        <Link to={articlePath(article.id)} lang={article.language} className="story-link group flex gap-4 items-start">
            <div className="flex-1 min-w-0">
                <Kicker article={article} />
                <h3 className="headline-sm mt-1.5 transition-colors">{article.title}</h3>
                <StoryMeta article={article} author={false} className="mt-1.5" />
            </div>
            {image && <StoryImage article={article} sizes="112px" className="w-24 sm:w-28 aspect-[3/2] shrink-0" />}
        </Link>
    );
}

// Numbered "Most read" list.
export function RankedList({ articles }: { articles: Article[] }) {
    return (
        <ol className="divide-y divide-neutral-200">
            {articles.map((article, idx) => (
                <li key={article.id}>
                    <Link to={articlePath(article.id)} lang={article.language} className="story-link group flex gap-4 py-3.5">
                        <span className="text-[2rem] leading-[0.9] font-bold text-primary w-7 shrink-0 tabular-nums">{idx + 1}</span>
                        <div className="min-w-0">
                            <h3 className="headline-sm transition-colors">{article.title}</h3>
                            <StoryMeta article={article} author={false} className="mt-1" />
                        </div>
                    </Link>
                </li>
            ))}
        </ol>
    );
}

export function NewsletterBox({ title = 'The Morning Briefing', blurb = 'The day’s essential stories and analysis, in your inbox before breakfast.' }: {
    title?: string;
    blurb?: string;
}) {
    return (
        <div className="bg-paper border-t-[3px] border-secondary p-5">
            <p className="kicker">Newsletter</p>
            <h3 className="text-[1.35rem] font-bold leading-tight mt-2">{title}</h3>
            <p className="text-[15px] text-neutral-600 leading-snug mt-1.5 mb-4">{blurb}</p>
            <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-2">
                <input
                    type="email"
                    required
                    aria-label="Email address"
                    placeholder="Your email address"
                    className="w-full px-3 py-2.5 bg-white border border-neutral-300 text-[15px] placeholder-neutral-400 focus:outline-none focus:border-secondary"
                />
                <button type="submit" className="btn-primary w-full">Sign up</button>
            </form>
        </div>
    );
}

// "Key points" box: a story's one-line takeaways.
export function KeyPoints({ points, className = '' }: { points: string[]; className?: string }) {
    return (
        <div className={`bg-paper border-t-[3px] border-primary p-4 sm:p-5 ${className}`}>
            <p className="kicker">Key points</p>
            <ul className="mt-2.5 space-y-2">
                {points.map(point => (
                    <li key={point} className="flex gap-2.5 text-[15.5px] leading-snug text-neutral-800">
                        <span className="w-1.5 h-1.5 mt-[7px] bg-primary shrink-0" aria-hidden="true" />
                        {point}
                    </li>
                ))}
            </ul>
        </div>
    );
}

// Full-width band of headline figures, each linking to the story behind it.
export function NumbersBand({ items }: { items: { article: Article; value: string; label: string }[] }) {
    return (
        <section className="bg-secondary text-white" aria-label="In numbers">
            <div className="container-page py-8 lg:py-10">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t-[3px] border-primary pt-2.5">
                    <h2 className="text-[1.35rem] lg:text-[1.5rem] font-bold leading-none">In Numbers</h2>
                    <span className="text-[13px] italic text-white/60">The figures behind today’s news</span>
                </div>
                <ul className={`mt-6 grid grid-cols-2 gap-px bg-white/15 ${items.length > 2 ? 'lg:grid-cols-4' : ''}`}>
                    {items.map(({ article, value, label }) => (
                        <li key={`${article.id}-${value}`} className="bg-secondary">
                            <Link to={articlePath(article.id)} className="group flex flex-col h-full p-4 sm:p-5">
                                <span className="text-[2.25rem] sm:text-[3rem] font-bold leading-none text-[#F0907B] tabular-nums">{value}</span>
                                <span className="mt-2 text-[14px] sm:text-[15px] leading-snug text-white/85">{label}</span>
                                <span className="mt-auto pt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-white/50 group-hover:text-white transition-colors">
                                    {getCategory(article.category)?.name ?? article.category} · Read the story
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

// Compact timeline for a developing story, for side rails.
export function StoryTracker({ article }: { article: Article }) {
    return (
        <Link to={articlePath(article.id)} className="story-link group block border border-primary">
            <span className="flex items-center gap-2 bg-primary text-white px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em]">
                <span className="w-1.5 h-1.5 rounded-full bg-white breaking-pulse" /> Tracking this story
            </span>
            <span className="block p-4">
                <span className="headline-sm block transition-colors">{article.title}</span>
                <ol className="mt-4 border-l border-neutral-200 ml-1">
                    {article.timeline?.map(step => (
                        <li key={step.date} className="relative pl-4 pb-3 last:pb-0">
                            <span className="absolute -left-[4.5px] top-1.5 w-2 h-2 rounded-full bg-primary" />
                            <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-primary">{step.date}</span>
                            <span className="block text-[14.5px] leading-snug text-neutral-700 mt-0.5">{step.text}</span>
                        </li>
                    ))}
                </ol>
                <span className="inline-flex items-center gap-1 mt-4 text-[14px] font-bold group-hover:text-primary">
                    Follow the latest <ChevronRight className="w-4 h-4" />
                </span>
            </span>
        </Link>
    );
}

// Full-width promo banner for a story, placed between homepage sections.
export function StoryBanner({ article, variant }: { article: Article; variant: 'developing' | 'explainer' }) {
    const developing = variant === 'developing';
    return (
        <Link
            to={articlePath(article.id)}
            className={`group grid sm:grid-cols-[1fr_minmax(0,15rem)] md:grid-cols-[1fr_minmax(0,20rem)] items-stretch ${developing ? 'bg-primary text-white' : 'story-link bg-paper border-t-[3px] border-secondary'}`}
        >
            <span className="block p-5 sm:p-6 lg:p-8 min-w-0">
                {developing ? (
                    <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em]">
                        <span className="w-1.5 h-1.5 rounded-full bg-white breaking-pulse" /> Developing story · {getCategory(article.category)?.name}
                    </span>
                ) : (
                    <span className="kicker">Explainer · {getCategory(article.category)?.name}</span>
                )}
                <span className={`block headline-lg mt-2.5 ${developing ? 'text-white group-hover:underline decoration-2 underline-offset-4' : 'transition-colors'}`}>{article.title}</span>
                <span className={`block mt-3 text-[1.05rem] leading-[1.5] line-clamp-3 ${developing ? 'text-white/85' : 'text-neutral-600'}`}>
                    {article.highlights?.[0] ?? article.excerpt}
                </span>
                <span className={`inline-flex items-center gap-1 mt-4 text-[15px] font-bold border-b-2 pb-0.5 ${developing ? 'border-white' : 'border-secondary group-hover:text-primary group-hover:border-primary'}`}>
                    {developing ? 'Read the latest' : 'Read the explainer'} <ChevronRight className="w-4 h-4" />
                </span>
            </span>
            <StoryImage article={article} sizes="(min-width: 768px) 320px, (min-width: 640px) 240px, 100vw" className="order-first sm:order-none aspect-[16/9] sm:aspect-auto sm:h-full" />
        </Link>
    );
}
