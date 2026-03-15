# 新闻站 CMS

一个基于 **Next.js 15 + SQLite** 的轻量级新闻网站内容管理系统，无需数据库服务器，开箱即用。

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | Next.js 15 (App Router) |
| 语言 | TypeScript |
| 数据库 | SQLite (better-sqlite3，本地文件) |
| 样式 | Tailwind CSS + @tailwindcss/typography |
| 富文本 | TipTap 编辑器 |
| 字体 | Playfair Display (报头) + Noto Serif SC (正文) + Noto Sans SC (UI) |
| 图片处理 | sharp (自动转 WebP，限宽 1600px) |

---

## 功能一览

### 读者端
- **首页**：Hero 大图 + 侧边最新文章 + 三栏文章网格
- **分类页**：按栏目浏览文章
- **文章页**：舒适的中文衬线字体排版，响应式（手机 / iPad / 桌面）
- **分享按钮**：X (Twitter) · Facebook
- **Sitemap**：`/sitemap.xml` 自动生成
- **robots.txt**：`/robots.txt` 自动生成

### SEO / 社交分享
- 每篇文章自动输出：
  - `og:title` · `og:description` · `og:image` · `og:type=article`
  - `twitter:card=summary_large_image` · `twitter:title` · `twitter:image`
- 后台可独立设置 SEO 标题、描述、OG 图片

### 后台管理 (`/admin`)
- **仪表盘**：文章总数 / 已发布 / 草稿 / 总阅读量，最近文章列表
- **文章管理**：新建、编辑、删除、状态筛选
- **富文本编辑器**：TipTap，支持 H2/H3、粗体、斜体、下划线、链接、图片、引用、代码块、列表、分割线、字数统计
- **媒体库**：拖拽 / 点击上传，网格预览，复制 URL，删除

---

## 快速开始

### 1. 克隆 / 解压项目

```bash
cd news-cms
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

```bash
cp .env.example .env.local
# 编辑 .env.local，将 NEXT_PUBLIC_BASE_URL 改为你的域名
```

### 4. 启动开发服务器

```bash
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 查看前台，[http://localhost:3000/admin](http://localhost:3000/admin) 进入后台。

数据库文件会在首次启动时自动创建于 `data/news.db`，上传图片保存至 `public/uploads/`。

### 5. 生产构建

```bash
npm run build
npm start
```

---

## 目录结构

```
news-cms/
├── app/
│   ├── page.tsx                  # 首页
│   ├── article/[slug]/page.tsx   # 文章详情
│   ├── category/[slug]/page.tsx  # 分类页
│   ├── admin/
│   │   ├── page.tsx              # 仪表盘
│   │   ├── articles/             # 文章管理
│   │   └── media/                # 媒体库
│   ├── api/
│   │   ├── articles/             # 文章 CRUD API
│   │   ├── upload/               # 图片上传 API
│   │   └── media/                # 媒体 API
│   ├── sitemap.ts                # 自动 sitemap
│   ├── robots.ts                 # robots.txt
│   └── globals.css               # 全局样式
├── components/
│   ├── AdminSidebar.tsx          # 后台侧边栏
│   ├── ArticleForm.tsx           # 文章编辑表单
│   └── Editor.tsx                # TipTap 富文本编辑器
├── lib/
│   ├── db.ts                     # SQLite 数据库操作
│   └── utils.ts                  # 工具函数
├── data/                         # SQLite 数据库文件（自动创建）
├── public/uploads/               # 上传图片存储（自动创建）
├── .env.example                  # 环境变量模板
└── README.md
```

---

## 默认分类

系统预置以下 6 个栏目，可直接在数据库中增删：

| 名称 | Slug |
|------|------|
| 国内 | domestic |
| 国际 | international |
| 财经 | finance |
| 科技 | technology |
| 体育 | sports |
| 文化 | culture |

---

## 自定义网站名称

全局搜索替换 `新闻站` 为你的网站名称即可。字体选用 Playfair Display 作为报头字体，适合正式新闻媒体风格。

---

## 图片处理规则

- 上传时自动使用 sharp 转换为 **WebP** 格式
- 长边限制 **1600px**（不放大小图）
- 原始 GIF 保持原格式
- 文件大小限制：**10MB**

---

## 部署建议

- **Vercel**：Next.js 官方平台，免费套餐即可运行，但 SQLite 文件在 Serverless 环境下需挂载持久存储（如 `/tmp` 仅临时）
- **VPS / 云服务器**：最推荐，SQLite 直接存于磁盘，`pm2` 管理进程即可
- **Docker**：将 `data/` 和 `public/uploads/` 挂载为 volume

### VPS 部署示例

```bash
npm run build
npm install -g pm2
pm2 start "npm start" --name news-cms
pm2 save
pm2 startup
```

---

## 后续扩展建议

- [ ] 登录鉴权（推荐 next-auth）
- [ ] 文章标签系统
- [ ] RSS Feed（`/feed.xml`）
- [ ] 评论系统（Giscus / Disqus）
- [ ] 全文搜索（SQLite FTS5）
- [ ] 多作者管理
