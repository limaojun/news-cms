// Generated: 2026-03-14 13:00
import { NextRequest, NextResponse } from 'next/server';
import { updateTag, deleteTag } from '@/lib/db';
import { generateSlug } from '@/lib/utils';

interface Ctx { params: Promise<{ id: string }> }

export async function PUT(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json();
  const name = body.name?.trim();
  if (!name) return NextResponse.json({ error: '标签名不能为空' }, { status: 400 });
  const slug = body.slug?.trim() || generateSlug(name) || name.toLowerCase().replace(/\s+/g, '-');
  try {
    const ok = updateTag(Number(id), name, slug);
    if (!ok) return NextResponse.json({ error: '标签不存在' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '更新失败';
    if (msg.includes('UNIQUE')) return NextResponse.json({ error: '标签名已存在' }, { status: 409 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const ok = deleteTag(Number(id));
  if (!ok) return NextResponse.json({ error: '标签不存在' }, { status: 404 });
  return NextResponse.json({ success: true });
}
