# Articles automatiques depuis les vidéos (`scripts/blog-auto`)

État au 01/12/2026 : prêt sur la branche `blog-auto`, **pas fusionné, launchd pas activé**.

- `run.mjs` : 1 article par passage, arrêt si 5 brouillons attendent. `--dry` (n'écrit que `dry.json`, n'envoie rien), `--status`.
- Chaîne : `collect` (sous-titres) → `plan` (regroupe ou écarte les vidéos) → `write` (recherche web sourcée, rédaction, passe humanizer, `checks`, relecture) → Sanity.
- Réglages `.env.local` : `BLOG_PUBLICATION=auto` (programme à 17 h, heure de Paris ; sinon brouillon), `BLOG_PAYANT=oui` (treg pour Instagram, Pangram si `PANGRAM_API_KEY`). Éteints par défaut.
- Publication de 17 h : statut `scheduled` + date future ; le site l'affiche quand l'heure passe (`lib/posts.ts`), sans tâche planifiée.
- `launchd.mjs prepare | active | retire | etat`. Données dans `~/.spark-blog`.
- Détecteurs gratuits essayés en français le 30/11/2026 (38 textes humains, 14 articles IA) : AUC 0,04 à 0,49, inutilisables.
- Limite Claude (429) : le passage s'arrête, l'article est repris le lendemain.
