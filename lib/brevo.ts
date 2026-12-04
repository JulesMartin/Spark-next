import { createUnsubscribeToken } from './unsubscribe-token'
import { pickVariant } from './ab-variants'

const BREVO_API = 'https://api.brevo.com/v3'

// Liste #5 : ancien déclencheur du workflow Brevo « Automatisation #2 ».
// On n'y ajoute plus personne depuis que la séquence tourne sur notre cron
// (`lib/sequence.ts`) ; elle ne sert plus qu'à en sortir les désinscrits, le temps
// que les contacts entrés avant la bascule finissent leur parcours côté Brevo.
function getSequenceListId() {
  return Number(process.env.BREVO_SEQUENCE_LIST_ID ?? '5')
}

// Liste « Désinscrits » : c'est elle qui sert de condition de sortie du workflow Brevo.
// La blacklist seule ne coupe pas un workflow — ses emails partent en transactionnel.
function getUnsubscribedListId() {
  return Number(process.env.BREVO_UNSUBSCRIBED_LIST_ID ?? '7')
}

function getApiKey() {
  const key = process.env.BREVO_API_KEY
  if (!key) console.error('BREVO_API_KEY is not set')
  return key
}

// Map campaign slug → Brevo template ID
// Add one line here for each new campaign
const CAMPAIGN_TEMPLATES: Record<string, number> = {
  'ton-bureau-virtuel-d-agents-ia-ap': 123,
  '7-conseillers-ia-autour-de-ta-table-ap': 122,
  'ta-machine-marketing-avec-claude-ap': 111,
  '7-cracks-du-business-dans-ton-claude-ap': 110,
  'sonnet-code-opus-conseille-ap': 109,
  'motion-design-avec-claude-fini-l-effet-powerpoi-ap': 105,
  'les-5-connecteurs-qui-debloquent-claude-ap': 107,
  'autocad-avec-claude-du-plan-vide-au-brouillon-ap': 108,
  'opus-en-conseiller-ap': 106,
  'le-site-deja-pret-ap': 98,
  'l-accroche-qui-retient-l-appel-qui-convertit-ap': 97,
  'le-reel-aux-18-effets-prompt-par-prompt-ap': 96,
  '19-effets-pour-que-personne-ne-scrolle-ap': 95,
  'zero-seconde-de-montage-ap': 94,
  '7-clics-de-la-prise-brute-a-tes-5-reseaux-ap': 93,
  'style-vox-tes-animations-sans-logiciel-ap': 92,
  'anime-et-monetise-tes-videos-avec-claude-ap': 91,
  'ta-chaine-youtube-animee-par-claude-ap': 90,
  'une-ligne-tapee-un-reel-anime-ap': 89,
  'claude-code-ton-monteur-de-reels-ap': 88,
  '7-etapes-pour-des-videos-animees-qui-rapportent-ap': 87,
  'le-skill-claude-qui-monte-tes-reels-a-ta-place-ap': 86,
  'le-dossier-montage-ia-ap': 85,
  'ton-premier-reel-anime-avec-claude-code-ap': 84,
  'le-systeme-des-videos-sans-tournage-ni-montage-ap': 83,
  'animations-style-vox-avec-claude-et-auto-post-ap': 82,
  'de-l-idee-a-la-video-qui-rapporte-ap': 81,
  'videos-animees-avec-claude-ap': 80,
  'des-reels-en-illimite-avec-un-skill-claude-ap': 79,
  'tes-reels-animes-par-ia-etape-par-etape-ap': 78,
  'moneyprinter-turbo-ta-video-ia-prete-en-une-lig-ap': 77,
  'ton-studio-de-montage-ia-avec-claude-ap': 76,
  '9-depots-github-gratuits-pour-remplacer-tes-abo-ap': 75,
  'motion-design-premium-en-10-minutes-ap': 74,
  'guide-claude-motion-animer-ses-donnees-10-promp-ap': 73,
  'guide-dots-agenda-agent-ia-ap': 72,
  'claude-code-gratuit-avec-free-llm-api-ap': 71,
  '6-commandes-a-coller-ap': 70,
  'automatise-tes-visuels-avec-luma-ap': 69,
  'effets-3-les-prompts-ap': 68,
  '6-prompts-pour-6-effets-ap': 67,
  '5-effets-5-prompts-2-ap': 66,
  '8-effets-8-prompts-ap': 65,
  '5-effets-5-prompts-ap': 64,
  'guide-premier-agent-ia-n8n-claude-dm': 63,
  'guide-higgsfield-claude-comptines-youtube-kids-dm': 62,
  'jev-laya-decisions-ia-typees-dm': 61,
  'arena-skill-100-claude-en-competition-dm': 60,
  'secrets-github-url-gitdiagram-gitingest-gitmcp-test-dm': 59,
  'secrets-github-url-gitdiagram-gitingest-gitmcp-dm': 57,
  'jarvis-assistant-vocal-claude-code-kokoro-dm': 56,
  'laya-vs-jev-installation-1-dm': 55,
  'laya-vs-jev-installation-dm': 54,
  'agent-linkedin-11-skills-dm': 53,
  'prospecthalo-mcp-claude-prospection-linkedin-1-dm': 52,
  'installer-omniroute-avec-claude-code-dm': 51,
  'guide-acces-gpt6-astra-dm': 50,
  '5-plugins-claude-code-dm': 49,
  '15-outils-ia-google-gratuits-dm': 47,
  'lm-dm': 46,
  'guide-claude-cowork-dm': 45,
  'audit-instagram-avec-claude-fr-dm': 44,
  'graph-dm-dm': 37,
  'cowork-dm': 3,
  'prompts-ia': Number(process.env.BREVO_TEMPLATE_PROMPTS_IA ?? '0'),
  'auto-post-guide': Number(process.env.BREVO_TEMPLATE_AUTO_POST_GUIDE ?? '0'),
  'contenu-dm': 7,
  'audit-dm': 8,
  'fable-dm': 9,
  'photo-dm': 10,
  'codex-dm': 11,
  'stack-dm': 12,
  'argent-dm': 13,
  'skill-dm': 14,
  'canva-dm': 15,
  'video-dm': 19,
  'setup-dm': 20,
  'design-dm': 21,
  'fable2-dm': 22,
  'video2-dm': 30,
}

