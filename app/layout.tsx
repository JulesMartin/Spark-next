import type { Metadata } from 'next'
import { dmSans, fraunces } from '@/app/fonts'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import './globals.css'
import './site.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Spark · Divise par 10 le temps passé sur ton business',
  description: "Automatise ton acquisition et tes tâches administratives pour te concentrer sur le plus important.",
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'fr_FR',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr">
      <body className={`${fraunces.variable} ${dmSans.variable} antialiased bg-bg text-cream font-body`}>
        {children}
      </body>
    </html>
  )
}
