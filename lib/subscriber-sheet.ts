import { createServiceClient } from '@/lib/supabase/service'
import { SUBSCRIBER_COLUMNS, writeSubscriberToSheet, type SheetSubscriber } from '@/lib/google-sheets'

// À lancer dans `after()` juste après une capture : le Sheet est à jour tout de suite (PowerDialer le lit).
// Un échec ne touche jamais l'inscription ; le cron quotidien `/api/cron/sync-sheet` rattrape.
export async function copyCaptureToSheet(email: string): Promise<void> {
  try {
    const { data, error } = await createServiceClient()
      .from('email_subscribers')
      .select(SUBSCRIBER_COLUMNS)
      .eq('email', email)
      .maybeSingle()
    if (error) throw new Error(`Supabase select: ${error.message}`)
    if (data) await writeSubscriberToSheet(data as unknown as SheetSubscriber)
  } catch (error) {
    console.error('Sheet copy error:', error)
  }
}
