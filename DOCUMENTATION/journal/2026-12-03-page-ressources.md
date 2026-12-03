# Page /ressources (03/12/2026)

**Demande de Jules** : déplacer la page des guides (lien en bio TikTok) d'`auto-post.jules-api.com/ressources` vers `jules-api.com/ressources`, au style du site, textes centrés et beaucoup plus gros, plus rien d'Auto-Post.

- Page : `app/ressources/page.tsx`, `components/ressources/RessourceGrid.tsx`, `lib/ressources.ts`, style en fin de `app/site.css`. `/ressouces` (faute de frappe) redirige.
- La liste reste `ressources/index.json` sur le Blob de la landing, écrite par le studio (`studio-prive/ressources.mjs`) : rien à redéployer pour un nouveau guide (cache 60 s).
- Les boutons ouvrent `/capture?c=<slug>&spark=1` : pop-up du site pour tous les guides. Sans `spark=1` (liens Instagram déjà donnés), les guides d'avant le modèle Brevo 106 gardent la landing Auto-Post.

Vérifié en local (Chrome, 1440 et 390 px) : 38 guides, lecture, une seule vidéo à la fois, pop-up. Formulaire pas envoyé (vrai mail).

Reste : publier (pousser la branche `page-ressources` sur `main`), puis rediriger `auto-post.jules-api.com/ressources` vers la nouvelle adresse (`vercel.json` de la landing).
