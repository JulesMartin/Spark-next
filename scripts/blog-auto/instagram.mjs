import { run } from './lib.mjs'

// Texte d'un reel par un service de transcription distant (0,00188 $ l'appel) : rien à télécharger sur le Mac.
export async function instagramText(code) {
  const raw = await run('treg', ['call', 'scrapecreators.x.v2-instagram-media-transcript', '--query', `url=https://www.instagram.com/reel/${code}/`], { timeout: 180_000 })
  const d = JSON.parse(raw)
  const list = (d.output ?? d).transcripts ?? []
  return list.map((t) => t.text ?? '').join(' ').replace(/\s+/g, ' ').trim()
}
