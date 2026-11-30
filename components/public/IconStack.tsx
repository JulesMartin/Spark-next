'use client'

import { useEffect, useState } from 'react'
import { App, type IconName } from './app-icons'

// Pile d'icônes en arc : chaque pas fait glisser l'icône du centre vers le bord, floutée et plus petite.
export default function IconStack({ names, side }: { names: IconName[]; side: 'l' | 'r' }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const t = setInterval(() => { if (!document.hidden) setI((x) => x + 1) }, 1900)
    return () => clearInterval(t)
  }, [])
  const n = names.length
  const dir = side === 'l' ? 1 : -1
  return (
    <div className="stack" aria-hidden="true" data-norv>
      {names.map((name, k) => {
        let p = (((k + i * dir) % n) + n) % n
        if (p > n / 2) p -= n
        const a = Math.abs(p)
        return (
          <App key={name} name={name} style={{
            transform: `translate(${dir * a * 26}%, ${p * 68}%) scale(${[1, 0.82, 0.66, 0.5][a] ?? 0.5})`,
            opacity: a > 2 ? 0 : 1, filter: a === 2 ? 'blur(3px)' : a > 2 ? 'blur(10px)' : 'none', zIndex: 10 - a,
          }} />
        )
      })}
    </div>
  )
}
