// Generated: 2026-03-14 12:00
import { NextRequest, NextResponse } from 'next/server';
import { getArticleById, updateArticle, deleteArticle } from '@/lib/db';
import { generateSlug, autoExcerpt, stripHtml } from '@/lib/utils';
import { revalidatePath } from 'next/cache';

interface Ctx { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const article = getArticleById(Number(id));
  if (!article) return NextResponse.json({ error: '文章不存在' }, { status: 404 });
  return NextResponse.json(article);
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    const body = await req.json();

    if (!body.title?.trim()) {
      return NextResponse.json({ error: '标题不能为空' }, { status: 400 });
    }

    const existing = getArticleById(Number(id));
    if (!existing) return NextResponse.json({ error: '文章不存在' }, { status: 404 });

    // Keep old slug if not provided; auto-generate only for brand new articles
    const slug = body.slug?.trim() || existing.slug || generateSlug(body.title);

    const excerpt =
      body.excerpt?.trim() ||
      (body.content ? autoExcerpt(stripHtml(body.content), 120) : existing.excerpt);

    const og_image = body.og_image?.trim() || body.cover_image?.trim() || existing.og_image;

    const updated = updateArticle(Number(id), {
      ...body,
      slug,
      excerpt,
      og_image,
    });

    // Trigger ISR revalidation
    if (updated) {
      try {
        revalidatePath(`/article/${updated.slug}`);
        revalidatePath('/');
        if (updated.category_slug) revalidatePath(`/category/${updated.category_slug}`);
        // Trigger physical static HTML generation (non-blocking)
        const base = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
        if (updated.status === 'published') {
          fetch(`${base}/api/static-gen`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug: updated.slug }),
          }).catch(() => {}); // fire-and-forget
        }
      } catch { /* revalidation errors are non-fatal */ }
    }
    return NextResponse.json(updated);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '更新失败';
    if (msg.includes('UNIQUE')) {
      return NextResponse.json({ error: 'URL 别名已被占用，请换一个' }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const ok = deleteArticle(Number(id));
  if (!ok) return NextResponse.json({ error: '文章不存在' }, { status: 404 });
  return NextResponse.json({ success: true });
}
