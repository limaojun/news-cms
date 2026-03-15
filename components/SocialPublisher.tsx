// Generated: 2026-03-14 15:00
'use client';

import { useState, useEffect } from 'react';

interface Props {
  articleId?: number;
  articleSlug?: string;
  articleTitle?: string;
  articleExcerpt?: string;
}

interface QueueItem {
  id: number;
  platform: string;
  status: string;
  scheduled_at: string;
  custom_text: string;
  error_msg: string;
  sent_at: string | null;
  platform_msg_id: string;
}

const PLATFORM_META: Record<string, { label: string; color: string; icon: string; limit: number }> = {
  twitter:  { label: 'X (Twitter)', color: '#000',      icon: 'X',  limit: 230 },
  telegram: { label: 'Telegram',    color: '#229ED9',   icon: 'TG', limit: 900 },
  facebook: { label: 'Facebook',    color: '#1877F2',   icon: 'FB', limit: 500 },
};

function PlatformBadge({ platform, status }: { platform: string; status: string }) {
  const meta = PLATFORM_META[platform];
  const statusColor: Record<string, string> = {
    pending:    'bg-amber-100 text-amber-800',
    processing: 'bg-blue-100 text-blue-800',
    sent:       'bg-green-100 text-green-800',
    failed:     'bg-red-100 text-red-800',
    cancelled:  'bg-stone-100 text-stone-500',
  };
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-sans text-[10px] font-bold px-1.5 py-0.5 rounded text-white"
        style={{ background: meta?.color || '#666' }}>
        {meta?.icon || platform}
      </span>
      <span className={`font-sans text-[10px] font-medium px-1.5 py-0.5 rounded-full ${statusColor[status] || 'bg-stone-100 text-stone-600'}`}>
        {{ pending:'待发布', processing:'发布中', sent:'已发布', failed:'失败', cancelled:'已取消' }[status] || status}
      </span>
    </div>
  );
}

