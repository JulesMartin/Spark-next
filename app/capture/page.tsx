import type { Metadata } from 'next'
import CaptureForm from '@/components/capture/CaptureForm'
import CaptureGate from '@/components/capture/CaptureGate'
import HomeContent from '@/components/public/HomeContent'
import SiteShell from '@/components/public/SiteShell'
import { notFound, redirect } from 'next/navigation'
import { getCampaignConfig, isAutoPostGuide } from '@/lib/campaigns'
import { hasCampaignTemplate, usesSparkGate } from '@/lib/brevo'

type Props = { searchParams: Promise<{ c?: string; classic?: string; spark?: string; ig?: string | string[] }> }

// `spark=1` (liens de /ressources) : un guide Auto-Post qui a son modèle Brevo s'ouvre dans la pop-up du site, même d'avant la bascule.
const inSparkGate = (c: string, spark?: string) => usesSparkGate(c) || (spark === '1' && isAutoPostGuide(c) && hasCampaignTemplate(c))

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { c, spark } = await searchParams
  const config = c && inSparkGate(c, spark) ? null : getCampaignConfig(c)
  return {
    title: config ? `${config.title} — ${config.brand}` : 'Ressource gratuite · Spark',
    description: config?.lead ?? (config ? config.title : 'Reçois ta ressource gratuite directement dans ta boîte mail.'),
    robots: { index: false },
  }
}

export default async function CapturePage({ searchParams }: Props) {
  const params = await searchParams
  const campaign = params.c ?? 'default'
  // Pseudo Instagram ajouté par FewChat au lien du DM : préremplit le champ « Pseudo », pour relier l'inscrit à sa conversation.
  const handle = typeof params.ig === 'string' && /^[a-z0-9._]{1,30}$/i.test(params.ig) ? `@${params.ig}` : undefined
  const config = inSparkGate(campaign, params.spark) ? null : getCampaignConfig(campaign)
  // Une page Auto-Post sans mail à envoyer n'existe pas (site pas encore redéployé, modèle absent, adresse inventée).
  if (config && !hasCampaignTemplate(campaign)) notFound()

  // Les guides Auto-Post d'avant la bascule (`usesSparkGate`) s'ouvrent en pop-up par-dessus la landing (moins de visiteurs perdus entre les deux sites).
  // `?classic=1` garde cette page ; CAPTURE_POPUP=0 la remet pour tout le monde.
  if (config && isAutoPostGuide(campaign) && params.classic !== '1' && process.env.CAPTURE_POPUP !== '0') {
    redirect(
      `https://auto-post.jules-api.com/?c=${encodeURIComponent(campaign)}&utm_source=instagram&utm_medium=capture&utm_campaign=${encodeURIComponent(campaign)}`
    )
  }

  if (config) {
    // Pages Auto-Post : mêmes couleurs, polices et formes que la landing (auto-post.jules-api.com).
    return (
      <div className="min-h-screen flex flex-col" style={{ background: '#00223e', color: '#f2ebdd', fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' }}>
        <nav className="px-6 sm:px-10 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(242,235,221,0.16)' }}>
          <a
            href={config.brandHref}
            className="uppercase tracking-[0.04em] text-xl"
            style={{ fontFamily: 'var(--font-anton), Impact, sans-serif', color: '#f2ebdd' }}
          >
            Auto-<span style={{ color: '#ffa17f' }}>Post</span>
          </a>
        </nav>

        <main className="flex-1 flex items-center justify-center px-5 sm:px-10 py-14 sm:py-20">
          <div className="w-full max-w-lg">
            <h1
              className="uppercase leading-[1.2] mb-5 text-[clamp(2rem,7.5vw,3rem)]"
              style={{ fontFamily: 'var(--font-anton), Impact, sans-serif', fontWeight: 400, color: '#f2ebdd' }}
            >
              {config.title}
            </h1>
            {config.lead && (
              <p className="text-base sm:text-lg mb-8" style={{ color: 'rgba(242,235,221,0.74)' }}>
                {config.lead}
              </p>
            )}
            <div
              className="w-full p-6 sm:p-8"
              style={{ background: 'rgba(242,235,221,0.06)', border: '1px solid rgba(242,235,221,0.16)', borderRadius: 20 }}
            >
              <CaptureForm campaign={campaign} />
            </div>
          </div>
        </main>

        <footer
          className="px-6 py-6 flex justify-center gap-6 text-xs"
          style={{ borderTop: '1px solid rgba(242,235,221,0.16)', color: 'rgba(242,235,221,0.6)' }}
        >
          <a href="/mentions-legales" className="underline">Mentions légales</a>
          <a href="/confidentialite" className="underline">Confidentialité</a>
        </footer>
      </div>
    )
  }

  // Toute ressource Spark, et tout guide Auto-Post créé depuis la bascule : pop-up par-dessus l'accueil, qui reste la page d'arrivée une fois le formulaire envoyé.
  return (
    <SiteShell>
      <CaptureGate campaign={campaign} handle={handle} />
      <HomeContent />
    </SiteShell>
  )
}
