import Link from 'next/link';
import Image from 'next/image';
import { Suspense } from 'react';
import { getArticles, getCategories, getArticleCount, getSetting } from '@/lib/db';
import { formatDate, readingTime, autoExcerpt } from '@/lib/utils';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export const revalidate = 60;

const PER_PAGE = 20;

interface Props { searchParams: Promise<{ page?: string }> }

function HeroArticle({ article }: { article: ReturnType<typeof getArticles>[0] }) {
  const excerpt = article.excerpt || autoExcerpt(article.content, 140);
  return (
    <article className="group">
      <Link href={`/article/${article.slug}`} className="block">
        <div className="relative aspect-[16/9] md:aspect-[21/9] bg-border rounded overflow-hidden mb-4">
          {article.cover_image ? (
            <Image src={article.cover_image} alt={article.title} fill
              className="object-cover group-hover:scale-[1.02] transition-transform duration-500"
              placeholder={article.cover_blur ? 'blur' : 'empty'}
              blurDataURL={article.cover_blur || undefined}
              priority />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-stone-100 to-stone-200 dark:from-stone-800 dark:to-stone-700 flex items-center justify-center">
              <span className="text-ink-muted font-sans text-sm">暂无封面图</span>
            </div>
          )}
          {article.category_name && (
            <span className="absolute top-4 left-4 bg-accent text-white text-xs font-sans font-medium px-2.5 py-1 rounded">
              {article.category_name}
            </span>
          )}
        </div>
        <h1 className="font-serif text-[1.8rem] font-bold text-ink leading-[1.28] mb-[9px] group-hover:text-accent transition-colors">
          {article.title}
        </h1>
        {excerpt && <p className="font-serif text-[0.94rem] text-ink-secondary leading-[1.85] line-clamp-2 mb-[10px]">{excerpt}</p>}
        <div className="flex items-center gap-3 text-xs font-sans text-ink-muted">
          <span>{article.author}</span><span>·</span>
          <span>{formatDate(article.published_at || article.created_at)}</span><span>·</span>
          <span>{readingTime(article.content)}</span>
        </div>
      </Link>
    </article>
  );
}

