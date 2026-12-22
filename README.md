# WDIF : propositions de page d'accueil

Maquettes de travail pour la refonte du site de Women Deserve It Foundation (Moncton, N.-B.), préparées par Aequus. Ce n'est pas le site officiel de la fondation.

- `index.html` : présentation des cinq propositions et formulaire de choix
- `accueil-a.html`, `accueil-b.html`, `accueil-c.html` : les propositions A « Seuil », B « Récit » et C « Atelier »
- `accueil-a-plus.html` : la proposition A+ « Seuil en mouvement » (retour du client du 17 décembre 2026 : la présentation de A avec le dynamisme de B et C) ; ses mouvements sont dans `assets/css/proposition-a-plus.css`
- `accueil-d.html` : la proposition D « Mille morceaux » (22 décembre 2026), une histoire au défilement : des milliers de papiers découpés, dessinés par la carte graphique (WebGL 2, sans bibliothèque), passent d'une figure à l'autre. `assets/js/morceaux.js` : le moteur et les figures ; `assets/js/recit-d.js` : la mise en scène (tableaux `PLANS` et `PANS`) ; `assets/js/morceaux-donnees.js` : le portrait et l'emblème en données ; `assets/css/proposition-d.css` : tous ses styles, téléphone compris. Sans WebGL 2 ou si l'appareil demande moins d'animations, la même histoire s'affiche en écrans fixes
- `assets/css/telephone.css` : toutes les règles propres au téléphone et à la tablette, chargées en dernier sur chaque page (audit mobile du 22 décembre 2026) ; `assets/js/barre.js` efface la barre de comparaison quand on descend
- `icones.html` : la charte : logo, icônes, formes et illustrations
- `credits.html` : crédits des photos (Unsplash) et des images générées (Gemini)
- `assets/logo/` : le logo de WDIF (médaillon repris de wdifondation.org et redessiné en vectoriel), l'icône d'onglet et l'icône d'écran d'accueil

Les images sont provisoires. Elles seront remplacées par de vraies photos, prises avec l'accord écrit des participantes.
