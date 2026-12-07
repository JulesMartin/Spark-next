export const SITE_URL = 'https://jules-api.com'
export const SITE_NAME = 'Spark'

// Image de partage par défaut (1200 × 630) : une page qui définit openGraph doit la remettre (Next remplace openGraph en entier).
export const OG_IMAGE = { url: '/og.jpg', width: 1200, height: 630, alt: 'Le tableau de bord de Jules Martin (Spark) : tâches, audience, ventes et réseaux sur un seul écran' }

export const AUTHOR = {
  '@type': 'Person',
  '@id': `${SITE_URL}/a-propos#jules`,
  name: 'Jules Martin',
  url: `${SITE_URL}/a-propos`,
  sameAs: ['https://www.youtube.com/@Z-Start-Web', 'https://www.instagram.com/jules_api'],
  jobTitle: 'Automatisation et tableaux de bord pour indépendants et TPE',
  image: `${SITE_URL}/jules-portrait.jpg`,
  worksFor: { '@id': `${SITE_URL}/#organization` },
  knowsAbout: ['Automatisation des tâches répétitives', 'Tableau de bord sur mesure', 'Claude', 'Claude Code', 'Agents IA', 'Automatisation du montage vidéo', 'n8n'],
}

export const PUBLISHER = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` },
  description: "Spark construit le tableau de bord des indépendants et des TPE et automatise leurs tâches répétitives, une à la fois.",
  founder: { '@id': `${SITE_URL}/a-propos#jules` },
  areaServed: 'FR',
  sameAs: ['https://www.youtube.com/@Z-Start-Web', 'https://www.instagram.com/jules_api'],
}

// Questions / réponses visibles sur la page, reprises en JSON-LD (FAQPage) : Google et les moteurs de réponse les lisent telles quelles.
export const faqLd = (url: string, items: { q: string; a: string }[]) => ({
  '@type': 'FAQPage',
  '@id': `${url}#faq`,
  mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
})

// JSON-LD dans une balise <script> : « < » est échappé pour qu'un texte d'article ne puisse pas fermer la balise.
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') })
