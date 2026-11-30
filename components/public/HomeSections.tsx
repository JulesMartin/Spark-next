import Image from 'next/image'
import Link from 'next/link'
import { App, type IconName } from './app-icons'
import { FLOW_LEAD, MiniAgenda, MiniBills, MiniChart, MiniClients, MiniFlow } from './mini-ui'
import { SectionTitle } from './site-ui'

export function Problem() {
  return (
    <div className="sh twotone">
      <h2>Tu passes tes journées à gérer.<br />Reprends-les pour scaler.</h2>
      <p>Tu cherches des prospects le matin. Tu relances des devis l&apos;après-midi. Et le soir, tu fais tes factures… alors que tes clients t&apos;attendent.</p>
    </div>
  )
}

export function Bento() {
  return (
    <>
      <SectionTitle mid>Ton acquisition et ton administratif<br />sur un seul écran.</SectionTitle>
      <div className="bento">
        <div><h3>Acquisition</h3><div className="fan"><App name="instagram" /><App name="mail" /><App name="linkedin" /></div></div>
        <div><h3>Relances</h3><MiniClients /></div>
        <div><h3>Agenda</h3><MiniAgenda /></div>
        <div><h3>Factures</h3><MiniBills /></div>
        <div><h3>Automatisations</h3><MiniFlow title="Nouveau prospect" steps={FLOW_LEAD} /></div>
        <div><h3>Métriques</h3><MiniChart /></div>
      </div>
    </>
  )
}

const STEPS: { icon: IconName; title: string; more: string }[] = [
  { icon: 'claude', title: 'Je repère les tâches qui te prennent le plus de temps.', more: 'Audit' },
  { icon: 'bolt', title: 'Je connecte tes outils et j’automatise ces tâches.', more: 'Automatisations' },
  { icon: 'chart', title: 'Je construis ton dashboard, puis je l’améliore avec toi.', more: 'Dashboard et suivi' },
]

export function Steps() {
  return (
    <section className="full grey">
      <div className="wrap">
        <SectionTitle mid action={<Link className="btn" href="/services">Voir le détail</Link>}>Je pars de tes journées<br />et je les allège.</SectionTitle>
        <div className="stories">
          {STEPS.map((s) => (
            <Link className="story" href="/services" key={s.more}>
              <App name={s.icon} />
              <div><h3>{s.title}</h3><span className="more i-go">{s.more} · Voir l&apos;offre</span></div>
            </Link>
          ))}
        </div>
        <Quote />
      </div>
    </section>
  )
}

export function Quote() {
  return (
    <figure className="quote">
      <blockquote>Avec les bons outils, un professionnel peut se doter de la puissance d&apos;une équipe entière.</blockquote>
      <figcaption className="who rvb"><Image src="/jules-hero.png" alt="" width={112} height={150} /><span><b>Jules</b><small>Spark</small></span></figcaption>
    </figure>
  )
}

export function WhoAmI() {
  return (
    <section className="split who-am">
      <div className="portrait rvb"><Image src="/jules-hero.png" alt="Jules" fill sizes="(max-width: 1020px) 92vw, 42vw" /></div>
      <div>
        <h2 className="h2">Qui suis-je ?</h2>
        <p>
          Je m&apos;appelle Jules. Je construis des dashboards pour les indépendants et les TPE. J&apos;y automatise
          l&apos;acquisition et les tâches administratives avec Claude et n8n. Je teste les nouveaux outils
          d&apos;IA et je montre en vidéo ce qui marche. Mon but est de te rendre du temps, donc tu le passes sur
          le plus important.
        </p>
        <div className="acts rvb"><Link className="btn i-go" href="/a-propos">En savoir plus</Link></div>
      </div>
    </section>
  )
}
