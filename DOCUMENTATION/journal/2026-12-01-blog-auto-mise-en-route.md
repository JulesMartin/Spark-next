# Journal — 30/11 au 01/12/2026 : articles automatiques mis en route (`scripts/blog-auto`)

Deux sessions Claude ont travaillé en même temps dans le même dossier `spark-next` :
- **spark-next-56** a écrit `scripts/blog-auto` (collecte, plan, rédaction, contrôles, humanizer, launchd).
- **spark-next-ee** (cette conversation) a fusionné, relu, transmis les consignes, lancé l'essai, fusionné dans `main` et activé launchd.

Fiche d'usage : [`BLOG_AUTO.md`](../BLOG_AUTO.md).

## Demandé par Jules
1. Fusionner `seo-complements` dans `blog-auto`. Suivre `SEO-optimization.md`, qui prime (FAQ complète, gras sur l'important, mot-clé, pas de plafond de mots), et aligner `write.mjs` et `checks.mjs`.
2. Après chaque rédaction **et** chaque correction, passe humanizer (étape 3 de `WORKFLOW_ARTICLE.md`), puis check et review sur le texte final. `claude -p` ne charge pas les skills : le `SKILL.md` du humanizer est mis dans le prompt.
3. Toujours en brouillon (`draft`), avec ou sans détecteur ; Jules publie lui-même dans Sanity. Rien de payant (pas de Pangram). Un article validé passe en `done`. 1 article par jour, arrêt à 5 brouillons.
4. launchd préparé, puis activé après lecture d'un article test.

## Fait
| Commit | Contenu |
|---|---|
| `94a56cd`, `2d9b34f` | `seo-complements` avancé dans `blog-auto` (fast-forward) |
| `6b2cfb8` | `scripts/blog-auto/*`, une ligne de `components/public/Prose.tsx` (le gras peut contenir un lien ou du `code`), clé IndexNow `public/c1f0b7d25e9a4d3f8a6b2e47d90c5b13.txt` |
| `5892e65` | Limite Claude (429) : le passage s'arrête sans marquer l'article refusé ; `DOCUMENTATION/BLOG_AUTO.md` |
| `47b4352` | Fusion de `blog-auto` dans `main`, poussée le 01/12 vers 00:26 |

- launchd activé : `~/Library/LaunchAgents/com.spark.blog.plist`, chaque jour à 9 h 10.
- La fusion s'est faite dans un worktree temporaire, pour ne pas changer la branche du dossier partagé.

## Décisions
- `SEO-optimization.md` prime sur la structure, le gras, la FAQ et la longueur ; `BLOG_PROMPT.md` garde la voix.
- Pas de détecteur d'IA : les gratuits essayés en français font le hasard (AUC 0,04 à 0,49), Pangram est payant. Les autres contrôles restent.
- Publication à 17 h (`BLOG_PUBLICATION=auto`) et services payants (`BLOG_PAYANT=oui`) existent dans le code mais sont **éteints** (absents de `.env.local`). Sans `BLOG_PAYANT`, les reels Instagram ne sont plus inventoriés.
- Un seul passage par jour : la première version de launchd en avait trois (9 h, 13 h, 20 h).

## Vérifié
- Build Next.js du `main` fusionné : réussi (en local, worktree).
- En ligne après la fusion : `/`, `/blog`, `/sitemap.xml`, `/robots.txt` en 200 ; nouveau titre de `/a-propos`, canonique et données structurées de l'accueil présents ; 18 adresses dans le sitemap, aucune interview.
- launchd : tâche chargée (`launchctl list` → `com.spark.blog`), `claude` et `yt-dlp` trouvés avec le PATH de la tâche. **Aucun passage n'a encore tourné** (`runs = 0`).
- Essai `--dry` avec les règles finales (01/12, 00:10 à 00:21), sur « Faire regarder des vidéos à Claude Code avec le plugin Claude Video » : **non validé** après 4 versions (utile/original/naturel 4/4/3). Copie : `~/.spark-blog/article-test-regles-finales.json`. L'essai précédent (ancien code) est dans `~/.spark-blog/article-test.json`.

## Non vérifié / à confirmer
- Un vrai passage de bout en bout (création du brouillon dans Sanity, `plan.json` mis à jour) : le premier aura lieu le 01/12 à 9 h 10.
- Les prix et dates cités dans l'article test (Claude Pro, Groq, whisper-1, Gemini).
- L'affichage du gras contenant un lien sur une vraie page d'article.

## Pièges
- **La boucle garde la dernière version, pas la meilleure** : à l'essai, 12 → 4 → 4 → 18 remarques, de 2 227 à 2 535 mots. Attendre des brouillons marqués « CONTRÔLES NON PASSÉS ».
- Le relecteur refusait surtout des avertissements juridiques répétés et non sourcés (conditions de YouTube) et un mot-clé casé de force (« Claude video plugin »).
- **launchd lit le code du dossier `spark-next`** : la branche checkoutée ce jour-là est celle qui tourne. Ne pas laisser ce dossier sur une branche en chantier.
- Turbopack refuse un `node_modules` en lien symbolique (« points out of the filesystem root ») : dans un worktree, le copier (`cp -Rc`).
- Les deux sessions écrivaient dans les mêmes fichiers : une session a vu ses lectures périmées en cours de route. Une seule session doit modifier `scripts/blog-auto` à la fois.
- `run.mjs --dry` et un vrai passage partagent `~/.spark-blog/lock` et `inventory.json` : ne pas en lancer deux à la fois.

## Reste à faire
1. Garder la meilleure version dans la boucle de `write.mjs` (pas la dernière), puis refaire un essai `--dry`.
2. Lire le journal du premier passage (`~/.spark-blog/run.log`) et le brouillon créé dans Sanity.
3. Fusionner `5892e65` et les suivants de `blog-auto` dans `main` au fil de l'eau (le Mac lance le code du dossier local, pas celui de `main`).