export default function SocialPublisher({ articleId, articleSlug, articleTitle, articleExcerpt }: Props) {
  const [queue, setQueue]             = useState<QueueItem[]>([]);
  const [loading, setLoading]         = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [error, setError]             = useState('');
  const [success, setSuccess]         = useState('');
  const [expanded, setExpanded]       = useState(false);

  // Form state
  const [platforms, setPlatforms]     = useState<string[]>([]);
  const [scheduledAt, setScheduledAt] = useState('');
  const [customText, setCustomText]   = useState('');
  const [activeLimit, setActiveLimit] = useState(900);

  // Set default scheduled time to +10 minutes
  useEffect(() => {
    const d = new Date(Date.now() + 10 * 60 * 1000);
    d.setSeconds(0, 0);
    setScheduledAt(d.toISOString().slice(0, 16));
  }, []);

  // Update char limit based on most restrictive platform
  useEffect(() => {
    if (platforms.length === 0) { setActiveLimit(900); return; }
    setActiveLimit(Math.min(...platforms.map(p => PLATFORM_META[p]?.limit ?? 900)));
  }, [platforms]);

  const fetchQueue = async () => {
    if (!articleId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/social/queue?status=all&limit=20`);
      const all: QueueItem[] = await res.json();
      // Filter to this article's items (API doesn't filter by article yet)
      // We'd need to add article_id filter to API - for now show all recent
      setQueue(all.filter(q => q.article_slug === articleSlug).slice(0, 10));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (expanded && articleId) fetchQueue(); }, [expanded, articleId]);

  const togglePlatform = (p: string) => {
    setPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  };

  const handleSubmit = async () => {
    if (!articleId) { setError('请先保存文章'); return; }
    if (platforms.length === 0) { setError('请至少选择一个平台'); return; }
    if (!scheduledAt) { setError('请设置发布时间'); return; }

    setSubmitting(true); setError(''); setSuccess('');
    try {
      const res = await fetch('/api/social/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          article_id:   articleId,
          article_slug: articleSlug,
          platforms,
          scheduled_at: new Date(scheduledAt).toISOString(),
          custom_text:  customText,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '添加失败');
      setSuccess(`已加入发布队列：${platforms.map(p => PLATFORM_META[p]?.label).join('、')}`);
      setPlatforms([]);
      setCustomText('');
      fetchQueue();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: number) => {
    await fetch(`/api/social/queue/${id}`, { method: 'DELETE' });
    fetchQueue();
  };

  const handleRetry = async (id: number) => {
    await fetch(`/api/social/queue/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'retry' }),
    });
    fetchQueue();
  };

  const triggerWorker = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/social/worker', { method: 'POST' });
      const json = await res.json();
      setSuccess(`Worker: 处理 ${json.processed} 条，成功 ${json.succeeded} 条`);
      fetchQueue();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-paper border border-border rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-2 px-4 py-3 border-b border-border hover:bg-paper2 transition-colors text-left"
      >
        <div className="flex gap-1">
          {['#000','#229ED9','#1877F2'].map((c, i) => (
            <div key={i} className="w-3.5 h-3.5 rounded-sm" style={{ background: c }} />
          ))}
        </div>
        <span className="font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted flex-1">
          社交媒体发布
        </span>
        {queue.filter(q => q.status === 'pending').length > 0 && (
          <span className="text-[9px] bg-amber-100 text-amber-700 rounded-full px-1.5 py-0.5 font-bold">
            {queue.filter(q => q.status === 'pending').length} 待发
          </span>
        )}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          className={`text-ink-muted transition-transform ${expanded ? 'rotate-180' : ''}`}>
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {expanded && (
        <div className="p-4 space-y-4">
          {!articleId && (
            <p className="font-sans text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
              请先保存文章，才能添加到发布队列
            </p>
          )}

          {/* Platform selector */}
          <div>
            <label className="font-sans text-xs text-ink-muted mb-2 block">发布平台</label>
            <div className="flex gap-2">
              {Object.entries(PLATFORM_META).map(([key, meta]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => togglePlatform(key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-sans font-medium border transition-all ${
                    platforms.includes(key)
                      ? 'text-white border-transparent'
                      : 'bg-paper border-border text-ink-secondary hover:border-ink-muted'
                  }`}
                  style={platforms.includes(key) ? { background: meta.color, borderColor: meta.color } : {}}
                >
                  <span className="font-bold text-[10px]">{meta.icon}</span>
                  {meta.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scheduled time */}
          <div>
            <label className="font-sans text-xs text-ink-muted mb-1 block">定时发布</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={e => setScheduledAt(e.target.value)}
              className="w-full border border-border rounded px-2.5 py-2 font-sans text-xs text-ink focus:border-accent outline-none"
            />
          </div>

          {/* Custom text */}
          <div>
            <label className="font-sans text-xs text-ink-muted mb-1 block">
              自定义文案
              {platforms.length > 0 && (
                <span className="ml-2 text-ink-muted/60">
                  （最短平台限制 {activeLimit} 字符）
                </span>
              )}
            </label>
            <textarea
              value={customText}
              onChange={e => setCustomText(e.target.value)}
              rows={3}
              placeholder={`留空则自动使用文章摘要\n\n${articleExcerpt ? articleExcerpt.slice(0, 60) + '…' : ''}`}
              className="w-full border border-border rounded px-2.5 py-2 font-sans text-xs text-ink focus:border-accent outline-none resize-none"
              maxLength={activeLimit}
            />
            <div className="flex items-center justify-between mt-0.5">
              <p className="font-sans text-[10px] text-ink-muted">
                发布时自动附加文章链接和封面图（OG 图片）
              </p>
              {customText && (
                <span className={`font-sans text-[10px] ${customText.length > activeLimit * 0.9 ? 'text-amber-600' : 'text-ink-muted'}`}>
                  {customText.length}/{activeLimit}
                </span>
              )}
            </div>
          </div>

          {/* Error / success */}
          {error && <p className="text-[11px] text-red-600 bg-red-50 border border-red-100 rounded px-3 py-2">{error}</p>}
          {success && <p className="text-[11px] text-green-700 bg-green-50 border border-green-100 rounded px-3 py-2">{success}</p>}

          {/* Submit */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || !articleId || platforms.length === 0}
              className="flex-1 py-2 bg-accent text-white rounded font-sans text-xs font-medium hover:bg-accent-dark transition-colors disabled:opacity-50"
            >
              {submitting ? '添加中…' : '加入发布队列'}
            </button>
            <button
              type="button"
              onClick={triggerWorker}
              title="立即处理到期任务"
              className="px-2.5 py-2 border border-border rounded font-sans text-xs text-ink-muted hover:border-ink-muted hover:text-ink transition-colors"
            >
              ↻ 立即处理
            </button>
          </div>

          {/* Queue list for this article */}
          {queue.length > 0 && (
            <div>
              <p className="font-sans text-[10px] font-semibold uppercase tracking-widest text-ink-muted mb-2">本文发布队列</p>
              <div className="space-y-2">
                {queue.map(item => (
                  <div key={item.id} className="flex items-start gap-2 bg-paper2 border border-border rounded-md px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <PlatformBadge platform={item.platform} status={item.status} />
                      <p className="font-sans text-[10px] text-ink-muted mt-1">
                        {item.status === 'sent'
                          ? `已发布 ${item.sent_at?.slice(0, 16) ?? ''}`
                          : `计划 ${item.scheduled_at.slice(0, 16)}`
                        }
                      </p>
                      {item.error_msg && (
                        <p className="font-sans text-[10px] text-red-600 mt-0.5 line-clamp-2">{item.error_msg}</p>
                      )}
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      {item.status === 'failed' && (
                        <button type="button" onClick={() => handleRetry(item.id)}
                          className="font-sans text-[10px] text-blue-600 hover:text-blue-800">
                          重试
                        </button>
                      )}
                      {(item.status === 'pending' || item.status === 'failed') && (
                        <button type="button" onClick={() => handleCancel(item.id)}
                          className="font-sans text-[10px] text-red-500 hover:text-red-700">
                          取消
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
