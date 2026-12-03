import { createHash } from 'node:crypto'

// A/B test des mails de séquence (03/12, demande de Jules ; piloté depuis le board, page Emailing).
// Une variante B d'un modèle Brevo est un autre modèle ACTIF dont le nom contient « [AB:<id du modèle A>] ».
// Le board crée la variante (inactive), Jules l'écrit, puis le board l'active pour lancer le test et la désactive à la fin.
// Chaque abonné tombe toujours sur la même variante (hachage de son e-mail et du modèle).
// En cas de doute (Brevo injoignable, rien de trouvé) : la variante A, c'est-à-dire le modèle d'aujourd'hui. Jamais rien, jamais deux.

const BREVO_API = 'https://api.brevo.com/v3'
const MARK = /\[AB:(\d+)\]/
const TTL_MS = 10 * 60_000

let cache: { at: number; map: Map<number, number[]> } | null = null

async function loadVariants(): Promise<Map<number, number[]>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.map
  const map = new Map<number, number[]>()
  const key = process.env.BREVO_API_KEY
  if (!key) return map
  try {
    const res = await fetch(`${BREVO_API}/smtp/templates?templateStatus=true&limit=1000&offset=0`, {
      headers: { 'api-key': key, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const body = (await res.json()) as { templates?: { id: number; name: string; isActive: boolean }[] }
    for (const t of body.templates ?? []) {
      const m = t.isActive ? MARK.exec(t.name ?? '') : null
      if (!m) continue
      const a = Number(m[1])
      if (a === t.id) continue
      map.set(a, [...(map.get(a) ?? []), t.id].sort((x, y) => x - y))
    }
    cache = { at: Date.now(), map }
  } catch (err) {
    console.error('A/B : variantes illisibles, envoi de la variante A', err)
    cache = { at: Date.now() - TTL_MS + 60_000, map } // on réessaie dans une minute
  }
  return map
}

/** Index stable 0..n-1 pour cet abonné et ce modèle. */
export function bucket(email: string, templateId: number, n: number): number {
  const h = createHash('sha1').update(`${email.trim().toLowerCase()}:${templateId}`).digest()
  return h.readUInt32BE(0) % n
}

/** Modèle à envoyer : A (celui demandé) ou une de ses variantes actives. */
export async function pickVariant(email: string, templateId: number): Promise<number> {
  const variants = (await loadVariants()).get(templateId)
  if (!variants?.length) return templateId
  const all = [templateId, ...variants]
  return all[bucket(email, templateId, all.length)]
}

/** Pour les essais : vider le cache. */
export function resetVariantCache() {
  cache = null
}
