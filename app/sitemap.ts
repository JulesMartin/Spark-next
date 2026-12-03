import type { MetadataRoute } from 'next'
import { getPostDates, modifiedAt } from '@/lib/posts'
import { SITE_URL } from '@/lib/site'
import { createClient } from '@supabase/supabase-js'

export const revalidate = 60

// Lecture publique, sans cookies (la page reste en cache). Base absente ou en panne : le plan du site sort sans les interviews.
async function getInterviews(): Promise<{ slug: string; updated_at: string | null }[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return []
  const { data } = await createClient(url, key, { auth: { persistSession: false } })
    .from('content').select('slug, updated_at').eq('type', 'interview').eq('published', true)
  return data ?? []
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, interviews] = await Promise.all([getPostDates(), getInterviews()])
  return [
    { url: SITE_URL },
    { url: `${SITE_URL}/services` },
    { url: `${SITE_URL}/blog`, lastModified: posts[0]?.publishedAt },
    { url: `${SITE_URL}/a-propos` },
    { url: `${SITE_URL}/ressources` },
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: modifiedAt(p) })),
    ...interviews.map((i) => ({ url: `${SITE_URL}/interviews/${i.slug}`, lastModified: i.updated_at ?? undefined })),
  ]
}
