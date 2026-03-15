// Generated: 2026-03-14 15:00
import { NextRequest, NextResponse } from 'next/server';
import { getSocialQueue, getSocialQueueStats, addToSocialQueue, Platform } from '@/lib/db';
import { absoluteUrl } from '@/lib/utils';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = (searchParams.get('status') ?? 'all') as 'all' | 'pending' | 'sent' | 'failed' | 'cancelled';
  const limit  = Number(searchParams.get('limit')  ?? 50);
  const offset = Number(searchParams.get('offset') ?? 0);

  if (searchParams.get('stats') === '1') {
    return NextResponse.json(getSocialQueueStats());
  }

  return NextResponse.json(getSocialQueue({ status, limit, offset }));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { article_id, article_slug, platforms, scheduled_at, custom_text } = body;

    if (!article_id) return NextResponse.json({ error: '缺少文章 ID' }, { status: 400 });
    if (!Array.isArray(platforms) || platforms.length === 0) {
      return NextResponse.json({ error: '请至少选择一个发布平台' }, { status: 400 });
    }
    if (!scheduled_at) return NextResponse.json({ error: '请设置发布时间' }, { status: 400 });

    const items = [];
    for (const platform of platforms as Platform[]) {
      const item = addToSocialQueue({
        article_id: Number(article_id),
        article_slug: article_slug ?? '',
        platform,
        scheduled_at,
        custom_text: custom_text ?? '',
      });
      items.push(item);
    }

    return NextResponse.json({ success: true, items }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
