# ZAF'S ACTU — THE WORLD. ONE VIEW.

Fondateur / Créateur : ZAFISOA Dilhan Jean Reyna · © 2026 ZAF'S ACTU. All rights reserved.

Prototype de plateforme de veille d'actualités : PWA mobile-first en HTML, CSS et JavaScript purs.
**Aucune dépendance, aucun coût, aucun serveur nécessaire.**

> **Important : mode démonstration.** Toutes les actualités de `data.js` sont fictives. Aucune source réelle n'est
> connectée. Le site l'affiche en permanence (bandeau jaune) et la page « Sources » liste honnêtement ce qui
> n'est pas configuré.

## Lancer en local

Ouvrir `index.html` dans un navigateur suffit. Pour tester la PWA (hors ligne, installation), servir le dossier :

    python3 -m http.server 8000      # puis ouvrir http://localhost:8000

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | Structure de la page |
| `styles.css` | Design (clair / sombre, mobile-first) |
| `app.js` | Vues, recherche, filtres, favoris, règles et moteur de notifications |
| `data.js` | Jeu de données de démonstration (pays, catégories, histoires fictives) |
| `i18n.js` | Interface FR / EN / MG |
| `sw.js`, `manifest.webmanifest`, `icon.svg` | PWA : cache hors ligne, installation |

## Fonctionnalités réellement opérationnelles (testées)

- Accueil (à la une, en développement, tendances, catégories), fil avec recherche, filtres et tris
- Fiche d'histoire : résumés court / standard / détaillé, faits, déclarations officielles, allégations, affirmations non vérifiées, sources (reportage original vs reprise), historique
- Score de tendance 0-100 avec confiance et fenêtre d'observation, **absent** quand les données sont insuffisantes
- Carte du monde simplifiée (placement au niveau du pays uniquement)
- Favoris, histoires suivies, recherches enregistrées (convertibles en alertes), signalement d'un problème
- Centre de notifications : règles par pays / catégorie / mot-clé, seuil de priorité, mode immédiat ou résumé, heures calmes, plafond quotidien, pause, anti-doublon, statuts honnêtes
- Langues FR / EN / MG, thème clair / sombre, économie de données, export et effacement des données locales

## Limites connues (à lire avant toute mise en ligne)

1. **Pas de données réelles.** Il faut un backend (voir ci-dessous) pour ingérer RSS, YouTube, Reddit, etc.
2. **Pas de push serveur.** Le bouton de notification du navigateur n'affiche qu'une notification *locale* de test.
   Web Push exige un serveur, des clés VAPID et du HTTPS ; FCM exige un compte Firebase.
3. **Pas de comptes utilisateurs.** Favoris, règles et réglages sont dans le `localStorage` du navigateur.
4. **IA non connectée.** Les résumés de démo sont rédigés à la main. Un fournisseur IA doit être appelé côté serveur, jamais avec une clé dans le navigateur.
5. **Malagasy** : les textes de l'interface sont à faire relire par un locuteur natif. Les résumés d'histoires s'affichent en français (avertissement visible).
6. **Carte** : fond simplifié, pas un vrai fond cartographique.
7. **Pages légales** (mentions, conditions, cookies) et **contact** : à rédiger / renseigner par le propriétaire.
8. **Sécurité** : le prototype n'a pas de backend à protéger ; tout le contenu injecté est échappé côté client.
   Une revue de sécurité complète reste à faire dès l'ajout d'un serveur.

## Publier gratuitement

Le site est statique ; ces hébergeurs ont une offre gratuite (vérifier leurs limites actuelles avant de choisir) :

- **GitHub Pages** : créer un dépôt, y déposer ces fichiers, activer Pages sur la branche principale.
- **Cloudflare Pages** ou **Netlify** : glisser-déposer le dossier ou relier le dépôt.

Le nom de domaine personnalisé est payant ; l'adresse gratuite fournie par l'hébergeur suffit pour commencer.

## Pour passer aux vraies données (prochaines phases)

1. Backend (Node.js ou Python) avec base **SQLite** puis PostgreSQL, tâches planifiées avec reprise exponentielle.
2. Connecteurs : RSS d'abord (aucune clé), puis YouTube Data API et Reddit (clés et quotas requis).
3. Remplacer `STORIES` de `data.js` par un appel `fetch('/api/stories')`.
4. Web Push : générer des clés VAPID, enregistrer les abonnements côté serveur, envoyer avec une bibliothèque `web-push`.
5. Fournisseur IA appelé côté serveur ; garder les étiquettes « généré par IA » et les liens vers les sources.

## Tests

Les tests navigateur (Playwright) couvrent : rendu des pages, fiche, favoris, signalement, filtres, recherche,
carte, règles de notification, anti-doublon, plafond quotidien, heures calmes, pause, langues, statut des sources,
effacement des données, absence de débordement sur mobile (375 px) et absence d'erreur JavaScript.
