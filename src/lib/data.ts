// Charge toutes les données et construit le registre des entrées (recherche, liens croisés, liens de retour).
import type { Blessing, CompanionInfo, DataInfo, DataStat, Entry, EntryType, Floor, GameMap, Hero, Item, Mob, MoveRow, Stat, State, TreeNode, UpcomingHero } from './types';
import itemsJson from '../data/items.json';
import blessingsJson from '../data/blessings.json';
import companionsJson from '../data/companions.json';
import statesJson from '../data/states.json';
import statsJson from '../data/stats.json';
import dataJson from '../data/data.json';
import heroStatsJson from '../data/generated/hero-stats.json';
import capsJson from '../data/generated/stat-caps.json';
import { num } from './format';
import upcomingJson from '../data/heroes/a-venir.json';
import moveLabels from '../data/move-labels.json';
import gameStatsJson from '../data/generated/game-stats.json';
import gameMovesJson from '../data/generated/game-moves.json';
import towerJson from '../data/generated/arena-tower.json';
import elitesJson from '../data/generated/elites.json';
import coopJson from '../data/generated/coop-scaling.json';
import modelsJson from '../data/generated/models.json';

const all = <T,>(files: Record<string, unknown>): T[] => Object.values(files) as T[];
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'fr');

const heroFiles = import.meta.glob(['../data/heroes/*.json', '!../data/heroes/a-venir.json'], { eager: true, import: 'default' });
const mobFiles = import.meta.glob('../data/bestiary/*.json', { eager: true, import: 'default' });
const mapFiles = import.meta.glob('../data/maps/*.json', { eager: true, import: 'default' });
const treeFiles = import.meta.glob('../data/skilltrees/*.json', { eager: true, import: 'default' });

const HERO_ORDER = ['guts', 'serpico'];
const rank = (id: string) => { const i = HERO_ORDER.indexOf(id); return i < 0 ? 99 : i; };

export const heroes = all<Hero>(heroFiles).sort((a, b) => rank(a.id) - rank(b.id) || byName(a, b));
export const upcomingHeroes = (upcomingJson as { upcoming: UpcomingHero[] }).upcoming;
const FORCE = ['faible', 'moyen', 'fort'];
export const mobs = all<Mob>(mobFiles).sort((a, b) => (a.tier ?? 9) - (b.tier ?? 9) || FORCE.indexOf(a.force ?? '') - FORCE.indexOf(b.force ?? '') || byName(a, b));
/** « tier 1 fort », ou « tier 1 » si la place dans le tier n'est pas fixée. */
export const tierLabel = (m: Mob) => `tier ${m.tier}${m.force ? ` ${m.force}` : ''}`;
export const maps = all<GameMap>(mapFiles).sort((a, b) => a.mode.localeCompare(b.mode) || a.order - b.order);
export const items = itemsJson as unknown as Item[];
export const blessings = blessingsJson as unknown as Blessing[];
export const companionInfo = companionsJson as unknown as CompanionInfo;
export const companions = companionInfo.companions;
export const states = statesJson as unknown as State[];
export const dataInfo = dataJson as unknown as DataInfo;

