import type { Metadata } from 'next'
import { OG_IMAGE } from '@/lib/site'
import RessourceGrid from '@/components/ressources/RessourceGrid'
import SiteShell from '@/components/public/SiteShell'
import { getRessources } from '@/lib/ressources'

const title = 'Récupère mon guide gratuit'
const description = "Retrouve la vidéo qui t'a amené ici, puis clique sur « Récupérer le guide »."

export const metadata: Metadata = {
  title: `${title} · Spark`,
  description,
  alternates: { canonical: '/ressources' },
  openGraph: { type: 'website', url: '/ressources', title, description, images: [OG_IMAGE] },
}

export const revalidate = 60

export default async function RessourcesPage() {
  const items = await getRessources()

  return (
    <SiteShell closing={false}>
      <section className="wrap intro res-intro">
        <h1 className="in0">Récupère mon guide gratuit</h1>
        <p className="lead in0" style={{ '--d': 120 } as React.CSSProperties}>
          Retrouve la vidéo qui t&apos;a amené ici, puis clique sur «&nbsp;Récupérer le guide&nbsp;».
        </p>
      </section>
      <section className="wrap res-list">
        {items.length ? <RessourceGrid items={items} /> : <p className="res-empty">Les premiers guides arrivent très bientôt.</p>}
      </section>
    </SiteShell>
  )
}