function ArticleCard({ article }: { article: ReturnType<typeof getArticles>[0] }) {
  const excerpt = article.excerpt || autoExcerpt(article.content, 80);
  return (
    <article className="group border-b border-border pb-5 last:border-0">
      <Link href={`/article/${article.slug}`} className="flex gap-4">
        {article.cover_image && (
          <div className="relative flex-shrink-0 w-20 h-16 rounded overflow-hidden bg-border">
            <Image src={article.cover_image} alt={article.title} fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              placeholder={article.cover_blur ? 'blur' : 'empty'}
              blurDataURL={article.cover_blur || undefined} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          {article.category_name && <span className="text-xs font-sans font-medium text-accent mb-1 block">{article.category_name}</span>}
          <h3 className="font-serif font-bold text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2 mb-1 text-sm md:text-base">{article.title}</h3>
          {excerpt && <p className="text-xs font-sans text-ink-muted line-clamp-2 hidden md:block mb-1">{excerpt}</p>}
          <span className="text-xs font-sans text-ink-muted">{formatDate(article.published_at || article.created_at, 'MM月dd日')}</span>
        </div>
      </Link>
    </article>
  );
}

function ArticleGridCard({ article }: { article: ReturnType<typeof getArticles>[0] }) {
  const excerpt = article.excerpt || autoExcerpt(article.content, 80);
  return (
    <article className="group">
      <Link href={`/article/${article.slug}`} className="block">
        <div className="relative aspect-[16/10] rounded overflow-hidden bg-border mb-3">
          {article.cover_image ? (
            <Image src={article.cover_image} alt={article.title} fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              placeholder={article.cover_blur ? 'blur' : 'empty'}
              blurDataURL={article.cover_blur || undefined} />
          ) : <div className="w-full h-full bg-gradient-to-br from-stone-100 to-stone-200 dark:from-stone-800 dark:to-stone-700" />}
          {article.category_name && (
            <span className="absolute top-2.5 left-2.5 bg-accent/90 text-white text-xs font-sans font-medium px-2 py-0.5 rounded">{article.category_name}</span>
          )}
        </div>
        <h3 className="font-serif text-lg font-bold text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2 mb-2">{article.title}</h3>
        {excerpt && <p className="text-sm font-sans text-ink-muted line-clamp-2 mb-2">{excerpt}</p>}
        <div className="flex items-center gap-2 text-xs font-sans text-ink-muted">
          <span>{article.author}</span><span>·</span>
          <span>{formatDate(article.published_at || article.created_at, 'MM月dd日')}</span>
        </div>
      </Link>
    </article>
  );
}

export default async function HomePage({ searchParams }: Props) {
  const { page: pageStr = '1' } = await searchParams;
  const page  = Math.max(1, Number(pageStr) || 1);

  // Read layout config from settings (with safe defaults)
  const heroCount     = Math.max(1, Math.min(3,  Number(getSetting('home_hero_count'))     || 1));
  const sidebarCount  = Math.max(0, Math.min(10, Number(getSetting('home_sidebar_count'))  || 5));
  const featuredCount = Math.max(0, Math.min(6,  Number(getSetting('home_featured_count')) || 2));
  const gridCount     = Math.max(0, Math.min(18, Number(getSetting('home_grid_count'))     || 9));
  const listCount     = Math.max(0, Math.min(20, Number(getSetting('home_list_count'))     || 6));

  // Total needed on page 1: hero + sidebar + featured + grid + list
  // Featured and list share the same pool as sidebar/grid for simplicity
  const page1Need = heroCount + sidebarCount + featuredCount + gridCount + listCount;
  const fetchLimit = page === 1 ? Math.max(page1Need, 20) : 20;

  const total      = getArticleCount({ status: 'published' });
  const totalPages = Math.ceil(total / 20);
  const offset     = (page - 1) * 20;

  const [articles, categories] = await Promise.all([
    getArticles({ status: 'published', limit: fetchLimit, offset }),
    getCategories(),
  ]);
  const siteName = getSetting('site_name') || '新闻站';

  // Slice into zones (page 1 only)
  let pos = 0;
  const heroArticles     = page === 1 ? articles.slice(pos, pos += heroCount)     : [];
  const sidebarArticles  = page === 1 ? articles.slice(pos, pos += sidebarCount)  : [];
  const featuredArticles = page === 1 ? articles.slice(pos, pos += featuredCount) : [];
  const gridArticles     = page === 1 ? articles.slice(pos, pos += gridCount)     : articles;
  const listArticles     = page === 1 ? articles.slice(pos, pos += listCount)     : [];

  const hero = heroArticles[0];

  return (
    <div className="min-h-screen bg-paper">
      <Suspense><SiteHeader categories={categories} siteName={siteName} /></Suspense>
      <main className="max-w-[1280px] mx-auto px-4 md:px-8 py-8">
        {!hero ? (
          <div className="text-center py-24">
            <p className="font-serif text-2xl text-ink-muted mb-4">暂无已发布文章</p>
            <Link href="/admin" className="font-sans text-sm text-accent hover:underline">前往后台发布第一篇文章 →</Link>
          </div>
        ) : (
          <>
            {page === 1 ? (
              <>
                {/* ── Hero + Sidebar ── */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10 pb-10 border-b border-border">
                  <div className="lg:col-span-2"><HeroArticle article={hero} /></div>
                  {sidebarArticles.length > 0 && (
                    <aside>
                      <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-4 pb-2 border-b border-border">最新报道</h2>
                      <div className="space-y-5">{sidebarArticles.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
                    </aside>
                  )}
                </div>

                {/* ── Featured (2-col grid) ── */}
                {featuredArticles.length > 0 && (
                  <section className="mb-10 pb-10 border-b border-border">
                    <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-6 pb-2 border-b border-border">重点报道</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10">
                      {featuredArticles.map((a) => <ArticleGridCard key={a.id} article={a} />)}
                    </div>
                  </section>
                )}

                {/* ── Grid ── */}
                {gridArticles.length > 0 && (
                  <section className={listArticles.length > 0 ? 'mb-10 pb-10 border-b border-border' : ''}>
                    <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-6 pb-2 border-b border-border">更多文章</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
                      {gridArticles.map((a) => <ArticleGridCard key={a.id} article={a} />)}
                    </div>
                  </section>
                )}

                {/* ── List ── */}
                {listArticles.length > 0 && (
                  <section>
                    <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-4 pb-2 border-b border-border">深度阅读</h2>
                    <div className="space-y-0 divide-y divide-border">
                      {listArticles.map((a) => (
                        <article key={a.id} className="py-5 group">
                          <Link href={`/article/${a.slug}`} className="flex gap-5">
                            {a.cover_image && (
                              <div className="relative flex-shrink-0 w-[112px] h-[74px] rounded overflow-hidden bg-border">
                                <Image src={a.cover_image} alt={a.title} fill
                                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                                  placeholder={a.cover_blur ? 'blur' : 'empty'}
                                  blurDataURL={a.cover_blur || undefined} />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              {a.category_name && <span className="text-[10px] font-sans font-medium text-accent mb-[3px] block">{a.category_name}</span>}
                              <h3 className="font-serif text-[0.95rem] font-bold text-ink group-hover:text-accent transition-colors leading-[1.4] line-clamp-2 mb-1">{a.title}</h3>
                              {a.excerpt && <p className="text-[11px] font-sans text-ink-muted line-clamp-2 mb-1 leading-[1.6]">{a.excerpt || autoExcerpt(a.content, 80)}</p>}
                              <span className="text-[10px] font-sans text-ink-muted">{a.author} · {formatDate(a.published_at || a.created_at, 'yyyy年MM月dd日')}</span>
                            </div>
                          </Link>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
              </>
            ) : (
              <section>
                <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-6 pb-2 border-b border-border">所有文章 · 第 {page} 页</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
                  {articles.map((a) => <ArticleGridCard key={a.id} article={a} />)}
                </div>
              </section>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-12 pt-8 border-t border-border">
                {page > 1 && (
                  <Link href={`/?page=${page - 1}`} className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">← 上一页</Link>
                )}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                    const p = totalPages <= 7 ? i + 1 : page <= 4 ? i + 1 : page >= totalPages - 3 ? totalPages - 6 + i : page - 3 + i;
                    if (p < 1 || p > totalPages) return null;
                    return (
                      <Link key={p} href={`/?page=${p}`}
                        className={`w-9 h-9 flex items-center justify-center rounded font-sans text-sm transition-colors ${p === page ? 'bg-accent text-white' : 'border border-border hover:border-accent hover:text-accent'}`}>
                        {p}
                      </Link>
                    );
                  })}
                </div>
                {page < totalPages && (
                  <Link href={`/?page=${page + 1}`} className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">下一页 →</Link>
                )}
              </div>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