// Onglet Data : les valeurs viennent des tables du jeu (key, cap), sauf celles écrites à la main dans data.json.
const heroStats = heroStatsJson as unknown as Record<string, Record<string, number>>, caps = capsJson as unknown as Record<string, (number | null)[]>;
/** Durée en images et en secondes : « 5 images (0,08 s) ». */
export const frames = (v: number) => `${num(v)} images (${num(v / 60)} s)`;
const FORMAT: Record<string, (v: number) => string> = {
  num: v => num(v), pct: v => `${num(v * 100, 1)} %`, plus: v => `+${num(v * 100, 1)} %`, mult: v => `×${num(v)}`, frames, sec: v => `${num(v)} s`,
  speed: v => `${num(v / 100, 1)} m/s`, metre: v => `${num(v / 100, 1)} m`, deg: v => `${num(v)}°`,
};
const UNIT: Record<string, (v: number) => string> = { frames: v => `${num(v)} images`, plus: v => FORMAT.pct(v) };
const show = (s: DataStat, hero: string): string => COMPUTED[s.id] ? COMPUTED[s.id](hero) : (s.key ? FORMAT[s.format!](heroStats[hero][s.key]) : '');
const limits = (s: DataStat) => {
  const f = UNIT[s.format!] ?? FORMAT[s.format!], [min, max] = caps[s.cap ?? ''] ?? [];
  return min != null && max != null ? `${f(min).replace(/ (?:images|s|m|m\/s|%)$/, '')} à ${f(max)}`.replace('-', '−') : max != null ? `${f(max)} au plus` : '';
};
/** Combo au clic de chaque héros : cadence et DPS théorique, calculés sur les coups des tables du jeu. */
const CLICK_COMBO: Record<string, string[]> = { Guts: ['Guts_Light_1', 'Guts_Light_2', 'Guts_Light_3'], Serpico: ['Serpico_Light_1', 'Serpico_Light_2', 'Serpico_Light_3'] };
const combo = (hero: string) => {
  const s = heroStats[hero], hits = CLICK_COMBO[hero].map(id => (gameMovesJson as unknown as Record<string, Record<string, number>>)[`MeleeAttacks/${id}`]);
  const time = hits.reduce((t, m) => t + (m.impactFrames ? m.impactFrames / 60 : m.windup) + m.recovery, 0);
  const damage = hits.reduce((t, m) => t + m.damage + Math.ceil(s.Attack * (m.ratio ?? 0) - 1e-6), 0);
  return { cadence: hits.length / time, dps: (damage / time) * (1 + s.CritChance * (s.CritDamage - 1)) };
};
const COMPUTED: Record<string, (hero: string) => string> = { aspd: h => `${num(combo(h).cadence, 2)} coups/s`, dps: h => `${num(combo(h).dps, 0)} dégâts/s` };
const known = new Map((statsJson as unknown as Stat[]).map(s => [s.id, s]));
for (const f of dataInfo.families) for (const s of f.stats) known.set(s.id, {
  id: s.id, name: s.name, family: f.name, summary: s.summary, formula: s.formula ?? known.get(s.id)?.formula ?? [], status: s.status,
  base: s.guts ?? show(s, 'Guts'), common: s.common, serpico: f.only || f.shared || s.common ? undefined : s.serpico ?? show(s, 'Serpico'), bounds: s.bounds ?? (limits(s) || (known.get(s.id)?.bounds ?? '')),
});
export const stats = [...known.values()];
/** Étiquette de la valeur principale d'une stat. */
export const valueLabel = (s: Stat) => (s.common ? 'Tous' : dataInfo.families.find(f => f.name === s.family)?.shared ? 'Valeur' : 'Guts');
export const trees: Record<string, TreeNode[]> = Object.fromEntries(
  Object.entries(treeFiles).map(([file, nodes]) => [file.split('/').pop()!.replace('.json', ''), nodes as TreeNode[]]),
);
export const tower = towerJson as unknown as { floors: Floor[]; tiers: Record<string, number> };
export const gameStats = gameStatsJson as unknown as Record<string, Record<string, number>>;
export const gameMoves = gameMovesJson as unknown as Record<string, MoveRow>;
export const labels = moveLabels as Record<string, string>;
export const elites = elitesJson as unknown as Record<string, Record<string, number>>;
export const coop = coopJson as unknown as Record<string, Record<string, number>>;
export const modelFiles = modelsJson as unknown as Record<string, { size: number }>;

export const modelUrl = (id: string) => `./models/${id}.glb`;
export const posterUrl = (id: string) => `./images/models/${id}.webp`;
export const hasModel = (id?: string): id is string => !!id && id in modelFiles;
/** Image d'une fiche : celle indiquée dans les données, sinon la vue du modèle 3D. */
export const imageOf = (e: { image?: string; model?: string }) =>
  e.image ? `./${e.image}` : hasModel(e.model) ? posterUrl(e.model) : undefined;

/** Petite image carrée de la même fiche. */
export const thumbOf = (e: { image?: string; model?: string }) =>
  e.image ? `./${e.image}` : hasModel(e.model) ? `./images/thumbs/${e.model}.webp` : undefined;

