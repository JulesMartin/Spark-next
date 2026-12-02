'use client'

import { useEffect, useRef, useState } from 'react'
import posthog from 'posthog-js'
import { BOOKING_ORIGIN_KEY, CAL_LINK, CAL_URL, bookingDistinctId } from '@/lib/booking'

const EMBED_JS = 'https://app.cal.com/embed/embed.js'
const NS = 'appel'

type CalEvent = { detail?: { data?: { uid?: string; startTime?: string } } }
type CalApi = ((...args: unknown[]) => void) & { q?: unknown[]; ns?: Record<string, CalApi>; loaded?: boolean }
declare global { interface Window { Cal?: CalApi } }

// Chargeur officiel de cal.com (file d'attente jusqu'à l'arrivée du script), réécrit lisiblement.
function loadCal(onError: () => void): CalApi {
  if (window.Cal) return window.Cal
  const queue = (api: CalApi, args: unknown[]) => { (api.q ??= []).push(args) }
  const cal: CalApi = (...args) => {
    if (!cal.loaded) {
      cal.ns = {}
      cal.q ??= []
      const script = document.createElement('script')
      script.src = EMBED_JS
      script.async = true
      script.onerror = onError
      document.head.appendChild(script)
      cal.loaded = true
    }
    if (args[0] === 'init' && typeof args[1] === 'string') {
      const api: CalApi = (...a) => queue(api, a)
      api.q = []
      cal.ns![args[1]] ??= api
      queue(cal.ns![args[1]], args)
      queue(cal, ['initNamespace', args[1]])
      return
    }
    queue(cal, args)
  }
  window.Cal = cal
  return cal
}

function readOrigin(): { page_origine: string; emplacement: string } {
  try {
    const o = JSON.parse(sessionStorage.getItem(BOOKING_ORIGIN_KEY) ?? 'null')
    if (o?.page) return { page_origine: o.page, emplacement: o.place }
  } catch { /* rien d'enregistré */ }
  return { page_origine: 'direct', emplacement: 'direct' }
}

export default function CalEmbed() {
  const box = useRef<HTMLDivElement>(null)
  const started = useRef(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (started.current || !box.current) return
    started.current = true
    const origin = readOrigin()
    const fail = (raison: string) => {
      setFailed(true)
      posthog.capture('rdv_calendrier_erreur', { ...origin, raison })
    }

    const cal = loadCal(() => fail('script'))
    cal('init', NS, { origin: 'https://app.cal.com' })
    const api = cal.ns![NS]
    api('inline', { elementOrSelector: box.current, calLink: CAL_LINK, config: { layout: 'month_view', theme: 'light' } })
    api('ui', { theme: 'light', hideEventTypeDetails: false, layout: 'month_view', cssVarsPerTheme: { light: { 'cal-brand': '#111111' } } })
    let seen = false
    api('on', { action: 'linkReady', callback: () => {
      if (seen) return
      seen = true
      posthog.capture('rdv_calendrier_vu', origin)
    } })
    api('on', { action: 'linkFailed', callback: () => fail('cal.com') })
    const booked = new Set<string>()
    api('on', { action: 'bookingSuccessfulV2', callback: (e: CalEvent) => {
      const { uid, startTime } = e.detail?.data ?? {}
      if (!uid || booked.has(uid)) return
      booked.add(uid)
      posthog.alias(bookingDistinctId(uid))
      posthog.capture('rdv_formulaire_envoye', { ...origin, rdv_uid: uid, rdv_debut: startTime })
    } })
  }, [])

  return (
    <>
      <div ref={box} className="calbox" hidden={failed} />
      <p className="calalt">
        {failed ? 'Le calendrier ne s’affiche pas ici. ' : 'Le calendrier ne s’affiche pas ? '}
        <a href={CAL_URL} target="_blank" rel="noopener noreferrer">Ouvre-le sur cal.com</a>
      </p>
    </>
  )
}
