'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { Emblem } from './site-ui'
import { Glyph, Logo } from './app-icons'
import { FLOW_BILL, FLOW_CAL, FLOW_LEAD, MiniAgenda, MiniBills, MiniFlow, MiniMail } from './mini-ui'

const VIEWS = [
  {
    tab: 'Aujourd’hui', q: 'Chercher un client, une facture…',
    cols: [
      ['Mails', 'À répondre', 'Réponses prêtes', 'Devis reçus', 'Archivés'],
      ['Agenda', 'Rendez-vous', 'Appels', 'Rappels', 'Créneaux libres'],
      ['Factures', 'À envoyer', 'En attente', 'En retard', 'Payées'],
      ['Clients', 'Nouveaux', 'En cours', 'À relancer', 'Livrés'],
    ],
    filters: ['Aujourd’hui', 'Cette semaine', 'Ce mois'],
    cards: [<MiniMail key="m" />, <MiniAgenda key="a" />, <MiniBills key="b" />],
  },
  {
    tab: 'Automatisations', q: 'Chercher une automatisation…',
    cols: [
      ['Déclencheurs', 'Formulaire', 'Mail reçu', 'Rendez-vous', 'Échéance'],
      ['Actions', 'Créer une fiche', 'Répondre', 'Relancer', 'Classer'],
      ['Outils', 'Claude', 'n8n', 'Gmail', 'CRM'],
      ['État', 'En marche', 'En pause', 'À valider', 'Historique'],
    ],
    filters: ['En marche', 'À valider', 'Historique'],
    cards: [<MiniFlow key="1" title="Nouveau prospect" steps={FLOW_LEAD} />, <MiniFlow key="2" title="Relance" steps={FLOW_BILL} />, <MiniFlow key="3" title="Rappel" steps={FLOW_CAL} />],
  },
]

// Dashboard d'exemple : bascule seul entre ses deux onglets, s'arrête dès que le visiteur choisit.
export default function DashboardDemo() {
  const [i, setI] = useState(0)
  const held = useRef(false)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const t = setInterval(() => { if (!held.current && !document.hidden) setI((x) => (x + 1) % VIEWS.length) }, 6500)
    return () => clearInterval(t)
  }, [])
  const view = VIEWS[i]
  const d = (n: number) => ({ '--d': n }) as CSSProperties

  return (
    <div className="frame in0" style={d(1050)}>
      <div className="dash">
        <div className="dash-bar">
          <div className="dash-tabs" role="tablist" aria-label="Exemple de dashboard">
            <Emblem size={17} />
            {VIEWS.map((x, k) => <button key={x.tab} type="button" role="tab" aria-selected={k === i} onClick={() => { held.current = true; setI(k) }}>{x.tab}</button>)}
          </div>
          <div className="dash-q"><span style={{ width: 16, flex: 'none', display: 'flex' }}><Glyph name="search" /></span><span className="swap" key={view.q}>{view.q}</span></div>
          <div className="dash-r"><span style={{ width: 20, display: 'flex' }}><Logo name="slack" /></span><span style={{ width: 20, display: 'flex' }}><Logo name="mail" /></span><Image src="/jules-hero.png" alt="" width={32} height={43} /></div>
        </div>
        <div key={view.tab} role="tabpanel">
          <div className="dash-cols">
            {view.cols.map(([h, ...items], k) => <div key={h} className="swap" style={d(k * 60)}><small>{h}</small>{items.map((x) => <span key={x}>{x}</span>)}</div>)}
          </div>
          <div className="dash-f swap" style={d(160)}><b>{view.filters[0]}</b>{view.filters.slice(1).map((f) => <span key={f}>{f}</span>)}<em>Exemple de dashboard</em></div>
          <div className="dash-cards">{view.cards.map((c, k) => <div key={k} className="swap" style={d(220 + k * 80)}>{c}</div>)}</div>
        </div>
      </div>
    </div>
  )
}