export const KIND_LABEL: Record<string, string> = {
  unique: 'Unique', malin: 'Malin', mythique: 'Mythique', partage: 'Partagé', consommable: 'Consommable', aventure: 'Aventure',
};
export const RANK_LABEL: Record<string, string> = {
  boss: 'Boss', miniboss: 'Mini-boss', apostle: 'Apôtre', summon: 'Invocation', normal: 'Ennemi', animal: 'Animal',
};
/** Rang complet : un boss ou un mini-boss est toujours un apôtre. */
export const rankLabel = (m: Mob) => (m.rank === 'boss' || m.rank === 'miniboss' ? `Apôtre, ${RANK_LABEL[m.rank].toLowerCase()}` : RANK_LABEL[m.rank]);
export const TYPE_LABEL: Record<EntryType, string> = {
  hero: 'Héros', spell: 'Sort', state: 'État', stat: 'Stat', item: 'Objet', bless: 'Bénédiction', node: "Nœud d'arbre",
  map: 'Map', poi: "Point d'intérêt", floor: "Étage de l'arène", mob: 'Créature', move: 'Coup de créature', companion: 'Compagnon', term: 'Glossaire',
};
export const STATUS_LABEL = { ready: 'Prêt', wip: 'En cours', draft: 'Brouillon', soon: 'À venir' } as const;

const STAT_ICON: Record<string, string> = {
  'Attaque et dégâts': 'epee', 'Vie et défense': 'coeur', 'Déplacement et recharges': 'sort-d-esquive', 'Sweet spot': 'cible', 'Passif': 'passif',
  'Coup léger': 'coup-leger', 'Coup lourd': 'coup-lourd', 'Sort projectile': 'sort-projectile', 'Sort de contrôle': 'sort-de-controle',
  'Sort de parade': 'sort-de-parade', "Sort d'esquive": 'sort-d-esquive', 'Sort soutien': 'sort-soutien', 'Sort ultimate': 'sort-ultimate',
  'Fatigue des ennemis': 'epuisement', 'Or et tirage': 'or',
};
export const statIcon = (s: Stat) => dataInfo.families.find(f => f.name === s.family)?.icon ?? STAT_ICON[s.family] ?? 'epee';
export const itemIcon = (i: Item) => i.states?.[0] ?? i.spells?.[0] ?? i.kind;

