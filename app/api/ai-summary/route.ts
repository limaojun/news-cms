// Generated: 2026-03-14 15:00 (revised: regen rate-limit is per-article per-session)
import { NextRequest, NextResponse } from 'next/server';
import {
  getSetting, getArticleById, saveAiSummaryCache,
  countRegenBySession, logAiGen, logAiAbuse,
} from '@/lib/db';
import { stripHtml } from '@/lib/utils';
import { verifyPassToken } from '@/app/api/ai-captcha/route';

// How many force-refreshes (regens) are allowed per article per browser session
const REGEN_LIMIT = 2;

function getClientIp(req: NextRequest): string {
  const h = req.headers;
  return (
    h.get('x-real-ip') ||
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '127.0.0.1'
  );
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const articleId = Number(searchParams.get('id'));
  const sessionId = searchParams.get('session') ?? '';
  if (!articleId) return NextResponse.json({ cache: '', regen_count: 0 });

  const article = getArticleById(articleId);
  const regenCount = sessionId ? countRegenBySession(articleId, sessionId) : 0;

  return NextResponse.json({
    cache: article?.ai_summary_cache ?? '',
    regen_count: regenCount,
    regen_limit: REGEN_LIMIT,
  });
}

export async function DELETE(req: NextRequest) {
  const origin = req.headers.get('origin') ?? '';
  const referer = req.headers.get('referer') ?? '';
  const base = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

  if (!origin.startsWith(base) && !referer.startsWith(base)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const articleId = Number(searchParams.get('id'));
  if (articleId) saveAiSummaryCache(articleId, '');
  return NextResponse.json({ success: true });
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const { title, content, lead, excerpt, article_id, force_refresh, session_id, pass_token } = body;

    if (!title) return NextResponse.json({ error: '缺少文章标题' }, { status: 400 });

    const apiKey = getSetting('anthropic_api_key').trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API Key 未配置，请前往后台「设置」页面填入 Anthropic API Key' },
        { status: 400 }
      );
    }
    if (getSetting('ai_summary_enabled') === '0') {
      return NextResponse.json({ error: 'AI 速读功能已关闭' }, { status: 403 });
    }

    // Cache hit — return immediately, no counting
    if (article_id && !force_refresh) {
      const article = getArticleById(Number(article_id));
      if (article?.ai_summary_cache) {
        return NextResponse.json({ cached: true, result: article.ai_summary_cache });
      }
    }

    // Rate-limit only applies to regens (force_refresh=true)
    if (force_refresh && article_id && session_id) {
      const regenCount = countRegenBySession(Number(article_id), String(session_id));

      if (regenCount >= REGEN_LIMIT) {
        if (!pass_token || !verifyPassToken(pass_token)) {
          return NextResponse.json(
            { error: 'CAPTCHA_REQUIRED', regen_count: regenCount, regen_limit: REGEN_LIMIT },
            { status: 429 }
          );
        }
        const article = getArticleById(Number(article_id));
        logAiAbuse(ip, Number(article_id), article?.title ?? title, regenCount + 1);
      }
    }

    logAiGen(
      ip,
      article_id ? Number(article_id) : undefined,
      session_id ? String(session_id) : '',
      !!force_refresh,
    );

    const bodyText = stripHtml(content ?? '');
    const articleText = [lead, excerpt, bodyText].filter(Boolean).join('\n').slice(0, 3000);

    let articleCustomPrompt = '';
    if (article_id) {
      const article = getArticleById(Number(article_id));
      articleCustomPrompt = article?.ai_custom_prompt?.trim() ?? '';
    }
    const globalCustomPrompt = getSetting('ai_summary_prompt').trim();
    const rawPrompt = articleCustomPrompt || globalCustomPrompt;

    const prompt = rawPrompt
      ? rawPrompt.replace(/\{\{title\}\}/g, title).replace(/\{\{content\}\}/g, articleText)
      : `你是一位专业的新闻编辑助手。请对以下新闻文章进行分析，用中文输出以下三部分（严格按格式，禁止多余内容）：\n\n【三点速读】\n用三个简短要点概括文章核心信息，每点不超过25字，用①②③标注，每点单独一行。\n\n【编辑观点】\n用2-3句话给出专业的新闻价值判断和深度点评，语言简练有力，体现资深媒体人视角。\n\n【关键词】\n提取3-5个最核心的关键词，用中文逗号分隔，无需#号。\n\n文章标题：${title}\n正文内容：${articleText}`;

    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 600,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!anthropicRes.ok) {
      if (anthropicRes.status === 401)
        return NextResponse.json({ error: 'API Key 无效，请在设置页面重新填写' }, { status: 401 });
      if (anthropicRes.status === 429)
        return NextResponse.json({ error: '请求过于频繁，请稍候再试' }, { status: 429 });
      return NextResponse.json({ error: `API 调用失败 (${anthropicRes.status})` }, { status: 500 });
    }

    const json = await anthropicRes.json();
    const result: string = json.content?.[0]?.text ?? '';

    if (article_id && result) {
      saveAiSummaryCache(Number(article_id), result);
    }

    return NextResponse.json({ cached: false, result });

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '服务器错误';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
