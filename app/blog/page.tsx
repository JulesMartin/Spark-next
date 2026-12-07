import type { Metadata } from 'next'
import { AUTHOR, OG_IMAGE, PUBLISHER, SITE_URL, jsonLd } from '@/lib/site'
import SiteShell from '@/components/public/SiteShell'
import BlogContent from '@/components/public/BlogContent'
import { getPosts } from '@/lib/posts'

const title = 'Blog IA : guides Claude, agents IA et automatisation'
const description = "Des guides testés en vidéo pour déléguer tes tâches à l'IA : Claude, Claude Code, agents IA, montage et acquisition automatisés."

export const metadata: Metadata = {
  title: `${title} · Spark`,
  description,
  openGraph: { type: 'website', url: '/blog', title, description, images: [OG_IMAGE] },
  alternates: { canonical: '/blog', types: { 'application/rss+xml': '/blog/feed.xml' } },
}

export const revalidate = 60

export default async function BlogPage() {
  const posts = await getPosts()
  const url = `${SITE_URL}/blog`
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        url,
        name: title,
        description,
        inLanguage: 'fr-FR',
        author: { '@id': AUTHOR['@id'] },
        publisher: { '@id': PUBLISHER['@id'] },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: posts.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${url}/${p.slug.current}`, name: p.title })),
        },
      },
    ],
  }

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />
      <BlogContent posts={posts} />
    </SiteShell>
  )
}
