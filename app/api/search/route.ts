// Generated: 2026-03-14 13:00
import { NextRequest, NextResponse } from 'next/server';
import { searchArticles } from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') ?? '';
  const limit = Math.min(Number(searchParams.get('limit') ?? 20), 50);
  const offset = Number(searchParams.get('offset') ?? 0);

  if (!q.trim()) return NextResponse.json([]);
  const results = searchArticles(q, limit, offset);
  return NextResponse.json(results);
}
