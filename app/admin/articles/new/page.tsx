// Generated: 2026-03-14 13:00
import Link from 'next/link';
import ArticleForm from '@/components/ArticleForm';
import { getCategories, getTags } from '@/lib/db';

export const metadata = { title: '新建文章' };

export default function NewArticlePage() {
  const [categories, allTags] = [getCategories(), getTags()];
  return (
    <div className="p-6 md:p-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/articles" className="font-sans text-sm text-ink-muted hover:text-accent transition-colors">
          ← 文章管理
        </Link>
        <span className="text-border">/</span>
        <h1 className="font-sans text-lg font-semibold text-ink">新建文章</h1>
      </div>
      <ArticleForm categories={categories} allTags={allTags} />
    </div>
  );
}
