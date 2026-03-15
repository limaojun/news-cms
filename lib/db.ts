// Generated: 2026-03-14 13:00
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'news.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

let _db: ReturnType<typeof Database> | null = null;

function getDb() {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    initDb(_db);
    runMigrations(_db);
  }
  return _db;
}

function initDb(db: ReturnType<typeof Database>) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id   INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS articles (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      title           TEXT NOT NULL,
      slug            TEXT NOT NULL UNIQUE,
      content         TEXT DEFAULT '',
      excerpt         TEXT DEFAULT '',
      cover_image     TEXT DEFAULT '',
      cover_blur      TEXT DEFAULT '',
      category_id     INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      status          TEXT DEFAULT 'draft' CHECK(status IN ('draft','published')),
      author          TEXT DEFAULT '编辑部',
      seo_title       TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      og_image        TEXT DEFAULT '',
      view_count      INTEGER DEFAULT 0,
      created_at      TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at      TEXT DEFAULT (datetime('now', 'localtime')),
      published_at    TEXT,
      scheduled_at    TEXT,
      ai_custom_prompt TEXT DEFAULT '',
      ai_summary_cache TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS media (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      filename      TEXT NOT NULL,
      original_name TEXT,
      url           TEXT NOT NULL,
      size          INTEGER DEFAULT 0,
      mime_type     TEXT DEFAULT '',
      created_at    TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS tags (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL UNIQUE,
      slug       TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS article_tags (
      article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
      tag_id     INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (article_id, tag_id)
    );

    INSERT OR IGNORE INTO categories (name, slug) VALUES
      ('国内', 'domestic'),
      ('国际', 'international'),
      ('财经', 'finance'),
      ('科技', 'technology'),
      ('体育', 'sports'),
      ('文化', 'culture');

    CREATE TABLE IF NOT EXISTS settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    INSERT OR IGNORE INTO settings (key, value) VALUES
      ('anthropic_api_key', ''),
      ('site_name', '新闻站'),
      ('site_description', '专业、及时、深度的新闻资讯'),
      ('ai_summary_enabled', '1'),
      ('ai_summary_prompt', ''),
      ('twitter_api_key', ''),
      ('twitter_api_secret', ''),
      ('twitter_access_token', ''),
      ('twitter_access_secret', ''),
      ('telegram_bot_token', ''),
      ('telegram_chat_id', ''),
      ('facebook_page_id', ''),
      ('facebook_page_token', ''),
      ('home_hero_count', '1'),
      ('home_sidebar_count', '5'),
      ('home_featured_count', '2'),
      ('home_grid_count', '9'),
      ('home_list_count', '6');

    CREATE TABLE IF NOT EXISTS ai_gen_log (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      ip         TEXT NOT NULL,
      article_id INTEGER,
      session_id TEXT DEFAULT '',
      is_regen   INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS social_queue (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      article_id   INTEGER REFERENCES articles(id) ON DELETE CASCADE,
      article_slug TEXT NOT NULL DEFAULT '',
      platform     TEXT NOT NULL CHECK(platform IN ('twitter','telegram','facebook')),
      status       TEXT NOT NULL DEFAULT 'pending'
                   CHECK(status IN ('pending','processing','sent','failed','cancelled')),
      scheduled_at TEXT NOT NULL,
      sent_at      TEXT,
      custom_text  TEXT DEFAULT '',
      platform_msg_id TEXT DEFAULT '',
      error_msg    TEXT DEFAULT '',
      retry_count  INTEGER DEFAULT 0,
      created_at   TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at   TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS ai_abuse_alerts (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      ip            TEXT NOT NULL,
      article_id    INTEGER,
      article_title TEXT DEFAULT '',
      gen_count     INTEGER DEFAULT 1,
      is_read       INTEGER DEFAULT 0,
      created_at    TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // FTS5 full-text search virtual table (trigram tokenizer for CJK)
  // Use content= so we don't duplicate data; keep in sync via triggers.
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts5(
      title,
      excerpt,
      content,
      author,
      content='articles',
      content_rowid='id',
      tokenize='trigram'
    );

    CREATE TRIGGER IF NOT EXISTS articles_ai AFTER INSERT ON articles BEGIN
      INSERT INTO articles_fts(rowid, title, excerpt, content, author)
      VALUES (new.id, new.title, new.excerpt, new.content, new.author);
    END;

    CREATE TRIGGER IF NOT EXISTS articles_au AFTER UPDATE ON articles BEGIN
      INSERT INTO articles_fts(articles_fts, rowid, title, excerpt, content, author)
      VALUES ('delete', old.id, old.title, old.excerpt, old.content, old.author);
      INSERT INTO articles_fts(rowid, title, excerpt, content, author)
      VALUES (new.id, new.title, new.excerpt, new.content, new.author);
    END;

    CREATE TRIGGER IF NOT EXISTS articles_ad AFTER DELETE ON articles BEGIN
      INSERT INTO articles_fts(articles_fts, rowid, title, excerpt, content, author)
      VALUES ('delete', old.id, old.title, old.excerpt, old.content, old.author);
    END;
  `);
}

// ─── Runtime migration (safe for existing DBs) ───────────────────────────────
function runMigrations(db: ReturnType<typeof Database>) {
  const migrations = [
    `ALTER TABLE articles ADD COLUMN ai_custom_prompt TEXT DEFAULT ''`,
    `ALTER TABLE articles ADD COLUMN ai_summary_cache TEXT DEFAULT ''`,
    `CREATE TABLE IF NOT EXISTS social_queue (id INTEGER PRIMARY KEY AUTOINCREMENT, article_id INTEGER, article_slug TEXT NOT NULL DEFAULT '', platform TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', scheduled_at TEXT NOT NULL, sent_at TEXT, custom_text TEXT DEFAULT '', platform_msg_id TEXT DEFAULT '', error_msg TEXT DEFAULT '', retry_count INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now','localtime')), updated_at TEXT DEFAULT (datetime('now','localtime')))`,
    `ALTER TABLE ai_gen_log ADD COLUMN session_id TEXT DEFAULT ''`,
    `ALTER TABLE ai_gen_log ADD COLUMN is_regen INTEGER DEFAULT 0`,
    `ALTER TABLE articles ADD COLUMN cover_blur TEXT DEFAULT ''`,
    `ALTER TABLE articles ADD COLUMN scheduled_at TEXT`,
  ];
  for (const sql of migrations) {
    try { db.exec(sql); } catch { /* column already exists */ }
  }
}

export default getDb;
export { getDb };

// ─── Types ────────────────────────────────────────────────────────────────────

// Forward-declared so Article can reference it
interface TagRef { id: number; name: string; slug: string; }

export interface Article {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  cover_image: string;
  cover_blur: string;
  category_id: number | null;
  category_name?: string;
  category_slug?: string;
  status: 'draft' | 'published';
  author: string;
  seo_title: string;
  seo_description: string;
  og_image: string;
  view_count: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  scheduled_at: string | null;
  ai_custom_prompt: string;
  ai_summary_cache: string;
  tags?: TagRef[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Media {
  id: number;
  filename: string;
  original_name: string;
  url: string;
  size: number;
  mime_type: string;
  created_at: string;
}

// ─── Article queries ──────────────────────────────────────────────────────────

export function getArticles(opts: {
  status?: 'draft' | 'published' | 'all';
  category_slug?: string;
  limit?: number;
  offset?: number;
} = {}): Article[] {
  const db = getDb();
  const { status = 'all', category_slug, limit = 50, offset = 0 } = opts;

  let where = 'WHERE 1=1';
  const params: unknown[] = [];

  if (status !== 'all') {
    where += ' AND a.status = ?';
    params.push(status);
  }
  if (category_slug) {
    where += ' AND c.slug = ?';
    params.push(category_slug);
  }

  params.push(limit, offset);

  return db.prepare(`
    SELECT a.*, c.name AS category_name, c.slug AS category_slug
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    ${where}
    ORDER BY a.published_at DESC, a.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params) as Article[];
}

export function getArticleBySlug(slug: string): Article | null {
  const db = getDb();
  const article = db.prepare(`
    SELECT a.*, c.name AS category_name, c.slug AS category_slug
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.slug = ?
  `).get(slug) as Article | undefined;
  return article ?? null;
}

export function getArticleById(id: number): Article | null {
  const db = getDb();
  const article = db.prepare(`
    SELECT a.*, c.name AS category_name, c.slug AS category_slug
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.id = ?
  `).get(id) as Article | undefined;
  return article ?? null;
}

export function createArticle(data: Partial<Article>): Article {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO articles (title, slug, content, excerpt, cover_image, cover_blur, category_id,
      status, author, seo_title, seo_description, og_image, published_at, scheduled_at,
      ai_custom_prompt, ai_summary_cache)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.title, data.slug, data.content ?? '', data.excerpt ?? '',
    data.cover_image ?? '', data.cover_blur ?? '',
    data.category_id ?? null,
    data.status ?? 'draft', data.author ?? '编辑部',
    data.seo_title ?? '', data.seo_description ?? '',
    data.og_image ?? '',
    data.status === 'published' ? new Date().toISOString() : null,
    data.scheduled_at ?? null,
    data.ai_custom_prompt ?? '', data.ai_summary_cache ?? '',
  );
  return getArticleById(result.lastInsertRowid as number)!;
}

export function updateArticle(id: number, data: Partial<Article>): Article | null {
  const db = getDb();
  const existing = getArticleById(id);
  if (!existing) return null;

  const publishedAt =
    data.status === 'published' && !existing.published_at
      ? new Date().toISOString()
      : existing.published_at;

  // Clear scheduled_at when publishing manually
  const scheduledAt = data.status === 'published' ? null : (data.scheduled_at ?? existing.scheduled_at ?? null);

  db.prepare(`
    UPDATE articles SET
      title = ?, slug = ?, content = ?, excerpt = ?, cover_image = ?, cover_blur = ?,
      category_id = ?, status = ?, author = ?, seo_title = ?, seo_description = ?,
      og_image = ?, published_at = ?, scheduled_at = ?,
      ai_custom_prompt = ?,
      ai_summary_cache = ?,
      updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(
    data.title ?? existing.title,
    data.slug ?? existing.slug,
    data.content ?? existing.content,
    data.excerpt ?? existing.excerpt,
    data.cover_image ?? existing.cover_image,
    data.cover_blur ?? existing.cover_blur ?? '',
    data.category_id ?? existing.category_id,
    data.status ?? existing.status,
    data.author ?? existing.author,
    data.seo_title ?? existing.seo_title,
    data.seo_description ?? existing.seo_description,
    data.og_image ?? existing.og_image,
    publishedAt,
    scheduledAt,
    data.ai_custom_prompt ?? existing.ai_custom_prompt ?? '',
    data.ai_summary_cache ?? existing.ai_summary_cache ?? '',
    id,
  );
  return getArticleById(id);
}

/** Returns draft articles whose scheduled_at has passed — used by the worker */
export function getScheduledDue(): Article[] {
  return getDb().prepare(`
    SELECT a.*, c.name AS category_name, c.slug AS category_slug
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.status = 'draft'
      AND a.scheduled_at IS NOT NULL
      AND a.scheduled_at <= datetime('now', 'localtime')
  `).all() as Article[];
}

/** Full DB export for backup */
export function exportBackup(): Record<string, unknown> {
  const db = getDb();
  return {
    exported_at: new Date().toISOString(),
    articles:    db.prepare('SELECT * FROM articles ORDER BY id').all(),
    categories:  db.prepare('SELECT * FROM categories ORDER BY id').all(),
    tags:        db.prepare('SELECT * FROM tags ORDER BY id').all(),
    article_tags:db.prepare('SELECT * FROM article_tags').all(),
    media:       db.prepare('SELECT * FROM media ORDER BY id').all(),
    settings:    db.prepare("SELECT key, value FROM settings WHERE key NOT LIKE '%secret%' AND key NOT LIKE '%token%' AND key NOT LIKE '%api_key%'").all(),
  };
}

export function deleteArticle(id: number): boolean {
  const db = getDb();
  const result = db.prepare('DELETE FROM articles WHERE id = ?').run(id);
  return result.changes > 0;
}

export function incrementViewCount(slug: string) {
  const db = getDb();
  db.prepare('UPDATE articles SET view_count = view_count + 1 WHERE slug = ?').run(slug);
}

// ─── Category queries ─────────────────────────────────────────────────────────

export function getCategories(): Category[] {
  return getDb().prepare('SELECT * FROM categories ORDER BY id').all() as Category[];
}

// ─── Media queries ────────────────────────────────────────────────────────────

export function getMedia(limit = 60, offset = 0): Media[] {
  return getDb().prepare(
    'SELECT * FROM media ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(limit, offset) as Media[];
}

export function createMedia(data: Omit<Media, 'id' | 'created_at'>): Media {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO media (filename, original_name, url, size, mime_type)
    VALUES (?, ?, ?, ?, ?)
  `).run(data.filename, data.original_name, data.url, data.size, data.mime_type);
  return db.prepare('SELECT * FROM media WHERE id = ?').get(result.lastInsertRowid) as Media;
}

export function deleteMedia(id: number): boolean {
  const result = getDb().prepare('DELETE FROM media WHERE id = ?').run(id);
  return result.changes > 0;
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export function getArticleCount(opts: { status?: 'draft' | 'published' | 'all'; category_slug?: string } = {}): number {
  const db = getDb();
  const { status = 'all', category_slug } = opts;
  let where = 'WHERE 1=1';
  const params: unknown[] = [];
  if (status !== 'all') { where += ' AND a.status = ?'; params.push(status); }
  if (category_slug)    { where += ' AND c.slug = ?';   params.push(category_slug); }
  const row = db.prepare(`
    SELECT COUNT(*) as n FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    ${where}
  `).get(...params) as { n: number };
  return row?.n ?? 0;
}

export function getArticlesByTagCount(tagSlug: string): number {
  const row = getDb().prepare(`
    SELECT COUNT(*) as n FROM articles a
    JOIN article_tags at ON a.id = at.article_id
    JOIN tags t ON at.tag_id = t.id
    WHERE t.slug = ? AND a.status = 'published'
  `).get(tagSlug) as { n: number };
  return row?.n ?? 0;
}
  const db = getDb();
  const totalArticles  = (db.prepare('SELECT COUNT(*) as n FROM articles').get() as { n: number }).n;
  const published      = (db.prepare("SELECT COUNT(*) as n FROM articles WHERE status='published'").get() as { n: number }).n;
  const drafts         = (db.prepare("SELECT COUNT(*) as n FROM articles WHERE status='draft'").get() as { n: number }).n;
  const totalViews     = (db.prepare('SELECT COALESCE(SUM(view_count),0) as n FROM articles').get() as { n: number }).n;
  const mediaCount     = (db.prepare('SELECT COUNT(*) as n FROM media').get() as { n: number }).n;
  const recent         = db.prepare(`
    SELECT id, title, status, created_at, view_count
    FROM articles ORDER BY created_at DESC LIMIT 6
  `).all();

  return { totalArticles, published, drafts, totalViews, mediaCount, recent };
}

// ─── AI summary cache ────────────────────────────────────────────────────────

export function saveAiSummaryCache(articleId: number, cache: string): void {
  getDb().prepare(`
    UPDATE articles SET ai_summary_cache = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(cache, articleId);
}

export function clearAiSummaryCache(articleId: number): void {
  saveAiSummaryCache(articleId, '');
}

// ─── Tag types & queries ──────────────────────────────────────────────────────

export interface Tag {
  id: number;
  name: string;
  slug: string;
  article_count?: number;
}

export function getTags(): Tag[] {
  return getDb().prepare(`
    SELECT t.*, COUNT(at.article_id) AS article_count
    FROM tags t
    LEFT JOIN article_tags at ON t.id = at.tag_id
    GROUP BY t.id
    ORDER BY article_count DESC, t.name ASC
  `).all() as Tag[];
}

export function getTagBySlug(slug: string): Tag | null {
  const tag = getDb().prepare('SELECT * FROM tags WHERE slug = ?').get(slug) as Tag | undefined;
  return tag ?? null;
}

export function createTag(name: string, slug: string): Tag {
  const db = getDb();
  const result = db.prepare('INSERT INTO tags (name, slug) VALUES (?, ?)').run(name, slug);
  return db.prepare('SELECT * FROM tags WHERE id = ?').get(result.lastInsertRowid) as Tag;
}

export function updateTag(id: number, name: string, slug: string): boolean {
  const result = getDb().prepare('UPDATE tags SET name = ?, slug = ? WHERE id = ?').run(name, slug, id);
  return result.changes > 0;
}

export function deleteTag(id: number): boolean {
  const result = getDb().prepare('DELETE FROM tags WHERE id = ?').run(id);
  return result.changes > 0;
}

/** Get all tag IDs for an article */
export function getArticleTags(articleId: number): Tag[] {
  return getDb().prepare(`
    SELECT t.* FROM tags t
    JOIN article_tags at ON t.id = at.tag_id
    WHERE at.article_id = ?
    ORDER BY t.name
  `).all(articleId) as Tag[];
}

/** Replace all tags for an article (sync from editor) */
export function setArticleTags(articleId: number, tagIds: number[]) {
  const db = getDb();
  const sync = db.transaction((ids: number[]) => {
    db.prepare('DELETE FROM article_tags WHERE article_id = ?').run(articleId);
    const ins = db.prepare('INSERT OR IGNORE INTO article_tags (article_id, tag_id) VALUES (?, ?)');
    for (const tid of ids) ins.run(articleId, tid);
  });
  sync(tagIds);
}

/** Get published articles by tag slug */
export function getArticlesByTag(tagSlug: string, limit = 30, offset = 0): Article[] {
  return getDb().prepare(`
    SELECT a.*, c.name AS category_name, c.slug AS category_slug
    FROM articles a
    LEFT JOIN categories c ON a.category_id = c.id
    JOIN article_tags at ON a.id = at.article_id
    JOIN tags t ON at.tag_id = t.id
    WHERE t.slug = ? AND a.status = 'published'
    ORDER BY a.published_at DESC, a.created_at DESC
    LIMIT ? OFFSET ?
  `).all(tagSlug, limit, offset) as Article[];
}

// ─── Full-text search ─────────────────────────────────────────────────────────

export interface SearchResult extends Article {
  snippet: string;
  rank: number;
}

export function searchArticles(query: string, limit = 20, offset = 0): SearchResult[] {
  if (!query.trim()) return [];
  const db = getDb();

  // Wrap each token with * for prefix/substring matching via trigram
  const ftsQuery = query.trim().split(/\s+/).map(t => `"${t.replace(/"/g, '')}"`).join(' OR ');

  try {
    const rows = db.prepare(`
      SELECT
        a.*,
        c.name AS category_name,
        c.slug AS category_slug,
        snippet(articles_fts, 0, '<mark>', '</mark>', '…', 20) AS snippet,
        articles_fts.rank AS rank
      FROM articles_fts
      JOIN articles a ON articles_fts.rowid = a.id
      LEFT JOIN categories c ON a.category_id = c.id
      WHERE articles_fts MATCH ? AND a.status = 'published'
      ORDER BY rank
      LIMIT ? OFFSET ?
    `).all(ftsQuery, limit, offset) as SearchResult[];
    return rows;
  } catch {
    // Fallback: LIKE search if FTS query syntax fails
    const like = `%${query.trim()}%`;
    return db.prepare(`
      SELECT a.*, c.name AS category_name, c.slug AS category_slug,
        '' AS snippet, 0 AS rank
      FROM articles a
      LEFT JOIN categories c ON a.category_id = c.id
      WHERE (a.title LIKE ? OR a.excerpt LIKE ? OR a.content LIKE ?)
        AND a.status = 'published'
      ORDER BY a.published_at DESC
      LIMIT ? OFFSET ?
    `).all(like, like, like, limit, offset) as SearchResult[];
  }
}

