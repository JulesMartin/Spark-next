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

/* ── Tournures d'IA en français (sans IA, à chaque essai) ── */
const STAGED = ['ce qui fera la différence', 'la vraie différence', "c'est là que", "et c'est là", 'voici le truc', 'spoiler', 'le meilleur dans tout ça',
  'le plus fou', 'autrement dit', 'tout simplement', 'littéralement', 'véritable', 'le vrai sujet', 'la bonne nouvelle', 'la mauvaise nouvelle',
  'pas de panique', 'rassure-toi', 'sans surprise', 'et devine', 'tu l\'as compris', 'tu l\'auras compris', 'en un mot', 'bref,', 'le résultat est']
const REVEAL = /(^|[.!?]\s+|^[-*]\s+)(Résultat|Le hic|La raison|Le piège|Verdict|Bonus|Le problème|La solution|Le secret|Mon conseil|En clair|La clé|Le principe|L'idée|Le constat|La preuve|Moralité)\s*:/m
const RECAP = /^#{2,3} .*(retenir|en bref|récap|résumé|ce qu'il faut savoir|points clés|conclusion)/im

// Corrige ce qui est mécanique (gras en étiquette) et renvoie le reste à corriger, phrase citée.
export function tells(body) {
  const out = []
  // « **Attention au nom :** » ou « - **L'angle.** » : étiquettes en gras, typique d'un texte généré. Le gras part, le texte reste.
  body = body.replace(/^(\s*(?:[-*]|\d+[.)])?\s*)\*\*([^*\n]{1,45}?[.:!?])\*\*/gm, '$1$2')
  const text = plain(body.split('\n').filter((l) => !l.startsWith('#')).join('\n'))
  const lines = body.split('\n').filter((l) => l.trim() && !l.startsWith('#'))
  const cite = (i, n = 110) => `« ${text.slice(Math.max(0, i - 10), i + n).replace(/\s+/g, ' ').trim()} »`
  for (const m of text.matchAll(/\b(?:ce n'est|c'est|ce n’est|c’est) pas (?:qu)?[^.!?\n]{1,90}?, (?:c'est|c’est)\b/gi)) out.push(`« Ce n'est pas X, c'est Y » : ${cite(m.index)}. Dis directement ce qui est.`)
  for (const m of text.matchAll(/\bpas (?:seulement|juste|uniquement) [^.!?\n]{1,60}?, (?:mais|c'est)\b/gi)) out.push(`« Pas seulement X, mais Y » : ${cite(m.index)}.`)
  for (const l of lines) { const m = plain(l).match(REVEAL); if (m) out.push(`Révélation après deux-points (« ${m[2]} : ») : ${cite(text.indexOf(plain(l).trim().slice(0, 30)))}. Écris la phrase entière.`) }
  for (const m of text.matchAll(/(?:^|[.!]\s+)((?:[\p{L}'’]+\s){0,3}[\p{L}'’]+\s?\?)\s+\p{Lu}/gmu)) out.push(`Question-réponse mise en scène (« ${m[1]} ») : ${cite(m.index)}. Donne l'information sans la question.`)
  const low = text.toLowerCase().replace(/’/g, "'")
  for (const w of STAGED) { const i = low.indexOf(w); if (i >= 0) out.push(`Formule de mise en scène « ${w} » : ${cite(i)}.`) }
  if (RECAP.test(body)) out.push(`Section récapitulative (« ${body.match(RECAP)[0].replace(/^#+\s*/, '')} ») : elle répète l'article. Supprime-la ou remplace-la par une information nouvelle.`)
  const opens = new Map()
  for (const l of lines.filter((x) => !/^\s*([-*]|\d+[.)])\s/.test(x))) { const k = plain(l).replace(/^[-*\d.)\s]+/, '').split(/\s+/).slice(0, 2).join(' ').toLowerCase(); if (k.length > 3) opens.set(k, (opens.get(k) ?? 0) + 1) }
  for (const [k, n] of opens) if (n >= 3 && !/^(tu |le |la |les |un |une |si |pour |avec |dans |sur |en )/.test(`${k} `)) out.push(`${n} paragraphes ou lignes commencent par « ${k} » : varie.`)
  const n = (low.match(/\bpermet(tent)? de\b/g) ?? []).length
  if (n > 3) out.push(`« permet de » ${n} fois : dis ce que fait l'outil (« sert à », un verbe direct).`)
  // Phrases-chutes : un paragraphe d'une phrase courte qui clôt une section, plus de deux fois.
  const chutes = body.split(/\n(?=## )/).map((sec) => sec.trim().split(/\n\s*\n/).at(-1)).filter((p) => p && !/^(#|[-*]|\d)/.test(p) && plain(p).split(/\s+/).length <= 12)
  if (chutes.length > 2) out.push(`${chutes.length} sections finissent sur une phrase-chute courte (${chutes.slice(0, 3).map((x) => `« ${plain(x).trim()} »`).join(', ')}) : supprime-les ou intègre-les au paragraphe d'avant.`)
  const bold = (body.match(/\*\*[^*]+\*\*/g) ?? []).length, words = text.split(/\s+/).length
  if (bold > Math.max(4, words / 200)) out.push(`${bold} passages en gras pour ${words} mots : garde le gras pour 1 passage tous les 200 mots au plus, ceux qu'un lecteur pressé doit voir.`)
  return { body, list: [...new Set(out)] }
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
  const soft = [] // placement du mot-clé : repris tant qu'il reste un essai, ne refuse pas l'article au dernier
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
  const where = (re) => plain(body).split(/(?<=[.!?])\s+|\n/).filter((x) => re.test(x.toLowerCase().replace(/’/g, "'"))).slice(0, 3).map((x) => `« ${x.trim().slice(0, 140)} »`).join(' ; ')
  if (bad.length) errors.push(`Mots ou formules bannis : ${bad.join(', ')} (${where(new RegExp(bad.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')))}).`)
  const vous = /(?<![-\p{L}])(vous|votre|vos)(?![-\p{L}])/iu // « rendez-vous » n'est pas un vouvoiement
  if (vous.test(plain(body).replace(/«[^»]*»/g, ''))) errors.push(`Tutoiement partout, pas de « vous » : ${where(vous)}.`)

  if (a.seoTitle.length < 35 || a.seoTitle.length > 60) errors.push(`seoTitle : ${a.seoTitle.length} caractères (35 à 60).`)
  if (a.excerpt.length < 110 || a.excerpt.length > 158) errors.push(`excerpt : ${a.excerpt.length} caractères (110 à 158).`)
  const kw = wordsOf(a.keyword).filter((w) => w.length > 2)
  const has = (s) => { const f = new Set(wordsOf(s)); return kw.filter((w) => f.has(w)).length >= Math.ceil(kw.length * 0.75) }
  if (!has(a.seoTitle)) soft.push(`Le mot-clé « ${a.keyword} » manque dans seoTitle.`)
  if (!has(plain(body).split(/\s+/).slice(0, 100).join(' '))) soft.push(`Le mot-clé « ${a.keyword} » manque dans les 100 premiers mots.`)
  const paras = body.split(/\n\s*\n/).filter((p) => p.trim() && !/^(#|[-*] |\d+[.)] )/.test(p.trim()))
  if (!has(plain(paras[0] ?? ''))) soft.push(`Le mot-clé « ${a.keyword} » manque dans le premier paragraphe.`)
  if (!has(plain(paras.at(-1) ?? ''))) soft.push(`Le mot-clé « ${a.keyword} » manque dans le dernier paragraphe.`)
  const heads = [...body.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1])
  if (heads.filter(has).length < 2) soft.push(`Le mot-clé « ${a.keyword} » doit être dans au moins 2 titres ## ou ### (titres actuels : ${heads.slice(0, 8).map((h) => `« ${h} »`).join(', ')}). Reformule un ou deux de ces titres.`)
  const faq = body.match(/^## Questions fréquentes\s*$([\s\S]*?)(?=^## |$(?![\s\S]))/m)?.[1] ?? ''
  if ((faq.match(/^### /gm) ?? []).length < 5) errors.push('FAQ absente ou incomplète : « ## Questions fréquentes » avec au moins 5 vraies recherches en ###.')
  const bolds = [...body.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1])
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
  if (errors.length || soft.length) log('  contrôles :', [...errors, ...soft].join(' | ').slice(0, 400))
  return { errors, soft, body, words: n, dropped }
}
