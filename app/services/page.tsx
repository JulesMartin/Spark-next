import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import SiteShell from '@/components/public/SiteShell'
import ServicesOffers from '@/components/public/ServicesOffers'
import AutomationDemo from '@/components/public/AutomationDemo'
import { BookButton, CALL_LABEL, SectionTitle } from '@/components/public/site-ui'
import { PUBLISHER, SITE_URL, faqLd, jsonLd } from '@/lib/site'

export const metadata: Metadata = {
  alternates: { canonical: '/services' },
  title: 'Tableau de bord et automatisations sur mesure · Spark',
  description: "On commence par la tâche qui vous coûte le plus d'heures. Je l'automatise, je la branche sur votre tableau de bord, puis on passe à la suivante.",
}

const d = (ms: number) => ({ '--d': ms }) as CSSProperties

const STEPS: { title: string; text: string }[] = [
  { title: 'L’appel', text: 'Trente minutes en visio. Vous me racontez une journée type, et on repère la tâche qui vous coûte le plus d’heures. Vous repartez avec cette tâche nommée.' },
  { title: 'Le premier processus', text: 'Je l’automatise et je le branche sur votre tableau de bord. Le prix est fixé avant de commencer. La mise en place prend de deux semaines à un mois.' },
  { title: 'Le tableau de bord grandit', text: 'Quand le premier processus tourne, on ajoute le suivant : relances, devis, factures, agenda, prospects ou métriques.' },
  { title: 'La maintenance', text: 'Un abonnement mensuel. Je surveille vos automatisations, je les corrige et j’ajuste les détails.' },
]

// Exemples de ce qui se construit, tirés de demandes entendues en appel : pas des résultats de clients.
const EXAMPLES = [
  'Un client écrit sur WhatsApp : il reçoit les créneaux libres, réserve et paie.',
  'Un devis reste sans réponse : une relance part toute seule.',
  'Une facture dépasse son échéance : une relance part, et vous la voyez dans le tableau de bord.',
  'Vos mails sont triés le matin, avec des réponses prêtes à valider.',
  'Un vocal enregistré sur un chantier devient un devis.',
  'Un prospect remplit votre formulaire à 22 h : sa fiche est créée, une réponse part, un créneau lui est proposé.',
]

const FAQ: { q: string; a: string }[] = [
  { q: 'Combien ça coûte ?', a: 'Le prix dépend de la tâche. Il est fixé avant tout travail. Vous le réglez au départ, ou en deux fois : la moitié au lancement, la moitié à la mise en ligne.' },
  { q: 'Combien de temps avant que ça tourne ?', a: 'De deux semaines à un mois, selon la tâche.' },
  { q: 'Je ne suis pas à l’aise avec la technique.', a: 'Vous n’avez rien à construire. Vous utilisez le tableau de bord, je m’occupe du reste.' },
  { q: 'Est-ce que je garde la main ?', a: 'Oui. Vous choisissez ce qui part seul et ce qui attend votre accord.' },
  { q: 'Et si quelque chose casse ?', a: 'C’est le rôle de la maintenance : je surveille, je corrige et j’ajuste les petits détails.' },
  { q: 'Où sont mes données ?', a: 'Votre tableau de bord est installé sur votre propre nom de domaine, donc vos données restent chez vous. Si vous n’en avez pas, on le crée ensemble.' },
  { q: 'Mes outils sont-ils compatibles ?', a: 'On le vérifie pendant l’appel.' },
]

const URL = `${SITE_URL}/services`
const pageData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Service',
      '@id': `${URL}#service`,
      name: 'Tableau de bord sur mesure et automatisation des tâches répétitives',
      serviceType: 'Automatisation des processus',
      description: "On commence par la tâche qui coûte le plus d'heures : elle est automatisée et branchée sur le tableau de bord de l'entreprise, puis on passe à la suivante. Mise en place en deux semaines à un mois, prix fixé avant tout travail, maintenance mensuelle.",
      provider: { '@id': PUBLISHER['@id'] },
      areaServed: 'FR',
      availableLanguage: 'fr',
      audience: { '@type': 'BusinessAudience', name: 'Indépendants et TPE' },
      url: URL,
    },
    faqLd(URL, FAQ),
  ],
}

export default function ServicesPage() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(pageData)} />
      <section className="intro">
        <h1 className="in0" style={d(140)}>Un tableau de bord qui grandit avec votre entreprise</h1>
        <p className="lead in0" style={d(300)}>
          On commence par la tâche qui vous prend le plus de temps. Je l&apos;automatise, je la branche sur votre
          tableau de bord, puis on passe à la suivante. Vous voyez tout au même endroit, et vous gardez les décisions.
        </p>
        <div className="acts in0" style={d(440)}>
          <BookButton place="ouverture" label={CALL_LABEL} />
        </div>
      </section>

      <SectionTitle mid>Une tâche à la fois,<br />en quatre étapes.</SectionTitle>
      <ol className="offer-steps">
        {STEPS.map((s, k) => <li key={s.title} className="rvb"><span className="num">{k + 1}</span><h3>{s.title}</h3><p>{s.text}</p></li>)}
      </ol>

      <SectionTitle mid text="Des exemples de ce qui se construit, tirés de demandes entendues en appel.">Ce qu&apos;on peut confier en premier</SectionTitle>
      <ul className="examples">
        {EXAMPLES.map((x) => <li key={x} className="rvb">{x}</li>)}
      </ul>

      <ServicesOffers />
      <AutomationDemo offer={false} />

      <SectionTitle mid>Questions fréquentes</SectionTitle>
      <div className="faq">
        {FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
      </div>

    </SiteShell>
  )
}
