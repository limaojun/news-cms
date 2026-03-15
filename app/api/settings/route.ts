// Generated: 2026-03-14 14:00
import { NextRequest, NextResponse } from 'next/server';
import { getAllSettings, setSetting } from '@/lib/db';

export async function GET() {
  const settings = getAllSettings();
  // Mask API key — return only last 6 chars
  const maskKeys = ['anthropic_api_key','twitter_api_secret','twitter_access_secret','facebook_page_token'];
  for (const k of maskKeys) {
    if (settings[k] && settings[k].length > 6) {
      settings[k] = '••••••••' + settings[k].slice(-4);
    }
  }
  return NextResponse.json(settings);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const allowedKeys = [
      'anthropic_api_key',
      'site_name',
      'site_description',
      'ai_summary_enabled',
      'ai_summary_prompt',
      'twitter_api_key',
      'twitter_api_secret',
      'twitter_access_token',
      'twitter_access_secret',
      'telegram_bot_token',
      'telegram_chat_id',
      'facebook_page_id',
      'facebook_page_token',
      'home_hero_count',
      'home_sidebar_count',
      'home_featured_count',
      'home_grid_count',
      'home_list_count',
    ];

    for (const [key, value] of Object.entries(body)) {
      if (!allowedKeys.includes(key)) continue;
      // Don't overwrite API key if it's the masked placeholder
      if (key === 'anthropic_api_key' && (value as string).startsWith('••')) continue;
      setSetting(key, String(value ?? ''));
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '保存失败';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
