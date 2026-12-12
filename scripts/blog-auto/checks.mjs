// Contrôles mécaniques : ce qu'un script vérifie mieux qu'un modèle.
import { SITE, log } from './lib.mjs'

const BANNED = ['essentiel', 'crucia', 'incontournable', 'fascinant', 'captivant', 'pionnier', 'paradigme', 'holistique', 'synergi', 'granulaire',
  'révolutionn', 'démocratis', 'booste', 'décrypt', 'plonge', 'plongeons', 'dans cet article', 'sans plus attendre', "voici ce qu'il faut savoir",
  'la vraie question', 'au fond,', 'en résumé', 'en conclusion', 'une chose est sûre', "l'avenir est", 'les possibilités sont infinies', 'game changer',
  "n'est pas seulement", "ce n'est pas qu'", "il est important de noter", 'que vous soyez', 'que tu sois', 'à l\'ère de']

const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const wordsOf = (s) => fold(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
export const plain = (md) => md.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^#{1,4}\s+/gm, '').replace(/[*`>]/g, '')

function shingles(s, n = 5) {
  const w = wordsOf(plain(s)), set = new Set()
  for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(' '))
  return set
}
export function overlap(a, b) {
  const A = shingles(a), B = shingles(b)
  let n = 0
  for (const x of A) if (B.has(x)) n++
  return A.size ? n / A.size : 0
}

async function alive(url) {
  const opt = { redirect: 'follow', signal: AbortSignal.timeout(15_000), headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/130 Safari/537.36' } }
  try { return (await fetch(url, opt)).status } catch { return 0 }
}

/* ── Sources ── */
const FIGURE = /(?:[$€]\s?\d[\d\s.,]*|\d[\d\s.,]*\s?(?:€|\$|%|euros?\b|dollars?\b|pour ?cent\b|millions?\b|milliards?\b))/gi
const kind = (f) => (/€|euro/i.test(f) ? '€' : /\$|dollar/i.test(f) ? '$' : /%|cent/i.test(f) ? '%' : /milliard/i.test(f) ? 'Md' : 'M')
const figures = (s) => [...s.matchAll(FIGURE)].map((m) => {
  const n = m[0].replace(/[^\d.,]/g, '').replace(/[.,]+$/, '').replace(/[.,](?=\d{3}(?!\d))/g, '').replace(',', '.')
  return { key: `${Number(n)}${kind(m[0])}`, text: m[0].trim() }
})
const outside = (l) => /\]\(https?:\/\//.test(l.replaceAll(SITE, ''))

// Prix, pourcentages et grands nombres donnés sans source : ni lien dans un paragraphe qui les cite, ni parole de Jules.
export function unsourced(body, spoken) {
  // Une liste compte avec la phrase qui l'introduit : « Tarifs selon [la page officielle](…) : » source toutes ses lignes.
  const lines = []
  for (const l of body.split('\n').filter((x) => x.trim())) {
    if (/^\s*([-*]|\d+[.)])\s/.test(l) && lines.length && !lines.at(-1).startsWith('#')) lines.push(`${lines.pop()}\n${l}`)
    else lines.push(l)
  }
  for (let i = lines.length; i--;) if (lines[i].startsWith('#')) lines.splice(i, 1)
  const known = new Set([...lines.filter(outside).flatMap((l) => figures(l)), ...figures(spoken)].map((f) => f.key))
  const out = new Map()
  for (const l of lines.flatMap((x) => x.split('\n'))) for (const f of figures(plain(l))) if (!known.has(f.key) && !out.has(f.key)) out.set(f.key, `${f.text} (« ${plain(l).trim().slice(0, 120)} »)`)
  return [...out.values()]
}

export const SOURCES = '## Sources'
export const withoutSources = (body = '') => body.split(new RegExp(`^${SOURCES}\\s*$`, 'm'))[0].trim()