/** Rebuild FTS index (call once after migration) */
export function rebuildFts() {
  getDb().exec(`INSERT INTO articles_fts(articles_fts) VALUES('rebuild')`);
}

// ─── AI rate limit & abuse log ───────────────────────────────────────────────

/**
 * Count how many times a given session has RE-GENERATED (force_refresh)
 * for a specific article. This is the per-article-per-session regen limit.
 */
export function countRegenBySession(articleId: number, sessionId: string): number {
  const db = getDb();
  const row = db.prepare(`
    SELECT COUNT(*) as n FROM ai_gen_log
    WHERE article_id = ? AND session_id = ? AND is_regen = 1
  `).get(articleId, sessionId) as { n: number };
  return row?.n ?? 0;
}

export function logAiGen(ip: string, articleId?: number, sessionId = '', isRegen = false): void {
  getDb().prepare(
    'INSERT INTO ai_gen_log (ip, article_id, session_id, is_regen) VALUES (?, ?, ?, ?)'
  ).run(ip, articleId ?? null, sessionId, isRegen ? 1 : 0);
}

/** @deprecated kept for backward compat — new code uses countRegenBySession */
export function countAiGenToday(ip: string): number {
  const db = getDb();
  const row = db.prepare(`
    SELECT COUNT(*) as n FROM ai_gen_log
    WHERE ip = ? AND date(created_at) = date('now', 'localtime') AND is_regen = 1
  `).get(ip) as { n: number };
  return row?.n ?? 0;
}

