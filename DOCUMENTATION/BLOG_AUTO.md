# Articles automatiques depuis les vidéos (`scripts/blog-auto`)

État au 01/12/2026 : prêt sur la branche `blog-auto`, **pas fusionné, launchd pas activé**.

- `run.mjs` : 1 article par passage, arrêt si 5 brouillons attendent. `--dry` (n'écrit que `dry.json`, n'envoie rien), `--status`.
- Chaîne : `collect` (sous-titres) → `plan` (regroupe ou écarte les vidéos) → `write` (recherche web sourcée, rédaction, passe humanizer, `checks`, relecture) → Sanity.
- Réglages `.env.local` : `BLOG_PUBLICATION=auto` (programme à 17 h, heure de Paris ; sinon brouillon), `BLOG_PAYANT=oui` (treg pour Instagram, Pangram si `PANGRAM_API_KEY`). Éteints par défaut.
- Publication de 17 h : statut `scheduled` + date future ; le site l'affiche quand l'heure passe (`lib/posts.ts`), sans tâche planifiée.
- `launchd.mjs prepare | active | retire | etat`. Données dans `~/.spark-blog`.
- Détecteurs gratuits essayés en français le 30/11/2026 (38 textes humains, 14 articles IA) : AUC 0,04 à 0,49, inutilisables.
- Limite Claude (429) : le passage s'arrête, l'article est repris le lendemain.

## Veille des mots-clés (`mots-cles.mjs`, 07/12/2026)

- Le lundi à 7 h 40 sur le VPS (`spark-mots-cles.timer`, installé par `deploy/spark-blog` de mon-board), gratuit, sans IA.
- Sources : **Search Console** (compte de service, lecture seule, `GSC_SERVICE_ACCOUNT_B64`), **suggestions Google France et YouTube** (amorces + « a » à « z » et « comment / pourquoi / quel… », 14 amorces par semaine en tournant, coupe-circuit si Google limite), **Bing Webmaster Tools** (`BING_WEBMASTER_API_KEY` : recherches du site et volume Bing de 40 recherches par semaine). Sans clé, la source est sautée et le compte rendu le dit.
- Réserve : `~/.spark-blog/mots-cles.json` (écrite d'un coup, jamais à moitié). Amorces : `DEFAULT_SEEDS`, ou `~/.spark-blog/mots-cles-graines.json`, + les amorces des articles prévus + les meilleures recherches Search Console.
- Branchements : `plan.mjs` reçoit les 120 meilleures recherches sans article (pour `question` et `seeds` des **nouvelles** vidéos) ; `write.mjs` reçoit les 30 recherches réelles les plus proches du sujet (mot-clé, FAQ). Les articles déjà prévus gardent leur recherche visée.
- Compte rendu : tâche « Lire les mots-clés de la semaine » dans le board (presque en 1re page, recherches sans article, nouveautés de la niche, volumes Bing).
- `node scripts/blog-auto/mots-cles.mjs [--dry] [--rapide]`.