// « ## Sources » écrit par le script, jamais par le modèle : les pages liées dans le texte (déjà vérifiées par check) et la vidéo.
export function withSources(body, { facts, video, day }) {
  const text = withoutSources(body)
  const bare = (u) => u.replace(/\/$/, '')
  const clean = (t) => t.replace(/[[\]*`\n]/g, ' ').replace(/\s*[—–]\s*/g, ' : ').replace(/\s+/g, ' ').trim()
  const date = new Date(`${day}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const seen = new Set(), items = []
  for (const [, label, url] of text.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
    if (url.startsWith(SITE) || seen.has(bare(url))) continue
    seen.add(bare(url))
    const f = facts.find((x) => bare(x.url) === bare(url))
    const host = new URL(url).hostname.replace(/^www\./, '')
    items.push(`- [${clean(f?.page || label)}](${url}), ${clean(f?.publisher || host)}, consulté le ${date}`)
  }
  if (video) items.push(`- Ma vidéo : [${clean(video.title)}](https://www.youtube.com/watch?v=${video.id})`)
  return items.length ? `${text}\n\n${SOURCES}\n\n${items.join('\n')}` : text
}

// Renvoie { errors, body } : les liens externes morts ou jamais vus pendant la recherche perdent leur lien, le texte reste.
export async function check(a, { posts, sources }) {
  const errors = []
  let body = withoutSources(a.body.replace(/\r/g, ''))
  // Un gras trop long n'est pas une raison de refuser : on garde le texte, on retire le gras.
  body = body.replace(/\*\*([^*\n]+)\*\*/g, (m, t) => (t.trim().split(/\s+/).length > 14 ? t : m))

  const allowed = new Set(sources.map((u) => u.replace(/\/$/, '')))
  const slugs = new Set(posts.filter((p) => p.live).map((p) => `/blog/${p.slug}`))
  const pages = new Set(['/services', '/a-propos', '/blog'])
  const links = [...body.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)]
  // Une autre page du même dépôt GitHub (versions, licence) est acceptée si elle répond.
  const repo = (u) => u.match(/^https:\/\/github\.com\/[^/]+\/[^/#?]+/)?.[0]
  const repos = new Set(sources.map(repo).filter(Boolean))
  const dropped = [] // liens externes retirés : la phrase qui s'appuyait dessus est à reprendre
  let internal = 0, external = 0
  for (const [full, text, raw] of links) {
    const url = raw.replace(SITE, '')
    let ok
    if (url.startsWith('/')) { ok = slugs.has(url.replace(/#.*/, '').replace(/\/$/, '')) || pages.has(url); if (ok) internal++ }
    else { const st = allowed.has(url.replace(/\/$/, '')) || repos.has(repo(url)) ? await alive(url) : 0; ok = (st >= 200 && st < 400) || st === 403; if (ok) external++; else dropped.push(text) }
    body = body.replace(full, ok ? `[${text}](${url})` : text)
  }
  if (internal < 1) errors.push('Aucun lien interne valide : ajoute 1 à 3 liens vers des articles de la liste, dans une phrase où ils servent le lecteur.')
  if (external < 1) errors.push('Aucune source officielle liée : cite au moins une page de la recherche.')

  const n = wordsOf(plain(body)).length
  if (n < 550) errors.push(`Trop court (${n} mots) : il manque de quoi agir, complète avec la matière et la recherche.`)
  if ((body.match(/^## /gm) ?? []).length < 3) errors.push('Moins de 3 sous-titres ##.')
  if (/^# /m.test(body)) errors.push('Pas de titre # dans le corps : le titre de la page est déjà le H1.')
  if (/<[a-z/!]/i.test(body.replace(/`[^`\n]*`/g, ''))) errors.push('Pas de HTML dans le corps : utilise du markdown simple, et des `accents graves` pour un mot entre chevrons.')
  if (/^\s*(\||```|!\[)/m.test(body)) errors.push('Pas de tableau, de bloc de code clôturé ni d\'image : la page ne les affiche pas. Mets les commandes en `code` sur leur ligne.')
  const all = `${a.title}\n${a.seoTitle}\n${a.excerpt}\n${body}`
  if (/[—–]/.test(all)) errors.push('Tirets longs interdits (— ou –) : virgule, point ou deux-points.')
  if (/\[ASK|\bTODO\b|lorem/i.test(all)) errors.push('Il reste un texte à compléter.')
  const low = all.toLowerCase().replace(/’/g, "'")
  const bad = BANNED.filter((w) => new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(low))
  if (bad.length) errors.push(`Mots ou formules bannis : ${bad.join(', ')}.`)
  if (/\b(vous|votre|vos)\b/i.test(plain(body).replace(/«[^»]*»/g, ''))) errors.push('Tutoiement partout : pas de « vous ».')

  if (a.seoTitle.length < 35 || a.seoTitle.length > 60) errors.push(`seoTitle : ${a.seoTitle.length} caractères (35 à 60).`)
  if (a.excerpt.length < 110 || a.excerpt.length > 158) errors.push(`excerpt : ${a.excerpt.length} caractères (110 à 158).`)
  const kw = wordsOf(a.keyword).filter((w) => w.length > 2)
  const has = (s) => { const f = new Set(wordsOf(s)); return kw.filter((w) => f.has(w)).length >= Math.ceil(kw.length * 0.75) }
  if (!has(a.seoTitle)) errors.push(`Le mot-clé « ${a.keyword} » manque dans seoTitle.`)
  if (!has(plain(body).split(/\s+/).slice(0, 100).join(' '))) errors.push(`Le mot-clé « ${a.keyword} » manque dans les 100 premiers mots.`)
  const paras = body.split(/\n\s*\n/).filter((p) => p.trim() && !/^(#|[-*] |\d+[.)] )/.test(p.trim()))
  if (!has(plain(paras[0] ?? ''))) errors.push(`Le mot-clé « ${a.keyword} » manque dans le premier paragraphe.`)
  if (!has(plain(paras.at(-1) ?? ''))) errors.push(`Le mot-clé « ${a.keyword} » manque dans le dernier paragraphe.`)
  const heads = [...body.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1])
  if (heads.filter(has).length < 2) errors.push(`Le mot-clé « ${a.keyword} » doit être dans au moins 2 titres.`)
  const faq = body.match(/^## Questions fréquentes\s*$([\s\S]*?)(?=^## |$(?![\s\S]))/m)?.[1] ?? ''
  if ((faq.match(/^### /gm) ?? []).length < 5) errors.push('FAQ absente ou incomplète : « ## Questions fréquentes » avec au moins 5 vraies recherches en ###.')
  const bolds = [...body.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1])
  if (bolds.length < 3) errors.push('Mets en gras au moins 3 passages importants (quelques mots chacun).')
  if (kw.length) {
    const text = wordsOf(plain(body)).join(' ')
    const hits = text.split(kw.join(' ')).length - 1
    if (hits / n > 0.02) errors.push(`Mot-clé répété ${hits} fois : bourrage, garde-le naturel.`)
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug) || a.slug.length > 70) errors.push('slug invalide (minuscules, tirets, 70 caractères au plus).')
  if (posts.some((p) => p.slug === a.slug)) errors.push(`Le slug ${a.slug} existe déjà.`)
  for (const p of posts) {
    const o = overlap(body, withoutSources(p.body ?? ''))
    if (o > 0.08) errors.push(`${Math.round(o * 100)} % du texte reprend mot pour mot l'article « ${p.title} ».`)
  }
  if (errors.length) log('  contrôles :', errors.join(' | ').slice(0, 400))
  return { errors, body, words: n, dropped }
}
