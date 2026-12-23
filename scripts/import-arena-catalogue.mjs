// Fusionne le catalogue de l'arène (docs/briefs/arene-catalogue.html du dépôt du jeu) dans items.json, blessings.json,
// stats.json, states.json et skilltrees/guts.json. Usage : npm run import:arene -- "C:/chemin/arene-catalogue.html" [prénoms à retirer des textes, séparés par des virgules]
// Règle : le catalogue l'emporte sur les champs qu'il décrit ; ce qui est ajouté à la main (image, modèle, icône, champs
// en plus) est gardé, et une entrée absente du catalogue n'est jamais supprimée (elle est signalée).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const file = process.argv[2];
if (!file) { console.error('Indiquer le chemin de arene-catalogue.html'); process.exit(1); }
const data = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'src/data');
const html = readFileSync(file, 'utf8');
const grab = name => {
  const m = html.match(new RegExp(`const ${name} = ([\\[{][\\s\\S]*?\\n[\\]}]);`)) ?? html.match(new RegExp(`const ${name} = (.*);`));
  if (!m) throw new Error(`${name} introuvable dans le catalogue`);
  return vm.runInNewContext(`(${m[1]})`, {});
};
const STATS = grab('STATS'), BLESS = grab('BLESS'), ITEMS = grab('ITEMS'), TREE = grab('TREE');

