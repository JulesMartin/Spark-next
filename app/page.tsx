import type { Metadata } from 'next'
import SiteShell from '@/components/public/SiteShell'
import HomeContent from '@/components/public/HomeContent'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default function HomePage() {
  return (
    <SiteShell>
      <HomeContent />
    </SiteShell>
  )
}
