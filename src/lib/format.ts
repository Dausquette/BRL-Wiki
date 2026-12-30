import type { MoveRow } from './types';

const nf = (d: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d });
export const num = (v: number, digits = 2) => nf(digits).format(v);
export const pct = (v: number) => `${num(v * 100, 1)} %`;
const sec = (v: number) => `${num(v, 2)} s`;
const metre = (cm: number) => `${num(cm / 100, 1)} m`;

/** Stats du jeu (CombatStats.csv) : libellé, stat du lexique, mise en forme. */
export const GAME_STATS: Record<string, [label: string, stat: string | null, format: (v: number) => string]> = {
  MaxHealth: ['Vie', 'hp', v => num(v)],
  Armor: ['Armure', 'armor', v => num(v)],
  MaxWalkSpeed: ['Vitesse', 'ms', v => `${num(v / 100, 1)} m/s`],
  EffectResistance: ['Résistance aux effets', 'res', pct],
  Attack: ['Attaque', 'att', v => num(v)],
  Power: ['Puissance', 'pow', v => num(v)],
  CritChance: ['Chance de critique', 'crit', pct],
  CritDamage: ['Dégâts critiques', 'critd', v => `×${num(v)}`],
  MaxRage: ['Jauge de rage', 'rsize', v => num(v)],
  MaxCrossbowBolts: ['Carreaux', 'ech', v => num(v)],
  CrossbowBoltReloadTime: ["Recharge d'un carreau", 'echr', sec],
  SweetSpotMultiplier: ['Sweet spot', 'ssm', v => `×${num(v)}`],
  SweetSpotWindowFrames: ['Fenêtre du sweet spot', 'ssw', v => `${num(v)} images`],
  LowHealthDamageBonus: ['Bonus de vie basse', 'pw', v => `+${pct(v)} au plus`],
  RiposteBonus: ['Riposte', 'rip', v => `+${pct(v)}`],
};

const PARRY: Record<string, string> = { Stun: 'Étourdit', Deflect: 'Dévie', Unparryable: 'Imparable' };
const damage = (r: MoveRow) => {
  const n = (k: string) => (typeof r[k] === 'number' ? (r[k] as number) : 0);
  const parts: string[] = [];
  if (n('damage')) parts.push(num(n('damage')));
  if (n('ratio')) parts.push(`${num(n('ratio') * 100)} % ${r.ratioStat === 'Power' ? 'Puissance' : 'Attaque'}`);
  let s = parts.join(' + ');
  if (n('secondDamage')) s += `${s ? ' puis ' : ''}${num(n('secondDamage'))}`;
  if (n('returnDamage')) s += `, ${num(n('returnDamage'))} au retour`;
  if (n('explosionDamage')) s += `${s ? ', ' : ''}${num(n('explosionDamage'))} à l'explosion`;
  if (n('tickDamage')) s += `${s ? ', ' : ''}${num(n('tickDamage'))} par tic`;
  if (n('drain')) s += `${s ? ', ' : ''}${num(n('drain'))} par seconde`;
  return s;
};
const N = (key: string, f: (v: number) => string) => (r: MoveRow) => (typeof r[key] === 'number' && (r[key] as number) > 0 ? f(r[key] as number) : '');
export const MOVE_COLUMNS: { label: string; title: string; value: (r: MoveRow) => string }[] = [
  { label: 'Dégâts', title: "Dégâts avant l'armure de la cible", value: damage },
  { label: 'Charge', title: 'Multiplicateur à pleine charge', value: N('maxCharge', v => `×${num(v)}`) },
  { label: 'Préparation', title: "Temps avant l'impact", value: N('windup', sec) },
  { label: 'Récupération', title: "Temps après l'impact, avant de pouvoir agir", value: N('recovery', sec) },
  { label: 'Recharge', title: 'Temps avant de pouvoir relancer', value: N('cooldown', sec) },
  { label: 'Première fois', title: 'Délai avant le premier lancement en combat', value: N('firstDelay', v => `après ${sec(v)}`) },
  { label: 'Portée', title: 'Portée ou distance parcourue', value: r => N('range', metre)(r) || N('distance', metre)(r) },
  { label: 'Rayon', title: 'Rayon de la zone', value: N('radius', metre) },
  { label: 'Angle', title: 'Ouverture du cône', value: r => (r.radius ? '' : N('angle', v => `${num(v)}°`)(r)) },
  { label: 'Durée', title: "Durée de l'effet", value: N('duration', sec) },
  { label: 'Charges', title: 'Nombre de charges', value: N('charges', v => num(v)) },
  { label: 'Poison', title: 'Dégâts de poison', value: r => (r.poison ? `${num(r.poison as number)} par seconde${r.poisonDuration ? `, ${sec(r.poisonDuration as number)}` : ''}` : '') },
  { label: 'Étourdit', title: "Durée de l'étourdissement", value: N('stun', sec) },
  { label: 'Silence', title: 'Durée du silence', value: N('silence', sec) },
  { label: 'Parade', title: "Ce que donne une parade réussie", value: r => PARRY[r.parry as string] ?? '' },
];
