import { sanityClient } from '@/lib/sanity/client'
import { SITE_URL } from '@/lib/site'

// /llms-full.txt : le texte complet de tous les articles, pour les IA qui veulent tout lire d'un coup (complète /llms.txt).
export const revalidate = 3600

const LIVE = `_type == "post" && status in ["published", "scheduled"] && dateTime(publishedAt) <= dateTime(now())`

export async function GET() {
  const posts: { title: string; slug: string; excerpt?: string; publishedAt?: string; body?: string }[] = await sanityClient
    .fetch(`*[${LIVE}] | order(publishedAt desc) { title, "slug": slug.current, excerpt, publishedAt, body }`)
    .catch(() => [])
  const text = [
    '# Spark : blog de Jules Martin (texte complet)',
    '',
    "> Guides en français tirés des vidéos de Jules Martin sur Claude, Claude Code, les agents IA et l'automatisation. Version courte : " + `${SITE_URL}/llms.txt`,
    '',
    ...posts.flatMap((p) => [
      '---',
      '',
      `# ${p.title}`,
      '',
      `Adresse : ${SITE_URL}/blog/${p.slug}`,
      ...(p.publishedAt ? [`Publié le : ${p.publishedAt.slice(0, 10)}`] : []),
      'Auteur : Jules Martin',
      '',
      ...(p.excerpt ? [`> ${p.excerpt}`, ''] : []),
      p.body ?? '',
      '',
    ]),
  ].join('\n')
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