export function logAiAbuse(ip: string, articleId: number | null, articleTitle: string, count: number): void {
  getDb().prepare(
    'INSERT INTO ai_abuse_alerts (ip, article_id, article_title, gen_count) VALUES (?, ?, ?, ?)'
  ).run(ip, articleId, articleTitle, count);
}

export interface AiAbuseAlert {
  id: number;
  ip: string;
  article_id: number | null;
  article_title: string;
  gen_count: number;
  is_read: number;
  created_at: string;
}

export function getAiAbuseAlerts(onlyUnread = false): AiAbuseAlert[] {
  const db = getDb();
  const where = onlyUnread ? 'WHERE is_read = 0' : '';
  return db.prepare(
    `SELECT * FROM ai_abuse_alerts ${where} ORDER BY created_at DESC LIMIT 100`
  ).all() as AiAbuseAlert[];
}

export function markAiAlertRead(id: number): void {
  getDb().prepare('UPDATE ai_abuse_alerts SET is_read = 1 WHERE id = ?').run(id);
}

export function markAllAiAlertsRead(): void {
  getDb().prepare('UPDATE ai_abuse_alerts SET is_read = 1').run();
}

export function countUnreadAiAlerts(): number {
  const row = getDb().prepare(
    'SELECT COUNT(*) as n FROM ai_abuse_alerts WHERE is_read = 0'
  ).get() as { n: number };
  return row?.n ?? 0;
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export interface Settings {
  anthropic_api_key: string;
  site_name: string;
  site_description: string;
  ai_summary_enabled: string;
  ai_summary_prompt: string;
}

export function getSetting(key: string): string {
  // Ensure settings table exists first
  const db = getDb();
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
    return row?.value ?? '';
  } catch {
    return '';
  }
}