/** Retire les crochets d'un texte à liens croisés. */
export const plain = (t: string) => t.replace(/\[\[([a-z]+):([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, ty, id, label) => label ?? registry.get(`${ty}:${id}`)?.name ?? id);

export const registry = new Map<string, Entry>();
const add = (type: EntryType, id: string, e: Omit<Entry, 'type' | 'id'>) => registry.set(`${type}:${id}`, { type, id, ...e });
const join = (...parts: (string | string[] | undefined)[]) => parts.flat().filter(Boolean).join(' ');

for (const s of states) add('state', s.id, { name: s.name, subtitle: s.kind === 'etat' ? 'État' : 'Entrave', status: s.status, href: `?voir=state:${s.id}`, text: join(s.summary, s.rules), icon: s.id, color: s.color });
for (const s of stats) add('stat', s.id, { name: s.name, subtitle: `Stat, ${s.family.toLowerCase()}`, href: `?voir=stat:${s.id}`, text: join(s.summary, s.formula), icon: statIcon(s) });
for (const [part, list] of [['glossaire', dataInfo.words], ['combat', dataInfo.timing.terms]] as const) for (const t of list) add('term', t.id, { name: t.name, subtitle: part === 'combat' ? 'Temps de combat' : 'Glossaire', href: `#/data/${part}/${t.id}`, text: t.text, icon: 'carte' });
for (const h of heroes) {
  add('hero', h.id, { name: h.name, subtitle: h.title, status: h.status, href: `#/heros/${h.id}`, text: join(h.role, h.era, h.tagline, h.description), icon: 'heros', image: thumbOf(h) });
  for (const s of h.spells) add('spell', `${h.id}.${s.id}`, { name: s.name, subtitle: `${h.name}, ${s.slot.toLowerCase()}`, status: s.status, href: `#/heros/${h.id}/${s.id}`, text: join(s.slot, s.description, s.details, s.kana?.meaning), icon: s.icon });
}
for (const h of upcomingHeroes) add('hero', h.id, { name: h.name, subtitle: `${h.role}, à venir`, status: 'soon', href: `#/heros/a-venir/${h.id}`, text: join(h.era, h.signature, h.kit.flatMap(k => [k.title, k.text]), h.synergies.flatMap(s => [s.name, s.text])), icon: 'heros' });
for (const c of companions) add('companion', c.id, { name: c.name, subtitle: `Compagnon, ${c.kind.toLowerCase()}`, status: c.status, href: `#/progression/compagnons/${c.id}`, text: join('familier', c.description, c.passive, c.notes, c.actions?.map(a => `${a.name} ${a.kind} ${a.description}`)), icon: c.icon, image: thumbOf(c) });
for (const i of items) add('item', i.id, { name: i.name, subtitle: i.kind === 'consommable' ? 'Consommable' : `Objet ${i.kind === 'aventure' ? "d'aventure" : KIND_LABEL[i.kind].toLowerCase()}`, status: i.status, href: `#/progression/objets?voir=item:${i.id}`, text: join(i.family, i.effect, i.legendary, i.malus, i.quest), icon: itemIcon(i), image: thumbOf(i) });
for (const b of blessings) add('bless', b.id, { name: b.name, subtitle: `Bénédiction, ${b.group.toLowerCase()}`, status: b.status, href: `#/progression/benedictions/${b.id}`, text: join(b.summary, b.lines.map(l => l.label)), icon: `bless-${b.id}` });
for (const [hero, nodes] of Object.entries(trees)) for (const n of nodes) add('node', `${hero}.${n.id}`, { name: n.name, subtitle: `Arbre de ${heroes.find(h => h.id === hero)?.name ?? hero}`, status: n.status, href: `#/progression/arbre/${hero}/${n.id}`, text: join(n.paths.map(p => p.name), n.upgrades, n.ideas), icon: n.spell });
for (const m of maps) {
  add('map', m.id, { name: m.name, subtitle: m.mode === 'arene' ? 'Mode Arène' : `Mode Aventure, monde ${m.order}`, status: m.status, href: `#/maps/${m.id}`, text: join(m.tagline, m.description, m.regions?.flatMap(r => [r.name, r.text]), m.rules?.flatMap(r => [r.title, r.text]), m.npcs?.flatMap(n => [n.name, n.role])), icon: 'carte' });
  for (const p of m.pois ?? []) add('poi', `${m.id}.${p.id}`, { name: p.name, subtitle: `${p.group === 'lieu' ? 'Lieu' : "Point d'intérêt"}, ${m.name}`, status: p.status, href: `#/maps/${m.id}/${p.id}`, text: join(p.summary, p.objective, p.actions, p.reward, p.details?.flatMap(d => [d.title, d.text])), icon: p.icon });
}
for (const f of tower.floors) add('floor', `arene.${f.id}`, { name: f.number ? `Étage ${f.number} : ${f.title}` : f.title, subtitle: "La tour de l'arène", href: `#/maps/arene/${f.id}`, text: '', icon: 'tour' });
for (const m of mobs) {
  add('mob', m.id, { name: m.name, subtitle: `${rankLabel(m)}${m.eliteOf ? ', version élite' : ''}${m.tier ? `, ${tierLabel(m)}` : ''}`, status: m.status, href: `#/bestiaire/${m.id}`, text: join(m.family, m.tagline, m.description, m.tips), icon: 'crane', image: thumbOf(m) });
  for (const v of m.moves) add('move', `${m.id}.${v.id}`, { name: v.name, subtitle: `Coup de ${m.name}`, status: m.status, href: `#/bestiaire/${m.id}/${v.id}`, text: v.description, icon: `kind-${v.kind ?? 'melee'}` });
}
for (const e of registry.values()) e.text = plain(e.text);

export const get = (type: EntryType, id: string) => registry.get(`${type}:${id}`);
export const mobByGame = new Map(mobs.filter(m => m.gameId).map(m => [m.gameId!, m]));

// Liens de retour : qui cite cette entrée, par les champs structurés et par les liens dans les textes.
const back = new Map<string, Set<string>>();
const link = (from: string, to: string) => { if (from !== to && registry.has(from) && registry.has(to)) (back.get(to) ?? back.set(to, new Set()).get(to)!).add(from); };
const scan = (from: string, value: unknown) => { for (const m of JSON.stringify(value).matchAll(/\[\[([a-z]+:[^\]|]+)/g)) link(from, m[1]); };
for (const h of heroes) {
  h.predisposedStates.forEach(s => link(`hero:${h.id}`, `state:${s}`));
  h.spells.forEach(s => { const k = `spell:${h.id}.${s.id}`; s.states.forEach(x => link(k, `state:${x}`)); scan(k, s); });
}
for (const i of items) { const k = `item:${i.id}`; i.states?.forEach(x => link(k, `state:${x}`)); i.stats?.forEach(x => link(k, `stat:${x}`)); i.spells?.forEach(x => heroes.filter(h => !i.hero || h.id === i.hero).forEach(h => link(k, `spell:${h.id}.${x}`))); scan(k, i); }
for (const c of companions) { const k = `companion:${c.id}`; c.stats.forEach(s => link(k, `stat:${s}`)); scan(k, c); }
for (const h of upcomingHeroes) { const k = `hero:${h.id}`; if (h.companion) link(k, `companion:${h.companion}`); scan(k, h); }
for (const b of blessings) b.lines.forEach(l => l.stat && link(`bless:${b.id}`, `stat:${l.stat}`));
for (const [hero, nodes] of Object.entries(trees)) for (const n of nodes) { const k = `node:${hero}.${n.id}`; link(k, `spell:${hero}.${n.spell}`); n.paths.forEach(p => p.state && link(k, `state:${p.state}`)); n.stats.forEach(s => link(k, `stat:${s}`)); }
for (const s of states) scan(`state:${s.id}`, s);
for (const m of mobs) { m.states.forEach(s => link(`mob:${m.id}`, `state:${s}`)); m.moves.forEach(v => { v.states.forEach(s => link(`move:${m.id}.${v.id}`, `state:${s}`)); }); }
for (const m of maps) for (const p of m.pois ?? []) p.mobs.forEach(x => link(`poi:${m.id}.${p.id}`, `mob:${x}`));

export const backlinks = (key: string, types?: EntryType[]) =>
  [...(back.get(key) ?? [])].map(k => registry.get(k)!).filter(e => !types || types.includes(e.type));

// Vagues de l'arène : « TrollAxe + Elite:Ghost x2 > Shooter » devient des groupes de créatures.
export interface WaveUnit { count: number; elite: boolean; horde: boolean; name: string; mob?: Mob }
export const parseWave = (wave: string): WaveUnit[][] => wave.split('>').map(group => group.split('+').map(raw => {
  const t = raw.trim(), count = Number(t.match(/ x(\d+)$/)?.[1] ?? 1);
  const [, prefix, code] = t.replace(/ x\d+$/, '').match(/^(?:(Elite|Horde):)?(.*)$/)!;
  const alias: Record<string, string> = { SirBayrou: 'Boss_SirBayrou', BayrouApostle: 'Boss_SirBayrouApostle', 'Le comte': 'Boss_Count', 'Baron Serpent': 'Boss_BaronSerpent' };
  const mob = mobByGame.get(alias[code] ?? `Enemy_${code}`);
  return { count, elite: prefix === 'Elite', horde: prefix === 'Horde', name: mob?.name ?? code, mob };
}));
for (const f of tower.floors) {
  const key = `floor:arene.${f.id}`, units = [...f.waves, f.coop ?? '', f.boss ?? ''].filter(Boolean).flatMap(parseWave).flat();
  registry.get(key)!.text = join(units.map(u => u.name), f.npc ?? '');
  units.forEach(u => u.mob && link(key, `mob:${u.mob.id}`));
}
