// Worker: runs on cron or manual trigger
// 1. Publishes scheduled articles (draft → published when scheduled_at passed)
// 2. Dispatches pending social queue items
import { NextRequest, NextResponse } from 'next/server';
import {
  getSocialQueueDue, updateQueueItem, getArticleBySlug,
  getScheduledDue, updateArticle,
} from '@/lib/db';
import { postToPlatform, PostPayload } from '@/lib/social';
import { absoluteUrl, autoExcerpt, stripHtml } from '@/lib/utils';

const WORKER_SECRET = process.env.WORKER_SECRET || '';

function authOk(req: NextRequest): boolean {
  if (process.env.NODE_ENV === 'production' && !WORKER_SECRET) return false;
  if (!WORKER_SECRET) return true;
  const auth = req.headers.get('authorization') ?? '';
  return auth === `Bearer ${WORKER_SECRET}`;
}

export async function GET(req: NextRequest)  { return runWorker(req); }
export async function POST(req: NextRequest) { return runWorker(req); }

async function runWorker(req: NextRequest) {
  if (!authOk(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // ── Step 1: Auto-publish scheduled articles ───────────────────────────────
  const scheduled = getScheduledDue();
  const publishedSlugs: string[] = [];
  for (const a of scheduled) {
    updateArticle(a.id, { status: 'published', published_at: new Date().toISOString(), scheduled_at: null } as never);
    publishedSlugs.push(a.slug);
    // Trigger ISR revalidation fire-and-forget
    const base = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    fetch(`${base}/api/static-gen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(WORKER_SECRET ? { Authorization: `Bearer ${WORKER_SECRET}` } : {}) },
      body: JSON.stringify({ slug: a.slug }),
    }).catch(() => {});
  }

  // ── Step 2: Process social queue ──────────────────────────────────────────
  const due = getSocialQueueDue();
  const results: { id: number; platform: string; ok: boolean; error?: string }[] = [];

  for (const item of due) {
    updateQueueItem(item.id, { status: 'processing' });
    try {
      const article = getArticleBySlug(item.article_slug);
      if (!article) {
        updateQueueItem(item.id, { status: 'failed', error_msg: '文章不存在或已删除', retry_count: item.retry_count + 1 });
        results.push({ id: item.id, platform: item.platform, ok: false, error: '文章不存在' });
        continue;
      }
      const base       = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
      const articleUrl = `${base}/article/${article.slug}`;
      const imageUrl   = article.og_image || article.cover_image ? absoluteUrl(article.og_image || article.cover_image) : '';
      const text       = item.custom_text.trim() || article.excerpt || autoExcerpt(stripHtml(article.content), 200);
      const payload: PostPayload = { text, url: articleUrl, imageUrl, title: article.title };
      const result = await postToPlatform(item.platform, payload);
      if (result.ok) {
        updateQueueItem(item.id, { status: 'sent', sent_at: new Date().toISOString(), platform_msg_id: result.platform_msg_id ?? '', error_msg: '' });
        results.push({ id: item.id, platform: item.platform, ok: true });
      } else {
        const retryCount = item.retry_count + 1;
        updateQueueItem(item.id, { status: retryCount >= 3 ? 'failed' : 'pending', error_msg: result.error ?? '未知错误', retry_count: retryCount });
        results.push({ id: item.id, platform: item.platform, ok: false, error: result.error });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '未知错误';
      updateQueueItem(item.id, { status: item.retry_count + 1 >= 3 ? 'failed' : 'pending', error_msg: msg, retry_count: item.retry_count + 1 });
      results.push({ id: item.id, platform: item.platform, ok: false, error: msg });
    }
  }

  return NextResponse.json({
    scheduled_published: publishedSlugs,
    social_processed: results.length,
    social_succeeded: results.filter(r => r.ok).length,
    social_failed:    results.filter(r => !r.ok).length,
    results,
    timestamp: new Date().toISOString(),
  });
}
