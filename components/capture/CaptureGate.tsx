'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { App, type IconName } from '@/components/public/app-icons'
import CaptureForm from './CaptureForm'

const FLOAT: { name: IconName; x: string; y: string; s: number; r: number }[] = [
  { name: 'mail', x: '5%', y: '30px', s: 52, r: -12 },
  { name: 'claude', x: '88%', y: '26px', s: 46, r: 11 },
]

// Pop-up de capture posée sur l'accueil : pas de fermeture, page du dessous figée (body fixe en CSS par
// `html:has(.gate)`, reste de la page inerte). Formulaire envoyé : elle s'efface, l'adresse devient « / »
// et le bandeau « C'est dans ta boîte » s'ouvre en haut de l'accueil.
export default function CaptureGate({ campaign, handle }: { campaign: string; handle?: string }) {
  const [step, setStep] = useState<'form' | 'leaving' | 'done'>('form')
  const [notice, setNotice] = useState(true)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (step !== 'form') return
    scrollTo({ top: 0, behavior: 'instant' })
    const root = ref.current?.closest('.site')
    const behind = root ? [...root.querySelectorAll<HTMLElement>('.mast, .end, #page > *:not(.gate)')] : []
    behind.forEach((el) => { el.inert = true })
    if (matchMedia('(hover:hover)').matches) ref.current?.querySelector<HTMLInputElement>('#cf-first')?.focus({ preventScroll: true })
    return () => behind.forEach((el) => { el.inert = false })
  }, [step])

  useEffect(() => {
    if (step !== 'leaving') return
    const t = setTimeout(() => {
      window.history.replaceState(null, '', '/')
      document.title = 'Spark · Divisez par 10 le temps passé sur vos tâches répétitives'
      setStep('done')
    }, 550)
    return () => clearTimeout(t)
  }, [step])

  if (step === 'done') {
    if (!notice) return null
    return (
      <div className="inbox" role="status" data-norv>
        <App name="mail" />
        <p><b>C&apos;est dans ta boîte.</b> Vérifie tes mails. Le message est probablement dans ton onglet <b>Spam</b> ou <b>Promotions</b>.</p>
        <button type="button" onClick={() => setNotice(false)} aria-label="Fermer le message">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    )
  }

  return (
    <div className={step === 'leaving' ? 'full gate out' : 'full gate'} ref={ref} data-norv>
      <div className="gate-card" role="dialog" aria-modal="true" aria-labelledby="gate-title">
        <div className="gate-bg" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="gate-top">
          {FLOAT.map((f, k) => (
            <span className="gate-ic" key={f.name} style={{ left: f.x, top: f.y, '--r': `${f.r}deg`, '--k': k } as CSSProperties}><App name={f.name} style={{ fontSize: f.s }} /></span>
          ))}
          <h1 id="gate-title">Reçois ta ressource<br />dans ta boîte mail</h1>
          <p>Pense à regarder dans l&apos;onglet <b>Promotions</b> ou <b>Spam</b>.</p>
        </div>
        <div className="gate-form"><CaptureForm campaign={campaign} handle={handle} onDone={() => setStep('leaving')} /></div>
      </div>
    </div>
  )
}
