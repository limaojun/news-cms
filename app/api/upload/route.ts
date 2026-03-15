import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { createMedia } from '@/lib/db';

const UPLOADS_DIR  = path.join(process.cwd(), 'public', 'uploads');
const MAX_SIZE_MB   = 10;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: '没有收到文件' }, { status: 400 });
    if (!ALLOWED_TYPES.includes(file.type)) return NextResponse.json({ error: '仅支持 JPG、PNG、WebP、GIF 格式' }, { status: 400 });
    if (file.size > MAX_SIZE_MB * 1024 * 1024) return NextResponse.json({ error: `文件大小不能超过 ${MAX_SIZE_MB}MB` }, { status: 400 });

    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

    const buffer    = Buffer.from(await file.arrayBuffer());
    const isGif     = file.type === 'image/gif';
    const ext       = isGif ? 'gif' : 'webp';
    const timestamp = Date.now();
    const random    = Math.random().toString(36).slice(2, 8);
    const filename  = `${timestamp}-${random}.${ext}`;
    const filepath  = path.join(UPLOADS_DIR, filename);

    let finalBuffer  = buffer;
    let finalSize    = file.size;
    let blurDataURL  = '';

    if (!isGif) {
      try {
        const sharp = (await import('sharp')).default;
        // Main image
        finalBuffer = await sharp(buffer)
          .resize(1600, 1200, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 85 })
          .toBuffer();
        finalSize = finalBuffer.length;

        // Blur placeholder: 10×10 base64
        const blurBuf = await sharp(buffer)
          .resize(10, 10, { fit: 'inside' })
          .webp({ quality: 20 })
          .toBuffer();
        blurDataURL = `data:image/webp;base64,${blurBuf.toString('base64')}`;
      } catch {
        finalBuffer = buffer;
        finalSize   = file.size;
      }
    }

    fs.writeFileSync(filepath, finalBuffer);
    const url = `/uploads/${filename}`;

    const media = createMedia({
      filename,
      original_name: file.name,
      url,
      size:      finalSize,
      mime_type: isGif ? 'image/gif' : 'image/webp',
    });

    return NextResponse.json({ url, blur: blurDataURL, media }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : '上传失败' }, { status: 500 });
  }
}
