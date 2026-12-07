import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache, type CSSProperties } from 'react'
import SiteShell from '@/components/public/SiteShell'
import Prose from '@/components/public/Prose'
import { PostCard } from '@/components/public/BlogContent'
import { SectionTitle, YOUTUBE_URL, formatDate } from '@/components/public/site-ui'
import { coverOf, postTags, readTime } from '@/lib/blog'
import { getPost, getPostDates, getRelated, modifiedAt, type FullPost } from '@/lib/posts'
import { extractFaq } from '@/lib/faq'
import { AUTHOR, OG_IMAGE, PUBLISHER, SITE_URL, jsonLd } from '@/lib/site'

export const revalidate = 60

const loadPost = cache(getPost)

export async function generateStaticParams() {
  return (await getPostDates()).map((p) => ({ slug: p.slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await loadPost(slug)
  if (!post) return { robots: { index: false } }

  const title = post.seoTitle || post.title
  const cover = coverOf(post)
  return {
    title: title.length <= 52 ? `${title} · Spark` : title,
    description: post.excerpt,
    authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: 'article',
      url: `/blog/${slug}`,
      title,
      description: post.excerpt,
      locale: 'fr_FR',
      siteName: 'Spark',
      publishedTime: post.publishedAt,
      modifiedTime: modifiedAt(post),
      authors: [AUTHOR.url],
      images: cover ? [cover] : [OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title, description: post.excerpt, images: [cover ?? OG_IMAGE.url] },
  }
}

function structuredData(post: FullPost) {
  const url = `${SITE_URL}/blog/${post.slug.current}`
  const cover = coverOf(post)
  const v = post.video
  const faq = extractFaq(post.body)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        mainEntityOfPage: url,
        headline: post.title,
        description: post.excerpt,
        inLanguage: 'fr-FR',
        datePublished: post.publishedAt,
        dateModified: modifiedAt(post),
        author: AUTHOR,
        publisher: PUBLISHER,
        ...(cover && { image: cover }),
        ...(postTags(post.tags).length > 0 && { keywords: postTags(post.tags).join(', ') }),
        ...(v && { video: { '@id': `${url}#video` } }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Blog', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 2, name: post.title, item: url },
        ],
      },
      // Google exige une date de mise en ligne pour une vidéo : sans elle, pas de bloc.
      ...(v?.uploadDate
        ? [{
            '@type': 'VideoObject',
            '@id': `${url}#video`,
            name: v.title || post.title,
            description: post.excerpt,
            thumbnailUrl: cover,
            uploadDate: v.uploadDate,
            embedUrl: `https://www.youtube.com/embed/${v.id}`,
            ...(v.duration && { duration: v.duration }),
          }]
        : []),
      ...(faq.length
        ? [{
            '@type': 'FAQPage',
            '@id': `${url}#faq`,
            mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
          }]
        : []),
    ],
  }
}

const d = (ms: number) => ({ '--d': ms }) as CSSProperties

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = await loadPost(slug)

  if (!post) notFound()

  const tags = postTags(post.tags)
  const related = await getRelated(post)
  const videoId = post.video?.id ?? post.youtubeUrl?.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1]

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData(post))} />
      <article className="doc">
        <Link className="btn i-back in0" href="/blog">Blog</Link>

        <header className="doc-head in0" style={d(120)}>
          <span className="eyebrow">Blog</span>
          <h1>{post.title}</h1>
          {post.excerpt && <p className="lead">{post.excerpt}</p>}
          {post.publishedAt && (
            <p className="meta">
              Par <Link href="/a-propos" rel="author">Jules Martin</Link> · <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time> · {readTime(post.body)} de lecture
            </p>
          )}
        </header>

        {videoId && (
          <div className={post.video?.short ? 'doc-video short' : 'doc-video'}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}`}
              title={post.video?.title || post.title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        )}

        {post.body && <Prose body={post.body} />}

        <p className="doc-src">
          Cet article reprend et complète ce que je montre en vidéo.{' '}
          {post.instagramUrl && <><a href={post.instagramUrl} target="_blank" rel="noopener noreferrer">Voir la vidéo sur Instagram</a> · </>}
          <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">Voir la chaîne YouTube</a>
        </p>

        {tags.length > 0 && (
          <div className="tags">
            {tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}
          </div>
        )}
      </article>

      {related.length > 0 && (
        <>
          <SectionTitle>À lire ensuite.</SectionTitle>
          <div className="vgrid">
            {related.map((p) => <PostCard key={p._id} post={p} />)}
          </div>
        </>
      )}
    </SiteShell>
  )
}
