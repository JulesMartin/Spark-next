'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { App, type LogoName } from './app-icons'
import { FLOW_BILL, FLOW_CAL, FLOW_LEAD, MiniAgenda, MiniBills, MiniChart, MiniClients, MiniFlow, MiniMail } from './mini-ui'

type Card = [LogoName, ReactNode, boolean?]
const ASKS: { q: string; cards: Card[] }[] = [
  { q: 'Qui n’a pas payé sa facture ?', cards: [['bill', <MiniBills key="1" />, true], ['mail', <MiniMail key="2" />], ['bolt', <MiniFlow key="3" title="Relance" steps={FLOW_BILL} />, true], ['chart', <MiniChart key="4" title="Encaissements" />]] },
  { q: 'Quels prospects ont répondu ?', cards: [['people', <MiniClients key="1" />, true], ['chart', <MiniChart key="2" title="Devis envoyés" />], ['mail', <MiniMail key="3" />, true], ['form', <MiniFlow key="4" title="Nouveau prospect" steps={FLOW_LEAD} />]] },
  { q: 'Qui faut-il relancer aujourd’hui ?', cards: [['cal', <MiniAgenda key="1" />], ['people', <MiniClients key="2" />, true], ['bolt', <MiniFlow key="3" title="Rappel" steps={FLOW_CAL} />], ['mail', <MiniMail key="4" />, true]] },
]

// Une question se tape toute seule, la rangée de cartes change avec elle.
export default function SearchDemo() {
  const [k, setK] = useState(0)
  const [n, setN] = useState(ASKS[0].q.length)
  const [off, setOff] = useState(false)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const q = ASKS[k].q
    if (n < q.length) { const t = setTimeout(() => setN(n + 1), n === 0 ? 350 : 48); return () => clearTimeout(t) }
    const a = setTimeout(() => setOff(false), 120)
    const b = setTimeout(() => { setOff(true); setN(0); setK((k + 1) % ASKS.length) }, 5200)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [k, n])

  const { q, cards } = ASKS[k]
  const set = (dup: boolean) => (
    <div className="belt-set" aria-hidden={dup || undefined}>
      {[...cards, ...cards].map(([icon, ui, wide], i) => <div className={wide ? 'bcard w' : 'bcard'} key={i}><App name={icon} />{ui}</div>)}
    </div>
  )
  return (
    <div className="full" data-norv>
      <div className="wrap">
        <div className={n >= q.length ? 'ask done' : 'ask'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden="true"><path d="M12.5 4.2A7 7 0 1 0 17 10.8M15.5 15.8L21 21" /><path className="sp" d="M18 1.5c.4 2.6 1.4 3.6 4 4-2.6.4-3.6 1.4-4 4-.4-2.6-1.4-3.6-4-4 2.6-.4 3.6-1.4 4-4z" fill="currentColor" stroke="none" /></svg>
          <span>{q.slice(0, n)}<i className="cur" /></span>
        </div>
      </div>
      <div className="belt"><div className={off ? 'belt-in off' : 'belt-in'}>{set(false)}{set(true)}</div></div>
    </div>
  )
}
