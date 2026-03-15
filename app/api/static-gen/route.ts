// Generated: 2026-03-14 15:00
// Generates physical HTML files to public/static/[slug].html
// Nginx serves these directly — no Node.js required for cached pages.
// Also triggers Next.js ISR revalidation.
//
// Nginx config (add before proxy_pass):
//   location ~* ^/article/(.+)$ {
//     set $slug $1;
//     try_files /static/$slug.html @nextjs;
//   }
//   location @nextjs { proxy_pass http://127.0.0.1:3000; ... }

import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getArticleBySlug, getArticles } from '@/lib/db';
import path from 'path';
import fs from 'fs';

const STATIC_DIR = path.join(process.cwd(), 'public', 'static');
const WORKER_SECRET = process.env.WORKER_SECRET || '';

function authOk(req: NextRequest): boolean {
  // In production, always require WORKER_SECRET
  if (process.env.NODE_ENV === 'production' && !WORKER_SECRET) return false;
  if (!WORKER_SECRET) return true; // dev mode: no secret = allow
  const auth = req.headers.get('authorization') ?? '';
  return auth === `Bearer ${WORKER_SECRET}`;
}

async function renderArticlePage(slug: string): Promise<string | null> {
  // Fetch the rendered Next.js page from itself
  const base = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  try {
    const res = await fetch(`${base}/article/${slug}`, {
      headers: {
        // Prevent infinite loops / tell app this is an internal static render
        'X-Static-Gen': '1',
        'Cache-Control': 'no-cache',
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function injectStaticMeta(html: string, slug: string): string {
  // Inject a comment marker and canonical hint
  const marker = `<!-- static-gen: ${new Date().toISOString()} slug: ${slug} -->`;
  return html.replace('</head>', `  ${marker}\n</head>`);
}

export async function POST(req: NextRequest) {
  if (!authOk(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json().catch(() => ({}));
    const { slug, slugs, all } = body;

    // Ensure static dir exists
    if (!fs.existsSync(STATIC_DIR)) fs.mkdirSync(STATIC_DIR, { recursive: true });

    let targets: string[] = [];

    if (all) {
      // Regenerate all published articles
      targets = getArticles({ status: 'published', limit: 500 }).map(a => a.slug);
    } else if (slugs && Array.isArray(slugs)) {
      targets = slugs;
    } else if (slug) {
      targets = [slug];
    } else {
      return NextResponse.json({ error: '请提供 slug / slugs / all 参数' }, { status: 400 });
    }

    const results: { slug: string; ok: boolean; error?: string }[] = [];

    for (const s of targets) {
      const article = getArticleBySlug(s);
      if (!article || article.status !== 'published') {
        results.push({ slug: s, ok: false, error: '文章不存在或未发布' });
        continue;
      }

      try {
        // 1. Next.js ISR revalidation
        revalidatePath(`/article/${s}`);
        revalidatePath('/');
        revalidatePath(`/category/${article.category_slug}`);

        // 2. Generate physical HTML file
        const html = await renderArticlePage(s);
        if (html) {
          const outPath = path.join(STATIC_DIR, `${s}.html`);
          fs.writeFileSync(outPath, injectStaticMeta(html, s), 'utf-8');
          results.push({ slug: s, ok: true });
        } else {
          // ISR still succeeded even if HTML render failed
          results.push({ slug: s, ok: true, error: 'ISR revalidated but HTML render skipped' });
        }
      } catch (e) {
        results.push({ slug: s, ok: false, error: (e as Error).message });
      }
    }

    const succeeded = results.filter(r => r.ok).length;
    return NextResponse.json({
      total: targets.length,
      succeeded,
      failed: targets.length - succeeded,
      results,
    });

  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  // Remove static file for a slug (e.g. on article deletion)
  if (!authOk(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'slug required' }, { status: 400 });

  const filePath = path.join(STATIC_DIR, `${slug}.html`);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  revalidatePath(`/article/${slug}`);
  return NextResponse.json({ success: true });
}
