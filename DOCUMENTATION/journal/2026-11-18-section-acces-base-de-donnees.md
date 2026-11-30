# 18/11/2026 — Espace membres : accès vérifié en base de données

## Demandé
Un mot de passe commun aux trois vidéos (fait le matin, variable `SECTION_PASSWORD`), puis : page d'entrée avec le seul mot de passe, page « Les différentes ressources » ensuite, et un système plus robuste, « vérifié avec la database ».

## Fait (commit `92a01c0`)
- Migration `supabase/migrations/20261118_section_acces.sql` (exécutée à la main dans le SQL Editor, comme les autres) : `section_settings` (1 ligne : hachage scrypt du mot de passe + sel des IP), `section_sessions` (jeton aléatoire 256 bits, seule l'empreinte SHA-256 est stockée ; `expires_at`, `revoked_at`), `section_login_attempts`. RLS activée sans policy + `revoke all` à anon/authenticated (vérifié : la clé publique reçoit « permission denied »).
- `lib/section-access.ts` : `login()` (essai enregistré avant vérification, 5 ratés / 15 min / IP, scrypt, création de session), `hasSession()` (cache mémoire 60 s : une session révoquée est coupée en 1 min au plus), `revokeSession()`, `sameOrigin()` (les POST doivent venir du site), `safeNext()`. Tout est fermé par défaut (erreur de base = personne n'entre).
- Routes : `POST /api/section/login`, `POST /api/section/logout` ; `GET /section/[[...path]]` : `/section/` = page d'entrée publique (redirige vers `next` ou `/section/ressources/` si déjà connecté), tout le reste exige une session. Cookie `section_session` (httpOnly, secure, lax, 30 jours) ; anciens cookies `section_access` / `atelier_access` effacés à la connexion.
- `scripts/section-acces.mjs` : `mot-de-passe [valeur]` (change, révoque tout, pas de redéploiement), `sessions`, `revoquer-tout`.
- `scripts/section-sync.mjs` : `videos/hub/ressources.html` → clé `ressources/index.html`.
- `/section-acces` redirige vers `/section/` (next.config.ts).

## Décisions
- `SECTION_PASSWORD` n'est plus lue : variable Vercel inutilisée (à supprimer à la main avec `SECTION_PASSWORD_2/_3`, `ATELIER_PASSWORD`, `_2` — pas d'outil de suppression côté MCP). Le mot de passe a été retiré de `.env.local`.
- Le mot de passe de la section n'a pas changé le 18/11 (même valeur qu'au matin), seulement son stockage.
- Pas de limite globale d'essais (déni de service facile pour un attaquant) : un mot de passe de 25 caractères aléatoires n'est pas devinable ; la limite par IP sert à freiner et à repérer.

## À savoir
- Piège rencontré : `.env.local` ne se « source » pas avec bash (erreur de syntaxe ligne 8) : toujours `node --env-file=.env.local`.

## Suite (commit `ae064ce`)
- Après le mot de passe, redirection **fixe** vers `/section/ressources/` : plus de paramètre `next` (avant, un lien direct vers un hub, comme ceux des leçons Classroom, ramenait sur ce hub après la connexion). Les pages sans session renvoient vers `/section/` sans mémoire de la page demandée.
- Page d'entrée : phrase « Tu le trouves dans le Classroom de la communauté ou sous les vidéos du Skool. ».
