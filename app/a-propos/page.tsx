import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import SiteShell from '@/components/public/SiteShell'
import { Quote } from '@/components/public/HomeSections'
import { App, type IconName } from '@/components/public/app-icons'
import { BookButton, SectionTitle, YOUTUBE_URL } from '@/components/public/site-ui'
import { AUTHOR, PUBLISHER, SITE_URL, faqLd, jsonLd } from '@/lib/site'

export const metadata: Metadata = {
  alternates: { canonical: '/a-propos' },
  title: 'Jules Martin, automatisation et tableaux de bord · Spark',
  description: "Jules Martin construit le tableau de bord des indépendants et des TPE et automatise leurs tâches répétitives, une à la fois. Son entreprise tourne sur le même système.",
}

export const revalidate = 60

const PRINCIPLES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'claude', title: "Je montre l'outil en marche", body: "Chaque vidéo prend un outil et l'utilise dans une activité. Vous voyez les étapes, donc vous pouvez les refaire." },
  { icon: 'openai', title: "Je teste avant d'en parler", body: "Claude, Hermes Agent, les nouveaux modèles : j'essaie chaque sortie, puis j'en parle." },
  { icon: 'cal', title: 'Je pars de votre journée', body: "L'IA sert quand elle vous rend du temps ou vous amène des clients. Je travaille pour les professionnels et les indépendants." },
]

// Ce qui tourne réellement chez Jules (son tableau de bord, son studio vidéo, son blog) : rien d'inventé ici.
const MY_SYSTEM: { icon: IconName; title: string; body: string }[] = [
  { icon: 'people', title: 'Un tableau de bord pour toute l’entreprise', body: 'Tâches, rendez-vous, ventes, conversations, audience des réseaux et finances sont au même endroit. Chaque matin, je sais quoi faire sans ouvrir dix outils.' },
  { icon: 'instagram', title: 'Des vidéos qui partent toutes seules', body: 'Une vidéo terminée est programmée dans un calendrier. Elle part sur Instagram, TikTok et YouTube à l’heure prévue, même quand mon ordinateur est éteint.' },
  { icon: 'mail', title: 'Un guide envoyé à la bonne personne', body: 'Quand quelqu’un demande le guide d’une vidéo, il le reçoit sans que j’intervienne, puis une courte série d’emails lui explique la suite.' },
  { icon: 'form', title: 'Un blog écrit à partir de mes vidéos', body: 'Chaque nouvelle vidéo devient un article : les faits sont vérifiés sur les sources officielles, puis l’article passe des contrôles avant d’être publié.' },
]

const FAQ: { q: string; a: string }[] = [
  { q: 'Qui est Jules Martin ?', a: "Jules Martin est le fondateur de Spark. Il construit le tableau de bord d'indépendants et de TPE et y automatise leurs tâches répétitives, une à la fois. Il publie aussi des vidéos sur Claude, Claude Code et les agents IA, sur YouTube et Instagram." },
  { q: 'Qu’est-ce que Spark ?', a: "Spark est l'activité de Jules Martin : un tableau de bord sur mesure qui grandit tâche après tâche. On commence par la tâche qui coûte le plus d'heures, on l'automatise, puis on passe à la suivante. Le client garde les décisions." },
  { q: 'Pour qui travaillez-vous ?', a: 'Pour les indépendants et les petites entreprises qui passent trop de temps sur des tâches répétitives : relances, devis, factures, mails, prise de rendez-vous, suivi des prospects.' },
  { q: 'Comment se passe un premier échange ?', a: "Par un appel de trente minutes en visio. Vous racontez une journée type, et on repère ensemble la tâche qui vous coûte le plus d'heures. Vous repartez avec cette tâche nommée." },
  { q: 'Où voir votre travail ?', a: 'Sur la chaîne YouTube et le compte Instagram @jules_api, où chaque vidéo montre un outil en marche, et sur le blog, qui reprend ces vidéos par écrit.' },
]

const URL = `${SITE_URL}/a-propos`
const pageData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'ProfilePage', '@id': `${URL}#page`, url: URL, name: 'À propos de Jules Martin', inLanguage: 'fr-FR', mainEntity: { '@id': AUTHOR['@id'] } },
    AUTHOR,
    PUBLISHER,
    faqLd(URL, FAQ),
  ],
}

const d = (ms: number) => ({ '--d': ms }) as CSSProperties

export default function AProposPage() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(pageData)} />
      <section className="about">
        <div>
          <h1 className="in0" style={d(140)}>J&apos;automatise vos tâches répétitives</h1>
          <p className="lead in0" style={d(260)}>
            Je m&apos;appelle Jules Martin. Je construis des tableaux de bord pour les indépendants et les TPE, et j&apos;y automatise
            leurs tâches répétitives, une à la fois. Et je montre en vidéo ce que je teste.
          </p>
          <div className="acts in0" style={d(380)}>
            <BookButton place="ouverture" />
            <a className="btn big i-ext" href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">Voir la chaîne YouTube</a>
          </div>
        </div>
        <div className="portrait in0" style={d(300)}>
          <Image src="/jules-hero.png" alt="Jules Martin, fondateur de Spark" fill priority sizes="(max-width: 1020px) 92vw, 44vw" />
        </div>
      </section>

      <SectionTitle>Trois principes guident mon travail.</SectionTitle>
      <div className="stories flat">
        {PRINCIPLES.map((p) => <div className="story" key={p.title}><App name={p.icon} /><div><h3>{p.title}</h3><p>{p.body}</p></div></div>)}
      </div>

      <SectionTitle text="Avant de le proposer, je l'utilise pour moi. Voici ce qui tourne chaque jour dans mon entreprise.">Mon entreprise tourne sur ce système</SectionTitle>
      <div className="stories flat">
        {MY_SYSTEM.map((p) => <div className="story" key={p.title}><App name={p.icon} /><div><h3>{p.title}</h3><p>{p.body}</p></div></div>)}
      </div>
      <p className="lead" style={{ maxWidth: '62ch', margin: 'var(--g8) auto 0' }}>
        Pour vous, on suit le même chemin : une tâche choisie ensemble, automatisée et branchée sur votre tableau de bord, puis la suivante.
        Le détail est sur la page <Link href="/services">Services</Link>, et les outils que j&apos;utilise sont expliqués pas à pas sur le <Link href="/blog">blog</Link>.
      </p>

      <SectionTitle mid>Questions fréquentes</SectionTitle>
      <div className="faq">
        {FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
      </div>

      <section className="full grey"><div className="wrap" style={{ marginTop: 'calc(-1 * var(--g16))' }}><Quote /></div></section>
    </SiteShell>
  )
}
