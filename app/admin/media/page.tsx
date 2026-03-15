// Generated: 2026-03-14 12:00
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { formatBytes } from '@/lib/utils';

interface MediaItem {
  id: number;
  filename: string;
  original_name: string;
  url: string;
  size: number;
  mime_type: string;
  created_at: string;
}

export default function MediaPage() {
  const [items, setItems]         = useState<MediaItem[]>([]);
  const [loading, setLoading]     = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected]   = useState<MediaItem | null>(null);
  const [copied, setCopied]       = useState(false);
  const [dragOver, setDragOver]   = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/media');
      setItems(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMedia(); }, [fetchMedia]);

  const upload = async (files: FileList | File[]) => {
    setUploading(true);
    const list = Array.from(files);
    try {
      await Promise.all(list.map(async (file) => {
        const fd = new FormData();
        fd.append('file', file);
        await fetch('/api/upload', { method: 'POST', body: fd });
      }));
      await fetchMedia();
    } catch {
      alert('部分文件上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (item: MediaItem) => {
    if (!confirm(`删除文件 ${item.original_name}？`)) return;
    await fetch(`/api/media/${item.id}`, { method: 'DELETE' });
    setSelected(null);
    await fetchMedia();
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = () => setDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) upload(e.dataTransfer.files);
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-sans text-2xl font-bold text-ink">媒体库</h1>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-2 bg-accent text-white font-sans text-sm font-medium px-4 py-2.5 rounded hover:bg-accent-dark transition-colors disabled:opacity-60"
        >
          {uploading ? '上传中…' : '↑ 上传图片'}
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => { if (e.target.files?.length) upload(e.target.files); e.target.value = ''; }}
        />
      </div>

      {/* Drop zone */}
      <div
        ref={dropRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`mb-6 border-2 border-dashed rounded-lg py-8 text-center transition-colors ${
          dragOver
            ? 'border-accent bg-red-50'
            : 'border-border hover:border-ink-muted'
        }`}
      >
        <p className="font-sans text-sm text-ink-muted">
          {dragOver ? '松开鼠标以上传' : '拖拽图片到此处，或点击右上角"上传图片"按钮'}
        </p>
        <p className="font-sans text-xs text-ink-muted/60 mt-1">
          支持 JPG、PNG、WebP、GIF · 单文件最大 10MB · 自动转为 WebP
        </p>
      </div>

      {/* Grid + detail panel */}
      <div className="flex gap-6">
        {/* Media grid */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="aspect-square bg-stone-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-20">
              <p className="font-sans text-sm text-ink-muted">媒体库为空，请先上传图片</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelected(item)}
                  className={`relative aspect-square rounded-lg overflow-hidden bg-stone-100 group ring-2 transition-all ${
                    selected?.id === item.id ? 'ring-accent' : 'ring-transparent hover:ring-ink-muted'
                  }`}
                >
                  <Image
                    src={item.url}
                    alt={item.original_name}
                    fill
                    className="object-cover"
                    sizes="150px"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="w-64 shrink-0 bg-white border border-border rounded-lg overflow-hidden self-start sticky top-4">
            <div className="relative aspect-square bg-stone-100">
              <Image src={selected.url} alt={selected.original_name} fill className="object-contain p-2" />
            </div>
            <div className="p-4 space-y-3">
              <div>
                <p className="font-sans text-xs text-ink-muted mb-0.5">文件名</p>
                <p className="font-sans text-sm text-ink break-all">{selected.original_name}</p>
              </div>
              <div>
                <p className="font-sans text-xs text-ink-muted mb-0.5">格式 / 大小</p>
                <p className="font-sans text-sm text-ink">{selected.mime_type.split('/')[1].toUpperCase()} · {formatBytes(selected.size)}</p>
              </div>
              <div>
                <p className="font-sans text-xs text-ink-muted mb-1">URL</p>
                <div className="flex gap-1.5">
                  <input
                    readOnly
                    value={selected.url}
                    className="flex-1 min-w-0 border border-border rounded px-2 py-1.5 font-sans text-xs text-ink-muted bg-stone-50 truncate"
                  />
                  <button
                    onClick={() => copyUrl(selected.url)}
                    className="flex-shrink-0 px-2 py-1.5 border border-border rounded font-sans text-xs text-ink-secondary hover:border-accent hover:text-accent transition-colors"
                  >
                    {copied ? '✓' : '复制'}
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <a
                  href={selected.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center py-1.5 border border-border rounded font-sans text-xs text-ink-secondary hover:border-ink-secondary transition-colors"
                >
                  查看原图
                </a>
                <button
                  onClick={() => handleDelete(selected)}
                  className="flex-1 py-1.5 border border-red-200 rounded font-sans text-xs text-red-600 hover:bg-red-50 transition-colors"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <p className="font-sans text-xs text-ink-muted mt-4 text-right">
          共 {items.length} 张图片
        </p>
      )}
    </div>
  );
}
