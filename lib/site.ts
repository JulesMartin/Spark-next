export const SITE_URL = 'https://jules-api.com'
export const SITE_NAME = 'Spark'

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
