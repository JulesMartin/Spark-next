import { getPosts } from '@/lib/posts'
import { AUTHOR, SITE_URL } from '@/lib/site'

// Flux RSS du blog : lecteurs RSS, agrégateurs et moteurs de réponse y trouvent chaque nouvel article.
export const revalidate = 3600

const esc = (s = '') => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export async function GET() {
  const posts = await getPosts().catch(() => [])
  const items = posts.slice(0, 50).map((p) => {
    const url = `${SITE_URL}/blog/${p.slug.current}`
    return `<item><title>${esc(p.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid>${p.publishedAt ? `<pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>` : ''}<description>${esc(p.excerpt)}</description><dc:creator>${esc(AUTHOR.name)}</dc:creator></item>`
  })
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>
<title>Blog de Jules Martin (Spark)</title><link>${SITE_URL}/blog</link><language>fr-FR</language>
<description>Guides testés en vidéo : Claude, Claude Code, agents IA et automatisation.</description>
<atom:link href="${SITE_URL}/blog/feed.xml" rel="self" type="application/rss+xml"/>
${items.join('\n')}
</channel></rss>`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
