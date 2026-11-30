# Journal — 30/11/2026 : compléments SEO (branche `seo-complements`)

Part du commit `23a94f1` de `blog-auto` (titres d'articles, sitemap, robots, données structurées), qu'elle ne refait pas.

## Fait
- `interviews/[slug]` : titre, description, adresse canonique, aperçu de partage, données vidéo ; interviews publiées dans le sitemap (aucune pour l'instant).
- Accueil : données structurées Organization, Person, WebSite. Titres de `/services` et `/a-propos` plus précis.
- `BLOG_PROMPT.md` et `WORKFLOW_ARTICLE.md` : `SEO-optimization.md` prime (décision de Jules).

## Vérifié
Types, lint, build ; site servi en local : 14 articles avec 14 titres différents, 18 adresses dans le sitemap.

## Non vérifié
Une vraie page d'interview (aucune publiée).

## Pièges
- `scripts/blog-auto/write.mjs` lit `BLOG_PROMPT.md` jusqu'à `## Format de sortie` : garder ce titre. Ses « Règles de ce blog (elles priment) » et `checks.mjs` gardent une FAQ facultative et 700 à 1400 mots : à aligner dans cette session-là.
- `public/hero-image.png` est une capture de Starter Story : ne pas s'en servir comme image de partage.
