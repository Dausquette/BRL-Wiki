# Wiki BRL

Wiki statique du roguelite : héros, bonus et progression, maps, bestiaire, avec une recherche globale et des modèles 3D à faire tourner. React, Vite et three.js ; aucun serveur, prêt pour GitHub Pages (chemins relatifs, routes dans le `#`).

Projet de fan non commercial, sans lien avec les ayants droit.

## Lancer

```
npm install
npm run dev
```

`npm run build` contrôle les données et les types, puis écrit le site dans `dist/`. `npm run preview` montre ce résultat.

## Mettre à jour le contenu

Tout est dans `src/data/`, un fichier par héros, créature et map ; le code des pages ne contient aucun texte de jeu. Le format, les statuts (`ready`, `wip`, `draft`, `soon`) et les liens croisés `[[state:gel]]` sont décrits dans [docs/DONNEES.md](docs/DONNEES.md).

| Commande | Effet |
|---|---|
| `npm run check` | contrôle identifiants, liens, statuts, modèles et images |
| `npm run sync -- <dossier UEBRL/Data du jeu>` | recopie les chiffres du jeu dans `src/data/generated/` |
| `npm run import:arene -- <arene-catalogue.html>` | met à jour objets, bénédictions, stats, états et arbre depuis le catalogue de l'arène |
| `npm run models:optimize -- <dossier> [id…]` | compresse des `.glb` vers `public/models/`, avec image et vignette |

**Ajouter un modèle 3D** : déposer `<id>.glb` et une image `<id>.webp` (fond transparent) dans un dossier, lancer `models:optimize`, puis écrire `"model": "<id>"` dans la fiche. `scripts/blender_export_models.py` fait les deux à partir des FBX du jeu.

**Remplacer le croquis d'une map** : mettre l'image dans `public/images/maps/` et son chemin dans `sketch.image` de la map. Les repères se placent avec `x` et `y`, en pourcentage du croquis.

## Mise en ligne

Chaque push sur `main` lance `.github/workflows/deploy.yml`. Une seule fois, dans le dépôt : **Settings > Pages > Source : GitHub Actions**.
