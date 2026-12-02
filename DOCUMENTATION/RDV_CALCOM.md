# Prise d'appel : cal.com, relances, PostHog

Mis en place le 02/12/2026, en ligne le 02/12 (fusion de `rdv-calcom` dans `main`). Test de bout en bout réussi le 02/12 sur la version d'essai Vercel (réservation, e-mail, SMS).

## Le parcours

1. « Réserver un appel » (`components/public/BookLink.tsx`) mène à `/reserver`. Le clic envoie `rdv_clic`.
2. `/reserver` affiche le calendrier cal.com (`components/reserver/CalEmbed.tsx`). Si le script ne charge pas : lien direct vers cal.com.
3. cal.com : type « Appel découverte (30 min) », adresse `30min` inchangée. Aujourd'hui et les 3 jours suivants seulement. Deux questions obligatoires : `projet` et `activite`.
4. cal.com prévient n8n (workflow « RDV cal.com - Relances e-mail + PostHog »), qui envoie les e-mails par Brevo.

## Les e-mails (n8n, nœud « Préparer » pour les textes)

| E-mail | Quand |
|---|---|
| Confirmation (« réponds OK ») | à la réservation |
| Rappel 24 h | seulement si le RDV est dans plus de 26 h |
| Rappel 1 h | seulement si le RDV est dans plus de 1 h 15 |
| On s'est ratés | quand Jules marque la personne absente dans cal.com (une fois, à l'adresse notée à la réservation) |

- Le statut de chaque RDV est noté dans la table n8n « RDV cal.com » et relu avant chaque rappel : annulé ou déplacé = pas de rappel. Un message reçu deux fois est ignoré.
- Expéditeur `contact@jules-api.com`, réponses sur `contact@jules-api.xyz` : **jules-api.com n'a pas de boîte de réception** (aucun MX), une réponse envoyée là se perd.
- L'adresse du webhook n8n contient une partie aléatoire qui sert de protection : ne pas la publier. La signature de cal.com (`X-Cal-Signature-256`) n'est pas encore vérifiée.
- Dans les e-mails, seuls les liens de visio Google Meet et cal.com sont acceptés.

## PostHog (projet 317893)

| Événement | Envoyé par | Propriétés |
|---|---|---|
| `rdv_clic` | site | `page_origine`, `emplacement` |
| `rdv_calendrier_vu` | site | idem |
| `rdv_calendrier_erreur` | site | idem + `raison` |
| `rdv_formulaire_envoye` | site | idem + `rdv_uid`, `rdv_debut` |
| `rdv_reserve`, `rdv_deplace`, `rdv_annule`, `rdv_absent` | n8n | `rdv_uid`, `rdv_debut`, `delai_heures` |

- Lien entre les deux : à la réservation, le site fait `posthog.alias('rdv_<uid>')` et n8n envoie ses événements avec l'identifiant `rdv_<uid>`.
- Les réponses aux questions, le nom et l'e-mail ne sont jamais envoyés à PostHog par ce suivi.
- Limite : un RDV déplacé reçoit un nouvel `uid`, non relié au visiteur (`rdv_ancien_uid` donne l'ancien). Les réservations faites directement sur cal.com (liens FewChat) n'ont que les événements n8n.
- Les versions d'essai Vercel n'envoient pas dans ce projet tant que `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` en Preview pointe vers l'ancien projet : vérifier le suivi du site en production.
- Vérifié en production le 02/12 (`rdv_clic` puis `rdv_calendrier_vu`). PostHog ignore les navigateurs pilotés (`navigator.webdriver`) : à masquer pour un essai automatique.
- Graphiques : « Appels : du clic au RDV réservé » (`YJwM5tYM`) et « Appels : réservés, déplacés, annulés, absents » (`EYxJGbLe`).
