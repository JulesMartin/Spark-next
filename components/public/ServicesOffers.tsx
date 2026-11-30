import type { ReactNode } from 'react'
import { App, type IconName } from './app-icons'
import { FLOW_BILL, MiniChart, MiniClients, MiniFlow, MiniMail } from './mini-ui'

const Fan = ({ icons }: { icons: [IconName, IconName, IconName] }) => <div className="fan">{icons.map((n) => <App key={n} name={n} />)}</div>

const PARTS: { title: string; text: string; viz: ReactNode }[] = [
  { title: 'Audit', text: "J'audite tes processus et j'identifie les tâches répétitives.", viz: <MiniMail /> },
  { title: 'Connexions', text: 'Je connecte tes outils : email, agenda, facturation, CRM, paiement et prise de rendez-vous.', viz: <Fan icons={['cal', 'people', 'mail']} /> },
  { title: 'Automatisations', text: "J'automatise ton acquisition et tes tâches administratives avec Claude et n8n.", viz: <MiniFlow title="Relance" steps={FLOW_BILL} /> },
  { title: 'Dashboard', text: 'Je crée le dashboard qui suit les métriques de ton business.', viz: <MiniChart /> },
  { title: 'Sécurité', text: 'Je respecte les normes de sécurité, le RGPD et les données de tes clients.', viz: <Fan icons={['gdrive', 'bill', 'lock']} /> },
  { title: 'Suivi', text: "Je corrige, j'ajuste et j'optimise dans la durée.", viz: <MiniClients /> },
]

// Une seule offre : le dashboard et ses automatisations.
export default function ServicesOffers() {
  return (
    <>
      <div className="sh twotone">
        <h2>Tout part de tes outils.<br />Et tout arrive sur le même écran.</h2>
        <p>Avec ou sans équipe, je commence par regarder tes journées, parce que le dashboard se construit autour d&apos;elles.</p>
      </div>
      <div className="bento txt">
        {PARTS.map((p) => <div key={p.title}><div className="viz" aria-hidden="true">{p.viz}</div><h3>{p.title}</h3><p>{p.text}</p></div>)}
      </div>
    </>
  )
}
