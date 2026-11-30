import type { Metadata } from 'next'
import { cache, type CSSProperties } from 'react'
import SiteShell from '@/components/public/SiteShell'
import Prose from '@/components/public/Prose'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getYouTubeId, getYouTubeThumbnail } from '@/lib/youtube'
import { Content } from '@/lib/types'
import { createClient } from '@/lib/supabase/server'
import { PUBLISHER, SITE_URL, jsonLd } from '@/lib/site'

export const revalidate = 60

// `cache` : une seule lecture pour les balises et la page.
const getInterview = cache(async (slug: string): Promise<Content | null> => {
  // When Supabase is configured, replace with:
  const supabase = await createClient()
  const { data } = await supabase
    .from('content').select('*')
    .eq('slug', slug).eq('published', true).single()
  return data
})

const summary = (i: Content) => {
  const text = (i.description || i.body || '').replace(/[#*`>]/g, '').replace(/\s+/g, ' ').trim()
  return text.length > 158 ? `${text.slice(0, 155).replace(/\s+\S*$/, '')}…` : text || undefined
}
const coverOf = (i: Content) => i.thumbnail_url || (i.youtube_url ? getYouTubeThumbnail(i.youtube_url) : null)

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const interview = await getInterview(slug)
  if (!interview) return { robots: { index: false } }

  const title = interview.title
  const description = summary(interview)
  const cover = coverOf(interview)
  const images = cover ? [cover] : undefined
  return {
    title: title.length <= 52 ? `${title} · Spark` : title,
    description,
    alternates: { canonical: `/interviews/${slug}` },
    openGraph: { type: 'article', url: `/interviews/${slug}`, title, description, locale: 'fr_FR', siteName: 'Spark', publishedTime: interview.published_at, images },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

// Google exige une image et une date de mise en ligne pour une vidéo : sans elles, pas de bloc.
function videoData(i: Content, youtubeId: string | null) {
  const thumbnail = coverOf(i)
  if (!youtubeId || !thumbnail || !i.published_at) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: i.title,
    description: summary(i) ?? i.title,
    thumbnailUrl: thumbnail,
    uploadDate: i.published_at,
    embedUrl: `https://www.youtube.com/embed/${youtubeId}`,
    inLanguage: 'fr-FR',
    publisher: PUBLISHER,
    url: `${SITE_URL}/interviews/${i.slug}`,
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const interview = await getInterview(slug)

  if (!interview) notFound()

  const youtubeId = interview.youtube_url ? getYouTubeId(interview.youtube_url) : null
  const thumbnail = coverOf(interview)
  const video = videoData(interview, youtubeId)

  return (
    <SiteShell>
      {video && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(video)} />}
      <article className="doc" style={{ maxWidth: 900 }}>
        <Link className="btn i-back in0" href="/">Toutes les interviews</Link>

        <header className="doc-head in0" style={{ '--d': 120 } as CSSProperties}>
          <span className="eyebrow">Interview</span>
          <h1>{interview.guest_name}</h1>
          {interview.guest_title && <p className="lead">{interview.guest_title}</p>}
          {interview.published_at && <p className="meta">{formatDate(interview.published_at)}</p>}
        </header>

        {youtubeId ? (
          <div className="video-embed rvb">
            <iframe
              src={`https://www.youtube.com/embed/${youtubeId}`}
              title={interview.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : thumbnail ? (
          <div className="video-embed rvb">
            <Image src={thumbnail} alt={interview.title} fill priority sizes="(max-width: 900px) 100vw, 900px" />
          </div>
        ) : null}

        {interview.description && (
          <p className="lead" style={{ marginTop: 'var(--g5)', fontSize: 'clamp(18px,1.6vw,22px)', color: 'var(--ink)' }}>
            {interview.description}
          </p>
        )}

        {interview.body && <Prose body={interview.body} />}

        {interview.tags && interview.tags.length > 0 && (
          <div className="tags">
            {interview.tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}
          </div>
        )}
      </article>
    </SiteShell>
  )
}
