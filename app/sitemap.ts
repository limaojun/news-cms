import { MetadataRoute } from 'next';
import { getArticles, getCategories, getTags } from '@/lib/db';

const BASE = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  const articles   = getArticles({ status: 'published', limit: 5000 });
  const categories = getCategories();
  const tags       = getTags();

  return [
    { url: BASE, lastModified: new Date(), changeFrequency: 'hourly', priority: 1 },
    ...categories.map((c) => ({
      url: `${BASE}/category/${c.slug}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    ...tags.map((t) => ({
      url: `${BASE}/tag/${t.slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
    ...articles.map((a) => ({
      url: `${BASE}/article/${a.slug}`,
      lastModified: new Date(a.updated_at),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
