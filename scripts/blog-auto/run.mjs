// Passage quotidien (launchd) : repère les nouvelles vidéos et écrit 1 article en brouillon ; s'arrête si 5 brouillons attendent.
// BLOG_PUBLICATION=auto : programme à 17 h au lieu de laisser en brouillon, avec 14 articles d'avance au plus.
// node scripts/blog-auto/run.mjs            passage normal
// node scripts/blog-auto/run.mjs --max 6    écrit jusqu'à 6 articles
// node scripts/blog-auto/run.mjs --status   état de la file
// node scripts/blog-auto/run.mjs --dry      écrit un article sans rien envoyer à Sanity
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { AUTO, HOME, SITE, allPosts, env, log, readJson, saveJson } from './lib.mjs'
import { collect } from './collect.mjs'
import { plan } from './plan.mjs'
import { queue, write } from './write.mjs'
import { fromData } from './donnees.mjs'
import { reinforce } from './renforcer.mjs'

const BUFFER = 14
const MAX_DRAFTS = 5
const drafts = async () => (await allPosts()).filter((p) => p.status === 'draft').length
const arg = (n) => process.argv.includes(`--${n}`)
const max = Number(process.argv[process.argv.indexOf('--max') + 1]) || 1

async function status() {
  const p = readJson('plan.json', { articles: [], skip: {} })
  for (const x of await queue()) console.log(x.publishedAt.slice(0, 10), x.slug)
  console.log(`À écrire : ${p.articles.filter((a) => a.state === 'todo').length} · écartées : ${Object.keys(p.skip).length} · refusés : ${p.articles.filter((a) => a.state === 'rejected').length}`)
}

// IndexNow : prévient Bing (et les moteurs qui s'en servent, dont ChatGPT) dès qu'un article est sorti. Google lit le sitemap.
const INDEXNOW = 'c1f0b7d25e9a4d3f8a6b2e47d90c5b13'
async function indexNow() {
  const sent = new Set(readJson('indexnow.json', []))
  const urls = (await allPosts()).filter((p) => p.live && !sent.has(p.slug))
  if (!urls.length) return
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ host: 'jules-api.com', key: INDEXNOW, urlList: urls.map((p) => `${SITE}/blog/${p.slug}`) }),
  })
  log(`IndexNow : ${r.status}, ${urls.length} adresse(s)`)
  if (r.ok) saveJson('indexnow.json', [...sent, ...urls.map((p) => p.slug)])
}

async function alertOwner(subject, text) {
  const last = readJson('alert.json', { at: 0 })
  if (Date.now() - last.at < 3 * 86_400_000 || !env.RESEND_API_KEY) return
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.RESEND_FROM_EMAIL, to: env.CONTACT_EMAIL, subject, text }),
  })
  if (r.ok) saveJson('alert.json', { at: Date.now() })
}

async function rescue(inv, p) {
  p.rescued ??= {}
  const post = (await allPosts()).find((x) => x.status === 'draft' && /CONTRÔLES NON PASSÉS/.test(x.quality ?? '') && !p.rescued[x._id] && x.sources?.length)
  if (!post) return
  p.rescued[post._id] = new Date().toISOString()
  saveJson('plan.json', p)
  const item = p.articles.find((a) => a.slug === post.slug) ?? { subject: post.title, angle: post.excerpt ?? '', question: post.quality?.match(/^Mot-clé : (.+)$/m)?.[1] ?? post.title, seeds: [], sources: post.sources }
  const r = await write({ ...item, seeds: item.seeds?.length ? item.seeds : [item.question] }, inv, { existing: post })
  if (r.ok && p.articles.includes(item)) Object.assign(item, { state: 'done', at: Date.now() })
  saveJson('plan.json', p)
}

