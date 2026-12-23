// Stats propres à chaque héros : la liste est dans data.json (heroStats), les valeurs viennent de l'onglet Data.
import { stats } from '../lib/data';
import type { Hero } from '../lib/types';
import { EntryLink, StatusTag } from './ui';

const byId = new Map(stats.map(s => [s.id, s]));
const valueOf = (hero: Hero, id: string) => { const s = byId.get(id); return hero.id === 'guts' ? s?.base : s?.serpico; };

/** Nom de la ligne ; avec un héros, le projectile et la jauge prennent leur nom propre. */
export function heroStatName(id: string, hero?: Hero) {
  const own = id === 'projectile' ? hero?.projectile : id === 'gauge' ? hero?.gauge : undefined;
  if (id !== 'projectile' && id !== 'gauge') return <EntryLink to={`stat:${id}`} />;
  const label = id === 'gauge' ? 'Jauge spéciale' : 'Projectiles';
  return own?.stat ? <EntryLink to={`stat:${own.stat}`}>{label}</EntryLink> : label;
}

export function HeroStat({ hero, id }: { hero: Hero; id: string }) {
  if (id === 'projectile') return hero.projectile ? <>{valueOf(hero, hero.projectile.stat)} {hero.projectile.name.toLowerCase()}</> : <>Aucun</>;
  if (id === 'gauge') return hero.gauge ? <>{hero.gauge.name}{hero.gauge.stat && `, ${valueOf(hero, hero.gauge.stat)}`}{hero.gauge.status && ' '}<StatusTag status={hero.gauge.status} /></> : <>Aucune</>;
  return <>{valueOf(hero, id) ?? 'À définir'}</>;
}
