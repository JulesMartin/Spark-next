import { createSign } from 'crypto'

// Onglet et schéma du Google Sheet (backup de email_subscribers).
// Colonnes : A email | B campaigns | C social_handle | D first_seen | E last_updated | F unsubscribed | G phone | H first_name
export const SHEET_TAB = 'Liste mails - page de capture'
export const SHEET_RANGE = `${SHEET_TAB}!A:H`

function base64url(data: string | Buffer): string {
  const buf = typeof data === 'string' ? Buffer.from(data) : data
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

export async function getSheetAccessToken(): Promise<string | null> {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_KEY) return null
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY) as {
    client_email: string
    private_key: string
  }

  const now = Math.floor(Date.now() / 1000)
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = base64url(JSON.stringify({
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }))

  const sign = createSign('RSA-SHA256')
  sign.update(`${header}.${payload}`)
  const signature = base64url(sign.sign(credentials.private_key))
  const jwt = `${header}.${payload}.${signature}`

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  })
  const data = (await res.json()) as { access_token?: string }
  return data.access_token ?? null
}

function sheetId() {
  return process.env.GOOGLE_SHEETS_ID
}

export async function readSheet(token: string, range = SHEET_RANGE): Promise<string[][]> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId()}/values/${encodeURIComponent(range)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) throw new Error(`readSheet ${res.status}: ${await res.text()}`)
  const { values } = (await res.json()) as { values?: string[][] }
  return values ?? []
}

// Ajoute des lignes en fin de feuille — ne touche jamais l'existant.
export async function appendRows(token: string, rows: string[][]): Promise<void> {
  if (rows.length === 0) return
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId()}/values/${encodeURIComponent(SHEET_RANGE)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: rows }),
    },
  )
  if (!res.ok) throw new Error(`appendRows ${res.status}: ${await res.text()}`)
}

// Met à jour des cellules ciblées en un seul appel (ex. colonne unsubscribed).
export async function batchUpdateCells(
  token: string,
  data: { range: string; values: string[][] }[],
): Promise<void> {
  if (data.length === 0) return
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId()}/values:batchUpdate`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ valueInputOption: 'RAW', data }),
    },
  )
  if (!res.ok) throw new Error(`batchUpdateCells ${res.status}: ${await res.text()}`)
}

// ——— Une ligne par abonné : mêmes règles pour la capture (tout de suite) et le cron (rattrapage quotidien) ———

export const SUBSCRIBER_COLUMNS = 'email, campaigns, source, social_handle, created_at, unsubscribed, phone, first_name'

export type SheetSubscriber = {
  email: string
  campaigns: string[] | null
  source: string | null
  social_handle: string | null
  created_at: string
  unsubscribed: boolean | null
  phone: string | null
  first_name: string | null
}

export type SheetRow = { row: number; campaigns: string; handle: string; unsub: string; phone: string; firstName: string }

// Quelques anciens contacts n'ont que `source` : sans ce repli, leur guide n'apparaît pas dans le Sheet.
export function subscriberCampaigns(s: Pick<SheetSubscriber, 'campaigns' | 'source'>): string {
  if (s.campaigns?.length) return s.campaigns.join(',')
  return s.source ?? ''
}

// Email (minuscules) → ligne du Sheet (1 = en-tête). En cas de doublon, la dernière ligne gagne.
export function indexSheetRows(values: string[][]): Map<string, SheetRow> {
  const map = new Map<string, SheetRow>()
  values.forEach((r, i) => {
    const email = (r[0] ?? '').toLowerCase().trim()
    if (!email || email === 'email') return
    map.set(email, {
      row: i + 1,
      campaigns: r[1] ?? '',
      handle: r[2] ?? '',
      unsub: r[5] ?? '',
      phone: r[6] ?? '',
      firstName: r[7] ?? '',
    })
  })
  return map
}

// Ce qu'il faut écrire pour un abonné : une ligne à ajouter, ou les cellules qui ont changé.
export function planSheetWrite(
  s: SheetSubscriber,
  existing: SheetRow | undefined,
  now: string,
): { append: string[] | null; updates: { range: string; values: string[][] }[] } {
  const campaigns = subscriberCampaigns(s)
  const phone = s.phone ?? ''
  const firstName = s.first_name ?? ''
  if (!existing) {
    const unsub = s.unsubscribed ? 'TRUE' : ''
    return { append: [s.email, campaigns, s.social_handle ?? '', s.created_at, now, unsub, phone, firstName], updates: [] }
  }

  const updates: { range: string; values: string[][] }[] = []
  const set = (column: string, value: string) => updates.push({ range: `${SHEET_TAB}!${column}${existing.row}`, values: [[value]] })
  if (s.unsubscribed && existing.unsub !== 'TRUE') set('F', 'TRUE')
  // Backfill : téléphone/prénom/campagnes ajoutés ou modifiés après le premier import du contact
  if (campaigns !== existing.campaigns) set('B', campaigns)
  // Pseudo arrivé après coup : seulement si la case est vide, jamais par-dessus une valeur du Sheet
  if (s.social_handle && !existing.handle.trim()) set('C', s.social_handle)
  if (phone !== existing.phone) set('G', phone)
  if (firstName !== existing.firstName) set('H', firstName)
  if (updates.length) set('E', now)
  return { append: null, updates }
}

// Écrit un abonné dans le Sheet : sa ligne est mise à jour (les colonnes de PowerDialer, à droite, restent
// avec lui), sinon une ligne est ajoutée en bas.
export async function writeSubscriberToSheet(s: SheetSubscriber): Promise<void> {
  const token = await getSheetAccessToken()
  if (!token) return
  const existing = indexSheetRows(await readSheet(token)).get(s.email.toLowerCase().trim())
  const { append, updates } = planSheetWrite(s, existing, new Date().toISOString())
  if (append) await appendRows(token, [append])
  await batchUpdateCells(token, updates)
}