async function main() {
  const lock = join(HOME, 'lock')
  if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs < 3 * 3_600_000) {
    try { process.kill(Number(readFileSync(lock, 'utf8')), 0); return log('Déjà en cours.') } catch {}
  }
  writeFileSync(lock, String(process.pid))
  const errors = []
  try {
    const waiting = AUTO || arg('dry') ? 0 : await drafts()
    if (waiting >= MAX_DRAFTS) return log(`${waiting} brouillons attendent une relecture : rien à écrire.`)
    const p0 = readJson('plan.json', { articles: [], skip: {} })
    const hasYT = (a) => a.sources.some((k) => k.startsWith('yt:'))
    const inv = await collect({ ytLeft: p0.articles.filter((a) => a.state === 'todo' && hasYT(a)).length })
    const p = await plan(inv).catch((e) => (errors.push(`plan : ${e.message}`), readJson('plan.json', { articles: [], skip: {} })))
    // Recherches réelles demandées et sans article → articles tirés des vidéos qui y répondent (une fois par jour).
    // Une limite de Claude ici ne bloque pas l'article du jour : on passe.
    await fromData(inv, p, { dry: arg('dry') }).catch((e) => errors.push(`recherches : ${e.message}`))
    // Articles presque en 1re page : réponse ajoutée à la FAQ (BLOG_RENFORCER=oui, sinon rien).
    if (!arg('dry')) await reinforce(inv, p).catch((e) => errors.push(`renforcement : ${e.message}`))
    const todo = p.articles.filter((a) => a.state === 'todo')
    // Les nouveautés d'abord ; puis, en alternance, un article tiré des recherches et un article tiré des vidéos ;
    // puis les vidéos longues, puis les sujets les plus utiles.
    const long = (a) => a.sources.some((k) => inv[k] && !inv[k].short)
    const last = p.articles.filter((a) => a.state === 'done').sort((a, b) => (b.at ?? 0) - (a.at ?? 0))[0]
    const turn = (a) => (a.from === 'data') === (last?.from !== 'data')
    // YouTube d'abord : un article tiré seulement d'Instagram passe quand il n'y en a plus (décision de Jules, 12/12).
    todo.sort((a, b) => !!b.urgent - !!a.urgent || hasYT(b) - hasYT(a) || turn(b) - turn(a) || long(b) - long(a) || b.value - a.value || b.added - a.added)

    // Rattrapage : un brouillon refusé par l'ancienne relecture est corrigé (pas réécrit) et programmé s'il passe. Deux par passage.
    if (AUTO && !arg('dry')) for (let k = 0; k < 2; k++) await rescue(inv, p).catch((e) => { errors.push(`rattrapage : ${e.message}`); if (e.limit) throw e })

    let n = 0
    for (const item of todo) {
      if (n >= max) break
      if (!arg('dry') && (AUTO ? (await queue()).length >= BUFFER && !item.urgent : (await drafts()) >= MAX_DRAFTS)) break
      n++
      try {
        const r = await write(item, inv, { urgent: item.urgent, dry: arg('dry') })
        if (arg('dry')) { saveJson('dry.json', r); log('Essai à blanc :', join(HOME, 'dry.json')); break }
        Object.assign(item, { state: r.ok ? 'done' : 'rejected', reason: r.reason, slug: r.slug, at: Date.now() })
        if (!r.ok) log('  refusé :', String(r.reason).slice(0, 300))
      } catch (e) {
        // Limite de l'abonnement : l'article n'y est pour rien, on reprend au prochain passage.
        if (e.limit || arg('dry')) { errors.push(e.message); log('  arrêt :', e.message.slice(0, 300)); break }
        item.fails = (item.fails ?? 0) + 1
        if (item.fails >= 3) Object.assign(item, { state: 'rejected', reason: e.message })
        errors.push(`${item.subject} : ${e.message}`)
        log('  échec :', e.message.slice(0, 300))
      }
      saveJson('plan.json', p)
    }
    if (arg('dry')) return
    await indexNow().catch((e) => log('IndexNow :', e.message))
    const left = (await queue()).length
    log(AUTO ? `File : ${left} article(s) programmé(s).` : `${await drafts()} brouillon(s) à relire.`)
    if (AUTO && errors.length && left <= 3) await alertOwner('Blog : la file de publication se vide', `Il reste ${left} article(s) programmé(s) et la production échoue.\n\n${errors.join('\n')}\n\nJournal : ${join(HOME, 'run.log')}`)
  } finally { rmSync(lock, { force: true }) }
}

if (arg('status')) await status()
else await main()
