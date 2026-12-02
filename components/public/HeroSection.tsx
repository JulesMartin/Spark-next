import Link from 'next/link'
import type { CSSProperties } from 'react'
import { App, Logo, logoLabel, type LogoName } from './app-icons'
import DashboardDemo from './DashboardDemo'
import { BookButton } from './site-ui'

const d = (ms: number) => ({ '--d': ms }) as CSSProperties

// Logos glissés dans le titre : ils écartent les mots, puis changent à tour de rôle.
function Chip({ icons, at }: { icons: LogoName[]; at: number }) {
  return (
    <span className="chip" style={d(at)} aria-hidden="true">
      {icons.map((n, k) => <App key={n} name={n} style={{ '--k': k } as CSSProperties} />)}
    </span>
  )
}

const TOOLS: LogoName[][] = [
  ['mail', 'cal', 'notion', 'slack', 'bill'],
  ['people', 'linkedin', 'phone', 'sheets', 'airtable'],
]

export default function HeroSection() {
  return (
    <>
      <section className="intro hero">
        <h1>
          <span className="ln in0" style={d(150)}>Divise par 10 <Chip icons={['claude', 'mail', 'notion']} at={1500} /> le temps</span>
          <span className="ln in0" style={d(270)}>passé sur ton <Chip icons={['people', 'cal', 'linkedin']} at={1620} /> business</span>
          <span className="ln in0" style={d(390)}>pour <Chip icons={['bolt', 'bill', 'instagram']} at={1740} /> scaler</span>
        </h1>
        <p className="lead in0" style={d(560)}>
          Automatise ton acquisition et tes tâches administratives pour te concentrer sur le plus important
        </p>
        <div className="acts in0" style={d(680)}>
          <BookButton place="ouverture" />
          <Link className="btn big i-go" href="/services">Voir l&apos;offre</Link>
        </div>
      </section>
      <DashboardDemo />
      <div className="strip">
        <p>Se branche sur les outils que tu utilises déjà</p>
        <div className="strip-in" data-norv>
          {TOOLS.map((set, k) => <ul key={k}>{set.map((n) => <li key={n}><Logo name={n} />{logoLabel(n)}</li>)}</ul>)}
        </div>
      </div>
    </>
  )
}
