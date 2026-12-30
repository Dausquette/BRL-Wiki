export type Status = 'ready' | 'wip' | 'draft' | 'soon';

export type EntryType =
  | 'hero' | 'spell' | 'state' | 'stat' | 'item' | 'bless' | 'node' | 'map' | 'poi' | 'floor' | 'mob' | 'move' | 'companion' | 'term';

export interface Move {
  id: string; name: string; kind?: string; parry?: 'stun' | 'deflect' | 'unparryable';
  sources: string[]; description: string; states: string[]; phase?: string;
}
export interface ModelRef { id: string; label: string }
export interface Mob {
  id: string; gameId?: string; name: string; status: Status; rank: string; eliteOf?: string; summonedBy?: string[]; tier?: number; force?: 'faible' | 'moyen' | 'fort'; worlds: number[]; family: string;
  tagline: string; description: string[]; model?: string; models?: ModelRef[]; modelNote?: string; forms?: ModelRef[]; image?: string; states: string[]; moves: Move[];
  tips?: string[]; notes?: string[]; related?: string[]; places?: string[]; lore?: string | string[];
  /** Réplique de l'ennemi, en katakana comme en jeu. */
  kana?: { text: string; meaning: string };
}
export interface Spell {
  id: string; slot: string; name: string; icon: string; status: Status; sources: string[]; description: string;
  details: string[]; states: string[]; kana?: { text: string; meaning: string };
}
export interface Hero {
  id: string; gameId?: string; name: string; title: string; status: Status; role: string; era: string; tagline: string;
  description: string[]; model?: string; models?: ModelRef[]; image?: string; predisposedStates: string[]; spells: Spell[];
  projectile?: { name: string; stat: string }; gauge?: { name: string; stat?: string; status?: Status };
  gameplay: { title: string; text: string }[]; notes?: string[];
}
export interface UpcomingHero {
  id: string; name: string; era: string; role: string; signature: string; kitTitle?: string; kit: { title: string; text: string }[];
  synergies: { name: string; text: string }[]; companion?: string; predisposedStates?: string[];
}
/** Une action d'un compagnon : ce que son niveau ouvre, avec ses chiffres. */
export interface CompanionAction {
  id: string; level: number; kind: string; name: string; icon: string; description: string; figures: { label: string; value: string }[]; details: string[];
}
export interface Companion {
  id: string; name: string; kind: string; status: Status; icon: string; description: string[]; state?: string; passive: string; stats: string[]; notes?: string[];
  /** Fiche complète : présente dès que son kit est décidé. */
  model?: string; models?: ModelRef[]; image?: string; health?: number[]; facts?: { label: string; value: string }[]; actions?: CompanionAction[]; tips?: string[]; look?: string;
}
export interface CompanionInfo {
  status: Status; lead: string; rules: { title: string; text: string }[]; levels: { level: number; gain: string; cost: number }[]; levelsNote: string;
  notes: string[]; planned: number; companions: Companion[];
}
export interface State {
  id: string; name: string; kind: 'etat' | 'entrave'; status: Status; duration: string; summary: string; rules: string[]; color?: string; hero?: string;
  /** Entrave seulement : qui la subit. */
  target?: 'tous' | 'heros' | 'ennemis';
}
export interface Stat { id: string; name: string; family: string; base: string; bounds: string; summary: string; formula: string[]; serpico?: string; common?: boolean; status?: Status }
export interface DataStat { id: string; name: string; summary: string; formula?: string[]; key?: string; cap?: string; format?: string; guts?: string; serpico?: string; bounds?: string; common?: boolean; status?: Status }
export interface DataFamily { id: string; name: string; icon: string; only?: string; shared?: boolean; stats: DataStat[] }
export interface Term { id: string; name: string; text: string }
export interface DataInfo {
  lead: string; note: string; families: DataFamily[]; words: Term[]; heroStats: string[];
  damage: { steps: { title: string; text: string }[]; example: string };
  timing: { lead: string; terms: Term[]; note: string };
  moves: Record<string, { name: string; source: string; recovery: number; note?: string }[]>;
}
export interface Item {
  id: string; name: string; kind: string; family: string; status: Status; effect?: string; legendary?: string; malus?: string;
  quest?: string; price?: string; stats?: string[]; states?: string[]; spells?: string[];
  values?: { stat?: string; label?: string; values: string[] }[]; nameTbd?: boolean; later?: boolean; secret?: boolean; flat?: boolean; hero?: string;
  model?: string; image?: string;
}
export interface Blessing {
  id: string; name: string; group: string; status: Status; maxRank: number; image?: string; summary?: string;
  lines: { stat?: string; label: string; perRank: number; unit: string }[];
}
export interface TreeNode {
  id: string; name: string; spell: string; status: Status; levels: number; shared?: boolean;
  paths: { id: string; name: string; state?: string; branches: number; steps?: string[] }[];
  /** Rangs communs, avant le choix d'une voie. */
  trunk?: string[];
  upgrades: string[]; ideas: string[]; stats: string[];
}
export interface Poi {
  id: string; name: string; status: Status; icon: string; group: 'lieu' | 'poi'; x: number; y: number; summary: string; objective: string;
  actions: string[]; reward?: string; fail?: string; mobs: string[]; notes?: string[]; details?: { title: string; text: string }[];
  plan?: string; image?: string;
}
export interface GameMap {
  id: string; mode: 'aventure' | 'arene'; order: number; name: string; status: Status; statusLabel?: string; tagline: string;
  description: string[]; facts?: { label: string; value: string }[]; regions?: { name: string; text: string }[]; cycle?: string;
  pois?: Poi[]; rules?: { title: string; text: string }[]; npcs?: { id: string; name: string; role: string }[];
  floorNotes?: Record<string, string>; sketch?: { kind?: string; image?: string | null; width?: number; height?: number };
}
export interface Floor {
  id: string; number: number; title: string; waves: string[]; coop: string | null; boss: string | null; npc: string | null;
  biome: string | null; room: string | null;
}
export type MoveRow = Record<string, number | string | undefined>;

export interface Entry {
  type: EntryType; id: string; name: string; subtitle: string; status?: Status; href: string; text: string;
  icon: string; color?: string; image?: string;
}
