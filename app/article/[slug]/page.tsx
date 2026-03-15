// Generated: 2026-03-14 14:00
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getArticleBySlug, getArticles, getCategories, getArticleTags, getTags, getSetting } from '@/lib/db';
import { formatDate, readingTime, absoluteUrl, autoExcerpt } from '@/lib/utils';
import ViewCounter from '@/components/ViewCounter';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import AiSummary from '@/components/AiSummary';

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return { title: '文章未找到' };
  const title = article.seo_title || article.title;
  const description = article.seo_description || article.excerpt || autoExcerpt(article.content, 160);
  const image = article.og_image || article.cover_image;
  const imageUrl = image ? absoluteUrl(image) : absoluteUrl('/og-default.jpg');
  return {
    title, description,
    authors: [{ name: article.author }],
    openGraph: {
      title, description, type: 'article',
      publishedTime: article.published_at ?? undefined,
      modifiedTime: article.updated_at,
      authors: [article.author],
      section: article.category_name ?? undefined,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [imageUrl] },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article || article.status !== 'published') notFound();

  // View count via client beacon (avoids counting SSR / bots)

  const [categories, tags, allTags, related] = await Promise.all([
    getCategories(),
    getArticleTags(article.id),
    getTags(),
    Promise.resolve(
      getArticles({ status: 'published', category_slug: article.category_slug, limit: 4 })
        .filter((a) => a.id !== article.id)
        .slice(0, 3)
    ),
  ]);
  const siteName    = getSetting('site_name') || '新闻站';
  const publishDate = article.published_at || article.created_at;

  return (
    <div className="min-h-screen bg-paper">
      <ViewCounter slug={slug} />
      <Suspense>
        <SiteHeader categories={categories} activeCategorySlug={article.category_slug} siteName={siteName} />
      </Suspense>

      <main className="max-w-[1280px] mx-auto px-4 md:px-8 py-8">
        {/* Two-column layout: article + sidebar */}
        <div className="flex gap-12 items-start">

          {/* Main article column */}
          <div className="flex-1 min-w-0">

            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs font-sans text-ink-muted mb-6 flex-wrap">
              <Link href="/" className="hover:text-accent">首页</Link>
              {article.category_name && (
                <><span className="opacity-30">/</span>
                <Link href={`/category/${article.category_slug}`} className="hover:text-accent">
                  {article.category_name}
                </Link></>
              )}
              <span className="opacity-30">/</span>
              <span className="text-ink-secondary line-clamp-1 max-w-[220px]">{article.title}</span>
            </nav>

            {/* Category badge */}
            {article.category_name && (
              <Link href={`/category/${article.category_slug}`}>
                <span className="inline-block bg-accent text-white font-sans font-medium mb-[11px]" style={{fontSize:11,padding:'3px 9px',borderRadius:4}}>
                  {article.category_name}
                </span>
              </Link>
            )}

            {/* Title */}
            <h1 className="font-serif text-[2rem] font-bold text-ink leading-[1.28] mb-[14px]">
              {article.title}
            </h1>

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-[7px] text-[12px] font-sans text-ink-muted mb-[20px] pb-[16px] border-b border-border">
              <span className="font-medium text-ink-secondary">{article.author}</span>
              <span className="opacity-30">·</span>
              <time dateTime={publishDate}>{formatDate(publishDate)}</time>
              <span className="opacity-30">·</span>
              <span>{readingTime(article.content)}</span>
              <span className="opacity-30">·</span>
              <span>{article.view_count} 次阅读</span>
            </div>

            {/* Cover image */}
            {article.cover_image && (
              <div className="relative aspect-[16/9] rounded overflow-hidden mb-8">
                <Image src={article.cover_image} alt={article.title} fill className="object-cover"
                  placeholder={article.cover_blur ? 'blur' : 'empty'}
                  blurDataURL={article.cover_blur || undefined}
                  priority />
              </div>
            )}

            {/* Excerpt / lead */}
            {article.excerpt && (
              <p className="font-serif text-[1.05rem] text-ink-secondary leading-[1.9] mb-[22px] italic border-l-[3px] border-accent pl-[17px]">
                {article.excerpt}
              </p>
            )}

            {/* Body */}
            <div className="article-body" dangerouslySetInnerHTML={{ __html: article.content }} />

            {/* Tags */}
            {tags.length > 0 && (
              <div className="mt-10 pt-8 border-t border-border">
                <p className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-3">标签</p>
                <div className="flex flex-wrap gap-2">
                  {tags.map((t) => (
                    <Link key={t.slug} href={`/tag/${t.slug}`}
                      className="font-sans text-sm text-ink-secondary border border-border rounded-full px-3 py-1 hover:border-accent hover:text-accent transition-colors">
                      #{t.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Share */}
            <div className="mt-10 pt-8 border-t border-border">
              <p className="font-sans text-sm font-medium text-ink-muted mb-3">分享文章</p>
              <div className="flex gap-3 flex-wrap">
                <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(absoluteUrl(`/article/${article.slug}`))}&text=${encodeURIComponent(article.title)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded font-sans text-sm text-ink-secondary hover:border-ink-secondary hover:text-ink transition-colors">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.259 5.631 5.905-5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                  分享到 X
                </a>
                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(absoluteUrl(`/article/${article.slug}`))}`}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded font-sans text-sm text-ink-secondary hover:border-ink-secondary hover:text-ink transition-colors">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  分享到 Facebook
                </a>
              </div>
            </div>

            {/* Related */}
            {related.length > 0 && (
              <section className="mt-16 pt-8 border-t border-border">
                <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-6">相关报道</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {related.map((a) => (
                    <Link key={a.id} href={`/article/${a.slug}`} className="group">
                      {a.cover_image && (
                        <div className="relative aspect-[16/10] rounded overflow-hidden bg-border mb-3">
                          <Image src={a.cover_image} alt={a.title} fill
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            placeholder={a.cover_blur ? 'blur' : 'empty'}
                            blurDataURL={a.cover_blur || undefined} />
                        </div>
                      )}
                      <h3 className="font-serif text-base font-bold text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2 mb-1">
                        {a.title}
                      </h3>
                      <span className="text-xs font-sans text-ink-muted">
                        {formatDate(a.published_at || a.created_at, 'MM月dd日')}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar — sticky, correct flex child */}
          <aside className="w-[240px] shrink-0 hidden lg:block" style={{ position: 'sticky', top: '92px', alignSelf: 'flex-start' }}>
            {/* AI Summary widget */}
            <AiSummary
              title={article.title}
              content={article.content}
              lead={article.excerpt}
              excerpt={article.excerpt}
              articleId={article.id}
            />

            {/* Hot tags */}
            <div className="bg-paper2 border border-border rounded-lg p-4 mb-3">
              <p className="font-sans text-xs font-bold uppercase tracking-widest text-ink-muted mb-3">热门标签</p>
              <div className="flex flex-wrap gap-1.5">
                {allTags.slice(0, 12).map((t) => (
                  <Link key={t.slug} href={`/tag/${t.slug}`}
                    className="font-sans text-xs text-ink-secondary border border-border rounded-full px-2.5 py-1 hover:border-accent hover:text-accent transition-colors">
                    #{t.name}
                  </Link>
                ))}
              </div>
            </div>

            {/* Related by tag */}
            {tags.length > 0 && (
              <div className="bg-paper2 border border-border rounded-lg p-4">
                <p className="font-sans text-xs font-bold uppercase tracking-widest text-ink-muted mb-3">同标签推荐</p>
                <div className="space-y-3">
                  {getArticles({ status: 'published', limit: 20 })
                    .filter(a => {
                      if (a.id === article.id) return false;
                      // Only show articles that share at least one tag with the current article
                      const articleTagIds = new Set(tags.map(t => t.id));
                      return getArticleTags(a.id).some(t => articleTagIds.has(t.id));
                    })
                    .slice(0, 4)
                    .map((a) => (
                      <Link key={a.id} href={`/article/${a.slug}`} className="group block">
                        <p className="font-serif text-xs font-bold text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2 mb-0.5">
                          {a.title}
                        </p>
                        <span className="text-[10px] font-sans text-ink-muted">
                          {formatDate(a.published_at || a.created_at, 'MM月dd日')}
                        </span>
                      </Link>
                    ))}
                </div>
              </div>
            )}
          </aside>

        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
