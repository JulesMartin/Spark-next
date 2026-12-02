# 02/12/2026 · Offre « une tâche à la fois »

- **Une seule offre** : automatisation branchée sur un tableau de bord, puis maintenance. Plus de coaching ni de création de site : `/services-old` supprimée, redirigée vers `/services`.
- **Vouvoiement** : accueil, /services, /a-propos, /reserver et appel final de toutes les pages (`SiteShell`). Le blog et les formulaires de guides restent au tutoiement.
- Bouton « Trouver ma tâche n°1 » (`CALL_LABEL`, `site-ui.tsx`) ; suivi PostHog `rdv_clic` inchangé.
- Accueil : le tableau de bord de Jules en preuve (`public/board-jules-fictif.jpg`, données de démonstration, retouché : deux libellés) remplace « Qui suis-je ? ».
- « Divisez par 10 » : décision de Jules, pas encore mesuré. Prix et garantie non affichés.
- **Erreur React 418 sur /blog corrigée** : `formatDate` (`site-ui.tsx`) calcule toujours les dates à l'heure de Paris. Avant, un article publié vers minuit avait un jour différent sur le serveur (UTC) et dans le navigateur.
- Bloc « Mon entreprise tourne sur ce tableau de bord » : photo de Jules, texte en paragraphes, « et plein d'autres outils encore ».
