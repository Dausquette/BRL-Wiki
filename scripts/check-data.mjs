// Contrôle des données : identifiants, statuts, liens croisés, tables du jeu, modèles 3D et images. Lancé avant chaque mise en ligne.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), data = join(root, 'src/data');
const errors = [], warnings = [];
const read = f => { try { return JSON.parse(readFileSync(join(data, f), 'utf8')); } catch (e) { errors.push(`${f} : JSON illisible (${e.message})`); return null; } };
const dir = d => readdirSync(join(data, d)).filter(f => f.endsWith('.json')).map(f => [`${d}/${f}`, read(`${d}/${f}`)]).filter(([, v]) => v);

const heroes = dir('heroes').filter(([f]) => !f.endsWith('a-venir.json')), mobs = dir('bestiary'), maps = dir('maps'), trees = dir('skilltrees');
const upcoming = read('heroes/a-venir.json').upcoming, items = read('items.json'), blessings = read('blessings.json'), companions = read('companions.json'), states = read('states.json'), stats = read('stats.json'), info = read('data.json'), heroStats = read('generated/hero-stats.json'), caps = read('generated/stat-caps.json');
const moves = read('generated/game-moves.json'), gameStats = read('generated/game-stats.json'), tower = read('generated/arena-tower.json'), labels = read('move-labels.json');

const ids = new Set(), STATUS = new Set(['ready', 'wip', 'draft', 'soon']);
const add = (where, type, id, status) => {
  const key = `${type}:${id}`;
  if (!id || !/^[a-z0-9.-]+$/.test(id)) errors.push(`${where} : identifiant invalide « ${id} » (minuscules, chiffres et tirets)`);
  if (ids.has(key)) errors.push(`${where} : identifiant en double « ${key} »`);
  if (status !== null && !STATUS.has(status)) errors.push(`${where} : statut inconnu « ${status} » pour ${key}`);
  ids.add(key);
};
const file = (where, id) => { if (`${where}` && !where.endsWith(`/${id}.json`)) errors.push(`${where} : l'identifiant « ${id} » doit être le nom du fichier`); };

for (const s of states) add('states.json', 'state', s.id, s.status);
for (const s of states) if (s.kind === 'entrave' && !['tous', 'heros', 'ennemis'].includes(s.target)) errors.push(`states.json : « target » manquant ou inconnu pour ${s.id}`);
for (const s of stats) add('stats.json', 'stat', s.id, null);
for (const f of info.families) for (const s of f.stats) {
  ids.has(`stat:${s.id}`) || add('data.json', 'stat', s.id, null);
  if (s.key && ['Guts', 'Serpico'].some(h => typeof heroStats[h][s.key] !== 'number')) errors.push(`data.json : colonne inconnue « ${s.key} » pour ${s.id}`);
  if (s.cap && !caps[s.cap]) errors.push(`data.json : limite inconnue « ${s.cap} » pour ${s.id}`);
}
for (const t of [...info.words, ...info.timing.terms]) add('data.json', 'term', t.id, null);
for (const i of items) add('items.json', 'item', i.id, i.status);
for (const b of blessings) add('blessings.json', 'bless', b.id, b.status);
for (const c of companions.companions) add('companions.json', 'companion', c.id, c.status);
for (const h of upcoming) add('heroes/a-venir.json', 'hero', h.id, null);
for (const [f, h] of heroes) { file(f, h.id); add(f, 'hero', h.id, h.status); for (const s of h.spells) add(f, 'spell', `${h.id}.${s.id}`, s.status); }
for (const [f, m] of mobs) { file(f, m.id); add(f, 'mob', m.id, m.status); for (const v of m.moves) add(f, 'move', `${m.id}.${v.id}`, null); }
for (const [f, m] of maps) { file(f, m.id); add(f, 'map', m.id, m.status); for (const p of m.pois ?? []) add(f, 'poi', `${m.id}.${p.id}`, p.status); }
for (const fl of tower.floors) add('arena-tower.json', 'floor', `arene.${fl.id}`, null);
for (const [f, nodes] of trees) { const hero = f.split('/')[1].replace('.json', ''); for (const n of nodes) add(f, 'node', `${hero}.${n.id}`, n.status); }

