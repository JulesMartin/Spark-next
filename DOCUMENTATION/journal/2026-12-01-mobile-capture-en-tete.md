# 01/12/2026 · Mobile : en-tête, pop-up de capture, indicatif

Demandé par Jules (captures iPhone, 375 px) ; reproduit puis vérifié dans WebKit (320, 360, 375, 393, 430 px), envoi du formulaire intercepté.

- **Saut au scroll** : le bouton « Réserver un appel » arrivait dans l'en-tête et passait à la ligne (93 → 131 px, toute la page bougeait de 38 px). Il est maintenant **toujours affiché** (ordinateur et mobile) ; sur mobile, seule la rangée d'onglets se range, par `clip-path`, donc sans changer la hauteur. Sous 365 px, les logos des réseaux laissent la place au bouton. La question tapée de l'accueil réserve deux lignes (elle faisait bouger la page de 23 px). `data-hero-cta` retiré.
- **Bandeau « C'est dans ta boîte » flou** : animation `both` avec un filtre, donc `filter:blur(0px)` restait posé et Safari affichait le bloc en basse définition. Règle : une animation qui part d'un `blur()` se met en `backwards`, pas `both`. En-tête mobile opaque (le bandeau se voyait à travers).
- **Pop-up sans marge à droite** : colonne de grille `auto` plus large que l'écran → `minmax(0,1fr)`.
- **Page qui scrolle derrière la pop-up** : Safari iPhone ignore `overflow:hidden` → `body` en `position:fixed` tant que la pop-up est là.
- **Indicatif** : se ferme en touchant dehors (`pointerdown` ; Safari iPhone n'envoie pas `mousedown` sur un texte) et avec Échap. Champ indicatif violet en 16 px (en dessous, l'iPhone zoome).
- **Faux dashboard** : les listes (`.dash-cols`) sont masquées sous 860 px.

À vérifier sur un vrai iPhone : le fond ne scrolle plus (clavier ouvert compris), la liste se ferme au toucher dehors.
