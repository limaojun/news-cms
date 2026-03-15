// GET /api/backup  — download full JSON backup
// POST /api/backup/restore (future)
import { NextResponse } from 'next/server';
import { exportBackup } from '@/lib/db';

export async function GET() {
  const data     = exportBackup();
  const json     = JSON.stringify(data, null, 2);
  const filename = `news-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
  return new NextResponse(json, {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
