# PostHog : où sont les données du site et de la landing

Mis à jour le 11/11/2026.

## La situation

Deux comptes PostHog (région EU), deux projets :

| Projet | Compte PostHog | Clé (`phc_…`) | Qui envoie |
|---|---|---|---|
| **« Default project »** (id `317893`), organisation « Spark » | `contact@jules-api.xyz` | `phc_vm5u…` | Landing `auto-post.jules-api.com` (`assets/js/analytics-config.js` + `track.js`, dépôt `landing-cc-auto`) |
| **« Spark Website »** | l'autre compte de Jules (adresse perso) | `phc_wzkEZR…` | Site `jules-api.com` (`instrumentation-client.ts`, `lib/posthog-server.ts`), jusqu'au changement ci-dessous |

Replays de la landing : https://eu.posthog.com/project/317893/replay, en étant connecté avec `contact@jules-api.xyz`. Filtres utiles :
- « Visited page » contient `auto-post.jules-api.com` : seulement la landing ;
- « Visited page » contient `utm_medium=capture` : seulement les visiteurs arrivés par un guide `-ap`.
- Les sessions avec `mcp_token=` dans l'URL sont des ouvertures d'outils par Claude (MCP PostHog), pas des visiteurs.

## Ce qui s'est passé le 11/11

- **Demande de Jules** : dans PostHog, il ne voyait que les sessions de `jules-api.com/capture`, alors qu'il veut surtout voir les visiteurs de la landing `auto-post.jules-api.com/?c=…-ap&utm_source=instagram&utm_medium=capture…`, et les deux pages à la fois.
- **Cause** : rien ne manque, il regardait « Spark Website ». La landing est bien suivie et enregistrée dans « Default project » (vérifié par le MCP PostHog le 11/11 : 90 à 290 pages vues de la landing par jour du 06 au 11/11, replays de `?c=moneyprinter-turbo-…-ap` et `?c=9-depots-github-…-ap` du jour même). Jules ne voyait pas ce projet parce qu'il est sur l'autre compte (il a d'abord cru qu'il avait été supprimé).
- **Décision (recommandée, à finir par Jules)** : faire envoyer aussi le site dans « Default project », pour avoir `/capture` et la landing au même endroit. L'historique de « Spark Website » reste consultable, mais il ne reçoit plus rien de nouveau.

## Fait

- `.env.local` : `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` passé à la clé de la landing (`phc_vm5u…`). Ce n'est pas un secret : elle est déjà publique dans le code de la landing.
- **Vercel : pas fait.** La modification par Claude a été refusée par les permissions (écriture de variable d'environnement).

## Reste à faire (Jules)

1. **Vercel**, projet `spark-next` → Settings → Environment Variables → `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` = `phc_vm5uPSVXxqRD5cJHUq44N7x4zQbc232fbbSiaHppSo7A` (Production + Preview).
   - Piège : la variable était en type **Sensitive**, et Vercel refuse « Sensitive » pour un nom en `NEXT_PUBLIC_` (« Remove the public framework prefix… change the variable to Config »). La mettre en type **Config**. Si le type ne se change pas, supprimer la variable et la recréer en Config.
   - `NEXT_PUBLIC_POSTHOG_HOST` (`https://eu.i.posthog.com`) ne change pas.
2. **Redeploy** le dernier déploiement : la clé est intégrée au build (variable `NEXT_PUBLIC_`).
3. **PostHog** : depuis `contact@jules-api.xyz`, Settings → Organization → Members → inviter l'autre adresse de Jules, pour voir les deux organisations depuis un seul compte.
4. Si Jules choisit finalement de garder deux projets : remettre l'ancienne clé `phc_wzkEZR…` dans `.env.local`.

## Non vérifié

- Que le site envoie bien dans « Default project » après le redéploiement (à regarder : événements `$pageview` sur `jules-api.com/capture` et `email_captured` côté serveur dans le projet 317893).
- Le changement de type de variable dans Vercel (seulement d'après le message rapporté par Jules).

## Limite connue

`/capture` (`jules-api.com`) et la landing (`auto-post.jules-api.com`) sont sur deux domaines : un même visiteur y a deux identifiants et deux sessions. Ils sont reliés seulement s'il donne son e-mail (`identify(email)` dans `CaptureForm.tsx` côté site, dans `capture-popup.js` côté landing). Idée proposée, non faite : passer l'identifiant PostHog du site dans l'URL de redirection vers la landing (`app/capture/page.tsx`, `lib/campaigns.ts`), et l'utiliser comme `bootstrap.distinctID` dans `track.js`.
