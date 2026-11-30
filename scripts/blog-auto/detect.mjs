// Détecteur d'IA : Pangram (0,50 $ les 1 000 mots, français annoncé). Clé PANGRAM_API_KEY dans .env.local.
// Les détecteurs gratuits ont été essayés le 30/11/2026 sur 38 textes humains et 14 articles écrits par IA, en français :
// AUC de 0,04 à 0,49, soit le hasard ou pire. Un contrôle qui ne détecte rien serait pire que pas de contrôle.
// Sans clé ou sans BLOG_PAYANT=oui, il ne tourne pas : les autres contrôles restent et l'article part en brouillon.
import { PAID, env } from './lib.mjs'

const API = 'https://text.external-api.pangram.com/task'
const MAX_AI = Number(env.BLOG_SEUIL_IA ?? 0.5)

export async function detect(text) {
  const key = env.PANGRAM_API_KEY
  if (!key || !PAID) return { name: 'Pangram', label: 'non exécuté', ran: false, pass: true }
  const headers = { 'x-api-key': key, 'Content-Type': 'application/json' }
  const start = await fetch(API, { method: 'POST', headers, body: JSON.stringify({ text, model: 'pangram-4', public_dashboard_link: false }) })
  if (!start.ok) throw new Error(`Pangram : ${start.status}`)
  const { task_id } = await start.json()
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 3000))
    const d = await (await fetch(`${API}/${task_id}`, { headers })).json()
    if (d.stage === 'STAGE_FAILED') throw new Error(`Pangram : ${d.headline}`)
    if (d.stage !== 'STAGE_SUCCESS') continue
    const worst = (d.windows ?? []).filter((w) => /^AI-Generated/.test(w.label)).sort((a, b) => b.ai_assistance_score - a.ai_assistance_score).slice(0, 4).map((w) => w.text)
    return { name: 'Pangram', ran: true, pass: d.fraction_ai <= MAX_AI, worst,
      label: `${d.prediction_short}, ${Math.round(d.fraction_ai * 100)} % IA, ${Math.round(d.fraction_human * 100)} % humain` }
  }
  throw new Error('Pangram : délai dépassé')
}
