// GET /api/social/status — checks connectivity for all configured platforms
import { NextResponse } from 'next/server';
import { getSetting } from '@/lib/db';

async function checkTwitter(): Promise<{ ok: boolean; error?: string }> {
  const apiKey = getSetting('twitter_api_key').trim();
  if (!apiKey) return { ok: false, error: '未配置' };
  // Use account/verify_credentials to test OAuth
  try {
    const { createHmac, randomBytes } = await import('crypto');
    const apiSecret    = getSetting('twitter_api_secret').trim();
    const accessToken  = getSetting('twitter_access_token').trim();
    const accessSecret = getSetting('twitter_access_secret').trim();

    const nonce     = randomBytes(16).toString('hex');
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const url       = 'https://api.x.com/2/users/me';

    const oauthParams: Record<string, string> = {
      oauth_consumer_key:     apiKey,
      oauth_nonce:            nonce,
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp:        timestamp,
      oauth_token:            accessToken,
      oauth_version:          '1.0',
    };
    const paramStr = Object.keys(oauthParams).sort()
      .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(oauthParams[k])}`).join('&');
    const sigBase = ['GET', encodeURIComponent(url), encodeURIComponent(paramStr)].join('&');
    const sigKey  = `${encodeURIComponent(apiSecret)}&${encodeURIComponent(accessSecret)}`;
    oauthParams['oauth_signature'] = createHmac('sha1', sigKey).update(sigBase).digest('base64');
    const header = 'OAuth ' + Object.keys(oauthParams).sort()
      .map(k => `${encodeURIComponent(k)}="${encodeURIComponent(oauthParams[k])}"`)
      .join(', ');

    const res  = await fetch(url, { headers: { Authorization: header }, signal: AbortSignal.timeout(8000) });
    const json = await res.json();
    if (!res.ok) return { ok: false, error: json?.detail || json?.errors?.[0]?.message || `HTTP ${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

async function checkTelegram(): Promise<{ ok: boolean; error?: string }> {
  const token = getSetting('telegram_bot_token').trim();
  if (!token) return { ok: false, error: '未配置' };
  try {
    const res  = await fetch(`https://api.telegram.org/bot${token}/getMe`, { signal: AbortSignal.timeout(8000) });
    const json = await res.json();
    if (!json.ok) return { ok: false, error: json.description || `error ${json.error_code}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

async function checkFacebook(): Promise<{ ok: boolean; error?: string }> {
  const pageId = getSetting('facebook_page_id').trim();
  const token  = getSetting('facebook_page_token').trim();
  if (!pageId || !token) return { ok: false, error: '未配置' };
  try {
    const res  = await fetch(
      `https://graph.facebook.com/v21.0/${pageId}?fields=id,name&access_token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    const json = await res.json();
    if (json.error) return { ok: false, error: `${json.error.message} (code ${json.error.code})` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function GET() {
  const [twitter, telegram, facebook] = await Promise.all([
    checkTwitter(), checkTelegram(), checkFacebook(),
  ]);
  return NextResponse.json({ twitter, telegram, facebook });
}
