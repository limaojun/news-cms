'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useRef, useEffect, useTransition } from 'react';
import ThemeToggle from './ThemeToggle';

interface Category { name: string; slug: string }
interface Props {
  categories: Category[];
  activeCategorySlug?: string;
  siteName?: string;
}

export default function SiteHeader({ categories, activeCategorySlug, siteName = '新闻站' }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (searchParams.get('q')) setSearchOpen(true); }, [searchParams]);
  useEffect(() => { if (searchOpen) setTimeout(() => inputRef.current?.focus(), 80); }, [searchOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    startTransition(() => router.push(`/search?q=${encodeURIComponent(q)}`));
  };

  return (
    <header className="border-b border-border bg-paper sticky top-0 z-40">
      {/* Top row */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 pt-4 pb-3 flex items-center gap-4">
        <span className="text-xs text-ink-muted font-sans hidden lg:block whitespace-nowrap">
          {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
        </span>

        <div className="flex-1 flex justify-start lg:justify-center">
          <Link href="/" className="masthead-font text-2xl md:text-4xl font-bold text-ink tracking-tight">
            {siteName}
          </Link>
        </div>

        <div className="flex items-center gap-1">
          {/* RSS */}
          <a href="/api/rss" target="_blank" rel="noopener noreferrer" aria-label="RSS 订阅"
            className="p-2 rounded text-ink-muted hover:text-accent hover:bg-stone-100 dark:hover:bg-white/8 transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6.18 15.64a2.18 2.18 0 0 1 2.18 2.18C8.36 19.01 7.38 20 6.18 20C4.98 20 4 19.01 4 17.82a2.18 2.18 0 0 1 2.18-2.18M4 4.44A15.56 15.56 0 0 1 19.56 20h-2.83A12.73 12.73 0 0 0 4 7.27V4.44m0 5.66a9.9 9.9 0 0 1 9.9 9.9h-2.83A7.07 7.07 0 0 0 4 12.93V10.1z"/>
            </svg>
          </a>
          {/* Search */}
          <button onClick={() => setSearchOpen((o) => !o)} aria-label="搜索"
            className={`p-2 rounded transition-colors ${searchOpen ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink hover:bg-stone-100 dark:hover:bg-white/8'}`}>
            {searchOpen ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            )}
          </button>
          {/* Dark mode toggle */}
          <ThemeToggle />
          {/* Admin link */}
          <Link href="/admin" className="hidden md:inline-block text-xs font-sans text-ink-muted hover:text-accent transition-colors border border-border rounded px-2.5 py-1 ml-1">
            后台
          </Link>
        </div>
      </div>

      {/* Red accent bar */}
      <div className="h-[3px] bg-accent" />

      {/* Search bar */}
      {searchOpen && (
        <div className="border-b border-border bg-paper2">
          <form onSubmit={handleSubmit} className="max-w-[1280px] mx-auto px-4 md:px-8 py-3 flex items-center gap-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-ink-muted flex-shrink-0">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input ref={inputRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索标题、内容、作者…"
              className="flex-1 bg-transparent font-sans text-base text-ink placeholder:text-ink-muted/50 outline-none" />
            {query && (
              <button type="submit" className="flex-shrink-0 bg-accent text-white font-sans text-sm px-4 py-1.5 rounded hover:bg-accent-dark transition-colors">
                搜索
              </button>
            )}
            <button type="button" onClick={() => { setQuery(''); setSearchOpen(false); }} className="text-xs font-sans text-ink-muted hover:text-ink">
              取消
            </button>
          </form>
        </div>
      )}

      {/* Category nav */}
      <nav className="max-w-[1280px] mx-auto px-4 md:px-8">
        <ul className="flex gap-0.5 overflow-x-auto py-1.5 no-scrollbar">
          <li>
            <Link href="/"
              className={`font-sans text-sm font-medium px-3 py-1.5 rounded whitespace-nowrap transition-colors block ${!activeCategorySlug ? 'bg-ink text-white' : 'text-ink-secondary hover:bg-stone-100 dark:hover:bg-white/8 hover:text-ink'}`}>
              全部
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`}
                className={`font-sans text-sm font-medium px-3 py-1.5 rounded whitespace-nowrap transition-colors block ${activeCategorySlug === c.slug ? 'bg-ink text-white' : 'text-ink-secondary hover:bg-stone-100 dark:hover:bg-white/8 hover:text-ink'}`}>
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
