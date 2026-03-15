// Admin auth middleware — HTTP Basic Auth via ADMIN_USER / ADMIN_PASS env vars
// Falls back to admin / admin123 if not set (dev mode only)
import { NextRequest, NextResponse } from 'next/server';

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';

function isAuthenticated(req: NextRequest): boolean {
  const auth = req.headers.get('authorization') ?? '';
  if (!auth.startsWith('Basic ')) return false;
  const decoded = Buffer.from(auth.slice(6), 'base64').toString('utf-8');
  const [user, ...rest] = decoded.split(':');
  const pass = rest.join(':');
  return user === ADMIN_USER && pass === ADMIN_PASS;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminPage = pathname.startsWith('/admin');
  const isProtectedApi = pathname.startsWith('/api/') &&
    !pathname.startsWith('/api/ai-summary') &&
    !pathname.startsWith('/api/ai-captcha') &&
    !pathname.startsWith('/api/search') &&
    !pathname.startsWith('/api/view-count') &&
    !pathname.startsWith('/api/rss');

  if (!isAdminPage && !isProtectedApi) return NextResponse.next();

  if (isAuthenticated(req)) return NextResponse.next();

  return new NextResponse('Unauthorized', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="News CMS Admin", charset="UTF-8"',
    },
  });
}

export const config = {
  matcher: ['/admin/:path*', '/api/:path*'],
};
