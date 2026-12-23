import { registry, TYPE_LABEL } from './data';
import type { Entry } from './types';

export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’']/g, ' ').toLowerCase();
const index = [...registry.values()].map(e => ({ e, name: fold(e.name), sub: fold(`${e.subtitle} ${TYPE_LABEL[e.type]}`), text: fold(e.text) }));
const WEIGHT: Partial<Record<Entry['type'], number>> = { hero: 6, mob: 5, map: 5, state: 4, poi: 4, item: 3, bless: 3, companion: 4, spell: 3, stat: 2, term: 2, node: 1 };

export function search(query: string): Entry[] {
  const tokens = fold(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const full = tokens.join(' ');
  const out: { e: Entry; score: number }[] = [];
  for (const { e, name, sub, text } of index) {
    let score = WEIGHT[e.type] ?? 0, ok = true;
    for (const t of tokens) {
      const at = name.indexOf(t);
      if (at === 0) score += 60; else if (at > 0 && /[^a-z0-9]/.test(name[at - 1])) score += 45; else if (at > 0) score += 25;
      else if (sub.includes(t)) score += 12;
      else if (text.includes(t)) score += 5;
      else { ok = false; break; }
    }
    if (!ok) continue;
    if (name === full) score += 80; else if (name.startsWith(full)) score += 30;
    out.push({ e, score });
  }
  return out.sort((a, b) => b.score - a.score || a.e.name.length - b.e.name.length || a.e.name.localeCompare(b.e.name, 'fr')).map(o => o.e);
}
