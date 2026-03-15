// Generated: 2026-03-14 15:00
import { NextRequest, NextResponse } from 'next/server';
import { getAiAbuseAlerts, markAiAlertRead, markAllAiAlertsRead, countUnreadAiAlerts } from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const unreadOnly = searchParams.get('unread') === '1';
  const countOnly  = searchParams.get('count')  === '1';

  if (countOnly) {
    return NextResponse.json({ count: countUnreadAiAlerts() });
  }
  return NextResponse.json(getAiAbuseAlerts(unreadOnly));
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (body.action === 'mark_all_read') {
    markAllAiAlertsRead();
    return NextResponse.json({ success: true });
  }
  if (body.id) {
    markAiAlertRead(Number(body.id));
    return NextResponse.json({ success: true });
  }
  return NextResponse.json({ error: '无效操作' }, { status: 400 });
}
