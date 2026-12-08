// Renforcement : un article déjà affiché par Google en position 4 à 30 sur une recherche qu'il ne traite pas de front
// reçoit, dans sa FAQ, une réponse à cette recherche (tirée de la vidéo et de l'article, rien d'inventé). Même adresse, même article.
// Modifie un article EN LIGNE : coupé par défaut, BLOG_RENFORCER=oui pour l'activer. Un article au plus par jour, pas deux fois en 30 jours.
//   node scripts/blog-auto/renforcer.mjs --dry   montre l'article choisi et les réponses écrites, sans rien modifier
import { allPosts, ask, env, log, mutate, parisDay, readJson, saveJson, transcript } from './lib.mjs'
import { norm, words } from './mots-cles.mjs'

const DAY = 86_400_000
const MIN_IMPR = 2 // le site est jeune : peu d'impressions par recherche (relever quand les données grossissent)
const AGAIN = 30 * DAY
const ON = env.BLOG_RENFORCER === 'oui'

// La recherche est-elle déjà traitée par un titre de l'article ?
function answered(q, body) {
  const w = words(q)
  return [...body.matchAll(/^#{2,3}\s+(.+)$/gm)].some(([, h]) => { const hw = new Set(words(h)); return w.filter((x) => hw.has(x)).length / w.length >= 0.75 })
}

function candidates(pool, posts, p) {
  const bySlug = new Map()
  for (const [q, o] of Object.entries(pool)) {
    const slug = o.gsc?.page?.match(/^\/blog\/([^/?#]+)/)?.[1]
    if (!slug || o.gsc.pos < 4 || o.gsc.pos > 30 || o.gsc.impr < MIN_IMPR || words(q).length < 2) continue
    ;(bySlug.get(slug) ?? bySlug.set(slug, []).get(slug)).push({ q, ...o.gsc })
  }
  return [...bySlug.entries()]
    .map(([slug, qs]) => ({ post: posts.find((x) => x.slug === slug && x.live), qs }))
    .filter(({ post }) => post && !(Date.parse(p.refresh?.[post.slug]?.at ?? 0) > Date.now() - AGAIN))
    .map(({ post, qs }) => ({ post, qs: qs.filter((x) => !answered(x.q, post.body ?? '')).sort((a, b) => b.impr - a.impr).slice(0, 3) }))
    .filter(({ qs }) => qs.length)
    .sort((a, b) => b.qs.reduce((n, x) => n + x.impr, 0) - a.qs.reduce((n, x) => n + x.impr, 0))
}

const ENTRIES = {
  type: 'object',
  properties: {
    entries: { type: 'array', items: { type: 'object', properties: {
      query: { type: 'string' },
      heading: { type: 'string', description: 'la recherche posée comme une vraie question, en français naturel' },
      answer: { type: 'string', description: '2 à 4 phrases, en markdown simple (gras, `code`), sans lien ni titre' },
    }, required: ['query', 'heading', 'answer'] } },
    skipped: { type: 'array', items: { type: 'object', properties: { query: { type: 'string' }, reason: { type: 'string' } }, required: ['query', 'reason'] } },
  },
  required: ['entries', 'skipped'],
}
const CHECK = {
  type: 'object',
  properties: { unsupported: { type: 'array', items: { type: 'string' }, description: 'phrases des réponses dont l\'affirmation n\'est ni dans l\'article ni dans la vidéo, citées telles quelles' } },
  required: ['unsupported'],
}

// Ajoute les questions à la fin de « ## Questions fréquentes » (ou crée la section avant le dernier ##).
function insert(body, md) {
  const faq = body.match(/^##\s+Questions fréquentes.*$/im)
  if (faq) {
    const start = faq.index + faq[0].length
    const next = body.slice(start).search(/^##\s/m)
    const at = next < 0 ? body.length : start + next
    return `${body.slice(0, at).trimEnd()}\n\n${md}\n\n${body.slice(at).trimStart()}`.trim()
  }
  const last = [...body.matchAll(/^##\s/gm)].pop()
  const at = last ? last.index : body.length
  return `${body.slice(0, at).trimEnd()}\n\n## Questions fréquentes\n\n${md}\n\n${body.slice(at).trimStart()}`.trim()
}

// p : plan.json chargé par run.mjs.
export async function reinforce(inv, p, { dry = false } = {}) {
  if (!ON && !dry) return p
  const today = parisDay(Date.now())
  p.refresh ??= {}
  if (!dry && p.refreshDay === today) return p
  let pool
  try { pool = readJson('mots-cles.json', { q: {} }).q ?? {} } catch { return p }
  const posts = await allPosts()
  const list = candidates(pool, posts, p)
  if (!list.length) { log('Renforcement : aucun article presque en 1re page sur une recherche qu\'il ne traite pas'); if (!dry) { p.refreshDay = today; saveJson('plan.json', p) } return p }

  const { post, qs } = list[0]
  const texts = []
  for (const k of post.sources ?? []) if (inv[k]) try { texts.push(`[${k}] « ${inv[k].title} »\n${await transcript(inv[k])}`) } catch {}
  const ctx = `ARTICLE « ${post.title} » (/blog/${post.slug})\n${post.body}\n\nTEXTE DES VIDÉOS (parole de Jules)\n${texts.join('\n\n').slice(0, 30_000) || '(indisponible)'}`
  const out = await ask({
    schema: ENTRIES, model: 'sonnet', timeout: 600_000,
    system: `Tu ajoutes à la FAQ d'un article du blog de Jules Martin une réponse à des recherches Google réelles sur lesquelles l'article apparaît déjà, sans y répondre de front.
Règles : tutoiement, première personne de Jules. La réponse commence par la réponse elle-même (« Oui, … », « Non, … », un chiffre, une commande), puis 1 à 3 phrases utiles. Tout vient de l'article ou de la vidéo fournis : aucun chiffre, prix, outil, résultat ou expérience absent de ces textes. Si ces textes ne permettent pas de répondre honnêtement, mets la recherche dans « skipped ». Pas de lien, pas de titre, pas de tiret long, pas de formule creuse.`,
    prompt: `${ctx}\n\nRECHERCHES (impressions et position moyenne sur 28 jours)\n${qs.map((x) => `- ${x.q} (${x.impr} impressions, position ${x.pos})`).join('\n')}`,
  })
  const keep = out.entries.filter((e) => qs.some((x) => x.q === norm(e.query)) && e.answer.trim() && !/\]\(|^#|—/m.test(e.answer))
  if (!keep.length) { log(`Renforcement : rien d'écrit pour /blog/${post.slug} (${out.skipped.map((s) => `${s.query} : ${s.reason}`).join(' · ')})`); if (!dry) { p.refresh[post.slug] = { at: new Date().toISOString(), queries: [], none: true }; p.refreshDay = today; saveJson('plan.json', p) } return p }
  const md = keep.map((e) => `### ${e.heading.replace(/^#+\s*/, '').trim()}\n\n${e.answer.trim()}`).join('\n\n')
  const verdict = await ask({
    schema: CHECK, model: 'sonnet', timeout: 300_000,
    system: 'Tu es relecteur. Tu compares chaque affirmation des réponses ajoutées à l\'article et à la vidéo fournis. Un savoir général banal ne compte pas. Tout chiffre, prix, nom d\'outil, résultat ou expérience sans trace compte.',
    prompt: `${ctx}\n\nRÉPONSES AJOUTÉES\n${md}`,
  })
  if (verdict.unsupported.length) { log(`Renforcement refusé (/blog/${post.slug}) : ${verdict.unsupported.join(' | ').slice(0, 300)}`); if (!dry) { p.refreshDay = today; saveJson('plan.json', p) } return p }
  const body = insert(post.body, md)
  if (dry) { log(`Renforcement (essai) /blog/${post.slug} :\n${md}`); return p }
  await mutate([{ patch: { id: post._id, set: { body } } }])
  p.refresh[post.slug] = { at: new Date().toISOString(), queries: keep.map((e) => norm(e.query)) }
  p.refreshDay = today
  saveJson('plan.json', p)
  log(`Renforcé : /blog/${post.slug} (${keep.map((e) => e.query).join(', ')})`)
  return p
}

if (process.argv[1]?.endsWith('renforcer.mjs')) await reinforce(readJson('inventory.json', {}), readJson('plan.json', { articles: [], skip: {} }), { dry: process.argv.includes('--dry') })
