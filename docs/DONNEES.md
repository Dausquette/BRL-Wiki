# Les données du wiki

Tout le contenu est dans `src/data/`. Aucun texte de jeu n'est écrit dans le code des pages.

| Fichier | Contenu |
|---|---|
| `heroes/<id>.json` | un héros : textes, sorts, états prédisposés, gameplay |
| `bestiary/<id>.json` | une créature : textes, coups, états, notes |
| `maps/<id>.json` | une carte : croquis, points d'intérêt, étages |
| `skilltrees/<héros>.json` | l'arbre d'un héros |
| `items.json`, `blessings.json` | objets, bénédictions |
| `companions.json` | compagnons : règles, niveaux, une entrée par compagnon. Avec `actions` (niveau, genre, nom, description, chiffres, précisions), le compagnon a sa fiche complète : `model` ou `models` (ou `image`), `health` (vie par niveau), `facts`, `look`, `tips` |
| `heroes/a-venir.json` | héros annoncés : kit décidé, synergies, compagnon |
| `states.json`, `stats.json` | états ; stats citées par les objets et l'arbre |
| `data.json` | l'onglet Data : stats actives en jeu, calcul des dégâts, temps de combat, glossaire |
| `move-labels.json` | nom affiché de chaque ligne de coup, quand une fiche en regroupe plusieurs |
| `generated/*.json` | **ne pas modifier à la main** : chiffres recopiés des tables du jeu par `npm run sync`, liste des modèles par `npm run models:optimize` |

Ajouter un fichier dans `heroes/`, `bestiary/` ou `maps/` suffit : le site le trouve seul. `npm run check` contrôle les identifiants, les liens et les statuts (lancé aussi avant chaque mise en ligne).

## Statuts

- `ready` : en jeu, fiche à jour
- `wip` : en cours (dans le jeu mais encore réglé, ou décidé et pas encore codé)
- `draft` : brouillon de conception
- `soon` : à venir (cartes, héros et formes de boss annoncés seulement)

## Liens croisés dans un texte

`[[type:id]]` affiche le nom de l'entrée et y mène ; `[[type:id|texte]]` change le texte affiché.
Types : `hero`, `spell` (`guts.coup-lourd`), `state`, `stat`, `item`, `bless`, `node` (`guts.coup-lourd`), `map`, `poi` (`monde-1.ville-du-comte`), `floor` (`arene.etage-05`), `mob`, `move` (`goule-volante.langue`), `companion`, `term` (mot du glossaire).
Les liens de retour (« Infligé par… ») sont calculés seuls.

## Une créature

```json
{
  "id": "goule-volante",
  "gameId": "Enemy_Ghoul",
  "name": "Goule volante",
  "status": "ready",
  "rank": "normal",
  "tier": 2,
  "force": "moyen",
  "worlds": [1],
  "family": "Goules",
  "tagline": "Une phrase qui la résume.",
  "description": ["Un paragraphe.", "Un autre, facultatif."],
  "model": "goule-volante",
  "states": ["empoisonnement"],
  "moves": [
    {
      "id": "langue",
      "name": "Coup de langue",
      "kind": "melee",
      "parry": "stun",
      "sources": ["MeleeAttacks/Enemy_Ghoul_Tongue"],
      "description": "Ce que fait le coup, vu du joueur.",
      "states": []
    }
  ],
  "tips": ["Conseil tiré du comportement réel."],
  "notes": ["À savoir, ou point encore ouvert."],
  "related": ["mob:goule-soigneuse"],
  "kana": { "text": "クイチギル", "meaning": "Je te déchire !" }, // réplique du jeu, facultative
  "places": ["monde-1.elfes-captifs"]
}
```

- `gameId` : ligne de `CombatStats.csv`. La vie, l'armure et la vitesse s'affichent seules : **ne jamais les recopier**. Sans ligne dans la table, on omet `gameId`.
- `rank` : `animal`, `normal`, `summon` (invocation, avec `summonedBy` : `["mob:sir-bayrou"]`), `apostle`, `miniboss`, `boss` (ces trois rangs forment la catégorie Apôtres).
- `force` (facultatif) : place dans le tier, `faible`, `moyen` ou `fort`. Elle s'affiche après le tier et classe les fiches.
- `eliteOf` : élite n'est pas un rang, c'est une version renforcée d'un ennemi. Une fiche à part n'existe que si cette version a son propre modèle ; on y met l'identifiant de l'ennemi d'origine. Pour les autres, la case « Version élite » de la fiche suffit.
- `kind` : `melee`, `ranged`, `zone`, `dash`, `summon`, `support`, `passive`.
- `parry` : `stun` (parade étourdissante), `deflect` (coup dévié), `unparryable`, ou absent si la question ne se pose pas.
- `sources` : `<Table>/<Ligne>` des CSV du jeu. Dégâts, préparation, récupération, recharge et portée s'affichent seuls.
- `phase` (facultatif, sur un coup) : titre de regroupement, ex. `"Phase 2"`.

