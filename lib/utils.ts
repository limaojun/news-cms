// Generated: 2026-03-14 12:00
import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export function formatDate(dateStr: string, fmt = 'yyyy年MM月dd日'): string {
  try {
    return format(parseISO(dateStr), fmt, { locale: zhCN });
  } catch {
    return dateStr;
  }
}

export function formatDateShort(dateStr: string): string {
  return formatDate(dateStr, 'MM月dd日 HH:mm');
}

/** Strip HTML tags to get plain text */
export function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/** Estimate reading time (Chinese: ~300 chars/min, English: ~200 words/min) */
export function readingTime(content: string): string {
  const text = stripHtml(content);
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const words = text.replace(/[\u4e00-\u9fa5]/g, '').trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.ceil(chineseChars / 300 + words / 200);
  return `${minutes} 分钟阅读`;
}

/** Generate URL-safe slug from a title */
export function generateSlug(title: string): string {
  // Remove non-ASCII chars, replace spaces with hyphens
  const ascii = title
    .replace(/[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');

  if (ascii.length >= 3) return ascii.replace(/-+/g, '-');

  // Fallback: timestamp-based slug
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

/** Auto-generate an excerpt from HTML content */
export function autoExcerpt(content: string, maxLen = 120): string {
  const text = stripHtml(content);
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trimEnd() + '…';
}

/** Make a URL absolute using the base URL */
export function absoluteUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  if (path.startsWith('http')) return path;
  return base + (path.startsWith('/') ? path : '/' + path);
}

/** Format file size in human-readable form */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
