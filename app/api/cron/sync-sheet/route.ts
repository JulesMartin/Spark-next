import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getBlacklistedEmails } from '@/lib/brevo'
import { getDailyCap, runSequence } from '@/lib/sequence'
import { runCampaignSequences, type CampaignSequenceResult } from '@/lib/campaign-sequence'
import {
  SUBSCRIBER_COLUMNS,
  getSheetAccessToken,
  readSheet,
  appendRows,
  batchUpdateCells,
  indexSheetRows,
  planSheetWrite,
  type SheetSubscriber,
} from '@/lib/google-sheets'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

async function fetchAllSubscribers(
  supabase: ReturnType<typeof createServiceClient>,
): Promise<SheetSubscriber[]> {
  const all: SheetSubscriber[] = []
  const pageSize = 1000
  let from = 0
  while (true) {
    const { data, error } = await supabase
      .from('email_subscribers')
      .select(SUBSCRIBER_COLUMNS)
      .order('created_at', { ascending: true })
      .range(from, from + pageSize - 1)
    if (error) throw new Error(`Supabase select: ${error.message}`)
    const rows = (data ?? []) as unknown as SheetSubscriber[]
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

  const sheetMap = indexSheetRows(sheetRows)
  const now = new Date().toISOString()
  const newRows: string[][] = []
  const flagUpdates: { range: string; values: string[][] }[] = []

  for (const s of subscribers) {
    const { append, updates } = planSheetWrite(s, sheetMap.get(s.email.toLowerCase().trim()), now)
    if (append) newRows.push(append)
    flagUpdates.push(...updates)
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
