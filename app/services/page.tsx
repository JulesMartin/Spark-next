import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import SiteShell from '@/components/public/SiteShell'
import ServicesOffers from '@/components/public/ServicesOffers'
import AutomationDemo from '@/components/public/AutomationDemo'
import { BookButton } from '@/components/public/site-ui'

export const metadata: Metadata = {
  alternates: { canonical: '/services' },
  title: 'Dashboard et automatisation IA sur mesure · Spark',
  description: "Je construis ton dashboard et j'automatise ton acquisition et tes tâches administratives. Pour les indépendants comme pour les entreprises.",
}

const d = (ms: number) => ({ '--d': ms }) as CSSProperties

export default function ServicesPage() {
  return (
    <SiteShell>
      <section className="intro">
        <h1 className="in0" style={d(140)}>Je construis le dashboard qui te rend ton temps</h1>
        <p className="lead in0" style={d(300)}>
          J&apos;automatise ton acquisition et tes tâches administratives, puis je réunis tout sur un seul écran.
          Donc tu te concentres sur le plus important.
        </p>
        <div className="acts in0" style={d(440)}>
          <BookButton place="ouverture" />
        </div>
      </section>

      <ServicesOffers />
      <AutomationDemo offer={false} />
    </SiteShell>
  )
}
