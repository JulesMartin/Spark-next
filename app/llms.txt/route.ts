import { getPosts } from '@/lib/posts'
import { AUTHOR, SITE_URL } from '@/lib/site'

// /llms.txt (llmstxt.org) : résumé du site pour les IA (ChatGPT, Claude, Perplexity…), avec les pages clés et tous les articles.
// Les articles viennent de Sanity : un nouvel article y apparaît dans l'heure, sans redéployer.
export const revalidate = 3600

const line = (title: string, url: string, note?: string) => `- [${title}](${url})${note ? `: ${note}` : ''}`

export async function GET() {
  const posts = await getPosts().catch(() => [])
  const text = [
    '# Spark',
    '',
    "> Spark est l'activité de Jules Martin : il construit le tableau de bord d'une entreprise (indépendants, TPE) et automatise ses tâches répétitives avec l'IA, une tâche à la fois, en commençant par celle qui coûte le plus d'heures. Le client garde les décisions. Le blog publie des guides en français, tirés des vidéos de Jules, sur Claude, Claude Code, les agents IA et l'automatisation.",
    '',
    'Contenu en français. Auteur : Jules Martin. Les articles sont mis à jour quand un outil change (prix, commandes, limites).',
    '',
    '## Pages principales',
    line('Accueil', SITE_URL, "tableau de bord sur mesure et automatisation des tâches répétitives"),
    line('Services', `${SITE_URL}/services`, "comment se passe un accompagnement : appel de 30 minutes, premier processus automatisé à prix fixé avant de commencer, puis maintenance mensuelle"),
    line('À propos de Jules Martin', `${SITE_URL}/a-propos`),
    line('Réserver un appel', `${SITE_URL}/reserver`),
    line('Guides gratuits', `${SITE_URL}/ressources`, 'les guides qui accompagnent les vidéos'),
    line('Blog', `${SITE_URL}/blog`, 'guides IA testés en vidéo'),
    line('Texte complet de tous les articles', `${SITE_URL}/llms-full.txt`),
    line('Flux RSS du blog', `${SITE_URL}/blog/feed.xml`),
    '',
    '## Articles du blog',
    ...posts.map((p) => line(p.title, `${SITE_URL}/blog/${p.slug.current}`, p.excerpt?.replace(/\s+/g, ' ').trim())),
    '',
    '## Ailleurs',
    ...AUTHOR.sameAs.map((u) => `- ${u}`),
    '',
  ].join('\n')
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
