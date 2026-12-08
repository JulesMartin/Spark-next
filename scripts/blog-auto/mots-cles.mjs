// Veille des mots-clés de la niche, chaque matin (gratuit, sans IA ; compte rendu au board une fois par semaine). Sur le VPS : spark-mots-cles.timer (mon-board, deploy/spark-blog).
// Trois sources, toutes gratuites :
//   1. Google Search Console (API, compte de service en lecture seule) : les vraies recherches où jules-api.com apparaît déjà.
//   2. Suggestions Google France et YouTube : chaque amorce + « a » à « z » et « comment / pourquoi / quel… ».
//   3. Bing Webmaster Tools (API, clé gratuite) : recherches du site sur Bing et volume Bing des meilleures recherches.
// Tout va dans ~/.spark-blog/mots-cles.json (la réserve). plan.mjs et write.mjs y prennent les recherches réelles ;
// le compte rendu part en tâche dans le board une fois par semaine (BOARD_API_TOKEN), une alerte au plus tous les 3 jours si une source casse.
//
//   node scripts/blog-auto/mots-cles.mjs           veille + tâche dans le board
//   node scripts/blog-auto/mots-cles.mjs --dry     veille, compte rendu affiché, pas de tâche (la réserve est quand même mise à jour)
//   node scripts/blog-auto/mots-cles.mjs --rapport le compte rendu part au board même si celui de la semaine est déjà parti
//   node scripts/blog-auto/mots-cles.mjs --rapide  3 amorces seulement (essai)
//
// Réglages (environnement) : GSC_SERVICE_ACCOUNT_B64 (fichier JSON du compte de service, en base64),
// BING_WEBMASTER_API_KEY, BOARD_URL (défaut http://127.0.0.1:3020), BOARD_API_TOKEN.
// Amorces : DEFAULT_SEEDS ci-dessous, remplaçables par ~/.spark-blog/mots-cles-graines.json (tableau de textes).
import { createSign } from 'node:crypto'
import { renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { HOME, SITE, allPosts, env, log, readJson } from './lib.mjs'

const FILE = 'mots-cles.json'
const DAY = 86_400_000
const DEFAULT_SEEDS = [
  'claude code', 'claude ai', 'claude cowork', 'skills claude', 'mcp claude', 'agent ia', 'agent ia entreprise',
  'automatisation ia', 'automatiser avec l\'ia', 'n8n', 'ia pour indépendant', 'ia tpe', 'chatgpt entreprise',
  'prospection ia', 'ia instagram', 'créer une application avec l\'ia', 'vibe coding', 'agent vocal ia',
]
const QUESTION_WORDS = ['comment', 'pourquoi', 'quel', 'quelle', 'combien', 'est-ce que']
// Tous les jours : 2 amorces (14 par semaine, comme avant) et 6 volumes Bing, pour ne pas se faire limiter par Google.
const SEEDS_PER_RUN = 2
const BING_VOLUMES_PER_RUN = 6
const REPORT_EVERY = 6.5 * DAY
const ALERT_EVERY = 3 * DAY
const STOP = new Set('a au aux avec ce ces dans de des du en et est il la le les leur mon ma mes ne ou par pas pour qu que qui sa se ses son sur ta te tes ton un une vs avec sans plus comment pourquoi quel quelle quels quelles combien est-ce faire fait'.split(' '))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10)

export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9+#.]+/g, ' ').trim()
export const words = (s) => norm(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w))

/* ── 1. Google Search Console ─────────────────────────── */
async function googleToken() {
  const sa = JSON.parse(Buffer.from(env.GSC_SERVICE_ACCOUNT_B64, 'base64').toString('utf8'))
  const now = Math.floor(Date.now() / 1000)
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  })}`
  const jwt = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url')}`
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
    signal: AbortSignal.timeout(20_000),
  })
  const d = await r.json()
  if (!r.ok) throw new Error(`connexion Google refusée (${d.error ?? r.status})`)
  return { token: d.access_token, email: sa.client_email }
}

