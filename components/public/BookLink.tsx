'use client'

import Link from 'next/link'
import posthog from 'posthog-js'
import type { ReactNode } from 'react'
import { BOOKING_ORIGIN_KEY, BOOKING_PATH } from '@/lib/booking'

// Lien vers /reserver : note la page et l'endroit du clic, pour savoir d'où viennent les appels réservés.
export default function BookLink({ place, className, children }: { place: string; className?: string; children: ReactNode }) {
  function onClick() {
    const page = location.pathname
    try { sessionStorage.setItem(BOOKING_ORIGIN_KEY, JSON.stringify({ page, place })) } catch { /* stockage bloqué : le clic reste suivi */ }
    posthog.capture('rdv_clic', { page_origine: page, emplacement: place })
  }
  return <Link className={className} href={BOOKING_PATH} onClick={onClick}>{children}</Link>
}
