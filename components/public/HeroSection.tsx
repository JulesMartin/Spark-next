import Link from 'next/link'
import type { CSSProperties } from 'react'
import { App, Logo, logoLabel, type LogoName } from './app-icons'
import DashboardDemo from './DashboardDemo'
import { BookButton, CALL_LABEL } from './site-ui'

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
          <span className="ln in0" style={d(150)}>Divisez par 10 <Chip icons={['claude', 'mail', 'notion']} at={1500} /> le temps</span>
          <span className="ln in0" style={d(270)}>passé sur vos <Chip icons={['people', 'cal', 'linkedin']} at={1620} /> tâches</span>
          <span className="ln in0" style={d(390)}><Chip icons={['bolt', 'bill', 'instagram']} at={1740} /> répétitives</span>
        </h1>
        <p className="lead in0" style={d(560)}>
          Je construis le tableau de bord de votre entreprise et j&apos;automatise le travail répétitif, une tâche à la fois. Vous gardez les décisions.
        </p>
        <div className="acts in0" style={d(680)}>
          <BookButton place="ouverture" label={CALL_LABEL} />
          <Link className="btn big i-go" href="/services">Voir comment ça marche</Link>
        </div>
        <p className="hero-note in0" style={d(760)}>Un appel de 30 minutes en visio. Vous repartez avec la tâche à confier en premier.</p>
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
