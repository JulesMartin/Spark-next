// Socle de l'automatisation du blog : chemins, réglages, Sanity, Claude, sources vidéo.
import { execFile, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
// SPARK_BLOG_HOME : un autre dossier de données (essais sur une copie, sans toucher à la vraie file).
export const HOME = process.env.SPARK_BLOG_HOME || join(homedir(), '.spark-blog')
export const TRANSCRIPTS = join(HOME, 'transcripts')
export const META = join(HOME, 'meta') // métadonnées YouTube en cache (remplies par l'agent du Mac quand yt-dlp manque ici)
export const SITE = 'https://jules-api.com'
export const CHANNEL = 'UCbfucDBGTg_qarA8qJpMe-A'
export const INSTAGRAM = 'jules_api'
mkdirSync(TRANSCRIPTS, { recursive: true })
mkdirSync(META, { recursive: true })

// yt-dlp absent (VPS) : les textes et métadonnées viennent du cache que le Mac envoie ; une vidéo sans texte attend, sans compter d'échec.
export const YTDLP = (() => { try { execFileSync('yt-dlp', ['--version'], { stdio: 'ignore' }); return true } catch { return false } })()

// .env.local lu ici, pas par le shell : l'adresse d'expéditeur contient des chevrons que zsh refuse.
// Sur le VPS (deploy/spark-blog de mon-board), pas de .env.local : les réglages arrivent par l'environnement (/etc/spark-blog.env).
export const env = { ...process.env }
const ENV_FILE = join(REPO, '.env.local')
for (const line of existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8').split('\n') : []) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
  if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2')
}

// Réglages (dans .env.local). Par défaut : brouillons relus par Jules, aucun service payant.
export const AUTO = env.BLOG_PUBLICATION === 'auto' // 'auto' = programmé à 17 h sans relecture
export const PAID = env.BLOG_PAYANT === 'oui' // treg (Instagram, secours YouTube) et Pangram
// Reels Instagram par treg (≈ 0,2 centime la liste ou le texte d'un reel) : 'oui' toujours, 'non' jamais,
// 'auto' (défaut) seulement quand plus aucun article tiré de YouTube n'attend (décision de Jules, 12/12).
export const IG_MODE = PAID ? 'oui' : env.BLOG_INSTAGRAM || 'auto'

export const log = (...a) => console.log(new Date().toISOString().slice(0, 19), ...a)
export const readJson = (name, fallback) => {
  const p = join(HOME, name)
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback
}
export const saveJson = (name, data) => writeFileSync(join(HOME, name), JSON.stringify(data, null, 1))

export function run(cmd, args, { input, timeout = 120_000, cwd, maxBuffer = 64 << 20 } = {}) {
  return new Promise((resolve, reject) => {
    const p = execFile(cmd, args, { timeout, cwd, maxBuffer }, (err, stdout, stderr) => {
      if (err) reject(Object.assign(new Error(`${cmd}: ${(stderr || stdout || err.message).slice(-600)}`), { stdout, stderr }))
      else resolve(stdout)
    })
    p.stdin?.on('error', () => {}) // le processus peut finir avant d'avoir tout lu
    p.stdin?.end(input ?? '')
  })
}

/* ── Sanity ─────────────────────────────────────────── */
const API = 'https://u7ptqvl2.api.sanity.io/v2024-01-01'
const auth = { Authorization: `Bearer ${env.SANITY_API_TOKEN}` }

export async function query(groq, params = {}) {
  const u = new URL(`${API}/data/query/production`)
  u.searchParams.set('query', groq)
  u.searchParams.set('perspective', 'raw')
  for (const [k, v] of Object.entries(params)) u.searchParams.set(`$${k}`, JSON.stringify(v))
  const r = await fetch(u, { headers: auth })
  const d = await r.json()
  if (!r.ok) throw new Error(`Sanity: ${JSON.stringify(d).slice(0, 300)}`)
  return d.result
}

export async function mutate(mutations, { dryRun = false } = {}) {
  const r = await fetch(`${API}/data/mutate/production?returnIds=true&dryRun=${dryRun}`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ mutations }),
  })
  const d = await r.json()
  if (!r.ok) throw new Error(`Sanity: ${JSON.stringify(d).slice(0, 300)}`)
  return d
}