export function setSetting(key: string, value: string): void {
  getDb().prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, datetime('now', 'localtime'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, value);
}

export function getAllSettings(): Record<string, string> {
  const db = getDb();
  try {
    const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
    return Object.fromEntries(rows.map(r => [r.key, r.value]));
  } catch {
    return {};
  }
}

// ─── Social Queue ─────────────────────────────────────────────────────────────

export type Platform = 'twitter' | 'telegram' | 'facebook';
export type QueueStatus = 'pending' | 'processing' | 'sent' | 'failed' | 'cancelled';

export interface SocialQueueItem {
  id: number;
  article_id: number;
  article_slug: string;
  platform: Platform;
  status: QueueStatus;
  scheduled_at: string;
  sent_at: string | null;
  custom_text: string;
  platform_msg_id: string;
  error_msg: string;
  retry_count: number;
  created_at: string;
  updated_at: string;
  // joined from articles
  article_title?: string;
  cover_image?: string;
  excerpt?: string;
}

export function getSocialQueue(opts: {
  status?: QueueStatus | 'all';
  limit?: number;
  offset?: number;
} = {}): SocialQueueItem[] {
  const { status = 'all', limit = 50, offset = 0 } = opts;
  const db = getDb();

  if (status !== 'all') {
    return db.prepare(`
      SELECT q.*, a.title AS article_title, a.cover_image, a.excerpt
      FROM social_queue q
      LEFT JOIN articles a ON q.article_id = a.id
      WHERE q.status = ?
      ORDER BY q.scheduled_at ASC
      LIMIT ? OFFSET ?
    `).all(status, limit, offset) as SocialQueueItem[];
  }

  return db.prepare(`
    SELECT q.*, a.title AS article_title, a.cover_image, a.excerpt
    FROM social_queue q
    LEFT JOIN articles a ON q.article_id = a.id
    ORDER BY q.scheduled_at ASC
    LIMIT ? OFFSET ?
  `).all(limit, offset) as SocialQueueItem[];
}

