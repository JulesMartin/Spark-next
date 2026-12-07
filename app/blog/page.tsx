import type { Metadata } from 'next'
import { OG_IMAGE } from '@/lib/site'
import SiteShell from '@/components/public/SiteShell'
import BlogContent from '@/components/public/BlogContent'
import { getPosts } from '@/lib/posts'

const title = 'Blog IA : guides Claude, agents IA et automatisation'
const description = "Des guides testés en vidéo pour déléguer tes tâches à l'IA : Claude, Claude Code, agents IA, montage et acquisition automatisés."

export const metadata: Metadata = {
  title: `${title} · Spark`,
  description,
  alternates: { canonical: '/blog' },
  openGraph: { type: 'website', url: '/blog', title, description, images: [OG_IMAGE] },
}

export const revalidate = 60

export default async function BlogPage() {
  const posts = await getPosts()

  return (
    <SiteShell>
      <BlogContent posts={posts} />
    </SiteShell>
  )
}
