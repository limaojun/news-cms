'use client';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import ImageExtension from '@tiptap/extension-image';
import LinkExtension from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { useCallback, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

const MediaPickerModal = dynamic(() => import('./MediaPickerModal'), { ssr: false });

interface EditorProps { content: string; onChange: (html: string) => void; }

function ToolBtn({ onClick, active, title, children }: {
  onClick: () => void; active?: boolean; title: string; children: React.ReactNode;
}) {
  return (
    <button type="button" title={title} onClick={onClick}
      className={`px-2.5 py-1.5 rounded text-sm font-medium transition-colors ${active ? 'bg-ink text-white' : 'text-ink-secondary hover:bg-stone-100 dark:hover:bg-white/10 hover:text-ink'}`}>
      {children}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-border mx-1 self-center" />;
}

export default function Editor({ content, onChange }: EditorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [mediaOpen, setMediaOpen] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: { languageClassPrefix: 'language-' } }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      LinkExtension.configure({ openOnClick: false, HTMLAttributes: { rel: 'noopener noreferrer' } }),
      ImageExtension.configure({ allowBase64: false }),
      Placeholder.configure({ placeholder: '在此开始撰写文章内容……' }),
      CharacterCount,
    ],
    content,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: { attributes: { class: 'ProseMirror focus:outline-none' } },
  });

  const insertImage = useCallback((url: string) => {
    if (!editor) return;
    editor.chain().focus().setImage({ src: url }).run();
  }, [editor]);

  const handleImageUpload = useCallback(async (file: File) => {
    if (!editor) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res  = await fetch('/api/upload', { method: 'POST', body: formData });
      const json = await res.json();
      if (json.url) editor.chain().focus().setImage({ src: json.url, alt: file.name }).run();
    } catch { alert('图片上传失败，请重试'); }
  }, [editor]);

  const setLink = () => {
    if (!editor) return;
    const prev = editor.getAttributes('link').href ?? '';
    const url  = window.prompt('输入链接地址', prev);
    if (url === null) return;
    if (url === '') { editor.chain().focus().extendMarkRange('link').unsetLink().run(); }
    else            { editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run(); }
  };

  if (!editor) return null;

  const charCount = editor.storage.characterCount.characters();
  const wordCount = editor.storage.characterCount.words();

  return (
    <>
      <div className="border border-border rounded-lg overflow-hidden bg-paper">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-border bg-paper2">
          <ToolBtn title="正文" onClick={() => editor.chain().focus().setParagraph().run()} active={editor.isActive('paragraph')}>正文</ToolBtn>
          <ToolBtn title="标题 H2" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })}>H2</ToolBtn>
          <ToolBtn title="标题 H3" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive('heading', { level: 3 })}>H3</ToolBtn>
          <Divider />
          <ToolBtn title="粗体" onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')}><strong>B</strong></ToolBtn>
          <ToolBtn title="斜体" onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')}><em>I</em></ToolBtn>
          <ToolBtn title="下划线" onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')}><span className="underline">U</span></ToolBtn>
          <ToolBtn title="删除线" onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive('strike')}><s>S</s></ToolBtn>
          <Divider />
          <ToolBtn title="左对齐" onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })}>≡</ToolBtn>
          <ToolBtn title="居中" onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })}>≡</ToolBtn>
          <Divider />
          <ToolBtn title="无序列表" onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')}>• 列表</ToolBtn>
          <ToolBtn title="有序列表" onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')}>1. 列表</ToolBtn>
          <Divider />
          <ToolBtn title="引用块" onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')}>引用</ToolBtn>
          <ToolBtn title="代码块" onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive('codeBlock')}>代码</ToolBtn>
          <ToolBtn title="分割线" onClick={() => editor.chain().focus().setHorizontalRule().run()}>─ 分割线</ToolBtn>
          <Divider />
          <ToolBtn title="插入链接" onClick={setLink} active={editor.isActive('link')}>🔗 链接</ToolBtn>
          {/* Upload from disk */}
          <ToolBtn title="上传图片" onClick={() => fileRef.current?.click()}>↑ 上传</ToolBtn>
          {/* Pick from media library */}
          <ToolBtn title="从媒体库选图" onClick={() => setMediaOpen(true)}>🖼 媒体库</ToolBtn>
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(f); e.target.value = ''; }} />
          <Divider />
          <ToolBtn title="撤销" onClick={() => editor.chain().focus().undo().run()}>↩</ToolBtn>
          <ToolBtn title="重做" onClick={() => editor.chain().focus().redo().run()}>↪</ToolBtn>
        </div>

        <EditorContent editor={editor} />

        <div className="flex items-center justify-end gap-4 px-4 py-2 border-t border-border bg-paper2 text-xs text-ink-muted font-sans">
          <span>{charCount} 字符</span>
          <span>{wordCount} 词</span>
        </div>
      </div>

      {mediaOpen && (
        <MediaPickerModal
          onSelect={(url) => { insertImage(url); setMediaOpen(false); }}
          onClose={() => setMediaOpen(false)}
        />
      )}
    </>
  );
}
