// Generated: 2026-03-14 12:00
import Link from 'next/link';
import { getArticles, getCategories } from '@/lib/db';
import { formatDateShort } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ status?: string; cat?: string }>;
}

export default async function ArticlesPage({ searchParams }: Props) {
  const { status = 'all', cat } = await searchParams;
  const [articles, categories] = await Promise.all([
    getArticles({
      status: (status === 'published' || status === 'draft') ? status : 'all',
      category_slug: cat,
      limit: 100,
    }),
    getCategories(),
  ]);

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-sans text-2xl font-bold text-ink">文章管理</h1>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-2 bg-accent text-white font-sans text-sm font-medium px-4 py-2.5 rounded hover:bg-accent-dark transition-colors"
        >
          <span className="text-lg leading-none">+</span>
          新建文章
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {([['all', '全部'], ['published', '已发布'], ['draft', '草稿']] as const).map(([val, label]) => (
          <Link
            key={val}
            href={`/admin/articles?status=${val}${cat ? `&cat=${cat}` : ''}`}
            className={`font-sans text-sm px-3 py-1.5 rounded border transition-colors ${
              status === val
                ? 'bg-ink text-white border-ink'
                : 'border-border text-ink-secondary hover:border-ink-secondary'
            }`}
          >
            {label}
          </Link>
        ))}
        <div className="w-px h-5 bg-border mx-1" />
        <Link href="/admin/articles" className="font-sans text-xs text-ink-muted hover:text-accent">
          清除筛选
        </Link>
      </div>

      {/* Table */}
      <div className="bg-paper rounded-lg border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-admin-bg border-b border-border">
              <th className="text-left font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-5 py-3.5">标题</th>
              <th className="text-left font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-4 py-3.5 hidden sm:table-cell">分类</th>
              <th className="text-left font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-4 py-3.5 hidden sm:table-cell">状态</th>
              <th className="text-left font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-4 py-3.5 hidden md:table-cell">时间</th>
              <th className="text-right font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-5 py-3.5">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {articles.map((a) => (
              <tr key={a.id} className="hover:bg-stone-50 dark:hover:bg-white/5 transition-colors">
                <td className="px-5 py-4">
                  <p className="font-sans text-sm font-medium text-ink line-clamp-1 mb-0.5">
                    {a.title}
                  </p>
                  <p className="font-sans text-xs text-ink-muted">/{a.slug}</p>
                </td>
                <td className="px-4 py-4 hidden sm:table-cell">
                  <span className="font-sans text-xs text-ink-muted">
                    {a.category_name ?? '—'}
                  </span>
                </td>
                <td className="px-4 py-4 hidden sm:table-cell">
                  <span className={`inline-block font-sans text-xs px-2 py-0.5 rounded-full font-medium ${
                    a.status === 'published'
                      ? 'bg-green-50 text-green-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}>
                    {a.status === 'published' ? '已发布' : '草稿'}
                  </span>
                </td>
                <td className="px-4 py-4 hidden md:table-cell font-sans text-xs text-ink-muted">
                  {formatDateShort(a.updated_at)}
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {a.status === 'published' && (
                      <Link
                        href={`/article/${a.slug}`}
                        target="_blank"
                        className="font-sans text-xs text-ink-muted hover:text-accent transition-colors"
                      >
                        预览
                      </Link>
                    )}
                    <Link
                      href={`/admin/articles/${a.id}/edit`}
                      className="font-sans text-xs bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/15 text-ink px-3 py-1.5 rounded transition-colors"
                    >
                      编辑
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {articles.length === 0 && (
          <div className="text-center py-16">
            <p className="font-sans text-sm text-ink-muted mb-3">暂无文章</p>
            <Link href="/admin/articles/new" className="font-sans text-sm text-accent hover:underline">
              创建第一篇文章
            </Link>
          </div>
        )}
      </div>

      <p className="font-sans text-xs text-ink-muted mt-3 text-right">
        共 {articles.length} 篇文章
      </p>
    </div>
  );
}
