import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTagBySlug, getArticlesByTag, getArticlesByTagCount, getCategories, getTags, getSetting } from '@/lib/db';
import { formatDate, autoExcerpt } from '@/lib/utils';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

const PER_PAGE = 20;
interface Props { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tag = getTagBySlug(slug);
  if (!tag) return { title: '标签未找到' };
  return { title: `#${tag.name}`, description: `浏览"${tag.name}"标签下的所有文章` };
}

export default async function TagPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page: pageStr = '1' } = await searchParams;
  const page  = Math.max(1, Number(pageStr) || 1);
  const [tag, categories] = await Promise.all([getTagBySlug(slug), getCategories()]);
  if (!tag) notFound();

  const total      = getArticlesByTagCount(slug);
  const totalPages = Math.ceil(total / PER_PAGE);
  const articles   = getArticlesByTag(slug, PER_PAGE, (page - 1) * PER_PAGE);
  const allTags    = getTags().slice(0, 30);
  const siteName   = getSetting('site_name') || '新闻站';

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader categories={categories} siteName={siteName} />
      <main className="max-w-[1280px] mx-auto px-4 md:px-8 py-8">
        <div className="max-w-3xl mx-auto mb-8">
          <p className="font-sans text-xs text-ink-muted uppercase tracking-widest mb-1">标签</p>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-ink mb-1">#{tag.name}</h1>
          <p className="font-sans text-sm text-ink-muted">共 {total} 篇文章{totalPages > 1 ? ` · 第 ${page} / ${totalPages} 页` : ''}</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-10 max-w-5xl mx-auto">
          <div className="flex-1 min-w-0 divide-y divide-border">
            {articles.length === 0 ? (
              <p className="font-serif text-lg text-ink-muted py-12 text-center">该标签下暂无文章</p>
            ) : articles.map((a) => {
              const excerpt = a.excerpt || autoExcerpt(a.content, 90);
              return (
                <article key={a.id} className="py-5 group">
                  <Link href={`/article/${a.slug}`} className="flex gap-4">
                    {a.cover_image && (
                      <div className="relative flex-shrink-0 w-28 h-20 rounded overflow-hidden bg-border">
                        <Image src={a.cover_image} alt={a.title} fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          placeholder={a.cover_blur ? 'blur' : 'empty'}
                          blurDataURL={a.cover_blur || undefined} />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      {a.category_name && <span className="font-sans text-xs font-medium text-accent block mb-1">{a.category_name}</span>}
                      <h2 className="font-serif text-lg font-bold text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2 mb-1.5">{a.title}</h2>
                      {excerpt && <p className="font-sans text-sm text-ink-muted line-clamp-2 hidden md:block mb-1.5">{excerpt}</p>}
                      <span className="font-sans text-xs text-ink-muted">{formatDate(a.published_at || a.created_at, 'yyyy年MM月dd日')}</span>
                    </div>
                  </Link>
                </article>
              );
            })}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-8">
                {page > 1 && <Link href={`/tag/${slug}?page=${page-1}`} className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">← 上一页</Link>}
                <div className="flex items-center gap-1">
                  {Array.from({length: Math.min(totalPages,7)},(_,i)=>{
                    const p=totalPages<=7?i+1:page<=4?i+1:page>=totalPages-3?totalPages-6+i:page-3+i;
                    if(p<1||p>totalPages)return null;
                    return <Link key={p} href={`/tag/${slug}?page=${p}`} className={`w-9 h-9 flex items-center justify-center rounded font-sans text-sm transition-colors ${p===page?'bg-accent text-white':'border border-border hover:border-accent hover:text-accent'}`}>{p}</Link>;
                  })}
                </div>
                {page < totalPages && <Link href={`/tag/${slug}?page=${page+1}`} className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">下一页 →</Link>}
              </div>
            )}
          </div>

          <aside className="w-full lg:w-56 xl:w-64 shrink-0">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-4 pb-2 border-b border-border">所有标签</h2>
            <div className="flex flex-wrap gap-2">
              {allTags.map((t) => (
                <Link key={t.slug} href={`/tag/${t.slug}`}
                  className={`font-sans text-xs px-2.5 py-1 rounded-full border transition-colors ${t.slug === slug ? 'bg-ink text-white border-ink' : 'text-ink-secondary border-border hover:border-accent hover:text-accent'}`}>
                  {t.name}
                  {t.article_count ? <span className="ml-1 opacity-60">{t.article_count}</span> : null}
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
