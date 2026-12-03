import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getBlacklistedEmails } from '@/lib/brevo'
import { getDailyCap, runSequence } from '@/lib/sequence'
import { runCampaignSequences, type CampaignSequenceResult } from '@/lib/campaign-sequence'
import {
  SHEET_TAB,
  getSheetAccessToken,
  readSheet,
  appendRows,
  batchUpdateCells,
} from '@/lib/google-sheets'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Subscriber = {
  email: string
  campaigns: string[] | null
  social_handle: string | null
  created_at: string
  unsubscribed: boolean
  phone: string | null
  first_name: string | null
}

async function fetchAllSubscribers(
  supabase: ReturnType<typeof createServiceClient>,
): Promise<Subscriber[]> {
  const all: Subscriber[] = []
  const pageSize = 1000
  let from = 0
  while (true) {
    const { data, error } = await supabase
      .from('email_subscribers')
      .select('email, campaigns, social_handle, created_at, unsubscribed, phone, first_name')
      .order('created_at', { ascending: true })
      .range(from, from + pageSize - 1)
    if (error) throw new Error(`Supabase select: ${error.message}`)
    const rows = (data ?? []) as Subscriber[]
    all.push(...rows)
    if (rows.length < pageSize) break
    from += pageSize
  }
  return all
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()

  // --- Étape A : Brevo (source de vérité désabo) → Supabase ---
  let newlyUnsubscribed = 0
  const blacklist = await getBlacklistedEmails()
  if (blacklist.size > 0) {
    const subs = await fetchAllSubscribers(supabase)
    const toMark = subs
      .filter(s => !s.unsubscribed && blacklist.has(s.email.toLowerCase()))
      .map(s => s.email)
    const batchSize = 200
    for (let i = 0; i < toMark.length; i += batchSize) {
      const batch = toMark.slice(i, i + batchSize)
      const { error } = await supabase
        .from('email_subscribers')
        .update({ unsubscribed: true, unsubscribed_at: new Date().toISOString() })
        .in('email', batch)
      if (error) throw new Error(`Supabase update unsubscribed: ${error.message}`)
    }
    newlyUnsubscribed = toMark.length
  }

  // --- Étape A bis : séquence de bienvenue (remplace le workflow Brevo) ---
  // Après la synchro de la blacklist, donc sur des désinscriptions à jour.
  const sequence = await runSequence(blacklist)

  // --- Étape A ter : séquences de campagne, sur ce qu'il reste du plafond quotidien ---
  // Une panne ici (table pas encore créée…) ne doit pas bloquer la synchro du Sheet.
  let campaignSequences: CampaignSequenceResult | { error: string }
  try {
    campaignSequences = await runCampaignSequences(blacklist, getDailyCap() - sequence.sent)
  } catch (error) {
    console.error('Campaign sequences error:', error)
    campaignSequences = { error: error instanceof Error ? error.message : 'unknown' }
  }

  // --- Étape B : Supabase → Sheet (append-only + maj du flag unsubscribed) ---
  const token = await getSheetAccessToken()
  if (!token) {
    return NextResponse.json({ ok: true, newlyUnsubscribed, sequence, campaignSequences, sheet: 'skipped (no token)' })
  }

  const subscribers = await fetchAllSubscribers(supabase)
  const sheetRows = await readSheet(token)

  // Map email (lowercase) → { row (1-based), campaigns, unsub, phone, firstName }
  const sheetMap = new Map<string, { row: number; campaigns: string; handle: string; unsub: string; phone: string; firstName: string }>()
  sheetRows.forEach((r, i) => {
    const email = (r[0] ?? '').toLowerCase().trim()
    if (!email || email === 'email') return
    sheetMap.set(email, {
      row: i + 1,
      campaigns: r[1] ?? '',
      handle: r[2] ?? '',
      unsub: r[5] ?? '',
      phone: r[6] ?? '',
      firstName: r[7] ?? '',
    })
  })

  const now = new Date().toISOString()
  const newRows: string[][] = []
  const flagUpdates: { range: string; values: string[][] }[] = []

  for (const s of subscribers) {
    const key = s.email.toLowerCase().trim()
    const campaigns = (s.campaigns ?? []).join(',')
    const phone = s.phone ?? ''
    const firstName = s.first_name ?? ''
    const unsub = s.unsubscribed ? 'TRUE' : ''
    const existing = sheetMap.get(key)
    if (!existing) {
      newRows.push([s.email, campaigns, s.social_handle ?? '', s.created_at, now, unsub, phone, firstName])
      continue
    }

    let rowChanged = false
    if (s.unsubscribed && existing.unsub !== 'TRUE') {
      flagUpdates.push({ range: `${SHEET_TAB}!F${existing.row}`, values: [['TRUE']] })
      rowChanged = true
    }
    // Backfill : téléphone/prénom/campagnes ajoutés ou modifiés après le premier import du contact
    if (campaigns !== existing.campaigns) {
      flagUpdates.push({ range: `${SHEET_TAB}!B${existing.row}`, values: [[campaigns]] })
      rowChanged = true
    }
    // Pseudo arrivé après coup : seulement si la case est vide, jamais par-dessus une valeur du Sheet
    if (s.social_handle && !existing.handle.trim()) {
      flagUpdates.push({ range: `${SHEET_TAB}!C${existing.row}`, values: [[s.social_handle]] })
      rowChanged = true
    }
    if (phone !== existing.phone) {
      flagUpdates.push({ range: `${SHEET_TAB}!G${existing.row}`, values: [[phone]] })
      rowChanged = true
    }
    if (firstName !== existing.firstName) {
      flagUpdates.push({ range: `${SHEET_TAB}!H${existing.row}`, values: [[firstName]] })
      rowChanged = true
    }
    if (rowChanged) {
      flagUpdates.push({ range: `${SHEET_TAB}!E${existing.row}`, values: [[now]] })
    }
  }

  await appendRows(token, newRows)
  await batchUpdateCells(token, flagUpdates)

  return NextResponse.json({
    ok: true,
    newlyUnsubscribed,
    sequence,
    campaignSequences,
    appended: newRows.length,
    flagsUpdated: flagUpdates.length,
    sheetTotal: sheetMap.size + newRows.length,
  })
}
