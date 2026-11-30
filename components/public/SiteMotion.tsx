'use client'

import { useEffect, useRef } from 'react'

// Animations communes : mise au point des blocs au scroll, signature du pied de page ajustée à la largeur.
export default function SiteMotion() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = ref.current?.closest('.site') as HTMLElement | null
    if (!root) return
    const RM = matchMedia('(prefers-reduced-motion:reduce)').matches
    const cleanups: (() => void)[] = []

    if (!RM && 'IntersectionObserver' in window) {
      const SEL = 'h2,h3,p,.rvb,.story,.vcard,.bento>*,.socials>li,blockquote'
      const list = [...root.querySelectorAll<HTMLElement>(SEL.split(',').map((s) => `#page ${s}`).join(','))].filter(
        (el) => !el.closest('.in0,[data-norv],.prose,form') && !(el.parentElement && el.parentElement.closest(SEL)),
      )
      list.forEach((el) => el.classList.add('rv'))
      const timers: number[] = []
      // Décalage seulement entre les blocs qui entrent ensemble (une grille, une rangée).
      const io = new IntersectionObserver((es) => {
        let k = 0
        es.forEach((e) => {
          if (!e.isIntersecting) return
          const el = e.target as HTMLElement
          io.unobserve(el)
          el.style.setProperty('--d', String(Math.min(k++, 6) * 80))
          el.classList.add('in')
          timers.push(window.setTimeout(() => { el.classList.remove('rv', 'in'); el.style.removeProperty('--d') }, 2200))
        })
      }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' })
      list.forEach((el) => io.observe(el))
      cleanups.push(() => { io.disconnect(); timers.forEach(clearTimeout); list.forEach((el) => el.classList.remove('rv', 'in')) })
    }
    root.classList.add('ready')

    const mark = root.querySelector<HTMLElement>('.mark'), word = mark?.querySelector<HTMLElement>('span')
    const fit = () => {
      if (!word || !mark) return
      word.style.fontSize = '100px'
      const w = word.offsetWidth
      if (w) word.style.fontSize = `${((100 * mark.clientWidth) / w * 0.96).toFixed(1)}px`
    }
    fit()
    document.fonts?.ready.then(fit)
    addEventListener('resize', fit)

    return () => {
      removeEventListener('resize', fit)
      cleanups.forEach((f) => f())
      root.classList.remove('ready')
    }
  }, [])

  return <span ref={ref} hidden />
}
