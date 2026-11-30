import type { MetadataRoute } from 'next'
import { getPostDates, modifiedAt } from '@/lib/posts'
import { SITE_URL } from '@/lib/site'

export const revalidate = 60

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPostDates()
  return [
    { url: SITE_URL },
    { url: `${SITE_URL}/services` },
    { url: `${SITE_URL}/blog`, lastModified: posts[0]?.publishedAt },
    { url: `${SITE_URL}/a-propos` },
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: modifiedAt(p) })),
  ]
}
