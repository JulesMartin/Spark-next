import { IG_MODE, listInstagram, listYouTube, log, readJson, saveJson, transcript } from './lib.mjs'

// Inventorie les vidéos et garde leur texte. `full` = tout l'historique Instagram (premier passage).
// ytLeft : articles tirés de YouTube encore à écrire (plan.json) ; à 0, les reels Instagram prennent le relais (BLOG_INSTAGRAM=auto).
export async function collect({ full = false, ytLeft = 0 } = {}) {
  const inv = readJson('inventory.json', {})
  const IG = IG_MODE === 'oui' || (IG_MODE === 'auto' && ytLeft === 0)
  const found = []
  try { found.push(...await listYouTube()) } catch (e) { log('YouTube indisponible :', e.message.slice(0, 160)) }
  if (IG) try { found.push(...await listInstagram(full ? 12 : 1)) } catch (e) { log('Instagram indisponible :', e.message.slice(0, 160)) }
  for (const s of found) inv[s.key] = { ...s, ...inv[s.key], title: s.title, thumb: s.thumb ?? inv[s.key]?.thumb }

  // Un reel qui porte le titre d'un short est la même vidéo : inutile de payer sa transcription.
  const norm = (t) => t.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 30)
  const titles = new Set(Object.values(inv).filter((s) => s.key.startsWith('yt:') && !/^RDV sur/i.test(s.title)).map((s) => norm(s.title)))

  for (const s of Object.values(inv)) {
    if (s.key.startsWith('ig:') && norm(s.title).length >= 20 && titles.has(norm(s.title))) s.twin = true
    if (s.key.startsWith('ig:')) s.allowed = IG
    if ((s.key.startsWith('ig:') && !IG) || s.twin || s.words != null || s.tries >= 4 || /^\s*meme\b/i.test(s.title)) continue
    try {
      s.words = (await transcript(s)).split(/\s+/).filter(Boolean).length
      if (!s.words) { delete s.words; s.tries = (s.tries ?? 0) + 1 }
    } catch (e) { if (e.wait) continue; s.tries = (s.tries ?? 0) + 1; log('  texte indisponible', s.key, e.message.slice(0, 120)) }
    saveJson('inventory.json', inv)
  }
  saveJson('inventory.json', inv)
  return inv
}

if (process.argv[1]?.endsWith('collect.mjs')) {
  const inv = await collect({ full: process.argv.includes('--full') })
  const v = Object.values(inv)
  log(`${v.length} vidéos, ${v.filter((s) => s.words).length} avec texte`)
}
