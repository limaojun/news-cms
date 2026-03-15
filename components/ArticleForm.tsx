// Generated: 2026-03-14 13:00
'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { Article, Category, Tag } from '@/lib/db';
import TagSelector from './TagSelector';
import SocialPublisher from './SocialPublisher';

const Editor = dynamic(() => import('./Editor'), { ssr: false, loading: () => (
  <div className="border border-border rounded-lg h-64 bg-stone-50 flex items-center justify-center">
    <span className="text-ink-muted text-sm font-sans">编辑器加载中…</span>
  </div>
) });

interface Props {
  article?: Partial<Article>;
  categories: Category[];
  allTags: Tag[];
  initialTagIds?: number[];
  initialAiPrompt?: string;
}

export default function ArticleForm({ article, categories, allTags, initialTagIds = [], initialAiPrompt = '' }: Props) {
  const router = useRouter();
  const isNew = !article?.id;
  const coverRef = useRef<HTMLInputElement>(null);

  const [title, setTitle]             = useState(article?.title ?? '');
  const [slug, setSlug]               = useState(article?.slug ?? '');
  const [content, setContent]         = useState(article?.content ?? '');
  const [excerpt, setExcerpt]         = useState(article?.excerpt ?? '');
  const [coverImage, setCoverImage]   = useState(article?.cover_image ?? '');
  const [coverBlur, setCoverBlur]     = useState(article?.cover_blur ?? '');
  const [categoryId, setCategoryId]   = useState<number | ''>(article?.category_id ?? '');
  const [status, setStatus]           = useState<'draft' | 'published'>(article?.status ?? 'draft');
  const [scheduledAt, setScheduledAt] = useState(article?.scheduled_at ?? '');
  const [author, setAuthor]           = useState(article?.author ?? '编辑部');
  const [seoTitle, setSeoTitle]       = useState(article?.seo_title ?? '');
  const [seoDesc, setSeoDesc]         = useState(article?.seo_description ?? '');
  const [ogImage, setOgImage]         = useState(article?.og_image ?? '');
  const [tagIds, setTagIds]           = useState<number[]>(initialTagIds);
  const [aiPrompt, setAiPrompt]       = useState(initialAiPrompt);
  const [saving, setSaving]           = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError]             = useState('');
  const [saved, setSaved]             = useState(false);

  // Auto-clear saved flash
  useEffect(() => {
    if (saved) { const t = setTimeout(() => setSaved(false), 2000); return () => clearTimeout(t); }
  }, [saved]);

  const handleCoverUpload = async (file: File) => {
    setUploadingCover(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res  = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (json.url)  { setCoverImage(json.url); if (!ogImage) setOgImage(json.url); }
      if (json.blur) { setCoverBlur(json.blur); }
    } catch { setError('封面图上传失败'); }
    finally { setUploadingCover(false); }
  };

  const handleSave = async (targetStatus?: 'draft' | 'published') => {
    if (!title.trim()) { setError('请输入文章标题'); return; }
    setSaving(true); setError('');

    const effectiveStatus = targetStatus ?? status;
    const payload = {
      title, slug: slug || undefined, content, excerpt,
      cover_image: coverImage,
      cover_blur:  coverBlur,
      category_id: categoryId === '' ? null : categoryId,
      status: effectiveStatus,
      // only set scheduled_at when staying as draft with a date
      scheduled_at: effectiveStatus === 'draft' && scheduledAt ? scheduledAt : null,
      author, seo_title: seoTitle, seo_description: seoDesc, og_image: ogImage,
      ai_custom_prompt: aiPrompt,
    };

    try {
      let res: Response;
      let savedId: number;

      if (isNew) {
        res = await fetch('/api/articles', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || '保存失败');
        const saved = await res.json();
        savedId = saved.id;
        // Sync tags
        await fetch(`/api/articles/${savedId}/tags`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tag_ids: tagIds }),
        });
        router.replace(`/admin/articles/${savedId}/edit`);
      } else {
        res = await fetch(`/api/articles/${article!.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || '保存失败');
        savedId = article!.id!;
        // Sync tags
        await fetch(`/api/articles/${savedId}/tags`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tag_ids: tagIds }),
        });
        setSaved(true);
        router.refresh();
      }
    } catch (e) { setError((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!article?.id || !confirm('确认删除此文章？此操作不可恢复。')) return;
    await fetch(`/api/articles/${article.id}`, { method: 'DELETE' });
    router.replace('/admin/articles');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-0">
      {/* Main editor */}
      <div className="flex-1 min-w-0">
        <div className="mb-4">
          <input
            type="text" value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="文章标题…"
            className="w-full font-serif text-2xl md:text-3xl font-bold text-ink border-0 border-b-2 border-border focus:border-accent outline-none bg-transparent py-3 placeholder:text-ink-muted/40 transition-colors"
          />
        </div>

        <Editor content={content} onChange={setContent} />

        <div className="mt-4">
          <label className="block font-sans text-xs font-medium text-ink-muted uppercase tracking-wider mb-2">文章摘要</label>
          <textarea
            value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={3}
            placeholder="简短描述文章内容（留空则自动从正文提取）"
            className="w-full border border-border rounded-lg px-3.5 py-2.5 font-sans text-sm text-ink placeholder:text-ink-muted/50 focus:border-accent outline-none resize-none"
          />
        </div>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 text-sm font-sans px-4 py-2.5 rounded-lg">{error}</div>
        )}
      </div>

      {/* Right panel */}
      <div className="w-full lg:w-72 xl:w-80 space-y-4 shrink-0">

        {/* Publish */}
        <div className="bg-paper border border-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-border font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">发布设置</div>
          <div className="p-4 space-y-3">
            <div>
              <label className="font-sans text-xs text-ink-muted mb-1 block">状态</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                className="w-full border border-border rounded px-2.5 py-2 font-sans text-sm text-ink focus:border-accent outline-none bg-paper">
                <option value="draft">草稿</option>
                <option value="published">已发布</option>
              </select>
            </div>
            {/* Scheduled publish — only shown for drafts */}
            {status === 'draft' && (
              <div>
                <label className="font-sans text-xs text-ink-muted mb-1 block">
                  定时发布
                  {scheduledAt && <span className="ml-1 text-accent font-medium">已设置</span>}
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt ? scheduledAt.slice(0, 16) : ''}
                  onChange={(e) => setScheduledAt(e.target.value ? new Date(e.target.value).toISOString() : '')}
                  min={new Date().toISOString().slice(0, 16)}
                  className="w-full border border-border rounded px-2.5 py-2 font-sans text-xs text-ink focus:border-accent outline-none bg-paper"
                />
                {scheduledAt && (
                  <button onClick={() => setScheduledAt('')} className="text-[10px] text-ink-muted hover:text-red-500 mt-1 transition-colors">
                    清除定时
                  </button>
                )}
                <p className="font-sans text-[10px] text-ink-muted mt-1">设置后由 Worker 在指定时间自动发布</p>
              </div>
            )}
            <div>
              <label className="font-sans text-xs text-ink-muted mb-1 block">作者</label>
              <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)}
                className="w-full border border-border rounded px-2.5 py-2 font-sans text-sm text-ink focus:border-accent outline-none" />
            </div>
            <div>
              <label className="font-sans text-xs text-ink-muted mb-1 block">URL 别名（slug）</label>
              <input type="text" value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                placeholder="留空则自动生成"
                className="w-full border border-border rounded px-2.5 py-2 font-sans text-sm text-ink-muted focus:border-accent outline-none" />
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => handleSave('draft')} disabled={saving}
                className="flex-1 py-2 border border-border rounded font-sans text-sm text-ink-secondary hover:border-ink-secondary transition-colors disabled:opacity-50">
                保存草稿
              </button>
              <button onClick={() => handleSave('published')} disabled={saving}
                className="flex-1 py-2 bg-accent text-white rounded font-sans text-sm font-medium hover:bg-accent-dark transition-colors disabled:opacity-50">
                {saving ? '保存中…' : saved ? '✓ 已保存' : '发布'}
              </button>
            </div>
            {!isNew && (
              <div className="pt-2 border-t border-border">
                <button onClick={handleDelete}
                  className="w-full py-2 font-sans text-sm text-red-600 hover:bg-red-50 rounded transition-colors">
                  删除文章
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Category */}
        <div className="bg-paper border border-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-border font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">分类</div>
          <div className="p-4">
            <select value={categoryId}
              onChange={(e) => setCategoryId(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full border border-border rounded px-2.5 py-2 font-sans text-sm text-ink focus:border-accent outline-none bg-paper">
              <option value="">— 不分类 —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {/* Tags */}
        <div className="bg-paper border border-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-border font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">标签</div>
          <div className="p-4">
            <TagSelector allTags={allTags} selectedIds={tagIds} onChange={setTagIds} />
            <p className="font-sans text-xs text-ink-muted mt-2">输入名称回车可新建标签</p>
          </div>
        </div>

        {/* Cover image */}
        <div className="bg-paper border border-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-border font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">封面图</div>
          <div className="p-4 space-y-3">
            {coverImage && (
              <div className="relative aspect-[16/9] rounded overflow-hidden bg-border">
                <Image src={coverImage} alt="封面图" fill className="object-cover" />
                <button onClick={() => setCoverImage('')}
                  className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded hover:bg-black/80">移除</button>
              </div>
            )}
            <input type="text" value={coverImage} onChange={(e) => setCoverImage(e.target.value)}
              placeholder="/uploads/image.jpg 或外部 URL"
              className="w-full border border-border rounded px-2.5 py-2 font-sans text-xs text-ink-muted focus:border-accent outline-none" />
            <button onClick={() => coverRef.current?.click()} disabled={uploadingCover}
              className="w-full py-2 border border-dashed border-border rounded font-sans text-sm text-ink-muted hover:border-accent hover:text-accent transition-colors disabled:opacity-50">
              {uploadingCover ? '上传中…' : '↑ 上传图片'}
            </button>
            <input ref={coverRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCoverUpload(f); e.target.value = ''; }} />
          </div>
        </div>

        {/* SEO */}
        <div className="bg-paper border border-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-border font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">SEO / 社交分享</div>
          <div className="p-4 space-y-3">
            <div>
              <label className="font-sans text-xs text-ink-muted mb-1 block">SEO 标题</label>
              <input type="text" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="留空则使用文章标题"
                className="w-full border border-border rounded px-2.5 py-2 font-sans text-xs text-ink focus:border-accent outline-none" />
              <p className="text-xs text-ink-muted mt-1">{seoTitle.length}/60</p>
            </div>
            <div>
              <label className="font-sans text-xs text-ink-muted mb-1 block">SEO 描述</label>
              <textarea value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} rows={2}
                placeholder="约 120–160 字符"
                className="w-full border border-border rounded px-2.5 py-2 font-sans text-xs text-ink focus:border-accent outline-none resize-none" />
              <p className="text-xs text-ink-muted mt-0.5">{seoDesc.length}/160 · Twitter + Facebook 预览</p>
            </div>
            <div>
              <label className="font-sans text-xs text-ink-muted mb-1 block">OG 图片 URL</label>
              <input type="text" value={ogImage} onChange={(e) => setOgImage(e.target.value)}
                placeholder="留空则使用封面图"
                className="w-full border border-border rounded px-2.5 py-2 font-sans text-xs text-ink-muted focus:border-accent outline-none" />
              <p className="text-xs text-ink-muted mt-1">建议 1200×630px · 自动输出 og: + twitter: meta</p>
            </div>
          </div>
        </div>

        {/* Social media publishing */}
        {!isNew && (
          <SocialPublisher
            articleId={article?.id}
            articleSlug={slug || article?.slug}
            articleTitle={title}
            articleExcerpt={excerpt || title}
          />
        )}

        {/* Per-article AI prompt */}
        <div className="bg-paper border border-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <div className="w-4 h-4 rounded flex-shrink-0 flex items-center justify-center" style={{background:'linear-gradient(135deg,#B91C1C,#7c3aed)'}}>
              <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
            </div>
            <span className="font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">AI 速读 · 本文设置</span>
          </div>
          <div className="p-4 space-y-3">
            <div>
              <label className="font-sans text-xs text-ink-muted mb-1 block">自定义提示词</label>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                rows={4}
                placeholder={'留空则使用全局设置的提示词\n可用变量：{{title}} {{content}}'}
                className="w-full border border-border rounded px-2.5 py-2 font-mono text-xs text-ink focus:border-accent outline-none resize-none leading-relaxed"
              />
              <p className="text-[10px] text-ink-muted mt-1 leading-relaxed">
                优先级：本文提示词 &gt; 全局自定义 &gt; 内置默认
              </p>
            </div>
            {!isNew && article?.ai_summary_cache && (
              <div className="bg-green-50 border border-green-200 rounded px-2.5 py-2 flex items-center justify-between gap-2">
                <span className="text-[10px] text-green-700 font-sans">已有缓存结果</span>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm('清除后下次阅读将重新消耗 Token 生成，确认？')) return;
                    await fetch(\`/api/ai-summary?id=\${article!.id}\`, { method: 'DELETE' });
                    alert('已清除缓存');
                  }}
                  className="text-[10px] text-red-500 hover:text-red-700 font-sans transition-colors"
                >
                  清除缓存
                </button>
              </div>
            )}
            {!isNew && !article?.ai_summary_cache && (
              <p className="text-[10px] text-ink-muted">尚未生成缓存，在文章页点击「生成 AI 点评」后自动保存</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
