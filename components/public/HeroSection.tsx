import Link from 'next/link'
import type { CSSProperties } from 'react'
import { Logo, logoLabel, type LogoName } from './app-icons'
import DashboardDemo from './DashboardDemo'
import { BookButton, CALL_LABEL } from './site-ui'

const d = (ms: number) => ({ '--d': ms }) as CSSProperties

// Vidéo de présentation (YouTube), affichée comme celle de la landing Auto-Post : grand cadre 16:9 sous le titre.
const VIDEO_ID = 'k4i2jn3xOMk'
const VIDEO_SRC = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?rel=0&modestbranding=1&playsinline=1&cc_load_policy=0&hl=fr&iv_load_policy=3`

const TOOLS: LogoName[][] = [
  ['mail', 'cal', 'notion', 'slack', 'bill'],
  ['people', 'linkedin', 'phone', 'sheets', 'airtable'],
]

export default function HeroSection() {
  return (
    <>
      <section className="intro hero hero-vsl">
        <h1 className="in0" style={d(150)}>Voici comment j&apos;automatise les process des entreprises</h1>
        <div className="vsl in0" style={d(330)}>
          <iframe
            src={VIDEO_SRC}
            title="Voici comment j'automatise les process des entreprises"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <div className="acts in0" style={d(520)}>
          <BookButton place="ouverture" label={CALL_LABEL} />
          <Link className="btn big i-go" href="/services">Voir comment ça marche</Link>
        </div>
      </section>
      <DashboardDemo />
      <div className="strip">
        <p>Se branche sur les outils que vous utilisez déjà</p>
        <div className="strip-in" data-norv>
          {TOOLS.map((set, k) => <ul key={k}>{set.map((n) => <li key={n}><Logo name={n} />{logoLabel(n)}</li>)}</ul>)}
        </div>
      </div>
    </>
  )
}
