// Generated: 2026-03-14 13:00
'use client';

import { useState, useRef, useEffect } from 'react';
import { Tag } from '@/lib/db';
import { generateSlug } from '@/lib/utils';

interface Props {
  allTags: Tag[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}

export default function TagSelector({ allTags, selectedIds, onChange }: Props) {
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [tags, setTags] = useState<Tag[]>(allTags);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  const filtered = tags.filter(
    (t) => t.name.toLowerCase().includes(input.toLowerCase()) && !selectedIds.includes(t.id)
  );
  const selectedTags = tags.filter((t) => selectedIds.includes(t.id));

  const toggle = (id: number) => {
    onChange(selectedIds.includes(id) ? selectedIds.filter((i) => i !== id) : [...selectedIds, id]);
  };

  const createAndAdd = async () => {
    const name = input.trim();
    if (!name || creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug: generateSlug(name) || name.toLowerCase().replace(/\s+/g, '-') }),
      });
      if (!res.ok) { alert('标签创建失败'); return; }
      const newTag: Tag = await res.json();
      setTags((prev) => [...prev, newTag]);
      onChange([...selectedIds, newTag.id]);
      setInput('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      {/* Selected tags */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selectedTags.map((t) => (
            <span key={t.id} className="inline-flex items-center gap-1 font-sans text-xs bg-stone-100 text-ink-secondary rounded-full px-2.5 py-1">
              #{t.name}
              <button type="button" onClick={() => toggle(t.id)} className="text-ink-muted hover:text-accent ml-0.5">×</button>
            </span>
          ))}
        </div>
      )}

      {/* Input */}
      <input
        type="text"
        value={input}
        onChange={(e) => { setInput(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); if (filtered[0]) toggle(filtered[0].id); else createAndAdd(); }
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder="输入标签名，回车添加或新建…"
        className="w-full border border-border rounded px-2.5 py-2 font-sans text-sm text-ink focus:border-accent outline-none"
      />

      {/* Dropdown */}
      {open && (input || filtered.length > 0) && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-paper border border-border rounded-lg shadow-sm overflow-hidden max-h-48 overflow-y-auto">
          {filtered.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { toggle(t.id); setInput(''); setOpen(false); }}
              className="w-full text-left px-3 py-2 font-sans text-sm text-ink hover:bg-paper2 flex items-center justify-between"
            >
              <span>#{t.name}</span>
              {t.article_count !== undefined && (
                <span className="text-xs text-ink-muted">{t.article_count} 篇</span>
              )}
            </button>
          ))}
          {input.trim() && !tags.find((t) => t.name.toLowerCase() === input.trim().toLowerCase()) && (
            <button
              type="button"
              onClick={createAndAdd}
              disabled={creating}
              className="w-full text-left px-3 py-2 font-sans text-sm text-accent hover:bg-red-50 border-t border-border"
            >
              {creating ? '创建中…' : `＋ 新建标签"${input.trim()}"`}
            </button>
          )}
          {filtered.length === 0 && !input.trim() && (
            <p className="px-3 py-2 font-sans text-xs text-ink-muted">输入标签名搜索或新建</p>
          )}
        </div>
      )}
    </div>
  );
}
