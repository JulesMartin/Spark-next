import { allPosts, ask, log, readJson, saveJson, transcript } from './lib.mjs'
import { collect } from './collect.mjs'
import { describe, realQueries } from './mots-cles.mjs'

const SYSTEM = `Tu es rédacteur en chef du blog de Jules Martin (vidéos sur Claude, les agents IA et l'automatisation, pour indépendants, créateurs et TPE français).
Tu décides quels articles écrire à partir de ses vidéos. Le blog doit gagner en réputation auprès de Google : un article n'existe que s'il apprend quelque chose qu'un lecteur ne trouve pas déjà dans un autre article du blog.

Règles :
- Une vidéo longue (plus de 150 s) avec une vraie démonstration ou une interview = un article à elle seule. Les shorts qui en sont des extraits ou traitent le même sujet lui sont rattachés.
- Une vidéo courte ne vaut un article que si elle montre un outil, une méthode ou une réponse précise que quelqu'un cherche sur Google, et qui se complète avec la documentation officielle de l'outil. Sinon elle est rattachée à une autre, ou écartée.
- Le même contenu publié sur YouTube et sur Instagram = les deux clés dans le même article. Plusieurs vidéos sur le même outil ou la même question = un seul article.
- Si le sujet est déjà traité par un article existant ou déjà prévu, écarte la vidéo avec la raison « déjà couvert » (ou rattache-la à l'article prévu). Deux articles ne doivent jamais viser la même recherche Google.
- Écarte : blagues et memes, publicités et partenariats rémunérés, listes d'attente et annonces des produits de Jules, offres expirées, rumeurs et fuites périmées, conseils qui contournent les conditions d'un service, vidéos sans contenu réel.
- N'invente rien : le sujet et l'angle viennent des textes fournis.
- « question » et « seeds » : si une des RECHERCHES RÉELLES fournies correspond au sujet de la vidéo, prends-la telle quelle (de préférence celle qui a le plus de demande et qu'aucun article ne vise). Ne déforme jamais un sujet pour coller à une recherche.
Chaque clé de vidéo fournie doit apparaître exactement une fois, dans un article ou dans « skip ».`

const SCHEMA = {
  type: 'object',
  properties: {
    articles: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          sources: { type: 'array', items: { type: 'string' }, description: 'clés des vidéos, la principale en premier' },
          subject: { type: 'string' },
          angle: { type: 'string', description: 'ce que cet article apporte de précis, en une phrase' },
          question: { type: 'string', description: 'la recherche Google visée' },
          seeds: { type: 'array', items: { type: 'string' }, description: '3 à 5 amorces de recherche courtes, en français' },
          value: { type: 'integer', description: '1 à 5 : utilité pour un lecteur' },
        },
        required: ['sources', 'subject', 'angle', 'question', 'seeds', 'value'],
      },
    },
    attach: {
      type: 'array',
      description: 'vidéos à rattacher à un article déjà prévu',
      items: { type: 'object', properties: { key: { type: 'string' }, to: { type: 'string', description: 'id de l\'article prévu' } }, required: ['key', 'to'] },
    },
    skip: { type: 'array', items: { type: 'object', properties: { key: { type: 'string' }, reason: { type: 'string' } }, required: ['key', 'reason'] } },
  },
  required: ['articles', 'attach', 'skip'],
}

// plan.json : { articles: [{ id, sources, …, state: 'todo'|'done'|'rejected' }], skip: { clé: raison } }
export async function plan(inv) {
  const p = readJson('plan.json', { articles: [], skip: {} })
  const posts = await allPosts()
  const known = new Set([...posts.flatMap((x) => x.sources), ...p.articles.flatMap((a) => a.sources), ...Object.keys(p.skip)])
  const fresh = Object.values(inv).filter((s) => s.words >= 25 && !s.twin && !known.has(s.key))
  if (!fresh.length) return p

  const items = []
  for (const s of fresh) items.push(`### ${s.key} (${s.short ? 'court' : `long, ${s.duration ?? '?'} s`}) « ${s.title} »\n${(await transcript(s)).slice(0, s.short ? 1800 : 4500)}`)
  const todo = p.articles.filter((a) => a.state === 'todo')
  const out = await ask({
    system: SYSTEM, schema: SCHEMA,
    prompt: `ARTICLES DÉJÀ EN LIGNE OU PROGRAMMÉS\n${posts.map((x) => `- ${x.title} (${x.slug}) : ${x.excerpt ?? ''}`).join('\n')}

ARTICLES DÉJÀ PRÉVUS\n${todo.map((a) => `- [${a.id}] ${a.subject} : ${a.question}`).join('\n') || '(aucun)'}

RECHERCHES RÉELLES (Search Console, suggestions Google et YouTube, Bing ; aucun article ne les vise encore)
${realQueries({ uncovered: true, limit: 120 }).map((x) => `- ${x.q}${describe(x) ? ` (${describe(x)})` : ''}`).join('\n') || '(réserve vide)'}

VIDÉOS À CLASSER\n${items.join('\n\n')}`,
  })

  // Après le premier inventaire, une vidéo longue qui arrive est une nouveauté : elle passe en tête de file.
  const first = !p.articles.length
  const valid = new Set(fresh.map((s) => s.key))
  for (const a of out.articles) {
    const sources = a.sources.filter((k) => valid.delete(k))
    if (!sources.length) continue
    if (a.value < 3) { for (const k of sources) p.skip[k] = 'utilité trop faible'; continue }
    p.articles.push({ ...a, sources, id: sources[0], state: 'todo', added: Date.now(), urgent: !first && sources.some((k) => !inv[k].short) })
  }
  for (const { key, to } of out.attach) {
    const a = todo.find((x) => x.id === to)
    if (a && valid.delete(key)) a.sources.push(key)
  }
  for (const { key, reason } of out.skip) if (valid.delete(key)) p.skip[key] = reason
  saveJson('plan.json', p)
  log(`Plan : ${fresh.length} vidéos classées, ${p.articles.filter((a) => a.state === 'todo').length} articles à écrire`)
  return p
}

if (process.argv[1]?.endsWith('plan.mjs')) await plan(await collect())
