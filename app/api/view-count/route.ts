// POST /api/view-count  { slug }
// Called once by the client — avoids counting SSR renders and bots
import { NextRequest, NextResponse } from 'next/server';
import { incrementViewCount } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { slug } = await req.json();
    if (typeof slug === 'string' && slug) incrementViewCount(slug);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
