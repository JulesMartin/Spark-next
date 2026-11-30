# 11/11/2026 — Guide Auto-Post jamais reçu : adresse bloquée côté Brevo

## Demandé

Jules a testé la capture du guide `moneyprinter-turbo-ta-video-ia-prete-en-une-lig-ap` depuis
`https://auto-post.jules-api.com/?c=moneyprinter-turbo-ta-video-ia-prete-en-une-lig-ap&utm_source=instagram&…`
avec sa propre adresse, déjà présente dans Supabase. Le mail n'est jamais arrivé, ni dans la boîte
de réception ni ailleurs. Il soupçonnait que c'était parce que l'adresse était déjà en base.

## Diagnostic

- **Ce n'était pas lié à l'adresse déjà en base.** Pour un guide `-ap` (campagne avec config, sans
  séquence propre), `/api/capture` appelle `sendCampaignEmail` à chaque demande, même si le contact
  a déjà cette campagne.
- La capture a bien eu lieu : la campagne a été ajoutée à `campaigns` dans `email_subscribers`.
- Le modèle Brevo 77 (« 🎁 Ta ressource est là! ») est actif. Brevo a accepté la demande, donc
  aucune erreur côté site ni dans les logs Vercel.
- Les événements transactionnels Brevo (`/v3/smtp/statistics/events?email=…`) montrent `requests`
  puis `blocked` à 19:15:55. Même chose pour les mails de séquence 27 (09/11) et 28 (10/11).
- Cause : l'adresse était dans la **liste de blocage transactionnelle** de Brevo
  (`/v3/smtp/blockedContacts`), motif `unsubscribedViaEmail`, depuis le 27/09/2026 11:52, pour
  l'expéditeur `contact1@jules-api.xyz`.
- Cette liste est invisible ailleurs : Supabase disait `unsubscribed: false` et le contact Brevo
  `emailBlacklisted: false`. Ni `sync-sheet` ni le reste du code ne la lisent.
- Les autres envois marchaient : sur 2 jours, au moins 100 `delivered` (plafond de la requête) et
  28 `blocked`, tous des adresses désinscrites de la même façon.

**Hypothèse non confirmée** : le motif `unsubscribedViaEmail` vient d'un clic sur un lien de
désinscription géré par Brevo (lien natif ou en-tête List-Unsubscribe de Gmail), pas sur notre
page `/desinscription`. Notre page aurait mis `unsubscribed = true` dans Supabase et
`emailBlacklisted = true` dans Brevo, et aucun des deux n'était posé.

## Fait

1. **Adresse de Jules débloquée à la main** par l'API :
   `DELETE /v3/smtp/blockedContacts/{email}` a répondu 204, et un second appel 404 (« Email does
   not exist »), ce qui confirme qu'elle n'y est plus. Son profil Supabase **n'a pas** été passé en
   `unsubscribed` : il continue de recevoir la séquence de bienvenue. Les mails 27 et 28 bloqués
   ont été comptés comme envoyés (Brevo avait accepté la requête) et ne seront pas renvoyés.
2. **Correction du code** (commit `3658401`, poussé sur `main`, déployé en production
   `dpl_5jb4zm9FRqVvxrzASjUH19rNhavX`, statut READY) :
   - `lib/brevo.ts` : nouvelle fonction `unblockTransactionalContact(email)`. Elle appelle
     `DELETE /smtp/blockedContacts/{email}` et renvoie `true` si l'adresse était bloquée (204),
     `false` si elle ne l'était pas (404) ou en cas d'erreur (loguée).
   - `app/api/capture/route.ts` : avant tout envoi de ressource (`willSend = !!config || isNewCampaign`),
     la route débloque l'adresse. Si elle était bloquée (`wasBlocked`), le contact est traité comme
     désinscrit : `unsubscribed = true` + `unsubscribed_at` dans Supabase (insert ou update), pas de
     `sequence_started_at`, pas de liste Brevo.
   - Seuls ces deux fichiers sont dans le commit. Les modifications « atelier » en cours sont restées
     en local, sans commit.

## Décisions

- **Débloquer plutôt qu'afficher un message.** Deux options ont été proposées à Jules :
  (1) débloquer avant d'envoyer le guide demandé, (2) détecter le blocage et afficher « tu t'es
  désinscrit, écris-nous ». Jules a choisi la (1).
- **Un blocage vaut désinscription.** Débloquer sans rien de plus aurait relancé la séquence de
  bienvenue chez quelqu'un qui s'était désinscrit, puisque Supabase ignore ce type de désinscription.
  La personne reçoit donc le guide qu'elle vient de demander, et plus rien ensuite. Ça vaut aussi
  pour un blocage pour hard bounce ou plainte, cas jugés rares.
- Brevo n'offre pas de recherche par adresse dans la liste de blocage : on utilise le code de
  réponse du `DELETE` (204 = était bloquée, 404 = ne l'était pas) pour tester et débloquer en un seul appel.

## Vérifié / non vérifié

- Vérifié : le blocage et son motif (API Brevo), le déblocage de l'adresse de Jules (204 puis 404),
  `tsc --noEmit` et `eslint` sans erreur sur les deux fichiers, déploiement production READY.
- **Non vérifié** : le nouveau chemin « adresse bloquée → débloquée → guide reçu → marquée
  désinscrite » n'a pas été testé de bout en bout. La seule adresse de test avait déjà été débloquée
  à la main avant le déploiement.
- **À confirmer par Jules** : qu'après son nouveau test depuis le lien, le guide est bien arrivé.

## Reste à faire / questions ouvertes

- Tester le cas bloqué : désinscrire une adresse de test via un lien Brevo, ou attendre une vraie
  capture d'un désinscrit, puis vérifier dans Supabase (`unsubscribed = true`) et dans les
  événements Brevo (`delivered`).
- Les crons de séquence (`lib/sequence.ts`, `lib/campaign-sequence.ts`) ne voient pas la liste de
  blocage transactionnelle : ils continuent d'envoyer aux désinscrits par lien Brevo. Brevo bloque
  ces envois, mais l'étape est comptée comme envoyée et le plafond quotidien consommé. Piste :
  propager cette liste vers Supabase dans l'étape A de `sync-sheet`, comme la blacklist (non fait).
- `/api/subscribe` (`/prompts-ia`) n'envoie pas de modèle, donc il n'est pas concerné.

## Commandes utiles

```bash
# Événements transactionnels d'une adresse (clé dans .env.local, ligne BREVO_API_KEY="…" # commentaire)
BK=$(grep -E '^BREVO_API_KEY=' .env.local | sed -E 's/^BREVO_API_KEY="([^"]*)".*/\1/')
curl -s "https://api.brevo.com/v3/smtp/statistics/events?email=ADRESSE&limit=20&sort=desc" -H "api-key: $BK"

# Liste de blocage transactionnelle (paginer avec offset, pas de filtre par adresse)
curl -s "https://api.brevo.com/v3/smtp/blockedContacts?limit=100&offset=0" -H "api-key: $BK"

# Débloquer une adresse (204 = débloquée, 404 = n'était pas bloquée)
curl -s -X DELETE "https://api.brevo.com/v3/smtp/blockedContacts/ADRESSE_ENCODEE" -H "api-key: $BK"
```

Piège : `source .env.local` échoue (ligne 8 `RESEND_FROM_EMAIL=Spark <…>` sans guillemets), et la
ligne `BREVO_API_KEY` porte un commentaire après la valeur. Il faut extraire la valeur entre
guillemets, sinon Brevo répond « Key not found ».