const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const status = st => ({ V: 'wip', P: 'draft', C: 'draft', T: 'draft' })[st] ?? 'draft';
const names = (process.argv[3] ?? '').split(',').map(n => n.trim()).filter(Boolean).join('|');
const NAMES = names ? new RegExp(`\\s*\\((?:${names})[^)]*\\)|[^\\n.(]*\\b(${names})\\b[^\\n.)]*\\.?`, 'g') : /(?!)/g;
// Le catalogue est un document de travail : on retire ce qui s'adresse à son auteur.
const clean = s => (s ?? '').replace(/\s*\((à nommer|à renommer|nom proposé|proposé|décidé[^)]*|à confirmer)\)/gi, '')
  .replace(/^Avis de \S+\s*:.*$/gim, '').replace(/\s*\([^()]*conseillé[^()]*\)/g, '').replace(/\(proposé : /g, '(').replace(/ \(valeurs de la session[^)]*\)/g, '').replace(/\b(Proposé|Ma proposition)\s*:\s*/g, '').replace(/ ; plafond retiré/g, '').replace(/Attention\s*:.*session.*$/gim, '').replace(/ \(déjà là\)/g, ' (déjà en jeu)').replace(/À créer\.\s*/g, '').replace(/^Essaie le calculateur.*$/gim, '')
  .replace(/^(\S+ le remplit\.|Supprimé par \S+\.)$/g, '').replace(/\(ta phrase s'arrête là\)/g, '').replace(NAMES, '').replace(/[ \t]+/g, ' ').replace(/ ([.,])/g, '$1').trim();
const ACTION = { 'Coup léger': 'coup-leger', 'Coup lourd': 'coup-lourd', 'Arbalète': 'sort-projectile', 'Canon': 'sort-de-controle', 'Ruée légère': 'coup-leger', 'Tourbillon': 'coup-leger', 'Ruée lourde': 'coup-lourd', 'Parade': 'sort-de-parade', 'Esquive': 'sort-d-esquive', 'Ultime': 'sort-ultimate' };
const STATE_NAMES = new Set(['Brûlure', 'Saignement', 'Vulnérable', 'Gel', 'Effroi', 'Empoisonnement', 'Chaos', 'Courroux']);

function merge(name, incoming, prune = []) {
  const path = join(data, name);
  const old = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : [];
  const byId = new Map(old.map(e => [e.id, e]));
  let added = 0, changed = 0;
  for (const e of incoming) {
    const cur = byId.get(e.id);
    if (!cur) { byId.set(e.id, e); added++; }
    else if (cur.lock) continue; // "lock": true dans une entrée : jamais réécrite
    else { const next = { ...cur, ...e }; if (JSON.stringify(next) !== JSON.stringify(cur)) { byId.set(e.id, next); changed++; } }
  }
  prune.forEach(id => byId.delete(id));
  const known = new Set(incoming.map(e => e.id));
  const extra = old.filter(e => !known.has(e.id) && !prune.includes(e.id)).map(e => e.id);
  writeFileSync(path, JSON.stringify([...byId.values()], null, 2) + '\n');
  console.log(`${name} : ${added} ajout(s), ${changed} mise(s) à jour${extra.length ? `, hors catalogue : ${extra.join(', ')}` : ''}`);
}

const FAMILY = f => (f === 'Survie' ? 'Vie et défense' : f);
merge('stats.json', STATS.filter(s => s[1] !== 'États' || s[0] === 'dur').map(([id, family, name, base, bounds, summary, formula]) => ({
  id, name, family: id === 'dur' ? 'Attaque et dégâts' : FAMILY(family), base: clean(base), bounds: clean(bounds), summary: clean(summary), formula: clean(formula).split('\n').map(x => x.trim()).filter(Boolean),
})));

merge('states.json', STATS.filter(s => s[1] === 'États' && STATE_NAMES.has(s[0])).map(([id, , name, duration, , summary, formula]) => ({
  id: slug(id), name: name.replace(/ \([^)]*\)$/, ''), kind: 'etat', status: 'draft', duration: clean(duration), summary: clean(summary),
  rules: clean(formula).split('\n').map(x => x.trim()).filter(Boolean),
})));

const GROUP = { off: 'Offensif', def: 'Défensif', util: 'Utilitaire', autre: 'Autre' };
merge('blessings.json', BLESS.map(b => ({
  id: b.id, name: b.name, group: GROUP[b.g], status: 'draft', maxRank: 8,
  lines: b.lines.map(([stat, label, perRank, unit]) => ({ stat, label, perRank, unit })),
})));

const KIND = { U: 'unique', M: 'malin', Y: 'mythique', S: 'partage', C: 'consommable' };
const dropped = ITEMS.filter(i => i.st === 'X').map(i => i.id);
merge('items.json', ITEMS.filter(i => i.st !== 'X').map(i => {
  const values = [
    ...Object.entries(i.v ?? {}).map(([stat, v]) => STATE_NAMES.has(stat) ? { state: slug(stat), values: v } : { stat, values: v }),
    ...(i.free ? [{ label: i.free.t, values: i.free.v }] : []),
  ];
  const e = {
    id: i.id, name: clean(i.name), kind: KIND[i.k], family: FAMILY(i.fam), status: status(i.st),
    effect: clean(i.eff), legendary: clean(i.leg), malus: clean(i.bad), quest: clean(i.quest), price: i.price ?? '',
    stats: (i.stats ?? []).filter(s => !STATE_NAMES.has(s)), states: [...new Set([...(i.stats ?? []).filter(s => STATE_NAMES.has(s)), ...(i.apply ?? []).map(a => a[1])])].map(slug),
    spells: [...new Set((i.apply ?? []).map(a => ACTION[a[0]]).filter(Boolean))], values,
    nameTbd: /à nommer|à renommer|nom proposé|à trouver/i.test(i.name) || undefined, later: i.st === 'T' || undefined, secret: i.secret || undefined, flat: i.flat || undefined,
  };
  if (/^u-(off|def|rune)$/.test(i.id)) e.hero = 'guts'; if (i.id === 'u-sch') e.hero = 'schierke'; if (i.id === 'u-ser') e.hero = 'serpico';
  return JSON.parse(JSON.stringify(e, (k, v) => v === '' || (Array.isArray(v) && !v.length) ? undefined : v));
}), dropped);

const RIPOSTE = "Premier bonus d'une des deux voies : la [[stat:rip|riposte]], +10 % d'Attaque et de Puissance pendant 5 s après une parade réussie. La voie reste à choisir.";
const SPELL = { 'Coup lourd': 'coup-lourd', 'Sort projectile (arbalète)': 'sort-projectile', 'Sort de parade': 'sort-de-parade', 'Sort de contrôle (canon)': 'sort-de-controle', "Sort d'esquive": 'sort-d-esquive', 'Passif': 'passif', 'Sort ultimate (Frénésie du fauve)': 'sort-ultimate', 'Sort soutien (Courage)': 'sort-soutien' };
merge('skilltrees/guts.json', TREE.map(t => ({
  id: SPELL[t.name], name: t.name.replace(/ \(.*\)/, ''), spell: SPELL[t.name], status: 'draft', levels: t.lv, shared: !!t.shared,
  paths: [
    { id: 'etat', name: t.state ? `Voie ${t.state === 'Chaos' ? 'du Chaos' : `de ${t.state}`}` : 'Première voie', ...(t.state ? { state: slug(t.state) } : {}), branches: t.sub ? 2 : 0 },
    { id: 'libre', name: t.alt ? `Voie de ${t.alt}` : t.state ? 'Voie sans état' : 'Seconde voie', branches: t.sub ? 2 : 0 },
  ],
  upgrades: (t.placed ?? []).map(clean).map(x => (/^1er boost.*Riposte/.test(x) ? RIPOSTE : x)), ideas: (t.ideas ?? []).map(clean), stats: t.stats,
})));
