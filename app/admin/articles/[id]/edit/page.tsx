// Generated: 2026-03-14 13:00
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ArticleForm from '@/components/ArticleForm';
import { getArticleById, getCategories, getTags, getArticleTags } from '@/lib/db';

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const article = getArticleById(Number(id));
  return { title: article ? `编辑：${article.title}` : '文章未找到' };
}

export default async function EditArticlePage({ params }: Props) {
  const { id } = await params;
  const numId = Number(id);
  const [article, categories, allTags] = await Promise.all([
    getArticleById(numId),
    getCategories(),
    getTags(),
  ]);
  if (!article) notFound();

  const initialTagIds = getArticleTags(numId).map((t) => t.id);
  const initialAiPrompt = article.ai_custom_prompt ?? '';

  return (
    <div className="p-6 md:p-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/articles" className="font-sans text-sm text-ink-muted hover:text-accent transition-colors">
          ← 文章管理
        </Link>
        <span className="text-border">/</span>
        <span className="font-sans text-sm text-ink-muted line-clamp-1 max-w-xs">{article.title}</span>
        {article.status === 'published' && (
          <Link href={`/article/${article.slug}`} target="_blank"
            className="ml-auto font-sans text-xs text-ink-muted hover:text-accent border border-border rounded px-2.5 py-1 transition-colors bg-paper">
            ↗ 查看文章
          </Link>
        )}
      </div>
      <ArticleForm article={article} categories={categories} allTags={allTags} initialTagIds={initialTagIds} initialAiPrompt={initialAiPrompt} />
    </div>
  );
}