async function searchConsole() {
  const { token, email } = await googleToken()
  const api = (path, body) => fetch(`https://www.googleapis.com/webmasters/v3/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(60_000),
  }).then(async (r) => (r.ok ? r.json() : Promise.reject(new Error(`Search Console ${r.status} : ${(await r.text()).slice(0, 200)}`))))
  const host = new URL(SITE).hostname
  const sites = ((await api('sites')).siteEntry ?? []).map((s) => s.siteUrl).filter((u) => u.includes(host))
  const site = sites.find((u) => u.startsWith('sc-domain:')) ?? sites[0]
  if (!site) throw new Error(`le compte ${email} n'a pas accès à ${host} : ajoute-le dans Search Console → Paramètres → Utilisateurs (accès restreint)`)
  // 28 jours, en s'arrêtant 3 jours avant aujourd'hui (données encore incomplètes).
  const end = Date.now() - 3 * DAY
  const res = await api(`sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    startDate: day(end - 27 * DAY), endDate: day(end), dimensions: ['query', 'page'], rowLimit: 5000,
  })
  const out = {}
  for (const { keys: [q, page], clicks, impressions, position } of res.rows ?? []) {
    const o = (out[q] ??= { impr: 0, clicks: 0, posSum: 0, page, pageImpr: 0 })
    o.impr += impressions; o.clicks += clicks; o.posSum += position * impressions
    if (impressions > o.pageImpr) Object.assign(o, { page: page.replace(SITE, '') || '/', pageImpr: impressions })
  }
  return Object.fromEntries(Object.entries(out).map(([q, o]) => [q, { impr: o.impr, clicks: o.clicks, pos: Math.round((o.posSum / o.impr) * 10) / 10, page: o.page }]))
}

/* ── 2. Suggestions Google et YouTube ─────────────────── */
// Coupe-circuit : Google limite les adresses de serveurs. Après 12 échecs d'affilée ou 25 minutes, on passe à la suite
// (Bing et l'enregistrement de la réserve ne doivent jamais être perdus).
const breaker = { fails: 0, until: 0, open: false }
async function suggest(q, yt) {
  if (breaker.open || Date.now() > breaker.until) return (breaker.open = true), []
  const u = `https://suggestqueries.google.com/complete/search?client=firefox${yt ? '&ds=yt' : ''}&hl=fr&gl=fr&q=${encodeURIComponent(q)}`
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(10_000) })
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (i + 1)); continue }
      if (!r.ok) break
      breaker.fails = 0
      return JSON.parse(new TextDecoder('utf-8').decode(await r.arrayBuffer()))[1] ?? []
    } catch { await sleep(2000) }
  }
  if (++breaker.fails >= 12) breaker.open = true
  return []
}

async function expand(seed) {
  const asks = [seed, ...'abcdefghijklmnopqrstuvwxyz'.split('').map((l) => `${seed} ${l}`), ...QUESTION_WORDS.map((w) => `${w} ${seed}`)]
  // Nombre de fois où chaque recherche revient, avec un bonus pour les premières places : une recherche très demandée sort partout.
  const found = { google: new Map(), youtube: new Map() }
  const need = words(seed)
  for (const q of asks) {
    for (const src of ['google', 'youtube']) {
      for (const [i, s] of (await suggest(q, src === 'youtube')).entries()) {
        const w = new Set(words(s))
        if (need.every((x) => w.has(x))) found[src].set(norm(s), (found[src].get(norm(s)) ?? 0) + (i < 3 ? 2 : 1))
      }
      await sleep(250)
    }
  }
  return found
}

