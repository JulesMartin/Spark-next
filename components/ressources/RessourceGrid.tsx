'use client'

import { useRef, useState } from 'react'
import type { Ressource } from '@/lib/ressources'

// L'aperçu de chaque vidéo (une seule lue à la fois) et un bouton vers sa capture. `spark=1` : la pop-up du site, jamais la landing Auto-Post.
export default function RessourceGrid({ items }: { items: Ressource[] }) {
  return (
    <div className="res-grid">
      {items.map((it, i) => <Card key={it.slug} item={it} n={i + 1} />)}
    </div>
  )
}

function Card({ item, n }: { item: Ressource; n: number }) {
  const video = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)

  function onPlay() {
    setStarted(true)
    document.querySelectorAll<HTMLVideoElement>('.res-player video').forEach((v) => { if (v !== video.current) v.pause() })
  }

  return (
    <article className="res-card">
      <div className={started ? 'res-player started' : 'res-player'} style={{ aspectRatio: `${item.w} / ${item.h}` }}>
        {/* L'image est à part : `poster` n'a pas de chargement différé, et la liste s'allonge. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!started && <img src={item.poster} alt="" loading={n > 4 ? 'lazy' : 'eager'} decoding="async" />}
        <video ref={video} src={item.video} preload="none" playsInline controls={started} onPlay={onPlay} aria-label={`Vidéo ${n}`} />
        {!started && (
          <button type="button" className="res-play" aria-label={`Lire la vidéo ${n}`} onClick={() => { video.current?.play().catch(() => {}) }}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
          </button>
        )}
      </div>
      <a className="btn solid" href={`/capture?c=${item.slug}&spark=1`} aria-label={`Récupérer le guide de la vidéo ${n}`}>Récupérer le guide</a>
    </article>
  )
}
