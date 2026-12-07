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
}

export const PUBLISHER = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` },
}

// JSON-LD dans une balise <script> : « < » est échappé pour qu'un texte d'article ne puisse pas fermer la balise.
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') })
