// Recopie les chiffres des tables du jeu (CSV) dans src/data/generated/. Lecture seule côté jeu.
// Usage : npm run sync -- "C:/chemin/vers/le/depot/du/jeu"   (ou variable BRL_GAME_DIR)
// Un 2e argument change le dossier de sortie (pour comparer sans toucher au site).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const game = process.argv[2] ?? process.env.BRL_GAME_DIR ?? resolve(root, '../BRL');
const dir = join(game, 'UEBRL/Data');
if (!existsSync(dir)) { console.error(`Tables introuvables : ${dir}`); process.exit(1); }

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(Boolean)) rows.push(row); row = []; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); if (row.some(Boolean)) rows.push(row); }
  return rows;
}
const value = v => v === 'True' ? true : v === 'False' ? false : v !== '' && !isNaN(v) ? Number(v) : v;
function table(name) {
  const file = join(dir, `${name}.csv`);
  if (!existsSync(file)) { console.warn(`! table absente : ${name}`); return {}; }
  const [head, ...rows] = parseCsv(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  return Object.fromEntries(rows.map(r => [r[0], Object.fromEntries(head.slice(1).map((h, i) => [h, value(r[i + 1] ?? '')]))]));
}

// ---- Stats de départ
const KEEP = ['MaxHealth', 'Armor', 'MaxWalkSpeed', 'EffectResistance', 'Attack', 'Power', 'CritChance', 'CritDamage', 'MaxRage', 'MaxCrossbowBolts', 'CrossbowBoltReloadTime', 'SweetSpotWindowFrames', 'SweetSpotMultiplier', 'LowHealthDamageBonus', 'RiposteBonus'];
const HERO = new Set(['Guts', 'Serpico', 'Casca', 'Schierke']);
const stats = Object.fromEntries(Object.entries(table('CombatStats')).map(([id, r]) =>
  [id, Object.fromEntries((HERO.has(id) ? KEEP : KEEP.slice(0, 4)).filter(k => typeof r[k] === 'number').map(k => [k, r[k]]))]));

// ---- Onglet Data : stats complètes des héros jouables et limites
const heroStats = Object.fromEntries(Object.entries(table('CombatStats')).filter(([id]) => ['Guts', 'Serpico'].includes(id)).map(([id, r]) => [id, Object.fromEntries(Object.entries(r).filter(([, v]) => typeof v === 'number'))]));
const caps = Object.fromEntries(Object.entries(table('StatCaps')).map(([id, r]) => [id, [r.Min, r.Max].map(v => (typeof v === 'number' ? v : null))]));

// ---- Coups : un même jeu de champs, quelle que soit la table
const TABLES = ['MeleeAttacks', 'RangedAttacks', 'ConeAttacks', 'ApostleMoves', 'MobSpells', 'NecromancerSpells', 'AvortonSpells', 'BaronSerpentSpells', 'BayrouApostleSpells', 'CobraSpells', 'GhoulHealSpells', 'GuardSpells', 'SlimeDashes', 'SlimyKisses', 'SpitBarrages', 'Dazzles', 'Rages', 'Courages', 'Parries', 'Dodges'];
const FIELDS = {
  Damage: 'damage', SecondDamage: 'secondDamage', ReturnDamage: 'returnDamage', ExplosionDamage: 'explosionDamage', HeroTickDamage: 'tickDamage', DrainPerSecond: 'drain',
  StatRatio: 'ratio', DamageStat: 'ratioStat', MaxChargeMultiplier: 'maxCharge',
  WindupTime: 'windup', CastTime: 'windup', RecoveryTime: 'recovery', Cooldown: 'cooldown', FirstDelay: 'firstDelay',
  Range: 'range', TargetRange: 'range', GrabRange: 'range', Distance: 'distance', Radius: 'radius', Angle: 'angle', Duration: 'duration',
  Charges: 'charges', ParryReaction: 'parry', PoisonDamagePerSecond: 'poison', PoisonDuration: 'poisonDuration', StunDuration: 'stun', SilenceDuration: 'silence', TimeToImpactFrames: 'impactFrames',
};
const moves = {};
for (const t of TABLES) for (const [id, r] of Object.entries(table(t))) {
  const m = {};
  for (const [k, f] of Object.entries(FIELDS)) {
    const v = r[k];
    if (typeof v === 'number' ? v !== 0 : typeof v === 'string' && v !== '') m[f] ??= v;
  }
  if (!m.ratio) { delete m.ratio; delete m.ratioStat; }
  if (m.maxCharge === 1) delete m.maxCharge;
  // MeleeAttacks : Range est la distance du centre du coup et Radius sa taille ; la portée utile est la somme.
  if (t === 'MeleeAttacks' && m.range) { m.range = Math.round(m.range + (m.radius ?? 0)); delete m.radius; }
  moves[`${t}/${id}`] = m;
}

// ---- Tour de l'arène
const arenaEnemies = table('ArenaEnemies');
const floors = Object.entries(table('ArenaTower')).map(([id, r], i) => ({
  id: `etage-${String(i).padStart(2, '0')}`, number: i, title: r.Title,
  waves: [r.Wave1, r.Wave2, r.Wave3].filter(Boolean), coop: r.Coop || null, boss: r.Boss || null, npc: r.LandingNpcs || null, biome: r.Biome || null, room: r.Room || null,
}));
const arena = { floors, tiers: Object.fromEntries(Object.entries(arenaEnemies).map(([id, r]) => [id, r.Tier])) };

const out = process.argv[3] ? resolve(process.argv[3]) : join(root, 'src/data/generated'); mkdirSync(out, { recursive: true });
const save = (n, d) => { writeFileSync(join(out, n), JSON.stringify(d, null, 1) + '\n'); console.log(`${n} : ${Object.keys(d).length} entrées`); };
save('game-stats.json', stats); save('hero-stats.json', heroStats); save('stat-caps.json', caps); save('game-moves.json', moves); save('arena-tower.json', arena);
save('elites.json', table('Elites')); save('coop-scaling.json', table('PlayerScaling')); save('weapon-upgrades.json', table('WeaponUpgrades')); save('consumables.json', table('Consumables'));
