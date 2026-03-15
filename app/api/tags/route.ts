// Generated: 2026-03-14 13:00
import { NextRequest, NextResponse } from 'next/server';
import { getTags, createTag } from '@/lib/db';
import { generateSlug } from '@/lib/utils';

export async function GET() {
  return NextResponse.json(getTags());
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = body.name?.trim();
    if (!name) return NextResponse.json({ error: '标签名不能为空' }, { status: 400 });
    const slug = body.slug?.trim() || generateSlug(name) || name.toLowerCase().replace(/\s+/g, '-');
    const tag = createTag(name, slug);
    return NextResponse.json(tag, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '创建失败';
    if (msg.includes('UNIQUE')) return NextResponse.json({ error: '标签名已存在' }, { status: 409 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
