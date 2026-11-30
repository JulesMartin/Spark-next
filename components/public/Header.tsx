'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { BookButton, Emblem, YOUTUBE_URL } from './site-ui'
import { INSTAGRAM_URL, SocialIcon, TIKTOK_URL } from './social-icons'

const NAV_LINKS = [
  { href: '/', label: 'Accueil' },
  { href: '/services', label: 'Mes services' },
  { href: '/blog', label: 'Blog' },
  { href: '/a-propos', label: 'À propos' },
]

// En-tête : marque et onglets à gauche, réseaux à droite. Le bouton noir n'apparaît qu'une fois
// celui de l'ouverture ([data-hero-cta]) sorti de l'écran. Sans `nav`, simple barre « marque + retour ».
export default function Header({ nav = true, back }: { nav?: boolean; back?: { href: string; label: string } }) {
  const pathname = usePathname()
  const [hidden, setHidden] = useState(false)
  const [cta, setCta] = useState(false)

  // Sur téléphone, la barre se range quand on descend et revient quand on remonte (voir .mast.hide).
  useEffect(() => {
    let last = scrollY
    const on = () => {
      const y = scrollY, dy = y - last
      if (y < 140) setHidden(false)
      else if (dy > 6) setHidden(true)
      else if (dy < -6) setHidden(false)
      if (Math.abs(dy) > 6 || y < 140) last = y
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    const el = document.querySelector('[data-hero-cta]')
    const io = new IntersectionObserver(([e]) => setCta(!e.isIntersecting), { rootMargin: '-90px 0px 0px 0px' })
    if (el) io.observe(el)
    const t = el ? 0 : window.setTimeout(() => setCta(true), 700)
    return () => { io.disconnect(); clearTimeout(t) }
  }, [pathname])

  return (
    <header className={hidden ? 'mast hide' : 'mast'}>
      <div className="mast-in">
        <Link className="brand" href="/" aria-label="Spark, accueil"><Emblem />Spark</Link>

        {nav && (
          <nav className="nav" aria-label="Navigation principale">
            {NAV_LINKS.map(({ href, label }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
              return <Link key={href} href={href} aria-current={active ? 'page' : undefined}>{label}</Link>
            })}
          </nav>
        )}

        <div className="mast-r">
          {nav && (
            <>
              <a className="ic" href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" aria-label="YouTube">{SocialIcon.youtube(23)}</a>
              <a className="ic" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram">{SocialIcon.instagram(21)}</a>
              <a className="ic" href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" aria-label="TikTok">{SocialIcon.tiktok(20)}</a>
              <div className={cta ? 'cta on' : 'cta'}><span><BookButton className="btn solid sm" /></span></div>
            </>
          )}
          {back && <Link className="btn sm i-back" href={back.href}>{back.label}</Link>}
        </div>
      </div>
    </header>
  )
}
