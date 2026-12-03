import { createHash } from 'node:crypto'

// A/B test des mails de séquence (03/12, demande de Jules ; piloté depuis le board, page Emailing).
// Une variante B d'un modèle Brevo est un autre modèle ACTIF dont le nom contient « [AB:<id du modèle A>] ».
// Le board crée la variante (inactive), Jules l'écrit, puis le board l'active pour lancer le test et la désactive à la fin.
// Chaque abonné tombe toujours sur la même variante (hachage de son e-mail et du modèle ; pour la séquence de bienvenue, du premier mail).
// Séquence de bienvenue (03/12) : seules les variantes datées comptent ; le board les date et les active toutes les cinq ensemble.
// En cas de doute (Brevo injoignable, rien de trouvé) : la variante A, c'est-à-dire le modèle d'aujourd'hui. Jamais rien, jamais deux.

const BREVO_API = 'https://api.brevo.com/v3'
// « [AB:<A>] » ou « [AB:<A>@<AAAA-MM-JJ>] » : avec un jour, la variante ne part qu'aux personnes entrées dans la séquence ce jour-là ou après.
const MARK = /\[AB:(\d+)(?:@(\d{4}-\d{2}-\d{2}))?\]/
const TTL_MS = 10 * 60_000

type Variant = { id: number; since: string | null }

let cache: { at: number; map: Map<number, Variant[]> } | null = null

async function loadVariants(): Promise<Map<number, Variant[]>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.map
  const map = new Map<number, Variant[]>()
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
      map.set(a, [...(map.get(a) ?? []), { id: t.id, since: m[2] ?? null }].sort((x, y) => x.id - y.id))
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

/**
 * Modèle à envoyer : A (celui demandé) ou une de ses variantes actives.
 * Séquence (`group`) : le tirage se fait sur le premier mail de la séquence, donc une personne reçoit toujours la même version
 * de tous les mails ; une variante datée ne part qu'aux personnes entrées dans la séquence ce jour-là ou après
 * (`startedAt`), pour que personne ne change de version en cours de route.
 */
export async function pickVariant(email: string, templateId: number, group?: { firstTemplateId: number; startedAt: string | null }): Promise<number> {
  let variants = (await loadVariants()).get(templateId) ?? []
  if (group) {
    const day = group.startedAt?.slice(0, 10) ?? null
    variants = variants.filter((v) => v.since && day && day >= v.since)
  }
  if (!variants.length) return templateId
  const all = [templateId, ...variants.map((v) => v.id)]
  return all[bucket(email, group?.firstTemplateId ?? templateId, all.length)]
}

/** Pour les essais : vider le cache. */
export function resetVariantCache() {
  cache = null
}
