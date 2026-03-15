import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getArticles, getCategories, getArticleCount, getSetting } from '@/lib/db';
import { formatDate, autoExcerpt } from '@/lib/utils';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

const PER_PAGE = 24;
interface Props { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cat = getCategories().find((c) => c.slug === slug);
  if (!cat) return { title: '栏目未找到' };
  return { title: cat.name, description: `${cat.name}栏目的最新报道` };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page: pageStr = '1' } = await searchParams;
  const page  = Math.max(1, Number(pageStr) || 1);
  const categories = getCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  const total      = getArticleCount({ status: 'published', category_slug: slug });
  const totalPages = Math.ceil(total / PER_PAGE);
  const articles   = getArticles({ status: 'published', category_slug: slug, limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  const siteName   = getSetting('site_name') || '新闻站';

  return (
    <div className="min-h-screen bg-paper">
      <Suspense><SiteHeader categories={categories} activeCategorySlug={slug} siteName={siteName} /></Suspense>
      <main className="max-w-[1280px] mx-auto px-4 md:px-8 py-8">
        <div className="mb-8">
          <p className="font-sans text-xs text-ink-muted uppercase tracking-widest mb-1">栏目</p>
          <h1 className="masthead-font text-4xl font-bold text-ink border-b-[3px] border-accent inline-block pb-1">{cat.name}</h1>
          <p className="font-sans text-sm text-ink-muted mt-2">共 {total} 篇文章{totalPages > 1 ? ` · 第 ${page} / ${totalPages} 页` : ''}</p>
        </div>
        {articles.length === 0 ? (
          <p className="font-serif text-lg text-ink-muted py-12 text-center">该栏目暂无文章</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {articles.map((a) => {
              const excerpt = a.excerpt || autoExcerpt(a.content, 80);
              return (
                <article key={a.id} className="group">
                  <Link href={`/article/${a.slug}`} className="block">
                    <div className="relative aspect-[16/10] rounded overflow-hidden bg-border mb-3">
                      {a.cover_image ? (
                        <Image src={a.cover_image} alt={a.title} fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          placeholder={a.cover_blur ? 'blur' : 'empty'}
                          blurDataURL={a.cover_blur || undefined} />
                      ) : <div className="w-full h-full bg-gradient-to-br from-stone-100 to-stone-200" />}
                    </div>
                    <h2 className="font-serif text-lg font-bold text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2 mb-2">{a.title}</h2>
                    {excerpt && <p className="text-sm font-sans text-ink-muted line-clamp-2 mb-2">{excerpt}</p>}
                    <div className="flex items-center gap-2 text-xs font-sans text-ink-muted">
                      <span>{a.author}</span><span>·</span>
                      <span>{formatDate(a.published_at || a.created_at, 'yyyy年MM月dd日')}</span>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-12 pt-8 border-t border-border">
            {page > 1 && <Link href={`/category/${slug}?page=${page-1}`} className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">← 上一页</Link>}
            <div className="flex items-center gap-1">
              {Array.from({length: Math.min(totalPages, 7)}, (_,i) => {
                const p = totalPages<=7?i+1:page<=4?i+1:page>=totalPages-3?totalPages-6+i:page-3+i;
                if(p<1||p>totalPages)return null;
                return <Link key={p} href={`/category/${slug}?page=${p}`} className={`w-9 h-9 flex items-center justify-center rounded font-sans text-sm transition-colors ${p===page?'bg-accent text-white':'border border-border hover:border-accent hover:text-accent'}`}>{p}</Link>;
              })}
            </div>
            {page < totalPages && <Link href={`/category/${slug}?page=${page+1}`} className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">下一页 →</Link>}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
