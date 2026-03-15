// Generated: 2026-03-14 12:00
import { NextRequest, NextResponse } from 'next/server';
import { deleteMedia, getMedia, getDb } from '@/lib/db';
import path from 'path';
import fs from 'fs';

interface Ctx { params: Promise<{ id: string }> }

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const numId = Number(id);

  const all = getMedia(1000, 0);
  const record = all.find((m) => m.id === numId);

  if (!record) {
    return NextResponse.json({ error: '文件不存在' }, { status: 404 });
  }

  // Check if any article references this image
  const db = getDb();
  const inUse = db.prepare(`
    SELECT id, title FROM articles
    WHERE cover_image = ? OR og_image = ?
    LIMIT 3
  `).all(record.url, record.url) as { id: number; title: string }[];

  if (inUse.length > 0) {
    const titles = inUse.map(a => `「${a.title}」`).join('、');
    return NextResponse.json(
      { error: `该图片正被 ${inUse.length} 篇文章使用（${titles}），请先从文章中移除封面图后再删除。` },
      { status: 409 }
    );
  }

  // Delete physical file
  const filepath = path.join(process.cwd(), 'public', record.url);
  try {
    if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
  } catch {
    // File may already be gone – still delete the DB record
  }

  const ok = deleteMedia(numId);
  if (!ok) return NextResponse.json({ error: '删除失败' }, { status: 500 });

  return NextResponse.json({ success: true });
}
