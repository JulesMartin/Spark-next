import type { ReactNode } from 'react'
import { albertSans } from '@/app/fonts'
import Header from './Header'
import Footer from './Footer'
import SiteMotion from './SiteMotion'
import IconStack from './IconStack'
import { BookButton } from './site-ui'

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
                  <h2>Délègue tes tâches.<br />Garde le plus important.</h2>
                  <p>On regarde ensemble ton business et on délègue tes tâches à l&apos;IA.</p>
                  <div className="acts rvb"><BookButton place="bas-de-page" /></div>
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