const ref = (where, type, id) => { if (!ids.has(`${type}:${id}`)) errors.push(`${where} : lien vers une entrée inconnue « ${type}:${id} »`); };
const model = (where, id) => {
  if (!id) return;
  if (!existsSync(join(root, 'public/models', `${id}.glb`))) errors.push(`${where} : modèle absent public/models/${id}.glb`);
  if (!existsSync(join(root, 'public/images/thumbs', `${id}.webp`))) errors.push(`${where} : vignette absente public/images/thumbs/${id}.webp`);
  if (!existsSync(join(root, 'public/images/models', `${id}.webp`))) errors.push(`${where} : image de remplacement absente public/images/models/${id}.webp`);
};
const image = (where, p) => { if (p && !existsSync(join(root, 'public', p))) errors.push(`${where} : image absente public/${p}`); };
const source = (where, s) => { if (!moves[s]) errors.push(`${where} : ligne de table inconnue « ${s} » (npm run sync ?)`); };
const inText = (where, v) => { for (const [, type, id] of JSON.stringify(v).matchAll(/\[\[([a-z]+):([^\]|]+)/g)) ref(where, type, id); };

for (const [f, v] of [...heroes, ...mobs, ...maps, ...trees, ['items.json', items], ['states.json', states], ['stats.json', stats], ['data.json', info], ['blessings.json', blessings], ['companions.json', companions], ['heroes/a-venir.json', upcoming]]) inText(f, v);
for (const m of Object.values(info.moves).flat()) source('data.json', m.source);
for (const [f, h] of heroes) {
  [h.projectile?.stat, h.gauge?.stat].filter(Boolean).forEach(x => ref(f, 'stat', x));
  h.predisposedStates.forEach(s => ref(f, 'state', s)); [h.model, ...(h.models ?? []).map(m => m.id)].forEach(m => model(f, m)); image(f, h.image);
  if (h.gameId && !gameStats[h.gameId]) errors.push(`${f} : gameId inconnu « ${h.gameId} »`);
  h.spells.forEach(s => { s.states.forEach(x => ref(f, 'state', x)); s.sources.forEach(x => source(f, x)); });
}
for (const [f, m] of mobs) {
  m.states.forEach(s => ref(f, 'state', s)); [m.model, ...(m.models ?? []).map(x => x.id)].forEach(x => model(f, x)); image(f, m.image);
  if (m.gameId && !gameStats[m.gameId]) warnings.push(`${f} : pas de stats du jeu pour « ${m.gameId} »`);
  if (!['animal', 'normal', 'summon', 'apostle', 'miniboss', 'boss'].includes(m.rank)) errors.push(`${f} : rang inconnu « ${m.rank} »`);
  if (m.eliteOf) ref(f, 'mob', m.eliteOf);
  if (m.force && (!m.tier || !['faible', 'moyen', 'fort'].includes(m.force))) errors.push(`${f} : force « ${m.force} » inconnue, ou sans tier`);
  m.moves.forEach(v => { v.states.forEach(x => ref(f, 'state', x)); v.sources.forEach(x => source(f, x)); });
  (m.places ?? []).forEach(p => ref(f, 'poi', p)); (m.related ?? []).forEach(r => { const [t, id] = r.split(/:(.*)/); ref(f, t, id); }); (m.summonedBy ?? []).forEach(r => ref(f, 'mob', r.replace('mob:', ''))); (m.forms ?? []).forEach(x => ref(f, 'mob', x.id));
}
for (const [f, m] of maps) for (const p of m.pois ?? []) {
  p.mobs.forEach(x => ref(f, 'mob', x)); image(f, p.image);
  if (!(p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100)) errors.push(`${f} : ${p.id} hors du croquis (x et y entre 0 et 100)`);
}
for (const i of items) { i.states?.forEach(x => ref(`items.json ${i.id}`, 'state', x)); i.stats?.forEach(x => ref(`items.json ${i.id}`, 'stat', x)); model(`items.json ${i.id}`, i.model); image('items.json', i.image); }
for (const c of companions.companions) { c.stats.forEach(s => ref('companions.json', 'stat', s)); [c.model, ...(c.models ?? []).map(m => m.id)].forEach(m => model('companions.json', m)); image('companions.json', c.image); }
upcoming.forEach(h => h.companion && ref('heroes/a-venir.json', 'companion', h.companion));
for (const b of blessings) { b.lines.forEach(l => l.stat && ref(`blessings.json ${b.id}`, 'stat', l.stat)); image('blessings.json', b.image); }
for (const [f, nodes] of trees) { const hero = f.split('/')[1].replace('.json', ''); for (const n of nodes) { ref(f, 'spell', `${hero}.${n.spell}`); n.paths.forEach(p => p.state && ref(f, 'state', p.state)); n.stats.forEach(s => ref(f, 'stat', s)); } }
Object.keys(labels).forEach(s => source('move-labels.json', s));

warnings.forEach(w => console.warn(`  à voir : ${w}`));
if (errors.length) { errors.forEach(e => console.error(`  ERREUR ${e}`)); console.error(`\n${errors.length} erreur(s) dans les données.`); process.exit(1); }
console.log(`Données valides : ${heroes.length} héros, ${mobs.length} créatures, ${items.length} objets, ${blessings.length} bénédictions, ${companions.companions.length} compagnons, ${states.length} états, ${stats.length} stats, ${maps.length} maps, ${ids.size} entrées en tout.`);
