// Generated: 2026-03-14 12:00
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-paper flex flex-col items-center justify-center text-center px-4">
      <div className="masthead-font text-8xl font-bold text-border select-none mb-6">404</div>
      <h1 className="font-serif text-2xl font-bold text-ink mb-3">页面未找到</h1>
      <p className="font-sans text-base text-ink-muted mb-8">
        您访问的页面不存在，可能已被删除或链接有误。
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 bg-accent text-white font-sans text-sm font-medium px-6 py-3 rounded hover:bg-accent-dark transition-colors"
      >
        返回首页
      </Link>
    </div>
  );
}
