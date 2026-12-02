import type { Metadata } from 'next'
import Image from 'next/image'
import type { CSSProperties } from 'react'
import SiteShell from '@/components/public/SiteShell'
import { Quote } from '@/components/public/HomeSections'
import { App, type IconName } from '@/components/public/app-icons'
import { BookButton, SectionTitle, YOUTUBE_URL } from '@/components/public/site-ui'

export const metadata: Metadata = {
  alternates: { canonical: '/a-propos' },
  title: 'Jules Martin, dashboards et automatisation IA · Spark',
  description: "Jules construit des dashboards qui automatisent l'acquisition et l'administratif des indépendants et des TPE.",
}

export const revalidate = 60

const PRINCIPLES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'claude', title: "Je montre l'outil en marche", body: "Chaque vidéo prend un outil et l'utilise dans une activité. Tu vois les étapes, donc tu peux les refaire." },
  { icon: 'openai', title: "Je teste avant d'en parler", body: "Claude, Hermes Agent, les nouveaux modèles : j'essaie chaque sortie, puis j'en parle." },
  { icon: 'cal', title: 'Je pars de ta journée', body: "L'IA sert quand elle te rend du temps ou t'amène des clients. Je travaille pour les professionnels et les indépendants." },
]

const d = (ms: number) => ({ '--d': ms }) as CSSProperties

export default function AProposPage() {
  return (
    <SiteShell>
      <section className="about">
        <div>
          <h1 className="in0" style={d(140)}>Je te rends du temps pour scaler</h1>
          <p className="lead in0" style={d(260)}>
            Je m&apos;appelle Jules. Je construis des dashboards qui automatisent l&apos;acquisition et les tâches administratives
            des indépendants et des TPE. Et je montre en vidéo ce que je teste.
          </p>
          <div className="acts in0" style={d(380)}>
            <BookButton place="ouverture" />
            <a className="btn big i-ext" href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">Voir la chaîne YouTube</a>
          </div>
        </div>
        <div className="portrait in0" style={d(300)}>
          <Image src="/jules-hero.png" alt="Jules" fill priority sizes="(max-width: 1020px) 92vw, 44vw" />
        </div>
      </section>

      <SectionTitle>Trois principes guident mon travail.</SectionTitle>
      <div className="stories flat">
        {PRINCIPLES.map((p) => <div className="story" key={p.title}><App name={p.icon} /><div><h3>{p.title}</h3><p>{p.body}</p></div></div>)}
      </div>

      <section className="full grey"><div className="wrap" style={{ marginTop: 'calc(-1 * var(--g16))' }}><Quote /></div></section>
    </SiteShell>
  )
}
