import type { ReactNode } from 'react'
import { App, type IconName } from './app-icons'
import { FLOW_BILL, MiniChart, MiniClients, MiniFlow, MiniMail } from './mini-ui'

const Fan = ({ icons }: { icons: [IconName, IconName, IconName] }) => <div className="fan">{icons.map((n) => <App key={n} name={n} />)}</div>

const PARTS: { title: string; text: string; viz: ReactNode }[] = [
  { title: 'Appel', text: 'On trouve ensemble la tâche qui vous coûte le plus d’heures.', viz: <MiniMail /> },
  { title: 'Connexions', text: 'Je connecte vos outils : mail, agenda, facturation, CRM, paiement et prise de rendez-vous.', viz: <Fan icons={['cal', 'people', 'mail']} /> },
  { title: 'Automatisations', text: 'Je les construis avec Claude et n8n. Vous choisissez ce qui part seul et ce qui attend votre accord.', viz: <MiniFlow title="Relance" steps={FLOW_BILL} /> },
  { title: 'Tableau de bord', text: 'Vos chiffres et vos tâches au même endroit, accessibles en deux clics.', viz: <MiniChart /> },
  { title: 'Sécurité', text: 'Je respecte les normes de sécurité, le RGPD et les données de vos clients.', viz: <Fan icons={['gdrive', 'bill', 'lock']} /> },
  { title: 'Suivi', text: 'Je corrige, j’ajuste et j’améliore dans la durée.', viz: <MiniClients /> },
]

// Ce qui est inclus : le tableau de bord et ses automatisations.
export default function ServicesOffers() {
  return (
    <>
      <div className="sh twotone">
        <h2>Tout part de vos outils.<br />Et tout arrive sur le même écran.</h2>
        <p>Avec ou sans équipe, je commence par regarder vos journées. Votre tableau de bord se construit autour d&apos;elles.</p>
      </div>
      <div className="bento txt">
        {PARTS.map((p) => <div key={p.title}><div className="viz" aria-hidden="true">{p.viz}</div><h3>{p.title}</h3><p>{p.text}</p></div>)}
      </div>
    </>
  )
}
