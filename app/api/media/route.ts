// Generated: 2026-03-14 12:00
import { NextRequest, NextResponse } from 'next/server';
import { getMedia } from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const limit = Number(searchParams.get('limit') ?? 60);
  const offset = Number(searchParams.get('offset') ?? 0);
  const media = getMedia(limit, offset);
  return NextResponse.json(media);
}
