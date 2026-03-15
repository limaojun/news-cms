// Generated: 2026-03-14 13:00
'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { generateSlug } from '@/lib/utils';

interface Tag { id: number; name: string; slug: string; article_count: number }

export default function AdminTagsPage() {
  const [tags, setTags]       = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [editId, setEditId]   = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [error, setError]     = useState('');

  const fetchTags = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tags');
      setTags(await res.json());
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchTags(); }, [fetchTags]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true); setError('');
    try {
      const slug = newSlug.trim() || generateSlug(newName) || newName.toLowerCase().replace(/\s+/g, '-');
      const res = await fetch('/api/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), slug }),
      });
      if (!res.ok) { setError((await res.json()).error || '创建失败'); return; }
      setNewName(''); setNewSlug('');
      await fetchTags();
    } finally { setCreating(false); }
  };

  const startEdit = (tag: Tag) => {
    setEditId(tag.id); setEditName(tag.name); setEditSlug(tag.slug);
  };

  const handleUpdate = async (id: number) => {
    if (!editName.trim()) return;
    setError('');
    const slug = editSlug.trim() || generateSlug(editName) || editName.toLowerCase().replace(/\s+/g, '-');
    const res = await fetch(`/api/tags/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName.trim(), slug }),
    });
    if (!res.ok) { setError((await res.json()).error || '更新失败'); return; }
    setEditId(null);
    await fetchTags();
  };

  const handleDelete = async (tag: Tag) => {
    if (!confirm(`删除标签"${tag.name}"？该标签与文章的关联也会一并删除。`)) return;
    await fetch(`/api/tags/${tag.id}`, { method: 'DELETE' });
    await fetchTags();
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-sans text-2xl font-bold text-ink">标签管理</h1>
        <Link href="/admin" className="font-sans text-sm text-ink-muted hover:text-accent transition-colors">
          ← 仪表盘
        </Link>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm font-sans px-4 py-2.5 rounded-lg">{error}</div>
      )}

      {/* Create new tag */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-3.5 border-b border-border font-sans text-sm font-semibold text-ink">新建标签</div>
        <form onSubmit={handleCreate} className="p-5 flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="font-sans text-xs text-ink-muted mb-1 block">标签名称</label>
            <input
              type="text" value={newName}
              onChange={(e) => { setNewName(e.target.value); setNewSlug(generateSlug(e.target.value)); }}
              placeholder="例：人工智能"
              className="w-full border border-border rounded px-3 py-2 font-sans text-sm text-ink focus:border-accent outline-none"
              required
            />
          </div>
          <div className="flex-1">
            <label className="font-sans text-xs text-ink-muted mb-1 block">Slug（自动生成）</label>
            <input
              type="text" value={newSlug}
              onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
              placeholder="ai"
              className="w-full border border-border rounded px-3 py-2 font-sans text-sm text-ink-muted focus:border-accent outline-none"
            />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={creating || !newName.trim()}
              className="w-full sm:w-auto px-5 py-2 bg-accent text-white font-sans text-sm font-medium rounded hover:bg-accent-dark transition-colors disabled:opacity-50">
              {creating ? '创建中…' : '创建'}
            </button>
          </div>
        </form>
      </div>

      {/* Tags table */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
          <span className="font-sans text-sm font-semibold text-ink">所有标签</span>
          <span className="font-sans text-xs text-ink-muted">{tags.length} 个标签</span>
        </div>

        {loading ? (
          <div className="py-12 text-center font-sans text-sm text-ink-muted">加载中…</div>
        ) : tags.length === 0 ? (
          <div className="py-12 text-center font-sans text-sm text-ink-muted">还没有标签，在上方创建第一个吧</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-admin-bg border-b border-border">
                <th className="text-left font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-5 py-3">名称</th>
                <th className="text-left font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Slug</th>
                <th className="text-left font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-4 py-3">文章数</th>
                <th className="text-right font-sans text-xs font-semibold text-ink-muted uppercase tracking-wider px-5 py-3">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tags.map((tag) => (
                <tr key={tag.id} className="hover:bg-stone-50 dark:hover:bg-white/5 transition-colors">
                  <td className="px-5 py-3.5">
                    {editId === tag.id ? (
                      <input
                        type="text" value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="border border-accent rounded px-2 py-1 font-sans text-sm text-ink outline-none w-full max-w-[180px]"
                        autoFocus
                        onKeyDown={(e) => { if (e.key === 'Enter') handleUpdate(tag.id); if (e.key === 'Escape') setEditId(null); }}
                      />
                    ) : (
                      <div className="flex items-center gap-2">
                        <Link href={`/tag/${tag.slug}`} target="_blank"
                          className="font-sans text-sm font-medium text-ink hover:text-accent transition-colors">
                          #{tag.name}
                        </Link>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 hidden sm:table-cell">
                    {editId === tag.id ? (
                      <input
                        type="text" value={editSlug}
                        onChange={(e) => setEditSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                        className="border border-border rounded px-2 py-1 font-sans text-xs text-ink-muted outline-none w-full max-w-[160px]"
                      />
                    ) : (
                      <span className="font-sans text-xs text-ink-muted font-mono">{tag.slug}</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-sans text-sm text-ink-muted">{tag.article_count ?? 0}</span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {editId === tag.id ? (
                        <>
                          <button onClick={() => handleUpdate(tag.id)}
                            className="font-sans text-xs text-white bg-accent px-3 py-1.5 rounded hover:bg-accent-dark transition-colors">
                            保存
                          </button>
                          <button onClick={() => setEditId(null)}
                            className="font-sans text-xs text-ink-muted hover:text-ink px-2 py-1.5">
                            取消
                          </button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEdit(tag)}
                            className="font-sans text-xs bg-stone-100 hover:bg-stone-200 text-ink px-3 py-1.5 rounded transition-colors">
                            编辑
                          </button>
                          <button onClick={() => handleDelete(tag)}
                            className="font-sans text-xs text-red-500 hover:text-red-700 px-2 py-1.5 transition-colors"
                            title="删除标签">
                            删除
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
