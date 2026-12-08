// Articles lancés par les données (Search Console, Bing, suggestions) : une recherche réelle, demandée, qu'aucun article ne vise,
// devient un article si une vidéo de Jules y répond vraiment. Sinon elle part dans le compte rendu du lundi comme idée de vidéo.
// Appelé par run.mjs une fois par jour, après plan() : run.mjs garde le verrou et reste le seul à écrire plan.json.
//   node scripts/blog-auto/donnees.mjs --dry   montre les recherches retenues et les vidéos trouvées, sans appeler Claude ni rien écrire
import { allPosts, ask, log, parisDay, readJson, saveJson, transcript } from './lib.mjs'
import { coveredBy, describe, norm, score, words } from './mots-cles.mjs'

const DAY = 86_400_000
const PER_DAY = 2 // articles lancés par jour au plus (1 article sort par jour : plus serait du quota Claude gâché)
const PENDING_MAX = 3 // pas de nouveau tant que 3 attendent déjà
const CANDIDATES = 6 // recherches montrées à Claude
const RETRY = 30 * DAY // une recherche sans vidéo est retentée après 30 jours (nouvelles vidéos entre-temps)

// Les sous-titres automatiques écrivent souvent « Cloud » pour Claude.
const ALIASES = { cloud: 'claude', clode: 'claude', cloudcode: 'claude' }
const SKIP_OK = /couvert|rattach|même sujet|doublon|déjà/i // une vidéo écartée parce que déjà traitée peut servir un autre angle

// Une recherche vaut un article si la demande est mesurée : Google (hors pages du blog), Bing, ou Google + YouTube à la fois.
function wanted(q, o) {
  if (o.covered || o.gsc?.page?.startsWith('/blog/')) return false // un article y apparaît déjà : c'est un renforcement (renforcer.mjs)
  const w = words(q)
  if (w.length < 2 || (w.length < 3 && !o.gsc)) return false // « claude code » seul : trop large pour un article
  return !!(o.gsc || o.bing?.vol || o.bing?.impr || (o.src?.includes('google') && o.src?.includes('youtube') && (o.hits ?? 0) >= 2))
}

async function videoIndex(inv, p) {
  const out = []
  for (const s of Object.values(inv)) {
    if (!(s.words >= 25) || s.twin || (p.skip[s.key] && !SKIP_OK.test(p.skip[s.key]))) continue
    let text = ''
    try { text = await transcript(s) } catch { continue }
    const all = words(`${s.title} ${text}`).map((w) => ALIASES[w] ?? w)
    const count = new Map()
    for (const w of all) count.set(w, (count.get(w) ?? 0) + 1)
    out.push({ s, text, count, title: new Set(words(s.title).map((w) => ALIASES[w] ?? w)) })
  }
  return out
}

function matches(q, videos) {
  const qw = [...new Set(words(q))]
  const need = Math.max(2, Math.ceil(qw.length * 0.75))
  return videos
    .map((v) => {
      const hit = qw.filter((w) => v.count.has(w))
      return { v, hit, n: hit.length + qw.filter((w) => v.title.has(w)).length * 0.5 + hit.reduce((x, w) => x + Math.log2(1 + v.count.get(w)), 0) / 10 }
    })
    .filter((m) => m.hit.length >= need)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
}

// Le passage du texte où les mots de la recherche apparaissent (le plus rare d'abord).
function excerpt(v, q) {
  const rare = words(q).filter((w) => v.count.has(w)).sort((a, b) => v.count.get(a) - v.count.get(b))[0]
  const flat = norm(v.text)
  const at = Math.max(0, flat.indexOf(rare ?? '') - 600)
  return flat.slice(at, at + 1600)
}

const SYSTEM = `Tu es rédacteur en chef du blog de Jules Martin (vidéos sur Claude, les agents IA et l'automatisation, pour indépendants, créateurs et TPE français).
On te donne des recherches réelles (mesurées par Search Console, Bing ou les suggestions Google et YouTube) qu'aucun article du blog ne vise, et pour chacune les vidéos de Jules qui en parlent peut-être.

Règles :
- Un article n'est proposé que si la parole de Jules dans ces vidéos répond vraiment à la recherche : il montre, explique ou donne son avis sur exactement ça. Un mot en commun ne suffit pas. Le texte de l'article sera écrit à partir de ces vidéos et rien d'autre (plus une vérification des faits sur le web) : sans matière dans les vidéos, pas d'article.
- « query » : la recherche telle qu'elle est fournie, sans la changer. « sources » : les clés des vidéos qui y répondent, la principale en premier, prises seulement dans celles proposées pour cette recherche.
- Aucun doublon : si un article en ligne ou prévu répond déjà à la même intention (même avec d'autres mots), mets la recherche dans « none » avec la raison « déjà couvert par … ».
- Au plus ${PER_DAY} articles, les plus utiles et les plus demandés. Chaque recherche fournie apparaît exactement une fois, dans « articles » ou dans « none ».
- Écarte ce qui mènerait à une publicité, une offre expirée, une rumeur, un conseil contraire aux conditions d'un service.
- N'invente rien : sujet et angle viennent des textes fournis.`