export function getSocialQueueDue(): SocialQueueItem[] {
  return getDb().prepare(`
    SELECT q.*, a.title AS article_title, a.cover_image, a.excerpt,
           a.slug AS article_slug_from_art
    FROM social_queue q
    LEFT JOIN articles a ON q.article_id = a.id
    WHERE q.status = 'pending'
      AND q.scheduled_at <= datetime('now', 'localtime')
      AND q.retry_count < 3
    ORDER BY q.scheduled_at ASC
    LIMIT 20
  `).all() as SocialQueueItem[];
}

export function addToSocialQueue(data: {
  article_id: number;
  article_slug: string;
  platform: Platform;
  scheduled_at: string;
  custom_text?: string;
}): SocialQueueItem {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO social_queue (article_id, article_slug, platform, scheduled_at, custom_text)
    VALUES (?, ?, ?, ?, ?)
  `).run(data.article_id, data.article_slug, data.platform, data.scheduled_at, data.custom_text ?? '');
  return db.prepare('SELECT * FROM social_queue WHERE id = ?').get(result.lastInsertRowid) as SocialQueueItem;
}

export function updateQueueItem(id: number, data: Partial<{
  status: QueueStatus;
  sent_at: string;
  platform_msg_id: string;
  error_msg: string;
  retry_count: number;
}>): void {
  const sets = Object.entries(data).map(([k]) => `${k} = ?`).join(', ');
  const vals = Object.values(data);
  getDb().prepare(`
    UPDATE social_queue SET ${sets}, updated_at = datetime('now', 'localtime') WHERE id = ?
  `).run(...vals, id);
}

export function cancelQueueItem(id: number): boolean {
  const r = getDb().prepare(
    `UPDATE social_queue SET status = 'cancelled', updated_at = datetime('now','localtime')
     WHERE id = ? AND status = 'pending'`
  ).run(id);
  return r.changes > 0;
}

export function deleteQueueItem(id: number): boolean {
  return getDb().prepare('DELETE FROM social_queue WHERE id = ?').run(id).changes > 0;
}

export function getSocialQueueStats() {
  const db = getDb();
  const rows = db.prepare(
    `SELECT status, COUNT(*) as n FROM social_queue GROUP BY status`
  ).all() as { status: string; n: number }[];
  const byStatus = Object.fromEntries(rows.map(r => [r.status, r.n]));
  return {
    pending:    byStatus['pending']    ?? 0,
    processing: byStatus['processing'] ?? 0,
    sent:       byStatus['sent']       ?? 0,
    failed:     byStatus['failed']     ?? 0,
    cancelled:  byStatus['cancelled']  ?? 0,
  };
}
