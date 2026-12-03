// Les guides de /ressources : liste tenue à jour par le studio Auto-Post (studio-prive/ressources.mjs) sur Vercel Blob.
// Un nouveau guide apparaît sans redéployer le site. Du plus récent au plus ancien.
const BLOB = 'https://7xscgprcy4nugyag.public.blob.vercel-storage.com/ressources/'

export type Ressource = { slug: string; video: string; poster: string; w: number; h: number }

export async function getRessources(): Promise<Ressource[]> {
  const res = await fetch(`${BLOB}index.json`, { next: { revalidate: 60 } })
  // En erreur, la page garde sa dernière version en cache ; pendant un build, une liste vide plutôt qu'un déploiement bloqué.
  if (!res.ok && process.env.NEXT_PHASE === 'phase-production-build') return []
  if (!res.ok) throw new Error(`Liste des ressources : ${res.status}`)
  const { items } = (await res.json()) as { items?: Partial<Ressource>[] }
  return (items ?? []).flatMap((it) =>
    it.slug && /^[a-z0-9-]+$/.test(it.slug) && it.video?.startsWith(BLOB) && it.poster?.startsWith(BLOB)
      ? [{ slug: it.slug, video: it.video, poster: it.poster, w: Number(it.w) || 9, h: Number(it.h) || 16 }]
      : []
  )
}
