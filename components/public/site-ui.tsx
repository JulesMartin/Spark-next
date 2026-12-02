import type { ReactNode } from 'react'
import BookLink from './BookLink'

// Petits éléments partagés par les pages publiques (server components).

export const SKOOL_URL = 'https://www.skool.com/claude-to-client-7826/about'
export const YOUTUBE_URL = 'https://www.youtube.com/@Z-Start-Web'

export function Emblem({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={Math.round(size * 1.29)} viewBox="0 0 28 36" aria-hidden="true">
      <path d="M14 35V15M14 24L7.5 14.5M14 19.5l7-8.5M14 15V7" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="14" cy="5.2" r="4" fill="currentColor" />
      <circle cx="6.4" cy="12.6" r="3.4" fill="currentColor" />
      <circle cx="22" cy="9.4" r="3.6" fill="currentColor" />
    </svg>
  )
}

export function BookButton({ className = 'btn solid big', place = 'page', label = 'Réserver un appel' }: { className?: string; place?: string; label?: string }) {
  return <BookLink className={className} place={place}>{label}</BookLink>
}

// Le bouton de l'offre : l'appel sert à trouver la première tâche à confier.
export const CALL_LABEL = 'Trouver ma tâche n°1'

// Ouverture de section : titre à gauche (ou centré avec `mid`), action facultative.
export function SectionTitle({ id, children, text, action, mid = false }: {
  id?: string
  children: ReactNode
  text?: string
  action?: ReactNode
  mid?: boolean
}) {
  return (
    <header className={mid ? 'sh mid' : 'sh'} id={id}>
      {mid ? (
        <><h2>{children}</h2>{text && <p>{text}</p>}{action && <div className="acts rvb">{action}</div>}</>
      ) : (
        <div className="row-h"><div><h2>{children}</h2>{text && <p>{text}</p>}</div>{action && <div className="acts rvb">{action}</div>}</div>
      )}
    </header>
  )
}

// Toujours à l'heure de Paris : sinon le serveur (UTC) et le navigateur peuvent afficher deux jours différents (erreur React 418).
export function formatDate(iso?: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', ...opts })
}
