// Generated: 2026-03-14 15:00
import Link from 'next/link';
import { getStats, countUnreadAiAlerts } from '@/lib/db';
import { formatDateShort } from '@/lib/utils';
import AiAlertPanel from '@/components/AiAlertPanel';

export const dynamic = 'force-dynamic';

function StatCard({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="bg-paper rounded-lg border border-border p-5">
      <p className="font-sans text-xs text-ink-muted uppercase tracking-wider mb-1">{label}</p>
      <p className="font-sans text-3xl font-bold text-ink">{value}</p>
      {sub && <p className="font-sans text-xs text-ink-muted mt-1">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const stats = getStats();
  const unreadAlerts = countUnreadAiAlerts();

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-sans text-2xl font-bold text-ink">仪表盘</h1>
          <p className="font-sans text-sm text-ink-muted mt-1">欢迎回来</p>
        </div>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-2 bg-accent text-white font-sans text-sm font-medium px-4 py-2.5 rounded hover:bg-accent-dark transition-colors"
        >
          <span className="text-lg leading-none">+</span>
          新建文章
        </Link>
      </div>

      {/* AI Abuse Alert Banner */}
      {unreadAlerts > 0 && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <div>
              <p className="font-sans text-sm font-semibold text-amber-900">
                有 {unreadAlerts} 条 AI 速读异常使用记录
              </p>
              <p className="font-sans text-xs text-amber-700 mt-0.5">
                有用户在触发频率限制后通过验证继续生成，请查看详情
              </p>
            </div>
          </div>
          <a href="#ai-alerts" className="font-sans text-xs font-medium text-amber-800 border border-amber-300 rounded px-3 py-1.5 hover:bg-amber-100 transition-colors whitespace-nowrap">
            查看详情 ↓
          </a>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="文章总数" value={stats.totalArticles} />
        <StatCard label="已发布" value={stats.published} />
        <StatCard label="草稿" value={stats.drafts} />
        <StatCard label="总阅读量" value={stats.totalViews.toLocaleString()} />
      </div>

      {/* Recent articles */}
      <div className="bg-paper rounded-lg border border-border overflow-hidden mb-6">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-sans text-sm font-semibold text-ink">最近文章</h2>
          <Link href="/admin/articles" className="font-sans text-xs text-accent hover:underline">
            查看全部
          </Link>
        </div>
        <table className="w-full">
          <thead>
            <tr className="bg-admin-bg">
              <th className="text-left font-sans text-xs text-ink-muted px-5 py-3">标题</th>
              <th className="text-left font-sans text-xs text-ink-muted px-5 py-3 hidden sm:table-cell">状态</th>
              <th className="text-left font-sans text-xs text-ink-muted px-5 py-3 hidden md:table-cell">创建时间</th>
              <th className="text-right font-sans text-xs text-ink-muted px-5 py-3">阅读</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(stats.recent as { id: number; title: string; status: string; created_at: string; view_count: number }[]).map((a) => (
              <tr key={a.id} className="hover:bg-stone-50 dark:hover:bg-white/5 transition-colors">
                <td className="px-5 py-3.5">
                  <Link href={`/admin/articles/${a.id}/edit`} className="font-sans text-sm text-ink hover:text-accent line-clamp-1 block max-w-[280px]">
                    {a.title}
                  </Link>
                </td>
                <td className="px-5 py-3.5 hidden sm:table-cell">
                  <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${
                    a.status === 'published' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {a.status === 'published' ? '已发布' : '草稿'}
                  </span>
                </td>
                <td className="px-5 py-3.5 hidden md:table-cell font-sans text-xs text-ink-muted">
                  {formatDateShort(a.created_at)}
                </td>
                <td className="px-5 py-3.5 text-right font-sans text-xs text-ink-muted">
                  {a.view_count}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {stats.recent.length === 0 && (
          <div className="text-center py-10">
            <p className="font-sans text-sm text-ink-muted">还没有文章，</p>
            <Link href="/admin/articles/new" className="font-sans text-sm text-accent hover:underline">立即创建第一篇</Link>
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="bg-paper rounded-lg border border-border p-5 mb-6">
        <h2 className="font-sans text-sm font-semibold text-ink mb-4">快捷操作</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/articles/new" className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">
            ＋ 新建文章
          </Link>
          <Link href="/admin/media" className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">
            ↑ 上传图片
          </Link>
          <Link href="/admin/settings" className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">
            ⊙ 站点设置
          </Link>
          <Link href="/" target="_blank" className="font-sans text-sm px-4 py-2 border border-border rounded hover:border-accent hover:text-accent transition-colors">
            ↗ 查看前台
          </Link>
        </div>
      </div>

      {/* AI Abuse Alert Panel */}
      <div id="ai-alerts">
        <AiAlertPanel initialUnread={unreadAlerts} />
      </div>
    </div>
  );
}
