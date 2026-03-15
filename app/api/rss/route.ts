// GET /api/rss  →  RSS 2.0 feed
// GET /api/rss?format=atom  →  Atom 1.0 feed
import { NextRequest, NextResponse } from 'next/server';
import { getArticles, getSetting } from '@/lib/db';
import { autoExcerpt, stripHtml, absoluteUrl } from '@/lib/utils';

const BASE = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cdata(str: string): string {
  return `<![CDATA[${str.replace(/]]>/g, ']]]]><![CDATA[')}]]>`;
}

export async function GET(req: NextRequest) {
  const format = new URL(req.url).searchParams.get('format') ?? 'rss';

  const siteName    = getSetting('site_name')    || '新闻站';
  const siteDesc    = getSetting('site_description') || '专业、及时、深度的新闻资讯';
  const articles    = getArticles({ status: 'published', limit: 50 });
  const lastUpdated = articles[0]?.published_at ?? articles[0]?.created_at ?? new Date().toISOString();

  if (format === 'atom') {
    const items = articles.map((a) => {
      const link    = `${BASE}/article/${a.slug}`;
      const summary = a.excerpt || autoExcerpt(stripHtml(a.content), 200);
      const updated = a.updated_at ?? a.published_at ?? a.created_at;
      return `  <entry>
    <id>${escapeXml(link)}</id>
    <title>${cdata(a.title)}</title>
    <link href="${escapeXml(link)}"/>
    <updated>${new Date(updated).toISOString()}</updated>
    <published>${new Date(a.published_at ?? a.created_at).toISOString()}</published>
    <author><name>${escapeXml(a.author)}</name></author>
    ${a.category_name ? `<category term="${escapeXml(a.category_name)}"/>` : ''}
    <summary type="text">${escapeXml(summary)}</summary>
    <content type="html">${cdata(a.content)}</content>
  </entry>`;
    }).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${BASE}/</id>
  <title>${cdata(siteName)}</title>
  <subtitle>${cdata(siteDesc)}</subtitle>
  <link rel="alternate" href="${BASE}/"/>
  <link rel="self" href="${BASE}/api/rss?format=atom"/>
  <updated>${new Date(lastUpdated).toISOString()}</updated>
  <generator>News CMS</generator>
${items}
</feed>`;
    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/atom+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  // RSS 2.0
  const items = articles.map((a) => {
    const link    = `${BASE}/article/${a.slug}`;
    const summary = a.excerpt || autoExcerpt(stripHtml(a.content), 200);
    const pubDate = new Date(a.published_at ?? a.created_at).toUTCString();
    const imgTag  = a.cover_image
      ? `\n    <enclosure url="${escapeXml(absoluteUrl(a.cover_image))}" type="image/webp" length="0"/>`
      : '';
    return `  <item>
    <title>${cdata(a.title)}</title>
    <link>${escapeXml(link)}</link>
    <guid isPermaLink="true">${escapeXml(link)}</guid>
    <pubDate>${pubDate}</pubDate>
    <author>${escapeXml(a.author)}</author>
    ${a.category_name ? `<category>${escapeXml(a.category_name)}</category>` : ''}
    <description>${cdata(summary)}</description>
    <content:encoded>${cdata(a.content)}</content:encoded>${imgTag}
  </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${cdata(siteName)}</title>
    <link>${BASE}/</link>
    <description>${cdata(siteDesc)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date(lastUpdated).toUTCString()}</lastBuildDate>
    <atom:link href="${BASE}/api/rss" rel="self" type="application/rss+xml"/>
    <generator>News CMS</generator>
${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
