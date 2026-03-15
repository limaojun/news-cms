import type { Metadata } from 'next';
import { Playfair_Display, Noto_Serif_SC, Noto_Sans_SC } from 'next/font/google';
import { getSetting } from '@/lib/db';
import './globals.css';

const playfair  = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap' });
const notoSerif = Noto_Serif_SC({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-noto-serif', display: 'swap' });
const notoSans  = Noto_Sans_SC({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-noto-sans', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const siteName = getSetting('site_name') || '新闻站';
  const siteDesc = getSetting('site_description') || '专业、及时、深度的新闻资讯';
  const base     = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  return {
    title:        { default: siteName, template: `%s | ${siteName}` },
    description:  siteDesc,
    metadataBase: new URL(base),
    alternates:   { types: { 'application/rss+xml': `${base}/api/rss` } },
  };
}

// Inline script to apply dark class before first paint — prevents FOUC
const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('theme');
    var d = t ? t === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (d) document.documentElement.classList.add('dark');
  } catch(e){}
})();
`.trim();

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${playfair.variable} ${notoSerif.variable} ${notoSans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