// Les posts existants avant l'automatisation n'ont que youtubeUrl : on en déduit la source.
export async function allPosts() {
  const posts = await query(
    `*[_type == "post" && !(_id in path("drafts.**"))] | order(publishedAt desc) {
      _id, title, seoTitle, "slug": slug.current, excerpt, body, tags, status, publishedAt, youtubeUrl, sources, quality }`
  )
  return posts.map((p) => {
    const id = p.youtubeUrl?.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1]
    const live = p.status === 'published' || (p.status === 'scheduled' && Date.parse(p.publishedAt) <= Date.now())
    return { ...p, live, sources: [...new Set([...(p.sources ?? []), ...(id ? [`yt:${id}`] : [])])] }
  })
}

/* ── Claude (abonnement, sans outil sauf recherche web) ─ */
const WORK = join(HOME, 'vide') // dossier vide : aucun CLAUDE.md ni réglage de projet ne s'invite dans le prompt
mkdirSync(WORK, { recursive: true })

// Consommation par étape (journal) : sert à décider où économiser.
export const usage = { cost: 0, tokens: 0 }
export async function ask({ system, prompt, schema, web = false, model = 'opus', timeout = 900_000, step = '' }) {
  const args = ['-p', '--model', model, '--output-format', 'json', '--no-session-persistence',
    '--strict-mcp-config', '--setting-sources', '', '--system-prompt', system, '--json-schema', JSON.stringify(schema),
    ...(web ? ['--tools', 'WebSearch,WebFetch', '--allowedTools', 'WebSearch,WebFetch'] : ['--tools', ''])]
  for (let i = 0; ; i++) {
    try {
      const out = JSON.parse(await run('claude', args, { input: prompt, timeout, cwd: WORK }))
      if (out.is_error) throw new Error(String(out.result).slice(0, 300))
      const u = out.usage ?? {}
      const tok = (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)
      usage.cost += out.total_cost_usd ?? 0; usage.tokens += tok + (u.output_tokens ?? 0)
      log(`  [${step || 'claude'} · ${model}] ${Math.round(tok / 1000)}k lus, ${Math.round((u.output_tokens ?? 0) / 1000)}k écrits, ${(out.total_cost_usd ?? 0).toFixed(2)} $ équiv.`)
      return out.structured_output ?? JSON.parse(out.result)
    } catch (e) {
      let info = e.message
      try { const o = JSON.parse(e.stdout); info = `${o.api_error_status ?? ''} ${o.result ?? ''}` } catch {}
      if (/\b429\b|rate.?limit|usage limit|session limit/i.test(info + e.message)) throw Object.assign(new Error(`limite Claude : ${info.slice(0, 160)}`), { limit: true })
      if (i >= 1) throw e
      log('  nouvel essai Claude :', e.message.slice(0, 160))
      await new Promise((r) => setTimeout(r, 20_000))
    }
  }
}

/* ── Sources vidéo ──────────────────────────────────── */
export async function listYouTube() {
  const out = []
  // Le flux RSS (15 dernières vidéos) prend le relais si yt-dlp, qui vieillit vite, ne marche plus.
  const rss = async () => {
    const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`)).text()
    return [...xml.matchAll(/<entry>[\s\S]*?<yt:videoId>(.*?)<\/yt:videoId>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link rel="alternate" href="(.*?)"/g)]
      .map((m) => ({ key: `yt:${m[1]}`, id: m[1], title: m[2], short: m[3].includes('/shorts/') }))
  }
  for (const tab of ['videos', 'shorts']) {
    let raw
    try {
      raw = await run('yt-dlp', ['--flat-playlist', '--no-warnings', '--extractor-args', 'youtube:lang=fr',
      '-J', `https://www.youtube.com/channel/${CHANNEL}/${tab}`])
    } catch (e) { log('yt-dlp :', e.message.slice(0, 120)); return rss() }
    for (const e of JSON.parse(raw).entries ?? []) out.push({ key: `yt:${e.id}`, id: e.id, title: e.title, duration: e.duration, short: tab === 'shorts' })
  }
  return out
}

export async function youtubeMeta(id) {
  const f = join(META, `${id}.json`)
  if (existsSync(f)) return JSON.parse(readFileSync(f, 'utf8'))
  if (!YTDLP) throw new Error('métadonnées pas encore envoyées par le Mac')
  const meta = await youtubeMetaLive(id)
  writeFileSync(f, JSON.stringify(meta))
  return meta
}

