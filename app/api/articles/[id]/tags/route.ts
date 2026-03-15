// Generated: 2026-03-14 13:00
import { NextRequest, NextResponse } from 'next/server';
import { setArticleTags, getArticleTags } from '@/lib/db';

interface Ctx { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return NextResponse.json(getArticleTags(Number(id)));
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json();
  const tagIds: number[] = Array.isArray(body.tag_ids) ? body.tag_ids.map(Number) : [];
  setArticleTags(Number(id), tagIds);
  return NextResponse.json({ success: true });
}
