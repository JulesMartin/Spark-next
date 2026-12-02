import Image from 'next/image'
import Link from 'next/link'
import { App, type IconName } from './app-icons'
import { FLOW_LEAD, MiniAgenda, MiniBills, MiniChart, MiniClients, MiniFlow } from './mini-ui'
import { SectionTitle } from './site-ui'

export function Problem() {
  return (
    <div className="sh twotone">
      <h2>Vous faites tout vous-même.<br />Et votre entreprise fuit de partout.</h2>
      <p>Le matin, vous répondez au téléphone. L&apos;après-midi, vous faites vos devis. Le soir, vous rattrapez vos mails. Pendant ce temps, un devis attend sa relance, une facture dépasse son échéance et un prospect attend encore votre réponse.</p>
    </div>
  )
}

export function Bento() {
  return (
    <>
      <SectionTitle mid>Prospects, relances, agenda, factures.<br />Tout arrive sur le même écran.</SectionTitle>
      <div className="bento">
        <div><h3>Prospects</h3><div className="fan"><App name="instagram" /><App name="mail" /><App name="linkedin" /></div></div>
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
  { icon: 'claude', title: 'En 30 minutes, on trouve la tâche qui vous coûte le plus d’heures.', more: 'Appel' },
  { icon: 'bolt', title: 'Je l’automatise et je la branche sur votre tableau de bord.', more: 'Premier processus' },
  { icon: 'chart', title: 'Quand elle tourne, on passe à la suivante. Je m’occupe de la maintenance.', more: 'Suivi' },
]

export function Steps() {
  return (
    <section className="full grey">
      <div className="wrap">
        <SectionTitle mid action={<Link className="btn" href="/services">Voir le détail</Link>}>On commence par une seule tâche.<br />Puis on ajoute la suivante.</SectionTitle>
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

// La preuve : le tableau de bord de Jules, capturé en mode démonstration (clients et montants fictifs).
export function MyBoard() {
  return (
    <section className="split who-am my-board">
      <figure className="shot rvb">
        <Image src="/board-jules-fictif.jpg" alt="Le tableau de bord de Jules : tâches, audience, tunnel de vente, appels et réseaux sur un seul écran" width={2000} height={1250} sizes="(max-width: 1020px) 92vw, 50vw" />
        <figcaption>Mon tableau de bord, en mode démonstration : les clients, les conversations, les appels et les montants sont fictifs.</figcaption>
      </figure>
      <div>
        <Image className="me rvb" src="/jules-hero.png" alt="Jules" width={224} height={300} />
        <h2 className="h2">Mon entreprise tourne sur ce tableau de bord.</h2>
        <p>
          Je m&apos;appelle Jules et je travaille seul. Je fais mon contenu, ma prospection, mon service client, et je
          développe des applications.
        </p>
        <p>
          Tout passe par mon tableau de bord, branché sur Instagram, TikTok, YouTube, Gmail, Google Agenda, cal.com,
          Stripe et plein d&apos;autres outils encore.
        </p>
        <p>
          Mes vidéos programmées partent seules, même ordinateur éteint. Mes conversations Instagram se gèrent depuis
          le même écran. Et Claude avance sur une partie de mes tâches pendant la nuit.
        </p>
        <p>Le vôtre se construit de la même façon, autour de vos journées.</p>
        <div className="acts rvb"><Link className="btn i-go" href="/a-propos">En savoir plus</Link></div>
      </div>
    </section>
  )
}