async function youtubeMetaLive(id) {
  const m = JSON.parse(await run('yt-dlp', ['--no-warnings', '--skip-download', '-J', '--extractor-args', 'youtube:lang=fr', `https://www.youtube.com/watch?v=${id}`]))
  const s = Math.round(m.duration ?? 0)
  const d = m.upload_date
  return {
    id, title: m.title, description: m.description ?? '', short: m.width < m.height,
    uploadDate: m.timestamp ? new Date(m.timestamp * 1000).toISOString() : `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}T12:00:00Z`,
    duration: `PT${Math.floor(s / 60)}M${s % 60}S`,
  }
}

function vttText(raw) {
  const out = []
  for (const l of raw.split('\n')) {
    if (!l.trim() || /^(WEBVTT|Kind:|Language:)/.test(l) || l.includes('-->')) continue
    const t = l.replace(/<[^>]+>/g, '').trim()
    if (t && out.at(-1) !== t) out.push(t)
  }
  return out.join(' ').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
}

async function youtubeTranscript(id) {
  const dir = mkdtempSync(join(tmpdir(), 'spark-'))
  try {
    for (const lang of ['fr-orig', 'fr']) {
      await run('yt-dlp', ['--no-warnings', '--skip-download', '--write-sub', '--write-auto-sub', '--sub-lang', lang,
        '--sub-format', 'vtt', '--sleep-requests', '1', '-o', 'v.%(ext)s', `https://www.youtube.com/watch?v=${id}`], { cwd: dir }).catch(() => {})
      const f = readdirSync(dir).find((x) => x.endsWith('.vtt'))
      if (f) return vttText(readFileSync(join(dir, f), 'utf8'))
    }
    if (!PAID) return ''
    const d = JSON.parse(await run('treg', ['call', 'scrapecreators.x.v1-youtube-video-transcript', '--query', `url=https://www.youtube.com/watch?v=${id}`, '--query', 'language=fr']))
    const o = d.output ?? d
    return (o.transcript_only_text ?? (o.transcript ?? []).map((t) => t.text).join(' ')).replace(/\s+/g, ' ').trim()
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

async function treg(endpoint, body) {
  if (!PAID && !endpoint.includes('instagram')) throw new Error('service payant désactivé')
  const out = JSON.parse(await run('treg', ['call', endpoint, '--method', 'POST', '--data', JSON.stringify(body)]))
  return out.output ?? out
}

// Page la plus récente seulement (12 reels, environ 0,002 $) sauf premier inventaire.
export async function listInstagram(pages = 1) {
  const out = []
  let cursor
  for (let i = 0; i < pages; i++) {
    const o = await treg('treg.instagram.user.reels', { username: INSTAGRAM, limit: 50, ...(cursor && { cursor }) })
    for (const r of o.reels ?? []) {
      const c = r.caption ?? {}
      out.push({ key: `ig:${r.code}`, id: r.code, title: (c.text ?? '').split('\n')[0].slice(0, 120), caption: c.text ?? '',
        duration: r.video_duration, date: (r.taken_at ?? c.created_at ?? 0) * 1000, short: true,
        thumb: r.image_versions2?.candidates?.[0]?.url ?? r.thumbnail_url ?? null })
    }
    cursor = o.next_cursor
    if (!cursor) break
  }
  return out
}

export async function transcript(src) {
  const f = join(TRANSCRIPTS, `${src.key.replace(':', '-')}.txt`)
  if (existsSync(f)) return readFileSync(f, 'utf8')
  if (src.key.startsWith('ig:') && !(PAID || src.allowed)) return ''
  if (src.key.startsWith('yt:') && !YTDLP) throw Object.assign(new Error('texte pas encore envoyé par le Mac'), { wait: true })
  const text = src.key.startsWith('yt:') ? await youtubeTranscript(src.id) : await instagramTranscript(src.id)
  if (text) writeFileSync(f, text)
  return text
}

async function instagramTranscript(code) {
  const { instagramText } = await import('./instagram.mjs')
  return instagramText(code, treg)
}

/* ── Heure de Paris ─────────────────────────────────── */
// 17 h à Paris, en heure d'été comme d'hiver : on mesure le décalage réel du jour au lieu de le supposer.
export function parisSlot(day /* AAAA-MM-JJ */, hour = 17) {
  const guess = new Date(`${day}T${String(hour).padStart(2, '0')}:00:00Z`)
  const seen = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(guess))
  return new Date(guess.getTime() - (seen - hour) * 3_600_000).toISOString()
}
export const parisDay = (t) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date(t))
