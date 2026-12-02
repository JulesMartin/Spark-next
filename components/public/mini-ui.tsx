import type { CSSProperties } from 'react'
import { App, type LogoName } from './app-icons'

// Petites interfaces d'exemple (dashboard, grille, rangée). Aucun chiffre ni nom de client : rien ne doit passer pour une preuve.
const v = (o: Record<string, string | number>) => o as CSSProperties
const AV = ['#ffd8b8', '#cfe1ff', '#d6f5dc', '#ead9ff', '#ffd3dd']

function Row({ i, title, sub, from, to, tone = 'ok' }: { i: number; title: string; sub: string; from: string; to?: string; tone?: string }) {
  return (
    <div className="mrow" style={v({ '--i': i })}>
      <span className="av" style={v({ '--c': AV[i % AV.length] })} />
      <span className="tx"><b>{title}</b><small>{sub}</small></span>
      {to
        ? <span className="flip" style={v({ '--i': i })}><span className="tagm">{from}</span><span className={`tagm ${tone}`}>{to}</span></span>
        : <span className="tagm">{from}</span>}
    </div>
  )
}

export const MiniMail = () => (
  <div className="mini"><div className="mh">Mails <small>À traiter</small></div>
    <Row i={0} title="Demande de devis" sub="Formulaire du site" from="Nouveau" to="Réponse prête" tone="blue" />
    <Row i={1} title="Question sur une commande" sub="Boîte principale" from="Nouveau" to="Réponse prête" tone="blue" />
    <Row i={2} title="Devis accepté" sub="Boîte principale" from="Nouveau" to="Classé" />
    <Row i={3} title="Confirmation de rendez-vous" sub="Agenda" from="Classé" />
    <Row i={4} title="Facture fournisseur" sub="Boîte principale" from="Classé" />
  </div>
)
export const MiniBills = () => (
  <div className="mini"><div className="mh">Factures <small>Ce mois</small></div>
    <Row i={0} title="Prestation de conseil" sub="Échéance dépassée" from="En retard" to="Relance partie" tone="hot" />
    <Row i={1} title="Intervention sur place" sub="Envoyée lundi" from="Envoyée" to="Payée" />
    <Row i={2} title="Acompte" sub="Envoyée mardi" from="Envoyée" to="Payée" />
    <Row i={3} title="Maintenance" sub="À préparer" from="Brouillon" />
    <Row i={4} title="Contrat annuel" sub="À préparer" from="Brouillon" />
  </div>
)
export const MiniClients = () => (
  <div className="mini"><div className="mh">Clients <small>Suivi</small></div>
    <Row i={0} title="Prospect du site" sub="Premier contact" from="À appeler" to="Rendez-vous pris" tone="blue" />
    <Row i={1} title="Devis envoyé" sub="Sans réponse" from="En attente" to="Relance partie" tone="hot" />
    <Row i={2} title="Projet en cours" sub="Étape suivante prête" from="En cours" />
    <Row i={3} title="Projet livré" sub="Avis à demander" from="Livré" to="Mail envoyé" />
  </div>
)
export const MiniAgenda = () => (
  <div className="mini"><div className="mh">Agenda <small>Aujourd’hui</small></div>
    <div className="slots">
      <i>9 h</i><div className="slot" style={v({ '--c': '#e7effe', '--f': '#1f55c4', '--i': 0 })}>Appel découverte</div>
      <i>10 h</i><div className="slot none" style={v({ '--i': 1 })} />
      <i>11 h</i><div className="slot" style={v({ '--c': '#e4f7e9', '--f': '#157a39', '--i': 2, minHeight: '70px' })}>Point projet</div>
      <i>14 h</i><div className="slot" style={v({ '--c': '#fff0dc', '--f': '#a05a00', '--i': 3 })}>Relances à valider</div>
      <i>15 h</i><div className="slot none" style={v({ '--i': 4 })} />
    </div>
  </div>
)
export const MiniChart = ({ title = 'Suivi' }: { title?: string }) => (
  <div className="mini"><div className="mh">{title} <small>Par semaine</small></div>
    <div className="bars">{[38, 52, 44, 63, 58, 76, 92].map((h, i) => <i key={i} style={v({ '--h': `${h}%`, '--i': i })} />)}</div>
  </div>
)
export function MiniFlow({ title, steps }: { title: string; steps: [LogoName, string][] }) {
  return (
    <div className="mini"><div className="mh">{title} <small>Automatique</small></div>
      <div className="flow">
        {steps.map(([icon, label], i) => <div className="fstep" key={label} style={v({ '--i': i })}><App name={icon} /><span>{label}</span></div>)}
      </div>
    </div>
  )
}
export const FLOW_LEAD: [LogoName, string][] = [['form', 'Formulaire rempli'], ['people', 'Fiche client créée'], ['mail', 'Réponse envoyée']]
export const FLOW_BILL: [LogoName, string][] = [['bill', 'Facture en retard'], ['claude', 'Relance rédigée'], ['mail', 'Mail envoyé']]
export const FLOW_CAL: [LogoName, string][] = [['cal', 'Rendez-vous pris'], ['people', 'Fiche mise à jour'], ['phone', 'Rappel envoyé']]