/* ── 3. Bing Webmaster Tools ──────────────────────────── */
const BING = 'https://ssl.bing.com/webmaster/api.svc/json'
const bingDate = (s) => Number(String(s).match(/Date\((-?\d+)/)?.[1] ?? 0)
async function bing(method, params) {
  const u = new URL(`${BING}/${method}`)
  for (const [k, v] of Object.entries({ ...params, apikey: env.BING_WEBMASTER_API_KEY })) u.searchParams.set(k, v)
  const r = await fetch(u, { signal: AbortSignal.timeout(30_000) })
  if (!r.ok) throw new Error(`Bing ${method} ${r.status} : ${(await r.text()).replace(/apikey=[^&\s"]+/g, 'apikey=…').slice(0, 160)}`)
  return (await r.json()).d ?? []
}
async function bingSiteQueries() {
  const since = Date.now() - 35 * DAY
  const out = {}
  for (const s of [`${SITE}/`, SITE]) {
    try {
      for (const row of await bing('GetQueryStats', { siteUrl: s })) {
        if (bingDate(row.Date) < since) continue
        const o = (out[norm(row.Query)] ??= { impr: 0, clicks: 0 })
        o.impr += row.Impressions ?? 0; o.clicks += row.Clicks ?? 0
      }
      return out
    } catch (e) { if (s === SITE) throw e }
  }
  return out
}
// Recherches sur Bing (France, français) des 4 dernières semaines disponibles ; 0 = trop peu de données.
async function bingVolume(q) {
  const rows = await bing('GetKeywordStats', { q, country: 'fr', language: 'fr-FR' })
  return rows.slice(-4).reduce((n, r) => n + (r.Impressions ?? 0), 0)
}

/* ── Réserve ──────────────────────────────────────────── */
// Une recherche est « couverte » si un article (en ligne ou programmé) en reprend presque tous les mots.
export function coveredBy(q, posts) {
  const w = words(q)
  if (w.length < 2) return null
  for (const p of posts) {
    const text = new Set(words(`${p.title} ${p.excerpt ?? ''} ${(p.tags ?? []).join(' ')} ${(p.slug ?? '').replace(/-/g, ' ')}`))
    if (w.filter((x) => text.has(x)).length / w.length >= 0.75) return p.slug
  }
  return null
}

// Pour plan.mjs et write.mjs : les recherches réelles de la réserve, les plus demandées d'abord.
// about : ne garder que celles qui ont au moins 2 mots en commun avec ces textes, les plus proches d'abord. uncovered : seulement celles qu'aucun article ne vise.
export function realQueries({ about = [], uncovered = false, limit = 60 } = {}) {
  let pool
  try { pool = readJson(FILE, { q: {} }).q ?? {} } catch { return [] } // réserve illisible : le blog continue sans
  const need = new Set(about.flatMap(words))
  const min = Math.min(2, need.size)
  return Object.entries(pool)
    .filter(([, o]) => !uncovered || !o.covered)
    .map(([q, o]) => ({ q, ...o, score: score(o), near: words(q).filter((w) => need.has(w)).length }))
    .filter((x) => x.near >= min)
    .sort((a, b) => b.near - a.near || b.score - a.score)
    .slice(0, limit)
}
export const describe = (o) => [
  o.gsc && `Google : ${o.gsc.impr} impressions, position ${o.gsc.pos}`,
  o.bing?.vol && `Bing : ${o.bing.vol} recherches/mois`,
  o.src?.length && `vue dans ${o.src.filter((s) => s !== 'gsc' && s !== 'bing').join(' + ') || 'les données du site'}`,
].filter(Boolean).join(' · ')

export function score(o) {
  let s = 0
  if (o.gsc) s += 10 + Math.log2(1 + o.gsc.impr) * 4 + (o.gsc.pos > 7 && o.gsc.pos < 30 ? 6 : 0)
  if (o.bing?.vol) s += Math.log2(1 + o.bing.vol) * 3
  if (o.bing?.impr) s += 4
  if (o.src?.includes('google') && o.src?.includes('youtube')) s += 4
  if (o.src?.includes('google')) s += 2
  if (o.src?.includes('youtube')) s += 1
  s += Math.log2(1 + (o.hits ?? 0)) * 2
  return Math.round(s * 10) / 10
}

/* ── Passage ──────────────────────────────────────────── */
export async function veille({ dry = false, rapide = false, rapport = false } = {}) {
  let pool
  try { pool = readJson(FILE, { q: {}, seeds: {} }) } catch { pool = { q: {}, seeds: {} } } // illisible : on repart de zéro
  pool.q ??= {}; pool.seeds ??= {}
  const today = day()
  const notes = []
  const add = (q, src) => {
    const k = norm(q)
    if (!k || k.length > 90) return null
    const o = (pool.q[k] ??= { first: today, src: [] })
    o.last = today
    if (!o.src.includes(src)) o.src.push(src)
    return o
  }

  // 1. Search Console
  let gsc = null
  if (env.GSC_SERVICE_ACCOUNT_B64) {
    try {
      gsc = await searchConsole()
      for (const o of Object.values(pool.q)) delete o.gsc
      for (const [q, d] of Object.entries(gsc)) { const o = add(q, 'gsc'); if (o) o.gsc = d }
      log(`Mots-clés : Search Console, ${Object.keys(gsc).length} recherches`)
    } catch (e) { notes.push(`Search Console : ${e.message}`) }
  } else notes.push('Search Console : pas encore branché (spark-blog cle-gsc).')

  // 2. Suggestions : amorces de base + celles des articles prévus + les meilleures recherches Search Console, les moins récentes d'abord.
  const safe = (f, d) => { try { return readJson(f, d) } catch { return d } } // fichier en cours d'écriture par le blog
  const planned = safe('plan.json', { articles: [] }).articles.filter((a) => a.state === 'todo').flatMap((a) => a.seeds ?? [])
  const fromGsc = Object.entries(gsc ?? {}).sort((a, b) => b[1].impr - a[1].impr).slice(0, 8).map(([q]) => q).filter((q) => words(q).length >= 2 && words(q).length <= 4)
  const seeds = [...new Set([...safe('mots-cles-graines.json', DEFAULT_SEEDS), ...fromGsc, ...planned].map(norm).filter(Boolean))]
  const pick = seeds.sort((a, b) => (pool.seeds[a] ?? '').localeCompare(pool.seeds[b] ?? '')).slice(0, rapide ? 3 : SEEDS_PER_RUN)
  const fresh = new Set()
  breaker.until = Date.now() + 25 * 60_000
  for (const seed of pick) {
    if (breaker.open) { notes.push(`Suggestions : arrêtées par Google après ${Object.keys(pool.seeds).filter((k) => pool.seeds[k] === today).length} amorce(s) ; la suite demain.`); break }
    const found = await expand(seed)
    const hits = {}
    for (const src of ['google', 'youtube']) for (const [q, n] of found[src]) { if (!pool.q[q]) fresh.add(q); add(q, src); hits[q] = (hits[q] ?? 0) + n }
    for (const [q, n] of Object.entries(hits)) if (pool.q[q]) pool.q[q].hits = n
    if (!breaker.open) pool.seeds[seed] = today // amorce coupée en route : reprise en premier la prochaine fois
  }
  log(`Mots-clés : ${pick.length} amorces, ${fresh.size} nouvelles recherches`)
  if (!fresh.size && pick.length) notes.push('Suggestions : aucune nouvelle recherche (Google a peut-être limité les appels).')

  // 3. Bing
  if (env.BING_WEBMASTER_API_KEY) {
    try {
      for (const o of Object.values(pool.q)) if (o.bing) delete o.bing.impr
      for (const [q, d] of Object.entries(await bingSiteQueries())) { const o = add(q, 'bing'); if (o) o.bing = { ...o.bing, impr: d.impr } }
      // Volume Bing des recherches les mieux placées qui n'en ont pas (ou plus de 60 jours) : 6 par jour au plus.
      const todo = Object.entries(pool.q).filter(([, o]) => !o.bing?.volAt || Date.parse(o.bing.volAt) < Date.now() - 60 * DAY)
        .sort((a, b) => score(b[1]) - score(a[1])).slice(0, BING_VOLUMES_PER_RUN)
      for (const [q, o] of todo) {
        o.bing = { ...o.bing, vol: await bingVolume(q), volAt: today }
        await sleep(300)
      }
      log(`Mots-clés : Bing, ${todo.length} volumes`)
    } catch (e) { notes.push(`Bing : ${e.message}`) }
  } else notes.push('Bing : pas encore branché (spark-blog cle-bing).')

  // Couverture par les articles ; ménage des suggestions plus vues depuis 120 jours.
  let posts = []
  try { posts = await allPosts() } catch (e) { notes.push(`Articles (Sanity) : ${e.message}`) }
  for (const [q, o] of Object.entries(pool.q)) {
    if (posts.length) o.covered = coveredBy(q, posts) ?? undefined
    if (!o.gsc && !o.bing?.impr && Date.parse(o.last) < Date.now() - 120 * DAY) delete pool.q[q]
  }
  pool.updated = new Date().toISOString()
  // Le premier passage quotidien compte comme le rapport déjà envoyé (la veille hebdo vient de partir).
  pool.reportAt ??= pool.updated
  // Écrit à côté puis renommé : plan.mjs ne lit jamais une réserve à moitié écrite.
  const save = () => {
    writeFileSync(join(HOME, `${FILE}.tmp`), JSON.stringify(pool))
    renameSync(join(HOME, `${FILE}.tmp`), join(HOME, FILE))
  }
  save()

  const report = buildReport(pool, notes)
  if (dry) return report
  // Compte rendu : une fois par semaine. Les autres jours, rien, sauf une source qui casse (au plus tous les 3 jours).
  const broken = notes.filter((n) => !/pas encore branché|arrêtées par Google|aucune nouvelle recherche/.test(n))
  if (rapport || Date.now() - Date.parse(pool.reportAt) >= REPORT_EVERY) {
    await toBoard('Lire les mots-clés de la semaine', report)
    pool.reportAt = new Date().toISOString()
    save()
  } else if (broken.length && Date.now() - Date.parse(pool.alertAt ?? 0) >= ALERT_EVERY) {
    await toBoard('Veille des mots-clés : une source ne répond plus', `${broken.join('\n')}\n\nLe blog continue avec la réserve existante. Journal : ssh vps spark-blog mots-cles journal`)
    pool.alertAt = new Date().toISOString()
    save()
  }
  return report
}

function buildReport(pool, notes) {
  const all = Object.entries(pool.q).map(([q, o]) => ({ q, ...o, score: score(o) }))
  const line = (x) => `- ${x.q} (${describe(x)}${x.gsc?.page ? ` · page ${x.gsc.page}` : ''}${x.covered ? ` · article ${x.covered}` : ''})`
  const close = all.filter((x) => x.gsc && x.gsc.pos > 7 && x.gsc.pos <= 30 && x.gsc.impr >= 3).sort((a, b) => b.gsc.impr - a.gsc.impr).slice(0, 10)
  const noPage = all.filter((x) => (x.gsc || x.bing?.impr) && !x.covered && !close.includes(x)).sort((a, b) => b.score - a.score).slice(0, 10)
  const week = Date.now() - 7 * DAY
  const niche = all.filter((x) => Date.parse(x.first) >= week && (x.src.includes('google') || x.src.includes('youtube')) && !x.covered).sort((a, b) => b.score - a.score).slice(0, 20)
  const bingTop = all.filter((x) => x.bing?.vol && !x.covered).sort((a, b) => b.bing.vol - a.bing.vol).slice(0, 8)
  const parts = [
    `Réserve : ${all.length} recherches (${all.filter((x) => x.gsc).length} Search Console, ${all.filter((x) => x.bing?.vol).length} avec volume Bing, ${all.filter((x) => !x.covered).length} sans article).`,
    'Le blog automatique s\'en sert déjà pour choisir la recherche visée de chaque article. Une recherche sans vidéo = une idée de vidéo.',
  ]
  if (close.length) parts.push('', 'Presque en 1re page Google (position 8 à 30) : à renforcer', ...close.map(line))
  if (noPage.length) parts.push('', 'Tu apparais déjà dessus, sans article dédié', ...noPage.map(line))
  if (niche.length) parts.push('', 'Nouvelles recherches de la niche cette semaine (Google / YouTube)', ...niche.map(line))
  if (bingTop.length) parts.push('', 'Plus gros volumes Bing sans article', ...bingTop.map(line))
  // Ce que le blog en a fait (plan.json, écrit par run.mjs) : articles lancés par les données, recherches sans vidéo pour y répondre.
  let p = { articles: [], data: {} }
  try { p = readJson('plan.json', p) } catch {}
  const made = (p.articles ?? []).filter((a) => a.from === 'data' && a.added >= week)
  if (made.length) parts.push('', 'Articles lancés cette semaine à partir des recherches', ...made.map((a) => `- « ${a.question} » → ${a.subject} (${a.state === 'done' ? `écrit${a.slug ? ` : /blog/${a.slug}` : ''}` : a.state === 'rejected' ? 'refusé par les contrôles' : 'à écrire'})`))
  const noVideo = Object.entries(p.data?.no ?? {}).filter(([q]) => !pool.q[q]?.covered).map(([q, o]) => ({ q, ...pool.q[q], why: o.why })).sort((a, b) => score(b) - score(a)).slice(0, 10)
  if (noVideo.length) parts.push('', 'Demandées, mais aucune vidéo n\'y répond : idées de vidéo', ...noVideo.map((x) => `- ${x.q}${describe(x) ? ` (${describe(x)})` : ''}`))
  const refreshed = Object.entries(p.refresh ?? {}).filter(([, r]) => Date.parse(r.at) >= week)
  if (refreshed.length) parts.push('', 'Articles renforcés cette semaine (FAQ ajoutée pour une recherche presque en 1re page)', ...refreshed.map(([slug, r]) => `- /blog/${slug} : ${r.queries.join(', ')}`))
  if (notes.length) parts.push('', ...notes.map((n) => `À noter : ${n}`))
  parts.push('', 'Veille quotidienne (7 h 40), compte rendu le lundi. Détail : ~/.spark-blog/mots-cles.json sur le VPS (ssh vps spark-blog mots-cles).')
  return parts.join('\n').slice(0, 4000)
}

async function toBoard(text, notes) {
  if (!env.BOARD_API_TOKEN) return log('Mots-clés : pas de BOARD_API_TOKEN, compte rendu non envoyé')
  const r = await fetch(`${env.BOARD_URL || 'http://127.0.0.1:3020'}/api/agent/tasks`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.BOARD_API_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ text, notes }),
    signal: AbortSignal.timeout(30_000),
  })
  if (!r.ok) throw new Error(`le board répond ${r.status}`)
  log('Mots-clés : compte rendu envoyé au board')
}

if (process.argv[1]?.endsWith('mots-cles.mjs')) {
  const r = await veille({ dry: process.argv.includes('--dry'), rapide: process.argv.includes('--rapide'), rapport: process.argv.includes('--rapport') })
  console.log(r)
}
