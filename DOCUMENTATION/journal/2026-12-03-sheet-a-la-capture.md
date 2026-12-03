# 03/12 — Sheet à jour dès l'inscription

**Demandé** (Jules) : le Sheet lu par PowerDialer n'était à jour qu'une fois par jour, et 4 contacts n'y avaient aucun guide.

**Fait** :
- `/api/capture` et `/api/subscribe` recopient l'abonné dans le Sheet juste après la réponse (`after()`), sans jamais bloquer l'inscription. Contact déjà présent : sa ligne est mise à jour (pas de 2e ligne, les notes de PowerDialer restent avec lui).
- Règles communes avec le cron dans `lib/google-sheets.ts`.
- Colonne B : repli sur `source` quand `campaigns` est vide.

**Vérifié** : types, lint, build (variables factices), essais des écritures avec un faux Google. Cron non lancé à la main (il envoie les séquences de mails).

**Piège** : deux inscriptions du même nouvel e-mail à la même seconde pourraient ajouter deux lignes ; le formulaire bloque le double clic.
