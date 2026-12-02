import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import SiteShell from '@/components/public/SiteShell'
import CalEmbed from '@/components/reserver/CalEmbed'

export const metadata: Metadata = {
  alternates: { canonical: '/reserver' },
  title: 'Réserver un appel gratuit de 30 min · Spark',
  description: "Choisissez un créneau dans les 3 prochains jours. On trouve ensemble la tâche qui vous coûte le plus d'heures.",
}

export default function ReserverPage() {
  return (
    <SiteShell nav={false} back={{ href: '/', label: 'Accéder au site' }} closing={false}>
      <section className="intro resa">
        <h1 className="in0" style={{ '--d': 100 } as CSSProperties}>Réservez votre appel</h1>
        <p className="lead in0" style={{ '--d': 200 } as CSSProperties}>
          30 minutes en visio, gratuit. On trouve la tâche qui vous coûte le plus d&apos;heures. Répondez aux deux questions : je les lis avant, donc on va droit au but.
        </p>
      </section>
      <CalEmbed />
    </SiteShell>
  )
}
