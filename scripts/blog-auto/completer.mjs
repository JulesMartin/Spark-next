// Anciens articles en ligne sans FAQ ni sources (écrits avant le 07/12) : on AJOUTE une FAQ tirée des vraies recherches
// et une section « Sources », sans toucher au reste du texte (même adresse, même titre). Décision de Jules du 12/12.
//   node scripts/blog-auto/completer.mjs --dry [slug]   écrit la proposition dans ~/.spark-blog/completer-<slug>.md, ne modifie rien
//   node scripts/blog-auto/completer.mjs [slug]         complète l'article (un seul par appel ; sans slug : le plus ancien à compléter)
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { HOME, allPosts, ask, log, mutate, parisDay, readJson, transcript, youtubeMeta } from './lib.mjs'
import { check, tells, unsourced, withSources } from './checks.mjs'
import { research, suggestions } from './write.mjs'
import { describe, realQueries, words } from './mots-cles.mjs'

const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties) })
const ENTRIES = obj({
  keyword: { type: 'string', description: 'la recherche principale visée par cet article, 2 à 5 mots' },
  entries: { type: 'array', items: obj({ question: { type: 'string' }, answer: { type: 'string', description: '2 à 4 phrases, markdown simple, liens [texte](url) vers les pages de la recherche' } }) },
})
const REVIEW = obj({ unsupported: { type: 'array', items: { type: 'string' }, description: 'phrases des réponses dont le fait (chiffre, prix, date, fonction d\'un outil, expérience de Jules) n\'est ni dans l\'article, ni dans la vidéo, ni dans la recherche' } })