type BrevoContactPayload = {
  email: string
  campaigns: string[]
  socialHandle?: string | null
  firstName?: string | null
  unsubscribed?: boolean
}

export async function upsertBrevoContact({ email, campaigns, socialHandle, firstName, unsubscribed }: BrevoContactPayload) {
  const apiKey = getApiKey()
  if (!apiKey) return

  // Plus d'ajout à la liste séquence : c'est notre cron qui déroule la séquence
  // désormais. Un désinscrit qui redemande une ressource la reçoit (envoi
  // transactionnel unitaire) mais n'est remis dans aucune liste.
  const listIds = unsubscribed ? [] : [process.env.BREVO_LIST_ID].map(Number).filter(Boolean)
  const attributes: Record<string, string> = {
    CAMPAIGNS: campaigns.join(','),
  }
  const unsubToken = createUnsubscribeToken(email)
  if (unsubToken) attributes.UNSUB_TOKEN = unsubToken
  if (socialHandle) attributes.SOCIAL_HANDLE = socialHandle
  if (firstName) attributes.PRENOM = firstName

  const body: Record<string, unknown> = {
    email,
    attributes,
    updateEnabled: true,
  }
  if (listIds.length) body.listIds = listIds

  const res = await fetch(`${BREVO_API}/contacts`, {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({}))
    console.error('Brevo upsert error:', err)
  }
}

// Récupère tous les emails désabonnés (emailBlacklisted) de Brevo, en minuscules.
// Source de vérité RGPD : Brevo gère le lien de désinscription légal dans les emails.
export async function getBlacklistedEmails(): Promise<Set<string>> {
  const apiKey = getApiKey()
  const result = new Set<string>()
  if (!apiKey) return result

  const limit = 1000
  let offset = 0

  while (true) {
    const res = await fetch(
      `${BREVO_API}/contacts?limit=${limit}&offset=${offset}`,
      { headers: { 'api-key': apiKey, Accept: 'application/json' } },
    )
    if (!res.ok) {
      console.error('Brevo list contacts error:', await res.text().catch(() => ''))
      break
    }
    const data = (await res.json()) as {
      contacts?: { email?: string; emailBlacklisted?: boolean }[]
    }
    const contacts = data.contacts ?? []
    for (const c of contacts) {
      if (c.emailBlacklisted && c.email) result.add(c.email.toLowerCase())
    }
    if (contacts.length < limit) break
    offset += limit
  }

  return result
}

