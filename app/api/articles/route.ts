// Generated: 2026-03-14 12:00
import { NextRequest, NextResponse } from 'next/server';
import { getArticles, createArticle } from '@/lib/db';
import { generateSlug, autoExcerpt, stripHtml } from '@/lib/utils';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') as 'draft' | 'published' | null;
  const category_slug = searchParams.get('category') ?? undefined;
  const limit = Number(searchParams.get('limit') ?? 50);
  const offset = Number(searchParams.get('offset') ?? 0);

  const articles = getArticles({
    status: status ?? 'all',
    category_slug,
    limit,
    offset,
  });
  return NextResponse.json(articles);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.title?.trim()) {
      return NextResponse.json({ error: '标题不能为空' }, { status: 400 });
    }

    // Auto-generate slug if not provided
    const slug = (body.slug?.trim()) || generateSlug(body.title);

    // Auto-generate excerpt from content if not provided
    const excerpt = body.excerpt?.trim()
      || (body.content ? autoExcerpt(stripHtml(body.content), 120) : '');

    const article = createArticle({
      ...body,
      slug,
      excerpt,
    });

    return NextResponse.json(article, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '创建失败';
    // SQLite unique constraint on slug
    if (msg.includes('UNIQUE')) {
      return NextResponse.json({ error: 'URL 别名已被占用，请换一个' }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
