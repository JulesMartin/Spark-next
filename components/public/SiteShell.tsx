import type { ReactNode } from 'react'
import { albertSans } from '@/app/fonts'
import Header from './Header'
import Footer from './Footer'
import SiteMotion from './SiteMotion'
import IconStack from './IconStack'
import { BookButton, CALL_LABEL } from './site-ui'

// Coquille commune des pages publiques : une feuille blanche aux coins arrondis, puis le pied de page sombre. `nav={false}` + `back` = barre simple des pages formulaires ;
// `closing={false}` retire l'appel final (formulaires, pages légales, articles).
export default function SiteShell({ children, nav = true, back, closing = true }: {
  children: ReactNode
  nav?: boolean
  back?: { href: string; label: string }
  closing?: boolean
}) {
  return (
    <div className={`site ${albertSans.variable}`} id="top">
      <SiteMotion />
      <div className="sheet">
        <Header nav={nav} back={back} />
        <main id="page">
          {children}
          {closing && (
            <section className="full close">
              <div className="stacks">
                <IconStack side="l" names={['mail', 'people', 'claude', 'cal', 'bolt', 'notion']} />
                <div>
                  <h2>Quelle tâche vous coûte<br />le plus d&apos;heures ?</h2>
                  <p>On la trouve ensemble, en 30 minutes.</p>
                  <div className="acts rvb"><BookButton place="bas-de-page" label={CALL_LABEL} /></div>
                </div>
                <IconStack side="r" names={['bill', 'linkedin', 'openai', 'slack', 'sheets', 'phone']} />
              </div>
            </section>
          )}
        </main>
      </div>
      <Footer />
    </div>
  )
}