## Un point d'intérêt (dans `maps/<id>.json`, tableau `pois`)

```json
{
  "id": "charnier-hante",
  "name": "Charnier hanté",
  "status": "ready",
  "icon": "charnier",
  "x": 24, "y": 40,
  "summary": "Ce que c'est, en une ou deux phrases.",
  "objective": "Ce qu'il faut accomplir.",
  "actions": ["Première chose à faire.", "Deuxième."],
  "reward": "Ce qu'on y gagne.",
  "fail": "Ce qui fait échouer (facultatif).",
  "mobs": ["fantome"],
  "notes": []
}
```

`x` et `y` sont en pourcentage du croquis. Pour remplacer le croquis dessiné par une image : la poser dans `public/images/maps/` et mettre `"sketch": { "image": "images/maps/monde-1.webp" }`.

`"plan": "ville"` sur un point d'intérêt affiche en plus le plan de la ville du comte dans sa fiche.

## Un arbre (dans `skilltrees/<héros>.json`)

Chaque sort a ses `paths` (voies au choix, avec leurs `steps`). `trunk` (facultatif) liste les rangs communs, avant le choix d'une voie.

## L'onglet Data (`data.json`)

- N'y mettre que des stats qui agissent en jeu, aux valeurs du mode Arène. Une stat seulement prévue reste dans `stats.json` : elle s'ouvre depuis les objets, sans paraître dans l'onglet.
- `key` : colonne de `CombatStats.csv`, et `cap` : ligne de `StatCaps.csv`. Valeurs et limites s'affichent alors seules après `npm run sync`. `format` : `num`, `pct`, `plus`, `mult`, `frames`, `sec`, `speed`, `metre`, `deg`.
- `heroStats` : les stats affichées sur chaque fiche de héros et dans le tableau comparatif. `projectile` et `gauge` se règlent dans la fiche du héros (`{ "name": "Rage", "stat": "rsize" }` ; `status` pour une jauge pas encore en jeu).
- `common` : même base pour tous les héros, une seule valeur affichée.
- `guts`, `serpico` et `bounds` remplacent ces valeurs par un texte, pour ce qui vient des règles de l'arène.
- Une entrée de même `id` que dans `stats.json` la remplace partout sur le site.
- Une durée se donne en images et en secondes (60 images par seconde).

## Images et modèles 3D

- `model` : identifiant d'un modèle de `public/models/`. L'image de remplacement et la vignette du même nom sont trouvées seules.
- `models` : plusieurs formes, avec un bouton pour chacune : `[{ "id": "guts", "label": "Chevalier noir" }, …]`.
- `image` : une image simple, chemin depuis `public/`, quand il n'y a pas de modèle.
- `modelNote` : une phrase sous le modèle, par exemple « Modèle provisoire ».
- `forms` : les fiches d'un même boss sous ses différentes formes ; un sélecteur passe de l'une à l'autre. À écrire dans chacune d'elles.
- Sans rien de tout cela, la fiche affiche « Modèle 3D à venir ».
- Une vignette mal cadrée se règle dans `scripts/thumb.mjs` (table `FRAME`), puis `node scripts/thumb.mjs <id>`.

## Objets et états

- Un objet a un `kind` : `partage`, `unique`, `malin`, `mythique`, `consommable` ou `aventure`, et ses liens par `states`, `stats` et `spells`.
- Un état a `"kind": "etat"` (posé par les objets et l'arbre) ou `"entrave"` (gêne sans compter comme un état), et une `color`. Une entrave a aussi un `target`, qui la subit : `heros`, `ennemis` ou `tous`.
- `npm run import:arene` met à jour ces fichiers depuis le catalogue de l'arène, sans toucher aux entrées qui n'y sont pas. `"lock": true` protège une entrée corrigée à la main. `hero`, dans `states.json`, marque un état propre à un héros.
