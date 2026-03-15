// Generated: 2026-03-14 15:00
import { NextRequest, NextResponse } from 'next/server';
import { cancelQueueItem, deleteQueueItem, updateQueueItem, getDb } from '@/lib/db';

interface Ctx { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json();

  // Retry failed item — reset to pending
  if (body.action === 'retry') {
    updateQueueItem(Number(id), {
      status: 'pending',
      error_msg: '',
      retry_count: 0,
    });
    return NextResponse.json({ success: true });
  }

  // Update scheduled_at or custom_text
  if (body.scheduled_at || body.custom_text !== undefined) {
    const db = getDb();
    if (body.scheduled_at) {
      db.prepare(`UPDATE social_queue SET scheduled_at = ?, updated_at = datetime('now','localtime') WHERE id = ? AND status = 'pending'`).run(body.scheduled_at, id);
    }
    if (body.custom_text !== undefined) {
      db.prepare(`UPDATE social_queue SET custom_text = ?, updated_at = datetime('now','localtime') WHERE id = ?`).run(body.custom_text, id);
    }
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: '无效操作' }, { status: 400 });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  // Try cancel first (if pending), then delete if already done
  const cancelled = cancelQueueItem(Number(id));
  if (!cancelled) {
    // Already sent/failed/cancelled — just delete the record
    deleteQueueItem(Number(id));
  }
  return NextResponse.json({ success: true });
}
