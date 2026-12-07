import type { Metadata } from 'next'
import { dmSans, fraunces } from '@/app/fonts'
import { OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/site'
import './globals.css'
import './site.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Divisez par 10 vos tâches répétitives · Spark',
  description: "Je construis le tableau de bord de votre entreprise et j'automatise vos tâches répétitives, une à la fois. Vous gardez les décisions.",
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'fr_FR',
    images: [OG_IMAGE],
  },
  twitter: { card: 'summary_large_image', images: [OG_IMAGE.url] },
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
