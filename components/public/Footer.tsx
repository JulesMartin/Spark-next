import Link from 'next/link'
import { BOOKING_PATH } from '@/lib/booking'
import BookLink from './BookLink'
import { Emblem, YOUTUBE_URL } from './site-ui'
import { INSTAGRAM_URL, SocialIcon, TIKTOK_URL } from './social-icons'

const COLS: { heading: string; links: [string, string][] }[] = [
  { heading: 'Explorer', links: [['Accueil', '/'], ['Mes services', '/services'], ['Blog', '/blog'], ['À propos', '/a-propos']] },
  { heading: 'Spark', links: [['Réserver un appel', BOOKING_PATH], ['Chaîne YouTube', YOUTUBE_URL]] },
  { heading: 'Réseaux', links: [['Instagram', INSTAGRAM_URL], ['TikTok', TIKTOK_URL], ['YouTube', YOUTUBE_URL]] },
]

export default function Footer() {
  return (
    <footer className="end">
      <div className="wrap">
        <div className="end-grid">
          <div className="end-b">
            <Link className="end-brand" href="/"><Emblem size={24} />Spark</Link>
            <p className="end-about">Je construis des tableaux de bord et j&apos;automatise les tâches répétitives. Et je montre comment en vidéo.</p>
          </div>
          {COLS.map(({ heading, links }) => (
            <div key={heading}>
              <h4>{heading}</h4>
              <ul>
                {links.map(([label, href]) => (
                  <li key={label}>
                    {href === BOOKING_PATH ? <BookLink place="pied-de-page">{label}</BookLink> : href.startsWith('http')
                      ? <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                      : <Link href={href}>{label}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="end-bar">
          <span>© {new Date().getFullYear()} Spark. Tous droits réservés.</span>
          <div>
            <Link href="/mentions-legales">Mentions légales</Link>
            <Link href="/confidentialite">Confidentialité</Link>
            <i aria-hidden="true" />
            <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" aria-label="YouTube">{SocialIcon.youtube(20)}</a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram">{SocialIcon.instagram()}</a>
            <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" aria-label="TikTok">{SocialIcon.tiktok(17)}</a>
          </div>
        </div>
      </div>
      <div className="mark" aria-hidden="true"><span>Spark</span></div>
    </footer>
  )
}
