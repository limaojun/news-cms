'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';

interface MediaItem { id: number; url: string; original_name: string; size: number; created_at: string; }
interface Props { onSelect: (url: string) => void; onClose: () => void; }

function formatBytes(b: number) {
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
  return (b / (1024 * 1024)).toFixed(1) + ' MB';
}

export default function MediaPickerModal({ onSelect, onClose }: Props) {
  const [items, setItems]       = useState<MediaItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/media');
      setItems(await res.json());
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchMedia(); }, [fetchMedia]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const upload = async (files: FileList) => {
    setUploading(true);
    try {
      await Promise.all(Array.from(files).map(async (file) => {
        const fd = new FormData();
        fd.append('file', file);
        await fetch('/api/upload', { method: 'POST', body: fd });
      }));
      await fetchMedia();
    } finally { setUploading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative bg-paper border border-border rounded-xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <h2 className="font-sans text-base font-semibold text-ink">选择图片</h2>
          <div className="flex items-center gap-2">
            <button onClick={() => fileRef.current?.click()} disabled={uploading}
              className="font-sans text-sm px-3 py-1.5 bg-accent text-white rounded hover:bg-accent-dark transition-colors disabled:opacity-50">
              {uploading ? '上传中…' : '↑ 上传新图片'}
            </button>
            <button onClick={onClose} className="p-1.5 text-ink-muted hover:text-ink rounded hover:bg-stone-100 dark:hover:bg-white/8 transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
            onChange={(e) => { if (e.target.files?.length) upload(e.target.files); e.target.value = ''; }} />
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-ink-muted font-sans text-sm">加载中…</div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <p className="font-sans text-sm text-ink-muted">媒体库为空</p>
              <button onClick={() => fileRef.current?.click()} className="font-sans text-sm text-accent hover:underline">上传第一张图片</button>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {items.map((item) => (
                <button key={item.id} onClick={() => setSelected(item)}
                  className={`group relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${selected?.id === item.id ? 'border-accent ring-2 ring-accent/30' : 'border-transparent hover:border-accent/50'}`}>
                  <Image src={item.url} alt={item.original_name} fill className="object-cover" sizes="120px" />
                  {selected?.id === item.id && (
                    <div className="absolute inset-0 bg-accent/20 flex items-center justify-center">
                      <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-border px-5 py-3 flex items-center justify-between gap-4 bg-paper2 rounded-b-xl">
          {selected ? (
            <div className="min-w-0 flex-1">
              <p className="font-sans text-xs font-medium text-ink truncate">{selected.original_name}</p>
              <p className="font-sans text-[10px] text-ink-muted">{formatBytes(selected.size)}</p>
            </div>
          ) : (
            <p className="font-sans text-xs text-ink-muted">点击图片选择</p>
          )}
          <div className="flex gap-2 shrink-0">
            <button onClick={onClose} className="font-sans text-sm px-4 py-1.5 border border-border rounded hover:border-ink-secondary transition-colors">
              取消
            </button>
            <button onClick={() => selected && onSelect(selected.url)} disabled={!selected}
              className="font-sans text-sm px-4 py-1.5 bg-accent text-white rounded hover:bg-accent-dark transition-colors disabled:opacity-40">
              插入图片
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
