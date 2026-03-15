'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const nav = [
  { label: '仪表盘',   href: '/admin',          icon: '◈' },
  { label: '文章管理', href: '/admin/articles',  icon: '◧' },
  { label: '标签管理', href: '/admin/tags',      icon: '◇' },
  { label: '媒体库',   href: '/admin/media',     icon: '◫' },
  { label: '社交发布', href: '/admin/social',    icon: '◎' },
  { label: '设置',     href: '/admin/settings',  icon: '⊙' },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);

  return (
    <aside className="admin-sidebar flex flex-col">
      <div className="px-6 py-5 border-b border-white/10">
        <Link href="/" className="masthead-font text-white text-xl font-bold block">新闻站</Link>
        <span className="font-sans text-[10px] text-white/40 uppercase tracking-widest mt-0.5 block">管理后台</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map(({ label, href, icon }) => (
          <Link key={href} href={href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded font-sans text-sm transition-colors ${
              isActive(href) ? 'bg-accent text-white' : 'text-white/60 hover:text-white hover:bg-white/8'
            }`}>
            <span className="text-base w-5 text-center">{icon}</span>
            {label}
          </Link>
        ))}
      </nav>

      <div className="px-3 py-3 border-t border-white/10">
        {/* Backup shortcut */}
        <a href="/api/backup" download
          className="flex items-center gap-3 px-3 py-2 rounded font-sans text-sm text-white/40 hover:text-white/70 hover:bg-white/8 transition-colors">
          <span className="text-base w-5 text-center">⬇</span>
          备份数据
        </a>
      </div>

      <div className="px-6 py-4 border-t border-white/10 space-y-2">
        <Link href="/search" target="_blank"
          className="block font-sans text-xs text-white/40 hover:text-white/70 transition-colors">
          ↗ 前台搜索
        </Link>
        <Link href="/"
          className="block font-sans text-xs text-white/40 hover:text-white/70 transition-colors">
          ← 返回前台
        </Link>
      </div>
    </aside>
  );
}
