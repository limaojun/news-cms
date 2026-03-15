// Social platform API clients
// Twitter/X: API v2 with OAuth 1.0a (user context)
//   - POST /2/tweets  — text tweet
//   - POST /2/media/upload — image upload (v2, replaces deprecated v1.1 endpoint sunset June 9, 2025)
//     INIT → APPEND → FINALIZE three-step chunked flow
// Telegram: Bot API 7.x
// Facebook: Graph API v21.0 (v20 deprecated May 6 2025, now using v21)

import { createHmac, randomBytes } from 'crypto';
import { getSetting } from './db';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PostPayload {
  text: string;
  url: string;
  imageUrl?: string;
  title?: string;
}

export interface PostResult {
  ok: boolean;
  platform_msg_id?: string;
  error?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function absoluteImageUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  const base = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  return base + (url.startsWith('/') ? url : '/' + url);
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + '…';
}

// ─── Twitter OAuth 1.0a ───────────────────────────────────────────────────────

function oauthHeader(method: string, url: string, extraParams: Record<string, string> = {}): string {
  const apiKey       = getSetting('twitter_api_key').trim();
  const apiSecret    = getSetting('twitter_api_secret').trim();
  const accessToken  = getSetting('twitter_access_token').trim();
  const accessSecret = getSetting('twitter_access_secret').trim();

  const nonce     = randomBytes(16).toString('hex');
  const timestamp = Math.floor(Date.now() / 1000).toString();

  const oauthParams: Record<string, string> = {
    oauth_consumer_key:     apiKey,
    oauth_nonce:            nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp:        timestamp,
    oauth_token:            accessToken,
    oauth_version:          '1.0',
  };

  // Signature base includes both oauth params AND any extra query/body params
  const allParams = { ...extraParams, ...oauthParams };
  const paramStr = Object.keys(allParams)
    .sort()
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(allParams[k])}`)
    .join('&');

  const sigBase = [
    method.toUpperCase(),
    encodeURIComponent(url),
    encodeURIComponent(paramStr),
  ].join('&');

  const sigKey = `${encodeURIComponent(apiSecret)}&${encodeURIComponent(accessSecret)}`;
  const sig    = createHmac('sha1', sigKey).update(sigBase).digest('base64');

  oauthParams['oauth_signature'] = sig;

  const headerStr = Object.keys(oauthParams)
    .sort()
    .map(k => `${encodeURIComponent(k)}="${encodeURIComponent(oauthParams[k])}"`)
    .join(', ');

  return `OAuth ${headerStr}`;
}

// ─── Twitter v2 media upload (INIT → APPEND → FINALIZE) ─────────────────────
// Replaces deprecated upload.twitter.com/1.1/media/upload.json (sunset June 9 2025)
// New endpoint: POST https://api.x.com/2/media/upload  (single-step for images ≤5 MB)
// For images we can use the simple single-POST form:
//   POST /2/media/upload  with media_data (base64) in the body

async function twitterUploadMedia(imageUrl: string): Promise<string | null> {
  try {
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) return null;

    const buffer   = Buffer.from(await imgRes.arrayBuffer());
    const mimeType = imgRes.headers.get('content-type') || 'image/jpeg';
    const base64   = buffer.toString('base64');
    const bytes    = buffer.byteLength;

    // ── STEP 1: INIT ──────────────────────────────────────────────────────────
    const initUrl  = 'https://api.x.com/2/media/upload/initialize';
    const initBody = JSON.stringify({
      media_type:       mimeType,
      total_bytes:      bytes,
      media_category:   'tweet_image',
    });

    const initRes = await fetch(initUrl, {
      method: 'POST',
      headers: {
        Authorization: oauthHeader('POST', initUrl),
        'Content-Type': 'application/json',
      },
      body: initBody,
    });

    if (!initRes.ok) {
      console.error('Twitter media INIT failed:', await initRes.text());
      return null;
    }

    const initJson = await initRes.json();
    const mediaId: string = initJson.data?.id ?? initJson.media_id_string;
    if (!mediaId) return null;

    // ── STEP 2: APPEND (single chunk — images are always < 5 MB after WebP compress) ──
    const appendUrl = `https://api.x.com/2/media/upload/${mediaId}/append`;
    const appendBody = JSON.stringify({
      media_data:    base64,
      segment_index: 0,
    });

    const appendRes = await fetch(appendUrl, {
      method: 'POST',
      headers: {
        Authorization: oauthHeader('POST', appendUrl),
        'Content-Type': 'application/json',
      },
      body: appendBody,
    });

    if (!appendRes.ok) {
      console.error('Twitter media APPEND failed:', await appendRes.text());
      return null;
    }

    // ── STEP 3: FINALIZE ──────────────────────────────────────────────────────
    const finalUrl  = `https://api.x.com/2/media/upload/${mediaId}/finalize`;
    const finalRes  = await fetch(finalUrl, {
      method: 'POST',
      headers: {
        Authorization: oauthHeader('POST', finalUrl),
        'Content-Type': 'application/json',
      },
      body: '{}',
    });

    if (!finalRes.ok) {
      console.error('Twitter media FINALIZE failed:', await finalRes.text());
      return null;
    }

    return mediaId;
  } catch (e) {
    console.error('twitterUploadMedia error:', e);
    return null;
  }
}

