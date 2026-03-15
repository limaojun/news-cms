import Link from 'next/link';
import { getCategories, getTags, getSetting } from '@/lib/db';

export default function SiteFooter() {
  const categories = getCategories();
  const tags       = getTags().slice(0, 20);
  const siteName   = getSetting('site_name') || '新闻站';
  const siteDesc   = getSetting('site_description') || '专业、及时、深度的新闻资讯平台。';

  return (
    <footer className="border-t border-border mt-16 bg-paper2">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <p className="masthead-font text-2xl font-bold text-ink mb-2">{siteName}</p>
            <p className="font-sans text-sm text-ink-muted leading-relaxed">{siteDesc}</p>
            <div className="flex items-center gap-3 mt-4">
              <a href="/api/rss" target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-sans text-xs text-ink-muted hover:text-accent transition-colors border border-border rounded px-2.5 py-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6.18 15.64a2.18 2.18 0 0 1 2.18 2.18C8.36 19.01 7.38 20 6.18 20C4.98 20 4 19.01 4 17.82a2.18 2.18 0 0 1 2.18-2.18M4 4.44A15.56 15.56 0 0 1 19.56 20h-2.83A12.73 12.73 0 0 0 4 7.27V4.44m0 5.66a9.9 9.9 0 0 1 9.9 9.9h-2.83A7.07 7.07 0 0 0 4 12.93V10.1z"/>
                </svg>
                RSS 订阅
              </a>
              <a href="/api/rss?format=atom" target="_blank" rel="noopener noreferrer"
                className="font-sans text-xs text-ink-muted hover:text-accent transition-colors">
                Atom
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-3">栏目</h3>
            <ul className="space-y-1.5">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/category/${c.slug}`} className="font-sans text-sm text-ink-secondary hover:text-accent transition-colors">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {tags.length > 0 && (
            <div>
              <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-ink-muted mb-3">热门标签</h3>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <Link key={t.slug} href={`/tag/${t.slug}`}
                    className="font-sans text-xs text-ink-secondary hover:text-accent hover:border-accent border border-border rounded-full px-2.5 py-1 transition-colors">
                    {t.name}
                    {t.article_count ? <span className="ml-1 text-ink-muted">{t.article_count}</span> : null}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-border pt-6 flex flex-col md:flex-row items-center justify-between gap-2">
          <p className="font-sans text-xs text-ink-muted">
            © {new Date().getFullYear()} {siteName} · 保留所有权利
          </p>
          <div className="flex gap-4">
            <Link href="/sitemap.xml" className="font-sans text-xs text-ink-muted hover:text-accent">Sitemap</Link>
            <a href="/api/rss" className="font-sans text-xs text-ink-muted hover:text-accent">RSS</a>
            <Link href="/admin" className="font-sans text-xs text-ink-muted hover:text-accent">管理后台</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
