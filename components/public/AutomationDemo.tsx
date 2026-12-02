'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { App, Logo, type LogoName } from './app-icons'
import { Emblem } from './site-ui'

const STEPS: { icon?: LogoName; label: string; text: string }[] = [
  { icon: 'form', label: 'Typeform', text: 'Lecture de la demande…' },
  { icon: 'people', label: 'HubSpot', text: 'Création de la fiche client…' },
  { icon: 'mail', label: 'Gmail', text: 'Rédaction de la réponse…' },
  { icon: 'cal', label: 'Google Agenda', text: 'Recherche d’un créneau…' },
  { label: 'Dashboard', text: 'Tout est dans votre tableau de bord.' },
]
const LAST = STEPS.length - 1

// Démonstration jouée en boucle quand elle est à l'écran : -1 = la demande seule, LAST = résultat.
export default function AutomationDemo({ offer = true }: { offer?: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const [s, setS] = useState(-1)
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { const t = setTimeout(() => setS(LAST), 0); return () => clearTimeout(t) }
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.35 })
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!live) return
    const t = setTimeout(() => setS((x) => (x === LAST ? -1 : x + 1)), s === LAST ? 5200 : s === -1 ? 1100 : 1500)
    return () => clearTimeout(t)
  }, [live, s])

  return (
    <section className="split" ref={ref}>
      <div>
        <h2 className="h2">L&apos;IA prépare.<br />Vous validez.</h2>
        <div className="acts rvb">{offer && <Link className="btn" href="/services">Voir l&apos;offre</Link>}<small>Vous choisissez ce qui part seul et ce qui attend votre accord.</small></div>
        <ul className={s >= 0 ? 'icons run' : 'icons'} data-norv>
          {STEPS.map((x, k) => <li key={x.label} className={k === s ? 'on' : ''}>{x.icon ? <Logo name={x.icon} /> : <Emblem size={31} />}<span>{x.label}</span></li>)}
        </ul>
      </div>
      <div className={s === LAST ? 'panel rvb done' : 'panel rvb'} aria-hidden="true">
        <span className="ex">Exemple</span>
        <div className="stage" data-norv>
          <div className="bubble">Un prospect demande un <b>devis</b> sur votre site à 22&nbsp;h.</div>
          <div className="status">{s >= 0 && <span className="sw" key={s}>{s < LAST && <App name="claude" style={{ fontSize: 22 }} />}<span className={s < LAST ? 'shim' : ''}>{STEPS[s].text}</span></span>}</div>
          <div className="results">
            <div className="mini"><App name="people" /><span><b>Fiche client</b><small>Nom, besoin, source</small></span><span className="tagm ok">Créée</span></div>
            <div className="mini"><App name="mail" /><span><b>Réponse</b><small>Rédigée avec Claude</small></span><span className="tagm ok">Envoyée</span></div>
            <div className="mini"><App name="cal" /><span><b>Rendez-vous</b><small>Créneau proposé</small></span><span className="tagm blue">En attente</span></div>
          </div>
        </div>
      </div>
    </section>
  )
}