export async function postToTwitter(payload: PostPayload): Promise<PostResult> {
  try {
    const apiKey = getSetting('twitter_api_key').trim();
    if (!apiKey) return { ok: false, error: '未配置 Twitter API Key' };

    // Tweet text: max 280 chars; URL counts as 23 chars
    const text = truncate(payload.text || payload.title || '', 255) + '\n' + payload.url;

    const body: Record<string, unknown> = { text };

    if (payload.imageUrl) {
      const absUrl  = absoluteImageUrl(payload.imageUrl);
      const mediaId = await twitterUploadMedia(absUrl);
      if (mediaId) body.media = { media_ids: [mediaId] };
    }

    // Note: X API v2 uses api.x.com, not api.twitter.com
    const tweetUrl = 'https://api.x.com/2/tweets';
    const res = await fetch(tweetUrl, {
      method: 'POST',
      headers: {
        Authorization: oauthHeader('POST', tweetUrl),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json?.detail || json?.errors?.[0]?.message || `HTTP ${res.status}` };
    }

    return { ok: true, platform_msg_id: json.data?.id };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

// ─── Telegram Bot API 7.x ────────────────────────────────────────────────────
// sendPhoto: photo URL + caption (HTML parse mode)
// sendMessage: HTML text with link preview enabled
//
// Bug fix: link_preview_options must be a plain object, NOT JSON.stringify'd
// The entire request body is already JSON.stringify'd by fetch — nesting a
// JSON string inside causes Telegram to reject the field with a parse error.

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function postToTelegram(payload: PostPayload): Promise<PostResult> {
  try {
    const botToken = getSetting('telegram_bot_token').trim();
    const chatId   = getSetting('telegram_chat_id').trim();
    if (!botToken) return { ok: false, error: '未配置 Telegram Bot Token' };
    if (!chatId)   return { ok: false, error: '未配置 Telegram Chat ID' };

    const base   = `https://api.telegram.org/bot${botToken}`;
    const absImg = payload.imageUrl ? absoluteImageUrl(payload.imageUrl) : '';

    let endpoint: string;
    let body: Record<string, unknown>;

    if (absImg) {
      // sendPhoto — caption max 1024 chars
      const caption = truncate(
        (payload.text || payload.title || '') + '\n\n🔗 ' + payload.url,
        1024
      );
      endpoint = `${base}/sendPhoto`;
      body = {
        chat_id:    chatId,
        photo:      absImg,
        caption,
        parse_mode: 'HTML',
      };
    } else {
      // sendMessage — text max 4096 chars
      const text = truncate(
        `<b>${escapeHtml(payload.title || '')}</b>\n\n${escapeHtml(payload.text || '')}\n\n🔗 ${payload.url}`,
        4096
      );
      endpoint = `${base}/sendMessage`;
      body = {
        chat_id:    chatId,
        text,
        parse_mode: 'HTML',
        // link_preview_options must be a nested object, NOT JSON.stringify(...)
        link_preview_options: { is_disabled: false },
      };
    }

    const res  = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (!json.ok) {
      return { ok: false, error: json.description || `Telegram error ${json.error_code}` };
    }

    return { ok: true, platform_msg_id: String(json.result?.message_id ?? '') };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

// ─── Facebook Graph API v21.0 ────────────────────────────────────────────────
// v20.0 deprecated May 6 2025 → bumped to v21.0
// With photo: POST /{page-id}/photos  { url, caption, access_token }
// Without photo: POST /{page-id}/feed  { message, link, access_token }
//
// Bug fix: access_token must NOT be in the JSON body when Content-Type is
// application/json for some Meta endpoints. Use URLSearchParams (form-encoded)
// OR pass access_token as a query param. We use query param to be safe.

export async function postToFacebook(payload: PostPayload): Promise<PostResult> {
  try {
    const pageId    = getSetting('facebook_page_id').trim();
    const pageToken = getSetting('facebook_page_token').trim();
    if (!pageId)    return { ok: false, error: '未配置 Facebook Page ID' };
    if (!pageToken) return { ok: false, error: '未配置 Facebook Page Access Token' };

    const message = truncate(
      (payload.text || '') + (payload.text ? '\n\n' : '') + payload.url,
      63206
    );

    const absImg = payload.imageUrl ? absoluteImageUrl(payload.imageUrl) : '';

    // Pass access_token as a query param — avoids Content-Type mismatch issues
    const tokenParam = `access_token=${encodeURIComponent(pageToken)}`;

    let endpoint: string;
    let body: Record<string, string>;

    if (absImg) {
      endpoint = `https://graph.facebook.com/v21.0/${pageId}/photos?${tokenParam}`;
      body = {
        url:     absImg,
        caption: message,
      };
    } else {
      endpoint = `https://graph.facebook.com/v21.0/${pageId}/feed?${tokenParam}`;
      body = {
        message,
        link: payload.url,
      };
    }

    const res  = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (json.error) {
      return { ok: false, error: `${json.error.message} (code ${json.error.code})` };
    }

    return { ok: true, platform_msg_id: String(json.id ?? json.post_id ?? '') };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

// ─── Dispatcher ──────────────────────────────────────────────────────────────

export async function postToPlatform(platform: string, payload: PostPayload): Promise<PostResult> {
  switch (platform) {
    case 'twitter':  return postToTwitter(payload);
    case 'telegram': return postToTelegram(payload);
    case 'facebook': return postToFacebook(payload);
    default: return { ok: false, error: `Unknown platform: ${platform}` };
  }
}