const SCHEMA = {
  type: 'object',
  properties: {
    articles: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          sources: { type: 'array', items: { type: 'string' } },
          subject: { type: 'string' },
          angle: { type: 'string', description: 'ce que cet article apporte de précis à quelqu\'un qui tape cette recherche, en une phrase' },
          seeds: { type: 'array', items: { type: 'string' }, description: '3 à 5 amorces de recherche courtes, en français' },
          value: { type: 'integer', description: '1 à 5 : utilité pour quelqu\'un qui tape cette recherche' },
        },
        required: ['query', 'sources', 'subject', 'angle', 'seeds', 'value'],
      },
    },
    none: { type: 'array', items: { type: 'object', properties: { query: { type: 'string' }, reason: { type: 'string' } }, required: ['query', 'reason'] } },
  },
  required: ['articles', 'none'],
}

// p : plan.json déjà chargé par run.mjs (modifié et enregistré ici).
export async function fromData(inv, p, { dry = false } = {}) {
  p.data ??= {}
  p.data.no ??= {}
  const today = parisDay(Date.now())
  if (!dry && p.data.day === today) return p
  const pending = p.articles.filter((a) => a.from === 'data' && a.state === 'todo').length
  const done = (why) => { log(`Données : ${why}`); if (!dry) { p.data.day = today; saveJson('plan.json', p) } return p }
  if (pending >= PENDING_MAX) return done(`${pending} articles lancés par les recherches attendent déjà`)

  let pool
  try { pool = readJson('mots-cles.json', { q: {} }).q ?? {} } catch { return done('réserve illisible') }
  const posts = await allPosts()
  // Recherches déjà visées par un article prévu (pas encore dans Sanity, donc pas « covered » dans la réserve).
  const planned = p.articles.filter((a) => a.state !== 'rejected').map((a) => ({ title: a.subject, excerpt: `${a.question} ${a.angle}`, tags: a.seeds, q: norm(a.question) }))
  const queries = Object.entries(pool)
    .filter(([q, o]) => wanted(q, o) && !planned.some((a) => a.q === q) && !coveredBy(q, planned))
    .filter(([q]) => !(Date.parse(p.data.no[q]?.at ?? 0) > Date.now() - RETRY))
    .sort((a, b) => score(b[1]) - score(a[1]))
    .slice(0, 15)
  if (!queries.length) return done('aucune recherche demandée sans article')

  const videos = await videoIndex(inv, p)
  const cands = []
  for (const [q, o] of queries) {
    const m = matches(q, videos)
    if (m.length) cands.push({ q, o, m })
    else if (!dry) p.data.no[q] = { at: today, why: 'aucune vidéo n\'en parle' }
    if (cands.length >= CANDIDATES) break
  }
  if (dry) {
    for (const c of cands) log(`  « ${c.q} » (${describe(c.o)}) : ${c.m.map((x) => `${x.v.s.key} « ${x.v.s.title.slice(0, 60)} »`).join(' | ')}`)
    log(`Données (essai) : ${queries.length} recherches retenues, ${cands.length} avec une vidéo possible`)
    return p
  }
  if (!cands.length) return done(`${queries.length} recherches demandées, aucune vidéo n'en parle (idées de vidéo dans le compte rendu)`)

  const out = await ask({
    system: SYSTEM, schema: SCHEMA, model: 'sonnet', timeout: 600_000,
    prompt: `ARTICLES DÉJÀ EN LIGNE OU PROGRAMMÉS\n${posts.map((x) => `- ${x.title} (${x.slug})`).join('\n')}

ARTICLES DÉJÀ PRÉVUS\n${p.articles.filter((a) => a.state === 'todo').map((a) => `- ${a.subject} : ${a.question}`).join('\n') || '(aucun)'}

RECHERCHES ET VIDÉOS POSSIBLES
${cands.map((c) => `## « ${c.q} » (${describe(c.o)})\n${c.m.map((x) => `### ${x.v.s.key} (${x.v.s.short ? 'court' : 'long'}) « ${x.v.s.title} »\n${excerpt(x.v, c.q)}`).join('\n\n')}`).join('\n\n')}`,
  })

  const byQ = new Map(cands.map((c) => [c.q, c]))
  let added = 0
  for (const a of out.articles.sort((x, y) => y.value - x.value)) {
    const c = byQ.get(norm(a.query))
    if (!c) continue
    byQ.delete(c.q)
    const ok = new Set(c.m.map((x) => x.v.s.key))
    const sources = a.sources.filter((k) => ok.has(k))
    if (!sources.length || a.value < 3 || added >= PER_DAY) { p.data.no[c.q] = { at: today, why: a.value < 3 ? 'utilité trop faible' : 'pas de vidéo retenue' }; continue }
    p.articles.push({ sources, subject: a.subject, angle: a.angle, question: c.q, seeds: a.seeds, value: a.value,
      id: `q:${c.q.replace(/\s+/g, '-').slice(0, 60)}`, state: 'todo', added: Date.now(), from: 'data', demand: describe(c.o) })
    added++
    log(`  lancé par la recherche « ${c.q} » : ${a.subject} [${sources.join(' ')}]`)
  }
  for (const { query, reason } of out.none) { const c = byQ.get(norm(query)); if (c) { p.data.no[c.q] = { at: today, why: reason }; byQ.delete(c.q) } }
  for (const q of byQ.keys()) p.data.no[q] = { at: today, why: 'non classée' }
  return done(`${cands.length} recherches examinées, ${added} article(s) lancé(s)`)
}

if (process.argv[1]?.endsWith('donnees.mjs')) {
  // Inventaire déjà collecté par run.mjs : pas de nouvel appel à YouTube ici.
  await fromData(readJson('inventory.json', {}), readJson('plan.json', { articles: [], skip: {} }), { dry: process.argv.includes('--dry') })
}
