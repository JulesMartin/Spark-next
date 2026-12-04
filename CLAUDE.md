# Spark — Claude Code Context

## Qui / Quoi

**Spark** est le site média de Jules Martin, créateur de contenu IA pour les entrepreneurs et TPE. La chaîne YouTube s'appelle **Z-Start-Web** (ID canal : `UCbfucDBGTg_qarA8qJpMe-A`). Le site est à la fois un site éditorial public et un système de capture d'emails + candidatures.

---

## Stack technique

| Couche | Outil |
|---|---|
| Framework | Next.js 15, App Router, TypeScript |
| Style | Tailwind CSS + inline styles (design tokens custom) |
| Base de données + Auth | Supabase (project `emixscupfsvvehjzjykx`) |
| CMS blog | Sanity (project `u7ptqvl2`, dataset `production`) |
| Email automation | Brevo (contacts + envois transactionnels) |
| Email notif candidatures | Resend (domaine vérifié `jules-api.com`) |
| Analytics + replays | PostHog EU (`instrumentation-client.ts`, `lib/posthog-server.ts`) — même projet que la landing Auto-Post, voir `DOCUMENTATION/POSTHOG.md` |
| Déploiement | Vercel |

---

## Architecture des pages publiques

```
/                        → Homepage (RSS YouTube + Hero + Interviews)
/interviews/[slug]       → Détail interview (Supabase table content)
/blog                    → Liste articles (Sanity)
/blog/[slug]             → Détail article (Sanity)
/a-propos                → Page À propos de Jules Martin
/devenir-invite          → Formulaire candidature invité
/prompts-ia              → redirigé vers /#communaute (lead magnet « 233 prompts » retiré le 19/11/2026)
/capture?c=[slug]        → Page de capture générique par campagne
/ressources              → Lien en bio (TikTok) : aperçu vidéo + bouton de chaque guide ; liste tenue par le studio Auto-Post sur Vercel Blob (`lib/ressources.ts`).
/studio                  → Sanity Studio embarqué (Next.js route)
/reserver                → Prise d'appel : calendrier cal.com intégré, relances n8n, suivi PostHog (voir `DOCUMENTATION/RDV_CALCOM.md`)
/skool                   → Liste d'attente Claude to Client (style du hub, CSS isolé `app/skool/skool.css`, réglages dans `lib/waitlist.ts`)
```

---

## Sources de données par page

**Homepage (`/`)** — lit le flux RSS YouTube via `lib/youtube-feed.ts`. `revalidate: 3600`. La première vidéo est "featured", les suivantes vont dans la grille.

**Interviews (`/interviews/[slug]`)** — Supabase table `content`, filtre `type = 'interview'` + `published = true`. Les interviews sont créées depuis le dashboard.

**Blog (`/blog` et `/blog/[slug]`)** — Sanity, type `post`, filtre `status == "published"`. Les drafts sont créés par le workflow "publie [url]".

**Capture (`/capture?c=[slug]`)** — formulaire générique. Le paramètre `c` définit la campagne. Appelle `/api/capture`.

**Prompts IA (`/prompts-ia`)** — retiré le 19/11/2026 (page et formulaire supprimés, redirection vers la communauté). `/api/subscribe` (source `prompts-ia`) reste en place mais plus aucune page ne l'appelle.

**Devenir invité (`/devenir-invite`)** — formulaire candidature. Appelle `/api/candidature`.

---

## Supabase — tables

### `content`
Interviews gérées depuis le dashboard.

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `type` | text | `interview` / `blog` / `post` |
| `title` | text | |
| `slug` | text | unique |
| `description` | text | |
| `body` | text | markdown |
| `youtube_url` | text | |
| `thumbnail_url` | text | |
| `guest_name` | text | |
| `guest_title` | text | |
| `episode_number` | int | |
| `tags` | text[] | |
| `published` | bool | RLS : public lit seulement si true |
| `featured` | bool | épingle en hero |
| `published_at` | timestamptz | |