// Désinscription : entrée dans la liste « Désinscrits » (condition de sortie du workflow),
// sortie de la liste séquence, tags vidés, blacklist Brevo.
// La blacklist ne suffit pas : les emails du workflow partent en transactionnel et
// l'ignorent. Seule l'appartenance à la liste « Désinscrits » éjecte du workflow.
export async function unsubscribeBrevoContact(email: string) {
  const apiKey = getApiKey()
  if (!apiKey) return

  const headers = { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' }

  const addRes = await fetch(`${BREVO_API}/contacts/lists/${getUnsubscribedListId()}/contacts/add`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ emails: [email] }),
  })
  // 400 = contact déjà dans la liste, 404 = contact inconnu de Brevo : sans gravité
  if (!addRes.ok && ![400, 404].includes(addRes.status)) {
    console.error('Brevo unsubscribed-list add error:', await addRes.text().catch(() => ''))
  }

  const removeRes = await fetch(`${BREVO_API}/contacts/lists/${getSequenceListId()}/contacts/remove`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ emails: [email] }),
  })
  // 400 = contact déjà hors de la liste, 404 = contact inconnu de Brevo : sans gravité
  if (!removeRes.ok && ![400, 404].includes(removeRes.status)) {
    console.error('Brevo list remove error:', await removeRes.text().catch(() => ''))
  }

  const updateRes = await fetch(`${BREVO_API}/contacts/${encodeURIComponent(email)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ attributes: { CAMPAIGNS: '' }, emailBlacklisted: true }),
  })
  if (!updateRes.ok && updateRes.status !== 404) {
    console.error('Brevo blacklist error:', await updateRes.text().catch(() => ''))
  }
}

// Retire l'adresse de la liste de blocage transactionnelle (lien de désinscription d'un mail
// Brevo, plainte, hard bounce) : tant qu'elle y est, Brevo accepte l'envoi puis le jette sans erreur.
// Renvoie true si l'adresse était bloquée.
export async function unblockTransactionalContact(email: string): Promise<boolean> {
  const apiKey = getApiKey()
  if (!apiKey) return false

  const res = await fetch(`${BREVO_API}/smtp/blockedContacts/${encodeURIComponent(email)}`, {
    method: 'DELETE',
    headers: { 'api-key': apiKey, Accept: 'application/json' },
  })
  if (res.status === 404) return false
  if (!res.ok) {
    console.error('Brevo unblock error:', email, await res.text().catch(() => ''))
    return false
  }
  return true
}

async function sendTemplate(email: string, templateId: number, params?: Record<string, string>): Promise<boolean> {
  const apiKey = getApiKey()
  if (!apiKey) return false

  const res = await fetch(`${BREVO_API}/smtp/email`, {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ to: [{ email }], templateId, ...(params ? { params } : {}) }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    console.error('Brevo send email error:', templateId, email, err)
    return false
  }
  return true
}

export function hasCampaignTemplate(campaign: string): boolean {
  return Object.hasOwn(CAMPAIGN_TEMPLATES, campaign) && CAMPAIGN_TEMPLATES[campaign] > 0
}

// Bascule du 30/11/2026 : tout guide « -ap » créé après le modèle 105 ouvre la pop-up Spark et arrive sur l'accueil.
// Les guides d'avant gardent la landing Auto-Post. (n8n crée les modèles dans l'ordre, donc leur numéro ne fait que monter.)
const LAST_AUTO_POST_LANDING_TEMPLATE = 105

export function usesSparkGate(campaign: string): boolean {
  return campaign.endsWith('-ap') && (CAMPAIGN_TEMPLATES[campaign] ?? 0) > LAST_AUTO_POST_LANDING_TEMPLATE
}

export async function sendCampaignEmail(email: string, campaign: string): Promise<boolean> {
  const templateId = CAMPAIGN_TEMPLATES[campaign]
  if (!templateId) {
    console.error(`No Brevo template configured for campaign: ${campaign}`)
    return false
  }
  // `params.CAMPAIGN` = le slug : le modèle des guides Auto-Post s'en sert pour garder la vidéo d'origine dans le lien vers la landing (utm_campaign).
  // Les autres modèles ne l'utilisent pas : Brevo l'ignore.
  // A/B (lib/ab-variants.ts) : variante choisie pour cet abonné, la A si elle échoue.
  const chosen = await pickVariant(email, templateId)
  if (chosen === templateId) return sendTemplate(email, templateId, { CAMPAIGN: campaign })
  return (await sendTemplate(email, chosen, { CAMPAIGN: campaign })) || sendTemplate(email, templateId, { CAMPAIGN: campaign })
}

// Étape de séquence (lib/sequence.ts) : le booléen évite de faire avancer le
// compteur d'étape d'un contact dont l'email n'est pas parti.
// A/B (lib/ab-variants.ts) : la variante choisie pour cet abonné ; si elle échoue, la variante A (rien n'est parti, donc pas de doublon).
// `group` : pour la séquence de bienvenue, le premier mail et la date d'entrée de la personne (même version des 5 mails).
export async function sendSequenceEmail(email: string, templateId: number, group?: { firstTemplateId: number; startedAt: string | null }): Promise<boolean> {
  const chosen = await pickVariant(email, templateId, group)
  if (chosen === templateId) return sendTemplate(email, templateId)
  return (await sendTemplate(email, chosen)) || sendTemplate(email, templateId)
}

// Liste d'attente Claude to Client : ajoute le contact à une liste dédiée, sans toucher
// à ses attributs CAMPAIGNS ni l'inscrire dans la liste générale (pas de séquence).
export async function addContactToList(email: string, listId: number) {
  const apiKey = getApiKey()
  if (!apiKey || !listId) return

  const res = await fetch(`${BREVO_API}/contacts`, {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, listIds: [listId], updateEnabled: true }),
  })

  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({}))
    console.error('Brevo list add error:', err)
  }
}
