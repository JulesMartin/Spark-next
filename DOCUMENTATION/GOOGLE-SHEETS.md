# Google Sheets — Backup emails

Chaque inscription via `/api/capture` et `/api/subscribe` est recopiée dans la Google Sheet juste après la réponse (`after()` → `lib/subscriber-sheet.ts`) : sa ligne est mise à jour, sinon ajoutée en bas. Si Sheets échoue, l'inscription Supabase + Brevo n'est pas touchée et le cron quotidien `/api/cron/sync-sheet` (10 h à Paris en hiver) rattrape. Les deux utilisent les mêmes règles (`planSheetWrite`, `lib/google-sheets.ts`). Contact sans `campaigns` : la colonne B reprend `source`.

## Structure de la Sheet

| A — email | B — campaigns | C — social_handle | D — first_seen | E — last_updated | F — unsubscribed | G — phone | H — first_name |
|---|---|---|---|---|---|---|---|
| test@test.com | cowork-dm | @test | 2026-06-14T... | 2026-07-08T... | | 0612345678 | Jules |

Nom de l'onglet attendu : **`Liste mails - page de capture`** (voir `SHEET_TAB` dans `lib/google-sheets.ts`)

La colonne H (`first_name`) doit être ajoutée manuellement dans la Sheet existante — ni la capture ni le cron ne modifient l'en-tête. Les colonnes à partir de I (notes, appels) sont à PowerDialer : jamais écrites par le site.

## Variables d'environnement requises

```
GOOGLE_SHEETS_ID=<ID dans l'URL de la Sheet>
GOOGLE_SERVICE_ACCOUNT_KEY='{"type":"service_account",...}'   ← JSON complet, guillemets simples obligatoires
```

## Service account Google Cloud

- **Projet** : celui créé sur console.cloud.google.com
- **Compte de service** : `spark-sheets-writer@<projet>.iam.gserviceaccount.com`
- **API activée** : Google Sheets API
- **Permission sur la Sheet** : compte de service ajouté en tant qu'Éditeur via "Partager"

## Fichiers modifiés

- `lib/google-sheets.ts` — helper JWT + appel REST Sheets API (zéro dépendance npm)
- `app/api/capture/route.ts` — `after(() => copyCaptureToSheet(email))` avant les envois de mail
- `app/api/subscribe/route.ts` — idem
- `lib/subscriber-sheet.ts` — relit l'abonné dans Supabase puis l'écrit

## Keep-alive Supabase

- `app/api/keepalive/route.ts` — ping Supabase (count `email_subscribers`)
- `vercel.json` — cron toutes les 72h (`0 9 */3 * *`) pour éviter la mise en pause du free tier
