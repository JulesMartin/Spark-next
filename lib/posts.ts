import { sanityClient } from '@/lib/sanity/client'
import { readTime, tagKey, type SanityPost } from '@/lib/blog'

// En ligne = publié à la main, ou programmé et dont l'heure est passée. C'est cette condition qui fait sortir
// l'article de 17h toute seule : aucune tâche planifiée, donc rien à relancer si un serveur ou le Mac est éteint.
const LIVE = `_type == "post" && status in ["published", "scheduled"] && dateTime(publishedAt) <= dateTime(now())`
const CARD = `_id, title, slug, excerpt, tags, publishedAt, coverImageUrl, youtubeUrl`

export interface PostVideo {
  id: string
  title?: string
  uploadDate?: string
  duration?: string
  short?: boolean
}

export interface FullPost extends SanityPost {
  seoTitle?: string
  video?: PostVideo
  instagramUrl?: string
  _updatedAt?: string
}

export async function getPosts(): Promise<SanityPost[]> {
  const posts: SanityPost[] = await sanityClient.fetch(`*[${LIVE}] | order(publishedAt desc) { ${CARD}, body }`)
  // Le corps ne sert qu'au temps de lecture : il ne part pas au navigateur.
  return posts.map(({ body, ...p }) => ({ ...p, readMin: readTime(body) }))
}

export async function getPost(slug: string): Promise<FullPost | null> {
  return sanityClient.fetch(
    `*[${LIVE} && slug.current == $slug][0] { ${CARD}, body, seoTitle, video, instagramUrl, _updatedAt }`,
    { slug }
  )
}

export async function getPostDates(): Promise<{ slug: string; publishedAt: string; _updatedAt: string }[]> {
  return sanityClient.fetch(`*[${LIVE}] | order(publishedAt desc) { "slug": slug.current, publishedAt, _updatedAt }`)
}

// Les articles les plus proches par étiquettes ; à égalité, le plus récent.
export async function getRelated(post: SanityPost, n = 3): Promise<SanityPost[]> {
  const keys = new Set((post.tags ?? []).map(tagKey))
  const common = (p: SanityPost) => (p.tags ?? []).filter((t) => keys.has(tagKey(t))).length
  const others = (await getPosts()).filter((p) => p._id !== post._id)
  return others.sort((a, b) => common(b) - common(a)).slice(0, n)
}

// Dernière modification : jamais avant la mise en ligne (un article programmé est écrit plusieurs jours plus tôt).
export function modifiedAt(p: { publishedAt?: string; _updatedAt?: string }): string | undefined {
  const dates = [p.publishedAt, p._updatedAt].filter(Boolean) as string[]
  return dates.map((x) => new Date(x).toISOString()).sort().at(-1)
}
