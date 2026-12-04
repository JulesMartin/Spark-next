# Page /ressources (03/12/2026)

**Demande de Jules** : déplacer la page des guides (lien en bio TikTok) d'`auto-post.jules-api.com/ressources` vers `jules-api.com/ressources`, au style du site, textes centrés et beaucoup plus gros, plus rien d'Auto-Post.

- Page : `app/ressources/page.tsx`, `components/ressources/RessourceGrid.tsx`, `lib/ressources.ts`, style en fin de `app/site.css`. `/ressouces` (faute de frappe) redirige.
- La liste reste `ressources/index.json` sur le Blob de la landing, écrite par le studio (`studio-prive/ressources.mjs`) : rien à redéployer pour un nouveau guide (cache 60 s).
- Les boutons ouvrent `/capture?c=<slug>`. Le même jour, à la demande de Jules, **tous** les guides `-ap` (anciens liens Instagram compris) ouvrent la pop-up du site au lieu de la landing Auto-Post ; le paramètre `spark=1` de la première version a disparu. `auto-post-guide` ne change pas.

Vérifié en local (Chrome, 1440 et 390 px) : 38 guides, lecture, une seule vidéo à la fois, pop-up. Formulaire pas envoyé (vrai mail).

En ligne le 03/12 (`eee9eb3`) : page 200 avec 38 guides, vérifiée par curl.

Reste : publier la redirection d'`auto-post.jules-api.com/ressources` (branche `redirection-ressources` de landing-cc-auto).
