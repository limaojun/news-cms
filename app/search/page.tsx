// Generated: 2026-03-14 13:00
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense } from 'react';
import { searchArticles, getCategories } from '@/lib/db';
import { formatDate, autoExcerpt } from '@/lib/utils';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

interface Props {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  if (!q) return { title: '搜索' };
  return { title: `"${q}" 的搜索结果`, robots: { index: false } };
}

async function SearchResults({ q, page }: { q: string; page: number }) {
  const PER_PAGE = 15;
  const offset = (page - 1) * PER_PAGE;
  const results = searchArticles(q, PER_PAGE + 1, offset);
  const hasMore = results.length > PER_PAGE;
  const items = results.slice(0, PER_PAGE);

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="font-serif text-xl text-ink-muted mb-2">未找到与"{q}"相关的文章</p>
        <p className="font-sans text-sm text-ink-muted">请尝试其他关键词，或浏览下方分类</p>
      </div>
    );
  }

  return (
    <>
      <p className="font-sans text-sm text-ink-muted mb-6">
        找到 {items.length}{hasMore ? '+' : ''} 篇相关文章
      </p>

      <div className="space-y-0 divide-y divide-border">
        {items.map((article) => {
          const excerpt = article.excerpt || autoExcerpt(article.content, 100);
          // snippet may contain <mark> tags from FTS5
          const highlightedSnippet = article.snippet || excerpt;

          return (
            <article key={article.id} className="py-6 group">
              <Link href={`/article/${article.slug}`} className="flex gap-5">
                {/* Thumbnail */}
                {article.cover_image && (
                  <div className="relative flex-shrink-0 w-28 h-20 md:w-36 md:h-24 rounded overflow-hidden bg-border">
                    <Image src={article.cover_image} alt={article.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  {/* Category + date */}
                  <div className="flex items-center gap-2 mb-1.5">
                    {article.category_name && (
                      <span className="font-sans text-xs font-medium text-accent">{article.category_name}</span>
                    )}
                    <span className="font-sans text-xs text-ink-muted">
                      {formatDate(article.published_at || article.created_at, 'yyyy年MM月dd日')}
                    </span>
                  </div>

                  {/* Title — highlight matching terms */}
                  <h2 className="font-serif text-lg md:text-xl font-bold text-ink group-hover:text-accent transition-colors leading-snug mb-2 line-clamp-2">
                    {article.title}
                  </h2>

                  {/* Snippet with highlights */}
                  <p
                    className="font-sans text-sm text-ink-muted line-clamp-2 [[&_mark]:bg-yellow-100 [&_mark]:text-ink_mark]:bg-yellow-100 dark:[[&_mark]:bg-yellow-100 [&_mark]:text-ink_mark]:bg-yellow-900/40 [[&_mark]:bg-yellow-100 [&_mark]:text-ink_mark]:text-ink [&_mark]:rounded-sm [&_mark]:px-0.5"
                    dangerouslySetInnerHTML={{ __html: highlightedSnippet }}
                  />
                </div>
              </Link>
            </article>
          );
        })}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-center gap-3 mt-10 pt-6 border-t border-border">
        {page > 1 && (
          <Link
            href={`/search?q=${encodeURIComponent(q)}&page=${page - 1}`}
            className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-ink-secondary transition-colors"
          >
            ← 上一页
          </Link>
        )}
        <span className="font-sans text-sm text-ink-muted">第 {page} 页</span>
        {hasMore && (
          <Link
            href={`/search?q=${encodeURIComponent(q)}&page=${page + 1}`}
            className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-ink-secondary transition-colors"
          >
            下一页 →
          </Link>
        )}
      </div>
    </>
  );
}

export default async function SearchPage({ searchParams }: Props) {
  const { q = '', page: pageStr = '1' } = await searchParams;
  const page = Math.max(1, Number(pageStr) || 1);
  const categories = getCategories();

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader categories={categories} />

      <main className="max-w-[1280px] mx-auto px-4 md:px-8 py-8">
        <div className="max-w-3xl mx-auto">
          {/* Heading */}
          <div className="mb-8">
            {q ? (
              <>
                <p className="font-sans text-xs text-ink-muted uppercase tracking-widest mb-1">搜索结果</p>
                <h1 className="font-serif text-3xl font-bold text-ink">
                  "{q}"
                </h1>
              </>
            ) : (
              <h1 className="font-serif text-3xl font-bold text-ink">搜索</h1>
            )}
          </div>

          {/* Results */}
          {q ? (
            <Suspense fallback={<div className="py-16 text-center font-sans text-ink-muted">搜索中…</div>}>
              <SearchResults q={q} page={page} />
            </Suspense>
          ) : (
            <div className="py-16 text-center">
              <p className="font-sans text-sm text-ink-muted">请在顶部搜索框输入关键词</p>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