### `email_subscribers`
Capturés depuis `/capture` (et l'ancien `/prompts-ia`, retiré).

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `email` | text | lowercase, dédupliqué |
| `first_name` | text | requis sur `/capture` et `/prompts-ia` |
| `source` | text | slug campagne (ex: `cowork-dm`, `prompts-ia`) |
| `created_at` | timestamptz | |

### `candidatures`
Soumissions depuis `/devenir-invite`.

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `name` | text | |
| `email` | text | |
| `business_type` | text | |
| `monthly_revenue` | text | |
| `monthly_clients` | text | |
| `motivation` | text | optionnel |
| `ip` | text | rate limiting |
| `created_at` | timestamptz | |

Lien dashboard Supabase : https://supabase.com/dashboard (ouvrir le projet spark-next)

---

## API Routes

| Route | Méthode | Rôle |
|---|---|---|
| `/api/capture` | POST | Capture email campagne → Supabase + Brevo upsert + envoi template |
| `/api/subscribe` | POST | Lead magnet → Supabase + Brevo upsert (sans template) |
| `/api/candidature` | POST | Candidature invité → Supabase + notif email Resend |
| `/api/cron/sequence` | GET | Déclenchement manuel des séquences, bienvenue et campagnes (protégé par `CRON_SECRET`) |
| `/api/webhooks/stripe` | POST | Achat Auto-Post → arrêt des relances (voir `DOCUMENTATION/CAPTURE_AUTO_POST.md`) |
| `/api/waitlist` | POST | Liste d'attente Claude to Client → RPC Supabase `join_claude_to_client_waitlist` (table `claude_to_client_waitlist`) + liste Brevo `BREVO_WAITLIST_LIST_ID` + e-mail Resend |
| `/api/revalidate` | POST | ISR revalidation manuelle (`/` + `/interviews/[slug]` + `/blog/[slug]`) |
| `/api/auth/signout` | POST | Déconnexion Supabase |

---

## Brevo — email automation

Config dans `lib/brevo.ts`.

**`CAMPAIGN_TEMPLATES`** : mappe un slug de campagne → ID template Brevo. Ajouter une ligne ici pour chaque nouvelle campagne.

**Slugs en `-ap`** : guides créés depuis le studio Auto-Post (n8n ajoute la ligne). Pop-up Spark par-dessus l'accueil (`usesSparkGate`, `lib/brevo.ts`), séquence de bienvenue ; 404 sans modèle Brevo. Slug : 50 caractères au plus (`sanitizeCampaign`).

```ts
const CAMPAIGN_TEMPLATES: Record<string, number> = {
  'cowork-dm': 3,   // template "Ressource Cowork DM"
}
```

**Flux `/api/capture`** :
1. Insert dans Supabase `email_subscribers` (si email nouveau)
2. `upsertBrevoContact` → crée/met à jour le contact avec attribut `CAMPAIGN = slug`
3. `sendCampaignEmail` → envoie le template Brevo correspondant au slug

Avant l'envoi, `unblockTransactionalContact` retire l'adresse de la liste de blocage transactionnelle de Brevo. Sans ça, une personne désinscrite par un lien Brevo ne reçoit rien et aucune erreur ne remonte. Si l'adresse était bloquée, elle est marquée `unsubscribed` dans Supabase (voir `DOCUMENTATION/DESINSCRIPTION.md`). Pour diagnostiquer un mail jamais reçu, regarde d'abord les événements Brevo de l'adresse (`blocked` ?).

**Séquence de bienvenue** : elle ne tourne plus dans Brevo Automation mais dans notre cron (`lib/sequence.ts`, appelé par `/api/cron/sync-sheet` chaque jour à 9h). Motif : l'offre gratuite Brevo plafonne à 2 000 contacts uniques entrés en automatisation, compteur qui ne se vide jamais. Les emails restent les templates Brevo 25 → 29, envoyés en transactionnel. Calendrier dans la constante `SEQUENCE`. Seuls les contacts avec `sequence_started_at` non nul sont concernés : ceux capturés avant la bascule finissent leur parcours dans Brevo.

**Flux `/api/subscribe`** (`/prompts-ia`) :
1. Insert dans Supabase `email_subscribers`
2. `upsertBrevoContact` seulement — pas d'envoi de template (l'automation Brevo prend le relais via l'attribut CAMPAIGN)

**Env vars Brevo** :
- `BREVO_API_KEY` — clé API
- `BREVO_LIST_ID` — ID liste Brevo (optionnel)
- `BREVO_SEQUENCE_LIST_ID` — ID liste "séquence commune" (optionnel) : tout lead capturé y est ajouté, une automation Brevo déclenchée par l'ajout à cette liste envoie la séquence
- `BREVO_UNSUBSCRIBED_LIST_ID` — ID liste "Désinscrits" (défaut `7`) : la désinscription y ajoute le contact, et le workflow Brevo l'utilise comme condition de sortie (la blacklist seule ne coupe pas un workflow, ses emails partent en transactionnel)

Voir `documentation/LISTE_MAILS.md` pour le guide complet d'ajout d'une nouvelle campagne.

---

## Resend — notifications candidatures

Utilisé uniquement pour `/api/candidature`. Envoie un email de notification à l'adresse définie dans `CONTACT_EMAIL` à chaque nouvelle candidature.

**Env vars** :
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL` — ex: `Spark <contact@jules-api.com>`
- `CONTACT_EMAIL` — destinataire des notifs

---

## Sanity CMS

- **Project ID** : `u7ptqvl2`
- **Dataset** : `production`
- **Studio local** : `http://localhost:3000/studio`
- **Studio prod** : `https://spark-studio.sanity.studio`
- **Client** : `lib/sanity/client.ts`

**Schema document `post`** : `_type`, `title`, `slug` (object), `excerpt`, `body` (markdown texte), `tags`, `youtubeUrl`, `coverImageUrl` (calculée auto depuis youtubeUrl), `publishedAt`, `status` (`draft` | `published`).

Les drafts sont créés par le script `scripts/create-sanity-post.mjs` via le workflow "publie [url]". L'utilisateur publie manuellement depuis Sanity Studio. Ne jamais créer de doublon de slug.

**Articles automatiques** (`scripts/blog-auto`, launchd `com.spark.blog`, chaque jour à 9 h 10 sur le Mac de Jules) : 1 brouillon par jour tiré des vidéos, arrêt à 5 brouillons en attente. Lance le code du dossier `spark-next` tel qu'il est checkouté. Voir `DOCUMENTATION/BLOG_AUTO.md`.

---

## Workflow "publie [url youtube]"

Déclenché quand l'utilisateur dit **"publie [url]"**. Voir `documentation/WORKFLOW_ARTICLE.md` pour le détail complet.

**Résumé** :
1. `WebFetch` → récupère le transcript YouTube directement (préférer `.fr`, sinon `.en`) → nettoie en texte brut
2. Lire `documentation/BLOG_PROMPT.md` (style éditorial) ET `documentation/SEO-optimization.md` (SEO) → générer l'article en JSON `{ title, slug, excerpt, body, tags, youtubeUrl }`
3. Passe `/humanizer` obligatoire sur titre, extrait et corps (règles dans `WORKFLOW_ARTICLE.md`, étape 3)
4. `echo '<json>' | node scripts/create-sanity-post.mjs` → crée le draft dans Sanity
5. Afficher titre + slug + lien Studio prod à l'utilisateur

---

## Design system

Depuis le 19/11/2026, **tout le site public** (accueil, services, blog, articles, à propos, interviews, pages légales,
`/reserver`, `/capture` Spark, `/desinscription`) suit la **charte violette du hub de la section membres**
(`presentation-skool/videos/hub`, même famille que `/skool`). Le tableau de bord et `/login` gardent l'ancien style ;
les pages de capture **Auto-Post** (`/capture?c=…-ap`) gardent la charte de la landing Auto-Post.

### Où est le style
- `app/site.css` (importé dans `app/layout.tsx`) : toute la charte, **isolée sous `.site`** (ne touche ni `/skool` → `.skl`, ni le dashboard).
- `components/public/SiteShell.tsx` : coquille de chaque page publique (polices, blobs, en-tête, clairière, pied de page, animations).
  Props : `tree` (arbre de points ; `'soft'` = en transparence derrière le texte, utilisé sur l'accueil et la page de capture Spark), `nav={false}` + `back={{ href, label }}` (barre simple des pages formulaires), `clearing`.
  L'arbre se place dans l'élément `.treebox` du bloc `.hero-tree` ; avec `data-tree-foot` (ex. le formulaire de `/capture`), son pied se cache derrière cet élément ; les points libres évitent `h1` et `[data-avoid]`.
- `components/public/SiteMotion.tsx` : apparition des blocs au scroll, arbre de points (canvas, éclate au scroll), clairière, signature « Spark » du pied de page.
- `components/public/site-ui.tsx` : `Emblem`, `Deco` (arbre dessiné d'une carte), `SectionTitle` (filet + grand numéro), `PlayDisc`, `formatDate`, liens communs (`SKOOL_URL`, `CALENDLY_URL`, `YOUTUBE_URL`).
- Arbres et graines : `lib/skool-art.ts` (`decoSVG`, `treeSVG`, `SHAPES`, palettes `LIGHT` / `DARK`).

### Palette (variables CSS sous `.site`)
```
--bg    #FDF6FF   papier lavande (fond)
--ink   #15110E   texte, filets
--lav   #D6C2F5   lavande (panneaux, boutons sur fond sombre)
--pur   #8752B8   violet de la charte (boutons pleins, numéros, sur-titres)
--deep  #4B1369   violet foncé (cartes sombres, pied de page)
--mist  #EBDDFB   dégradé du haut de page
--soft  #5a4d63   texte secondaire
```

### Typographie
- **Titres** : Montserrat 500 (`--font-montserrat`, variable CSS `--fd`), interlettrage serré.
- **Texte** : Albert Sans (`--font-albert-sans`, `--fb`).
- **Polices hébergées dans le dépôt** (`app/fonts/index.ts`, `next/font/local`, sous-ensemble latin) : Montserrat, Albert Sans, Fraunces, DM Sans, Raleway, Assistant, Anton. Ne pas revenir à `next/font/google` : Google renvoie parfois des adresses `/l/font?…&…` que Turbopack refuse, et le build Vercel échoue au hasard (29/09 et 02/11/2026).
- Fraunces + DM Sans : dashboard. Anton + DM Sans : capture Auto-Post.

### Règles visuelles site public
- Ouverture de page centrée (`.intro`) : sur-titre violet, grand titre, texte gris, s'anime en CSS seul (`.in0` + `--d`), sans attendre le JavaScript.
- Chaque section s'ouvre par `SectionTitle` : filet noir, sur-titre, titre, **grand numéro violet à droite** (01, 02…).
- Panneau lavande `.panel` (coins 37,4 px, **arbre à une seule branche**), cartes violet foncé `.dark .card` (18,7 px, arbres qui plient au survol), listes à filets `.lines`, grandes cartes `.feature` (`.deep` / `.light`), vignettes `.vcard`.
- Boutons fins `.btn` (8,4 px), plein violet `.btn.solid`, icône par classe `i-go`, `i-play`, `i-read`, `i-cal`, `i-ext`, `i-back`, `i-up`.
- Blobs violets flous en fond, en-tête collant qui se range quand on descend, pied de page violet foncé avec la grande signature « Spark ».
- Accueil : 6 vidéos dans « Le catalogue Spark » (`CATALOGUE_SIZE` dans `app/page.tsx`). Blog : 6 catégories visibles + « Voir tout » (`TOP` dans `BlogContent.tsx`) ; les étiquettes Sanity sont regroupées et renommées dans `lib/blog.ts` (`ALIAS`, `LABELS`).
- Communauté mise en avant : **Claude to Client** (Skool payant, `SKOOL_URL`) — ne jamais l'appeler « gratuite ». L'ancienne communauté gratuite Spark et le lead magnet « 233 prompts » sont retirés.

---

## Composants publics

```
components/public/
  SiteShell.tsx        ← coquille de page (voir Design system)
  SiteMotion.tsx       ← animations (client)
  site-ui.tsx          ← petits éléments communs
  Header.tsx           ← marque Spark (emblème) + 4 liens en pastilles (Accueil / Mes services / Blog / À propos), réseaux et bouton « Réserver un appel » toujours affiché (sur mobile, seuls les onglets se rangent quand on descend)
  HeroSection.tsx      ← ouverture de l'accueil : texte à gauche (titre, texte, bouton « Rejoindre le Skool »), portrait « Dernière vidéo » + notification à droite, arbre de points en transparence derrière le texte
  SocialLinks.tsx      ← Instagram / TikTok / YouTube
  SkoolSection.tsx     ← communauté Claude to Client (`compact` = panneau seul)
  FeaturedInterview.tsx← « Dernière vidéo »
  InterviewGrid.tsx    ← « Le catalogue Spark »
  LastBlogCard.tsx     ← « Dernier article »
  BlogContent.tsx      ← liste du blog + filtres par catégorie
  Prose.tsx            ← rendu du markdown des articles (##, ###, listes, **gras**, liens)
  ServicesOffers.tsx   ← les 3 offres de /services
  Footer.tsx           ← pied de page violet foncé (marque, Explorer, Spark, signature)
  GuestCTA.tsx, GuestForm.tsx, ParallaxBackground.tsx ← anciens, non utilisés
components/capture/
  CaptureForm.tsx      ← formulaire générique pages capture (honeypot inclus)
components/dashboard/
  ContentForm.tsx      ← create/edit content
  ContentTable.tsx     ← table avec filtres
```

---

## État actuel du dashboard

Le dashboard (`/dashboard`) est **partiellement connecté**. Il utilise encore `lib/mock-data.ts` pour afficher du contenu. Les pages `/dashboard/new` et `/dashboard/edit/[id]` utilisent `ContentForm.tsx` mais leur connexion Supabase est à vérifier. Le middleware protège toutes les routes `/dashboard/*` (redirect vers `/login` si non authentifié).

---

## Variables d'environnement (.env.local)

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
BREVO_API_KEY
BREVO_LIST_ID                    # optionnel
BREVO_SEQUENCE_LIST_ID           # optionnel — liste qui déclenche la séquence commune
BREVO_UNSUBSCRIBED_LIST_ID       # optionnel — liste « Désinscrits » (défaut 7), condition de sortie du workflow
BREVO_WAITLIST_LIST_ID           # liste Brevo de la waitlist Claude to Client (/skool)
SEQUENCE_DAILY_CAP               # optionnel — max d'envois de séquence par passage du cron (défaut 120)
RESEND_API_KEY
RESEND_FROM_EMAIL                # ex: Spark <contact@jules-api.com>
CONTACT_EMAIL                    # destinataire notifs candidatures
RESEND_AUDIENCE_ID               # Resend audience (non utilisé activement)
NEXT_PUBLIC_SANITY_PROJECT_ID    # u7ptqvl2
NEXT_PUBLIC_SANITY_DATASET       # production
SANITY_API_TOKEN
NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN  # phc_vm5u… (projet « Default project » 317893) ; type Config sur Vercel, pas Sensitive
NEXT_PUBLIC_POSTHOG_HOST           # https://eu.i.posthog.com
BLOG_PUBLICATION                   # optionnel — `auto` : articles automatiques programmés à 17 h au lieu du brouillon (éteint)
BLOG_PAYANT                        # optionnel — `oui` : treg (Instagram) et Pangram (PANGRAM_API_KEY) pour scripts/blog-auto (éteint)
```

---

## Règles de développement

- **Server Components par défaut.** `'use client'` uniquement pour les formulaires, état interactif, hooks browser.
- **`next/image`** pour toutes les images avec `fill` ou `width`/`height` explicites.
- Le dashboard n'a pas besoin d'être beau — clean et fonctionnel suffit.
- Le site public doit être exceptionnel visuellement — éditorial, sharp, mémorable.
- Pas de commentaires sauf si le WHY est non-obvious.
- Pas de gestion d'erreur pour des cas impossibles — faire confiance aux garanties framework.
- **`PhoneInput` impose une largeur minimale d'environ 290px** (bloc indicatif 106px + largeur intrinsèque de l'`<input>` 181px). Tout conteneur grille ou flex qui l'accueille doit porter `min-width: 0`, sinon la colonne déborde du padding de son parent sur mobile — invisible au-dessus de 700px de large.
- Ne jamais publier directement dans Sanity — toujours `status: "draft"`.
- Ne jamais créer de doublon de slug Sanity.
