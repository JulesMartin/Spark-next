# Articles automatiques depuis les vidéos (`scripts/blog-auto`)

État au 01/12/2026 : prêt sur la branche `blog-auto`, **pas fusionné, launchd pas activé**.

- `run.mjs` : 1 article par passage, arrêt si 5 brouillons attendent. `--dry` (n'écrit que `dry.json`, n'envoie rien), `--status`.
- Chaîne : `collect` (sous-titres) → `plan` (regroupe ou écarte les vidéos) → `write` (recherche web sourcée, rédaction, passe humanizer, `checks`, relecture) → Sanity.
- Réglages `.env.local` : `BLOG_PUBLICATION=auto` (programme à 17 h, heure de Paris ; sinon brouillon), `BLOG_PAYANT=oui` (treg pour Instagram, Pangram si `PANGRAM_API_KEY`). Éteints par défaut.
- Publication de 17 h : statut `scheduled` + date future ; le site l'affiche quand l'heure passe (`lib/posts.ts`), sans tâche planifiée.
- `launchd.mjs prepare | active | retire | etat`. Données dans `~/.spark-blog`.
- Détecteurs gratuits essayés en français le 30/11/2026 (38 textes humains, 14 articles IA) : AUC 0,04 à 0,49, inutilisables.
- Limite Claude (429) : le passage s'arrête, l'article est repris le lendemain.

## Sources, FAQ et corrections (12/12/2026)

