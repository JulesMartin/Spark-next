import type { Metadata } from 'next'
import Link from 'next/link'
import { OG_IMAGE, SITE_URL, faqLd, jsonLd } from '@/lib/site'
import RessourceGrid from '@/components/ressources/RessourceGrid'
import SiteShell from '@/components/public/SiteShell'
import { getRessources } from '@/lib/ressources'

const title = 'Récupère mon guide gratuit'
const description = "Les guides gratuits de mes vidéos sur Claude, Claude Code et l'automatisation : retrouve la vidéo qui t'a amené ici, puis clique sur « Récupérer le guide »."

export const metadata: Metadata = {
  title: `${title} · Spark`,
  description,
  alternates: { canonical: '/ressources' },
  openGraph: { type: 'website', url: '/ressources', title, description, images: [OG_IMAGE] },
}

export const revalidate = 60

const FAQ: { q: string; a: string }[] = [
  { q: 'C’est quoi, ces guides ?', a: 'Chaque guide accompagne une de mes vidéos sur Claude, Claude Code, les agents IA ou l’automatisation. Il reprend les étapes, les commandes et les liens montrés dans la vidéo, pour que tu puisses refaire la même chose chez toi.' },
  { q: 'Comment je récupère un guide ?', a: 'Trouve la vidéo qui t’a amené ici dans la liste, clique sur « Récupérer le guide » et laisse ton adresse mail. Le guide t’est envoyé par mail.' },
  { q: 'Les guides sont-ils payants ?', a: 'Non, tous les guides de cette page sont gratuits.' },
  { q: 'Je ne trouve pas la vidéo que je cherche.', a: 'Les guides les plus récents sont en haut de la liste. Si une vidéo n’a pas encore son guide, elle a souvent un article complet sur le blog.' },
]

const URL = `${SITE_URL}/ressources`
const pageData = { '@context': 'https://schema.org', '@graph': [faqLd(URL, FAQ)] }

export default async function RessourcesPage() {
  const items = await getRessources()

  return (
    <SiteShell closing={false}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(pageData)} />
      <section className="wrap intro res-intro">
        <h1 className="in0">Récupère mon guide gratuit</h1>
        <p className="lead in0" style={{ '--d': 120 } as React.CSSProperties}>
          Retrouve la vidéo qui t&apos;a amené ici, puis clique sur «&nbsp;Récupérer le guide&nbsp;».
        </p>
      </section>
      <section className="wrap res-list">
        {items.length ? <RessourceGrid items={items} /> : <p className="res-empty">Les premiers guides arrivent très bientôt.</p>}
      </section>
      <section className="wrap" style={{ marginTop: 'var(--g16)' }}>
        <h2>Des guides pour refaire ce que je montre en vidéo</h2>
        <p className="lead">
          Je publie des vidéos où j&apos;utilise Claude, Claude Code et des agents IA dans une vraie activité : montage vidéo automatique,
          emails, prospection, tableaux de bord. Chaque guide reprend une vidéo par écrit, avec les étapes dans l&apos;ordre, les commandes
          à copier et les liens des outils. Pour aller plus loin sur un sujet, le <Link href="/blog">blog</Link> a des articles complets et mis à jour.
        </p>
        <h2 style={{ marginTop: 'var(--g12)' }}>Questions fréquentes</h2>
        <div className="faq">
          {FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      </section>
    </SiteShell>
  )
}
