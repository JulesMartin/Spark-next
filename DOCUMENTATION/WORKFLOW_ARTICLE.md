# Workflow : URL YouTube → Article SEO → Draft Sanity

## Déclencheur

Quand l'utilisateur dit **"publie [url youtube]"**, exécuter les étapes ci-dessous dans l'ordre.

---

## Étape 1 — Récupérer le transcript

Utiliser **`yt-dlp`** pour extraire les sous-titres directement (méthode fiable). `WebFetch` sur la page YouTube ne renvoie pas le transcript, et les services tiers (youtubetranscript.com) renvoient souvent un 403.

1. Extraire l'ID vidéo depuis l'URL fournie (ex. `https://youtu.be/[VIDEO_ID]` ou `watch?v=[VIDEO_ID]`).
2. Télécharger les sous-titres (préférer `fr`, sinon `en`) dans le scratchpad :

```bash
yt-dlp --skip-download --write-auto-sub --write-sub \
  --sub-lang "fr,fr-FR,en" --sub-format vtt \
  -o "vid.%(ext)s" "https://youtu.be/[VIDEO_ID]"
```

3. Nettoyer le `.vtt` en texte brut : retirer l'en-tête `WEBVTT`, les lignes de timestamp (`-->`), les balises inline (`<...>`), et dédupliquer les lignes consécutives identiques (les auto-subs se répètent). Joindre en un seul bloc continu.

```bash
python3 - << 'PY'
import re
raw = open('vid.fr.vtt', encoding='utf-8').read()
out = []
for ln in raw.splitlines():
    if not ln.strip() or ln.startswith(('WEBVTT','Kind:','Language:')) or '-->' in ln:
        continue
    ln = re.sub(r'<[^>]+>', '', ln).strip()
    if ln and (not out or out[-1] != ln):
        out.append(ln)
open('transcript.txt','w',encoding='utf-8').write(re.sub(r'\s+',' ',' '.join(out)).strip())
PY
```

> `yt-dlp` est installé (`/opt/homebrew/bin/yt-dlp`). En cas de `HTTP 429` sur une langue, l'autre langue passe en général ; relancer suffit.

---

## Étape 2 — Générer l'article

Appliquer **simultanément** les deux fichiers de règles :

| Fichier | Rôle | Priorité |
|---|---|---|
| `BLOG_PROMPT.md` | Voix, anti-patterns IA, format JSON de sortie | Secondaire |
| `SEO-optimization.md` | Structure SEO, mots-clés, gras, FAQ, longueur | Primaire |

### Règles de fusion

Quand les deux fichiers se contredisent, appliquer ceci :

- **`SEO-optimization.md` prime** (décision de Jules, 30/11/2026) : titres, listes, gras sur les passages importants, FAQ complète, mots-clés.
- **`BLOG_PROMPT.md` garde la voix** : mots bannis, pas de tirets longs, pas d'introduction ni de conclusion creuse, un vrai avis.
- **Mots-clés** : première ligne, plusieurs titres, dernier paragraphe, variantes dans le texte, sans phrase forcée. Si le mot-clé ou le plan manque, le demander à Jules si possible, sinon le choisir depuis le sujet de la vidéo.
- **Vérité avant tout** : rien qui ne soit dans le transcript ou une source, même pour remplir la FAQ.

### Ce que l'article doit contenir

- **Titre** : sentence case, mot-clé principal dedans, accrocheur sans être clickbait.
- **Introduction** : première ligne directe avec le mot-clé, pas de "Dans cet article...".
- **Corps** : H2/H3, listes, gras sur l'important, exemples concrets, conseils actionnables, avis tranché. Longueur selon le sujet.
- **FAQ** : section complète, vraies questions que quelqu'un taperait sur Google, réponses en 2-3 phrases.
- **CTA final** : une phrase vers la chaîne YouTube.
- **Tags** : 4 à 6 tags pertinents, en kebab-case.

### Format de sortie

Retourner uniquement un objet JSON valide :

```json
{
  "title": "Titre de l'article",
  "slug": "titre-en-kebab-case-sans-accents",
  "excerpt": "Résumé 1-2 phrases, max 160 caractères",
  "body": "Corps complet en markdown",
  "tags": ["tag1", "tag2", "tag3"],
  "youtubeUrl": "https://youtu.be/..."
}
```

`coverImageUrl` est calculée automatiquement par le script depuis `youtubeUrl`, ne pas l'inclure.

---

## Étape 3 — Passe humanizer (obligatoire, à chaque article)

Appliquer le skill **`/humanizer`** (`~/.claude/skills/humanizer/SKILL.md`, mode « embedded ») sur `title`, `excerpt` et `body`, **avant** d'envoyer à Sanity.

- **Échantillon de voix** : le transcript de la vidéo. Reprendre les mots, les tournures et le rythme de Jules (pas les répétitions de l'oral ni les erreurs de sous-titres).
- Le skill est écrit pour l'anglais : chercher les mêmes tics **en français** (« ce n'est pas X, c'est Y », phrase-chute qui répète le paragraphe, triplets forcés, entrée en scène, « véritable », « permet de »…). Garder l'orthographe et les guillemets français.
- **Ne pas toucher** : faits, chiffres, noms, citations, liens, commandes en `code`, slug, tags.
- **Garder ce que demande `SEO-optimization.md`** : mot-clé (première ligne, plusieurs titres, dernier paragraphe), listes, FAQ, gras sur les passages importants. Le §19 du skill (gras décoratif) ne retire que le gras sans raison. Pas de tirets longs, même si le transcript en contient.
- **Contrôle après la passe** : aucun fait, chiffre ou lien perdu ; mot-clé toujours en place ; `excerpt` de 160 caractères au plus. Sinon, corriger avant l'étape suivante.

---

## Étape 4 — Créer le draft dans Sanity

```bash
echo '<json>' | node scripts/create-sanity-post.mjs
```

Le script :
- vérifie les doublons de slug avant de créer
- crée le document avec `status: "draft"`
- retourne l'ID du document et le lien Sanity Studio

---

## Étape 5 — Confirmer à l'utilisateur

Afficher :
- Titre
- Slug
- Lien direct : `https://spark-studio.sanity.studio/structure/post;<ID>`

L'utilisateur relit et publie manuellement depuis Sanity Studio.

---

## Infos Sanity

| Paramètre | Valeur |
|---|---|
| Project ID | `u7ptqvl2` |
| Dataset | `production` |
| Script | `scripts/create-sanity-post.mjs` |
| Studio (local) | `http://localhost:3000/studio` |
| Studio (prod) | `https://spark-studio.sanity.studio` |

---

## Anti-patterns à éviter absolument

- Ne jamais publier directement — toujours `status: "draft"`.
- Ne jamais créer un doublon de slug.
- Ne pas inventer de faits absents du transcript.
- Pas de question creuse dans la FAQ : elle est toujours là, mais chaque question doit être une vraie recherche.