- **Sources** : la recherche rend chaque fait avec l'adresse, le titre de la page et son éditeur. Prix, pourcentages et grands nombres doivent être liés à leur page (ou dits par Jules dans la vidéo) : `unsourced` (`checks.mjs`) les fait reprendre, sans refuser l'article à lui seul au dernier essai. « ## Sources » en fin d'article est écrite par le script (`withSources`) avec les pages vraiment liées, la date et la vidéo, jamais par le modèle.
- **FAQ** : 5 questions au moins, recherches réelles d'abord. Le nombre tiré de vraies recherches (mesurées ou suggérées par Google) est noté dans « Contrôles automatiques » (Sanity).
- **Corrections ciblées** (`revise`) : après la première version, seules les phrases signalées changent. Avant, chaque essai réécrivait tout et créait de nouvelles erreurs : 11 articles sur 13 refusés du 07 au 12/12. Un gras de plus de 14 mots est retiré par le script au lieu de refuser l'article.
- **Tournures d'IA** (`tells`, `checks.mjs`, sans IA) : « ce n'est pas X, c'est Y », révélation après deux-points (« Résultat : »), question-réponse mise en scène, formules (« c'est là que »…), section récapitulative, phrases-chutes, débuts de paragraphe répétés, « permet de », trop de gras. Les étiquettes en gras sont retirées par le script ; le reste est donné au humanizer puis aux corrections, et le nombre restant est noté dans Sanity. Plus de minimum de 3 passages en gras (règle du 30/11 assouplie le 12/12 : le gras partout faisait IA).
- **Dernier essai** : s'il ne reste que des phrases « sans source », elles sont supprimées (citées mot pour mot par la relecture) au lieu de refuser l'article.
- **Rattrapage** (`run.mjs` → `rescue`) : un brouillon « contrôles non passés » par passage est corrigé (pas réécrit) et programmé s'il passe ; jamais un article publié.
- **Instagram** (`BLOG_INSTAGRAM` : `auto` par défaut, `oui`, `non`) : en `auto`, les reels (treg, ≈ 0,2 centime l'appel) sont lus seulement quand plus aucun article tiré de YouTube n'attend ; les articles avec YouTube passent toujours d'abord.
- **Anciens articles** : `completer.mjs [--dry] [slug]` ajoute une FAQ (ou complète une FAQ courte) et « Sources », sans toucher au reste.
- **Consommation** : chaque appel à Claude est noté dans le journal (étape, modèle, jetons, coût équivalent API). Corrections et FAQ en Sonnet.
- Relecture : conseils, conséquences logiques, images et renvois vers un autre article ne comptent plus comme « sans source » ; chiffres, faits vérifiables et expériences prêtées à Jules, toujours.

## Veille des mots-clés (`mots-cles.mjs`, 07/12/2026)

- **Chaque jour** à 7 h 40 sur le VPS (`spark-mots-cles.timer`, installé par `deploy/spark-blog` de mon-board), gratuit, sans IA (08/12 : avant, le lundi seulement). Search Console et Bing à chaque passage ; suggestions 2 amorces par jour et 6 volumes Bing par jour (Google limite les serveurs).
- Sources : **Search Console** (compte de service, lecture seule, `GSC_SERVICE_ACCOUNT_B64`), **suggestions Google France et YouTube** (amorces + « a » à « z » et « comment / pourquoi / quel… », 14 amorces par semaine en tournant, coupe-circuit si Google limite), **Bing Webmaster Tools** (`BING_WEBMASTER_API_KEY` : recherches du site et volume Bing de 40 recherches par semaine). Sans clé, la source est sautée et le compte rendu le dit.
- Réserve : `~/.spark-blog/mots-cles.json` (écrite d'un coup, jamais à moitié). Amorces : `DEFAULT_SEEDS`, ou `~/.spark-blog/mots-cles-graines.json`, + les amorces des articles prévus + les meilleures recherches Search Console.
- Branchements : `plan.mjs` reçoit les 120 meilleures recherches sans article (pour `question` et `seeds` des **nouvelles** vidéos) ; `write.mjs` reçoit les 30 recherches réelles les plus proches du sujet (mot-clé, FAQ). Les articles déjà prévus gardent leur recherche visée.
- Compte rendu : tâche « Lire les mots-clés de la semaine » dans le board **le lundi seulement** (`reportAt` dans la réserve ; `--rapport` pour forcer) : presque en 1re page, recherches sans article, nouveautés de la semaine, volumes Bing, articles lancés par les recherches, recherches sans vidéo (idées de vidéo), articles renforcés. Les autres jours, une alerte au plus tous les 3 jours si Search Console ou Bing casse.
- `node scripts/blog-auto/mots-cles.mjs [--dry] [--rapide]`.

## Articles lancés par les données (`donnees.mjs`, 08/12/2026)

- Dans `run.mjs`, après `plan`, une fois par jour : les 15 recherches les mieux notées de la réserve qui ont une **demande mesurée** (Search Console hors pages du blog, volume ou impressions Bing, ou Google + YouTube à la fois), qu'aucun article en ligne, programmé **ou prévu** ne vise, et pas déjà refusées depuis moins de 30 jours.
- Pour chacune, les vidéos qui en parlent sont trouvées **sans IA** (mots de la recherche dans le titre et les sous-titres, « Cloud » lu comme Claude ; vidéos écartées comme « déjà couvert » acceptées). Puis **un** appel Claude (Sonnet) sur 6 recherches au plus : article seulement si la parole de Jules y répond vraiment, sinon raison.
- Au plus 2 articles lancés par jour, pas de nouveau si 3 attendent. Ils ont `from: 'data'` et la recherche telle quelle en `question` ; `write.mjs` les écrit comme les autres (même recherche web, contrôles, relecture).
- Ordre de la file : nouveautés d'abord, puis **en alternance** un article tiré des recherches et un tiré des vidéos.
- Recherches sans vidéo : `plan.json` → `data.no`, listées le lundi comme **idées de vidéo**.
- `node scripts/blog-auto/donnees.mjs --dry` : recherches retenues et vidéos trouvées, sans Claude.

## Renforcement des articles (`renforcer.mjs`, 08/12/2026) — coupé par défaut

- `BLOG_RENFORCER=oui` (sur le VPS : `spark-blog renforcer oui`). Modifie des articles **en ligne**.
- Un article affiché par Google en position 4 à 30 (2 impressions au moins sur 28 jours) sur une recherche qu'aucun de ses titres ne traite reçoit, à la fin de sa FAQ, une réponse à 3 de ces recherches au plus : tirée de l'article et de la vidéo seulement, relue par un second appel (affirmation sans trace = refus). Un article par jour, pas deux fois le même en 30 jours (`plan.json` → `refresh`).
- `node scripts/blog-auto/renforcer.mjs --dry` : montre les réponses, ne modifie rien.
- Essais sur une copie : `SPARK_BLOG_HOME=<dossier>` remplace `~/.spark-blog`.
