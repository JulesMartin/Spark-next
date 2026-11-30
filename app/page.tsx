import type { Metadata } from 'next'
import SiteShell from '@/components/public/SiteShell'
import HomeContent from '@/components/public/HomeContent'
import { AUTHOR, PUBLISHER, SITE_NAME, SITE_URL, jsonLd } from '@/lib/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const siteData = {
  '@context': 'https://schema.org',
  '@graph': [
    PUBLISHER,
    AUTHOR,
    { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, inLanguage: 'fr-FR', publisher: { '@id': PUBLISHER['@id'] } },
  ],
}

export default function HomePage() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(siteData)} />
      <HomeContent />
    </SiteShell>
  )
}
