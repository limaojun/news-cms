// Generated: 2026-03-14 15:00
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Alert {
  id: number;
  ip: string;
  article_id: number | null;
  article_title: string;
  gen_count: number;
  is_read: number;
  created_at: string;
}

function maskIp(ip: string): string {
  // Show first two octets only: 192.168.x.x
  const parts = ip.split('.');
  if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
  // IPv6 - show first group only
  return ip.slice(0, 8) + '…';
}

export default function AiAlertPanel({ initialUnread }: { initialUnread: number }) {
  const [alerts, setAlerts]   = useState<Alert[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(initialUnread > 0);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/ai-alerts');
      setAlerts(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (expanded) fetchAlerts();
  }, [expanded]);

  const markAllRead = async () => {
    await fetch('/api/admin/ai-alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_all_read' }),
    });
    setAlerts(prev => prev.map(a => ({ ...a, is_read: 1 })));
  };

  const markRead = async (id: number) => {
    await fetch('/api/admin/ai-alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, is_read: 1 } : a));
  };

  const unread = alerts.filter(a => a.is_read === 0).length;

  return (
    <div className="bg-white rounded-lg border border-border overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-5 py-4 border-b border-border hover:bg-stone-50 dark:hover:bg-white/5 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-amber-600">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <span className="font-sans text-sm font-semibold text-ink">AI 速读异常记录</span>
          {unread > 0 && (
            <span className="bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </div>
        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          className={`text-ink-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {expanded && (
        <div>
          {/* Explanation */}
          <div className="px-5 py-3 bg-amber-50 border-b border-amber-100 text-xs font-sans text-amber-800 leading-relaxed">
            以下记录来自触发每日限制（2次/IP）后通过验证码继续生成的用户。这些是正常行为，验证码机制已生效；但高频 IP 值得关注。
          </div>

          {/* Actions */}
          {alerts.length > 0 && unread > 0 && (
            <div className="px-5 py-2.5 border-b border-border flex items-center justify-between">
              <span className="font-sans text-xs text-ink-muted">共 {alerts.length} 条，{unread} 条未读</span>
              <button
                onClick={markAllRead}
                className="font-sans text-xs text-ink-muted hover:text-accent transition-colors"
              >
                全部标为已读
              </button>
            </div>
          )}

          {/* List */}
          {loading ? (
            <div className="px-5 py-8 text-center font-sans text-sm text-ink-muted">加载中…</div>
          ) : alerts.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="font-sans text-sm text-ink-muted">暂无异常记录</p>
              <p className="font-sans text-xs text-ink-muted mt-1">当用户绕过频率限制时，记录会出现在这里</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="bg-admin-bg">
                  <th className="text-left font-sans text-xs font-medium text-ink-muted px-5 py-3">IP 地址</th>
                  <th className="text-left font-sans text-xs font-medium text-ink-muted px-5 py-3 hidden md:table-cell">文章</th>
                  <th className="text-left font-sans text-xs font-medium text-ink-muted px-5 py-3">时间</th>
                  <th className="text-center font-sans text-xs font-medium text-ink-muted px-5 py-3">生成次数</th>
                  <th className="text-right font-sans text-xs font-medium text-ink-muted px-5 py-3">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {alerts.map(a => (
                  <tr key={a.id} className={`transition-colors ${a.is_read ? 'hover:bg-stone-50 dark:hover:bg-white/5' : 'bg-amber-50/40 hover:bg-amber-50'}`}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        {!a.is_read && (
                          <div className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                        )}
                        <code className="font-mono text-xs text-ink-secondary">{maskIp(a.ip)}</code>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 hidden md:table-cell">
                      {a.article_id ? (
                        <Link href={`/admin/articles/${a.article_id}/edit`}
                          className="font-sans text-xs text-ink hover:text-accent line-clamp-1 max-w-[200px] block">
                          {a.article_title || `文章 #${a.article_id}`}
                        </Link>
                      ) : (
                        <span className="font-sans text-xs text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-sans text-xs text-ink-muted whitespace-nowrap">
                      {a.created_at.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full ${
                        a.gen_count > 5
                          ? 'bg-red-100 text-red-700'
                          : a.gen_count > 3
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-stone-100 text-stone-600'
                      }`}>
                        {a.gen_count} 次
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {!a.is_read && (
                        <button
                          onClick={() => markRead(a.id)}
                          className="font-sans text-xs text-ink-muted hover:text-accent transition-colors"
                        >
                          标为已读
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