const FAQ_HEAD = /^##\s+(Questions fréquentes|FAQ)\b.*$/im
const linked = (b = '') => /\]\(https?:\/\/(?!jules-api\.com)/.test(b)
// À compléter : en ligne, et sans FAQ ou sans aucune source liée.
const todo = (p) => p.live && (!FAQ_HEAD.test(p.body ?? '') || !linked(p.body))
const faqOf = (b) => { const m = b.match(FAQ_HEAD); if (!m) return ''; const rest = b.slice(m.index + m[0].length); const n = rest.search(/^##\s/m); return n < 0 ? rest : rest.slice(0, n) }

function insert(body, md) {
  const head = body.match(FAQ_HEAD)
  if (head) { // FAQ déjà là : les nouvelles questions s'ajoutent à la fin de la section
    const start = head.index + head[0].length
    const next = body.slice(start).search(/^##\s/m)
    const at = next < 0 ? body.length : start + next
    return `${body.slice(0, at).trimEnd()}\n\n${md}\n\n${body.slice(at).trimStart()}`.trim()
  }
  // Avant la dernière section seulement si c'est une courte conclusion (moins de 120 mots) ; sinon tout à la fin.
  const last = [...body.matchAll(/^##\s/gm)].pop()
  const at = last && body.slice(last.index).split(/\s+/).length < 120 ? last.index : body.length
  return `${body.slice(0, at).trimEnd()}\n\n## Questions fréquentes\n\n${md}\n\n${body.slice(at).trimStart()}`.trim()
}

export async function complete(slug, { dry = false } = {}) {
  const posts = await allPosts()
  const post = slug ? posts.find((p) => p.slug === slug) : posts.filter(todo).sort((a, b) => (a.publishedAt < b.publishedAt ? -1 : 1))[0]
  if (!post) return log('Compléter : aucun article à compléter')
  if (!todo(post)) return log(`Compléter : /blog/${post.slug} a déjà une FAQ et des sources`)
  const had = (faqOf(post.body ?? '').match(/^###\s/gm) ?? []).length
  log(`Compléter : /blog/${post.slug}`)
  const inv = readJson('inventory.json', {})
  const texts = []
  for (const k of post.sources) { const s = inv[k] ?? (k.startsWith('yt:') ? { key: k, id: k.slice(3) } : null); if (s) try { texts.push(await transcript(s)) } catch {} }
  const spoken = texts.join('\n\n').slice(0, 30_000)
  const yt = post.sources.find((k) => k.startsWith('yt:'))
  const meta = yt ? await youtubeMeta(yt.slice(3)).catch(() => null) : null
  const seeds = [...new Set([post.title.split(/[:,!?]/)[0].trim(), ...(post.tags ?? []).map((t) => t.replace(/-/g, ' '))])].slice(0, 5)
  const facts = await research({ subject: post.title, question: post.title, seeds }, `${post.body}\n\n${spoken}`)
  const real = realQueries({ about: [post.title, ...seeds], limit: 30 })
  const hints = await suggestions(seeds)
  const ctx = `ARTICLE EN LIGNE « ${post.title} »\n${post.body}\n\nTEXTE DE LA VIDÉO (parole de Jules)\n${spoken || '(indisponible)'}\n\nRECHERCHE VÉRIFIÉE (${parisDay(Date.now())})\n${JSON.stringify(facts.facts, null, 1)}\n\nRECHERCHES RÉELLES\n${real.map((x) => `- ${x.q}${describe(x) ? ` (${describe(x)})` : ''}`).join('\n') || '(aucune)'}\n\nSUGGESTIONS GOOGLE FRANCE\n${hints.join('\n')}`
  const out = await ask({
    schema: ENTRIES, model: 'sonnet', step: 'faq', timeout: 600_000,
    system: `Tu ajoutes une FAQ à un article du blog de Jules Martin déjà en ligne. Tu ne réécris rien d'autre.
${had ? "L'article a déjà une FAQ de " + had + ' questions : ajoute-en ' + Math.max(2, 6 - had) + ' à ' + Math.max(3, 8 - had) + ' autres, jamais une déjà posée.' : '5 à 7 questions.'} Ce sont de vraies recherches Google (RECHERCHES RÉELLES d'abord, puis SUGGESTIONS), en gardant leurs mots, que l'article ne traite pas encore de front et qui amènent un lecteur en plus (prix, limites, comparaison, compatibilité, erreur fréquente).
Réponse : elle commence par la réponse (« Oui, … », « Non, … », un chiffre), puis 1 à 3 phrases utiles. Tutoiement, première personne de Jules, phrases simples comme on parle.
Tout fait vient de l'article, de la vidéo ou de la recherche ; un chiffre, prix ou fait tiré de la recherche porte dans la même phrase un lien vers sa page, avec un texte qui nomme la source. Si tu ne peux pas répondre sûrement, ne pose pas la question.
Interdit : tiret long, « Ce n'est pas X, c'est Y », question rhétorique, formule creuse, gras en étiquette.`,
    prompt: ctx,
  })
  let md = out.entries.map((e) => `### ${e.question.replace(/^#+\s*/, '').trim()}\n\n${e.answer.trim()}`).join('\n\n')
  const sources = facts.facts.map((f) => f.url)
  const c = await check({ ...post, seoTitle: post.seoTitle ?? post.title, keyword: out.keyword, body: md }, { posts: [], sources })
  md = tells(c.body).body
  const verdict = await ask({ schema: REVIEW, model: 'sonnet', step: 'relecture', system: 'Tu es relecteur. Compare chaque affirmation des réponses ajoutées à l\'article, à la vidéo et à la recherche fournis. Un conseil ou une déduction logique ne compte pas.', prompt: `${ctx}\n\nFAQ AJOUTÉE\n${md}` })
  const issues = [...verdict.unsupported.map((x) => `sans source : ${x}`), ...unsourced(md, `${post.body} ${spoken}`).map((x) => `chiffre sans lien : ${x}`), ...tells(md).list]
  const asked = out.entries.map((e) => new Set(words(e.question)))
  const matched = asked.filter((h) => [...real.map((x) => x.q), ...hints].some((q) => { const w = words(q); return w.length > 1 && w.filter((y) => h.has(y)).length / w.length >= 0.75 })).length
  const body = withSources(insert(post.body, md), { facts: facts.facts, video: meta && { id: meta.id, title: meta.title.replace(/\s*[-–|:]?\s*RDV sur.*$/i, '').trim() || post.title }, day: parisDay(Date.now()) })
  log(`  FAQ : ${out.entries.length} questions, ${matched} tirée(s) de vraies recherches · ${issues.length} problème(s)`)
  if (dry) {
    const f = join(HOME, `completer-${post.slug}.md`)
    writeFileSync(f, `# ${post.title}\n\nhttps://jules-api.com/blog/${post.slug}\n\nProblèmes : ${issues.join(' | ') || 'aucun'}\n\n---\n\n${body}\n`)
    return log(`  essai : ${f}`)
  }
  if (issues.length) return log(`  refusé, article inchangé : ${issues.join(' | ').slice(0, 300)}`)
  await mutate([{ patch: { id: post._id, set: { body } } }])
  log(`  complété : /blog/${post.slug}`)
}

if (process.argv[1]?.endsWith('completer.mjs')) {
  const slug = process.argv.slice(2).find((a) => !a.startsWith('--'))
  await complete(slug, { dry: process.argv.includes('--dry') })
}
