// Generated: 2026-03-14 15:00
'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface QueueItem {
  id: number;
  article_id: number;
  article_slug: string;
  platform: string;
  status: string;
  scheduled_at: string;
  sent_at: string | null;
  custom_text: string;
  platform_msg_id: string;
  error_msg: string;
  retry_count: number;
  created_at: string;
  article_title?: string;
}

interface Stats {
  pending: number;
  processing: number;
  sent: number;
  failed: number;
  cancelled: number;
}

const PLATFORM_META: Record<string, { label: string; color: string }> = {
  twitter:  { label: 'X',        color: '#000' },
  telegram: { label: 'Telegram', color: '#229ED9' },
  facebook: { label: 'Facebook', color: '#1877F2' },
};

const STATUS_STYLE: Record<string, string> = {
  pending:    'bg-amber-50 text-amber-700',
  processing: 'bg-blue-50 text-blue-700',
  sent:       'bg-green-50 text-green-700',
  failed:     'bg-red-50 text-red-700',
  cancelled:  'bg-stone-100 text-stone-500',
};
const STATUS_LABEL: Record<string, string> = {
  pending:'待发布', processing:'发布中', sent:'已发布', failed:'失败', cancelled:'已取消',
};

export default function SocialPage() {
  const [items, setItems]       = useState<QueueItem[]>([]);
  const [stats, setStats]       = useState<Stats | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading]   = useState(true);
  const [working, setWorking]   = useState(false);
  const [workerResult, setWorkerResult] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [qRes, sRes] = await Promise.all([
        fetch(`/api/social/queue?status=${statusFilter}&limit=100`),
        fetch('/api/social/queue?stats=1'),
      ]);
      setItems(await qRes.json());
      setStats(await sRes.json());
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const runWorker = async () => {
    setWorking(true); setWorkerResult('');
    try {
      const res = await fetch('/api/social/worker', { method: 'POST' });
      const json = await res.json();
      setWorkerResult(`处理 ${json.processed} 条 · 成功 ${json.succeeded} · 失败 ${json.failed}`);
      fetchData();
    } finally {
      setWorking(false);
    }
  };

  const handleAction = async (id: number, action: 'retry' | 'cancel' | 'delete') => {
    if (action === 'retry') {
      await fetch(`/api/social/queue/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'retry' }),
      });
    } else {
      await fetch(`/api/social/queue/${id}`, { method: 'DELETE' });
    }
    fetchData();
  };

  const genStatic = async () => {
    const res = await fetch('/api/static-gen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ all: true }),
    });
    const json = await res.json();
    setWorkerResult(`静态 HTML 生成：${json.succeeded}/${json.total} 成功`);
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-sans text-2xl font-bold text-ink">社交媒体发布</h1>
          <p className="font-sans text-sm text-ink-muted mt-0.5">队列管理 · 定时发布 · 状态追踪</p>
        </div>
        <div className="flex gap-2">
          <button onClick={genStatic}
            className="font-sans text-sm px-3 py-2 border border-border rounded hover:border-ink-secondary transition-colors text-ink-secondary">
            生成静态 HTML
          </button>
          <button onClick={runWorker} disabled={working}
            className="inline-flex items-center gap-2 bg-accent text-white font-sans text-sm font-medium px-4 py-2 rounded hover:bg-accent-dark transition-colors disabled:opacity-50">
            {working ? '处理中…' : '▶ 立即处理队列'}
          </button>
        </div>
      </div>

      {/* Worker result */}
      {workerResult && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-700 text-sm font-sans px-4 py-2.5 rounded-lg">
          {workerResult}
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-5 gap-3 mb-6">
          {[
            { key: 'pending',    label: '待发布', color: 'text-amber-700 bg-amber-50 border-amber-200' },
            { key: 'processing', label: '发布中', color: 'text-blue-700 bg-blue-50 border-blue-200' },
            { key: 'sent',       label: '已发布', color: 'text-green-700 bg-green-50 border-green-200' },
            { key: 'failed',     label: '失败',   color: 'text-red-700 bg-red-50 border-red-200' },
            { key: 'cancelled',  label: '已取消', color: 'text-stone-500 bg-stone-50 border-stone-200' },
          ].map(({ key, label, color }) => (
            <button key={key} onClick={() => setStatusFilter(key === statusFilter ? 'all' : key)}
              className={`border rounded-lg p-3 text-center transition-all ${color} ${statusFilter === key ? 'ring-2 ring-offset-1 ring-current' : ''}`}>
              <p className="font-sans text-2xl font-bold">{(stats as Record<string,number>)[key]}</p>
              <p className="font-sans text-xs mt-0.5">{label}</p>
            </button>
          ))}
        </div>
      )}

      {/* Cron setup hint */}
      <div className="mb-6 bg-stone-50 border border-border rounded-lg p-4 font-sans text-xs text-ink-muted">
        <p className="font-semibold text-ink-secondary mb-1">自动处理队列（选择一种）</p>
        <p>① Vercel Cron — 在 <code className="bg-stone-100 px-1 rounded">vercel.json</code> 中加：
          <code className="bg-stone-100 px-1 rounded ml-1">{`"crons": [{"path":"/api/social/worker","schedule":"*/5 * * * *"}]`}</code>
        </p>
        <p className="mt-1">② VPS cron — <code className="bg-stone-100 px-1 rounded">*/5 * * * * curl -s https://your-domain.com/api/social/worker</code></p>
        <p className="mt-1">③ 也可点击右上角「立即处理队列」手动触发</p>
      </div>

      {/* Queue table */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <span className="font-sans text-sm font-semibold text-ink">
            {statusFilter === 'all' ? '全部' : STATUS_LABEL[statusFilter]} · {items.length} 条
          </span>
          <div className="flex gap-1.5">
            {['all','pending','sent','failed'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`font-sans text-xs px-2.5 py-1 rounded transition-colors ${
                  statusFilter === s ? 'bg-ink text-white' : 'border border-border text-ink-muted hover:border-ink-muted'
                }`}>
                {s === 'all' ? '全部' : STATUS_LABEL[s]}
              </button>
            ))}
            <button onClick={fetchData} className="font-sans text-xs px-2.5 py-1 border border-border rounded text-ink-muted hover:border-ink-muted">
              ↻
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center font-sans text-sm text-ink-muted">加载中…</div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-sans text-sm text-ink-muted">暂无发布记录</p>
            <p className="font-sans text-xs text-ink-muted mt-1">在文章编辑页右侧「社交媒体发布」面板添加</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-admin-bg border-b border-border">
                <th className="text-left font-sans text-xs text-ink-muted px-5 py-3">平台</th>
                <th className="text-left font-sans text-xs text-ink-muted px-5 py-3 hidden md:table-cell">文章</th>
                <th className="text-left font-sans text-xs text-ink-muted px-5 py-3">状态</th>
                <th className="text-left font-sans text-xs text-ink-muted px-5 py-3 hidden lg:table-cell">计划时间</th>
                <th className="text-left font-sans text-xs text-ink-muted px-5 py-3 hidden lg:table-cell">重试</th>
                <th className="text-right font-sans text-xs text-ink-muted px-5 py-3">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map(item => {
                const meta = PLATFORM_META[item.platform];
                return (
                  <tr key={item.id} className="hover:bg-stone-50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3.5">
                      <span className="inline-block font-sans text-[10px] font-bold text-white px-1.5 py-0.5 rounded"
                        style={{ background: meta?.color || '#666' }}>
                        {meta?.label || item.platform}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 hidden md:table-cell">
                      {item.article_id ? (
                        <Link href={`/admin/articles/${item.article_id}/edit`}
                          className="font-sans text-xs text-ink hover:text-accent line-clamp-1 max-w-[200px] block">
                          {item.article_title || item.article_slug}
                        </Link>
                      ) : <span className="text-ink-muted text-xs">—</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <div>
                        <span className={`font-sans text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[item.status] || ''}`}>
                          {STATUS_LABEL[item.status] || item.status}
                        </span>
                        {item.error_msg && (
                          <p className="font-sans text-[10px] text-red-600 mt-0.5 line-clamp-1 max-w-[200px]" title={item.error_msg}>
                            {item.error_msg}
                          </p>
                        )}
                        {item.status === 'sent' && item.platform_msg_id && (
                          <p className="font-sans text-[10px] text-ink-muted mt-0.5">ID: {item.platform_msg_id}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 hidden lg:table-cell font-sans text-xs text-ink-muted">
                      {item.status === 'sent' && item.sent_at
                        ? item.sent_at.slice(0, 16)
                        : item.scheduled_at.slice(0, 16)}
                    </td>
                    <td className="px-5 py-3.5 hidden lg:table-cell font-sans text-xs text-ink-muted">
                      {item.retry_count > 0 ? `${item.retry_count} 次` : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {item.status === 'failed' && (
                          <button onClick={() => handleAction(item.id, 'retry')}
                            className="font-sans text-xs text-blue-600 hover:text-blue-800 transition-colors">
                            重试
                          </button>
                        )}
                        {item.status === 'pending' && (
                          <button onClick={() => handleAction(item.id, 'cancel')}
                            className="font-sans text-xs text-amber-600 hover:text-amber-800 transition-colors">
                            取消
                          </button>
                        )}
                        {['sent','cancelled'].includes(item.status) && (
                          <button onClick={() => handleAction(item.id, 'delete')}
                            className="font-sans text-xs text-stone-400 hover:text-red-500 transition-colors">
                            删除
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
