// Panneau d'une petite fiche (état, stat, objet), ouvert par ?voir=type:id par-dessus la page courante.
import { useEffect, useRef } from 'react';
import { heroes, items, itemIcon, KIND_LABEL, registry, stats, states, statIcon, TYPE_LABEL, imageOf, valueLabel } from '../lib/data';
import { go, useRoute, withPanel } from '../lib/router';
import type { Item, Stat, State } from '../lib/types';
import { Icon } from './Icon';
import { ModelStage } from './ModelStage';
import { Backlinks, Bullets, EntryLink, Rich, StateChips, StatusTag } from './ui';

export function Drawer() {
  const route = useRoute(), key = route.query.get('voir'), ref = useRef<HTMLDialogElement>(null);
  const entry = key ? registry.get(key) : undefined;
  const close = () => go(withPanel(route, null));
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (entry && !d.open) d.showModal(); else if (!entry && d.open) d.close();
    d.scrollTop = 0;
  }, [key, entry]);
  const id = entry?.id, item = entry?.type === 'item' ? items.find(i => i.id === id) : undefined;
  const color = entry?.color ?? states.find(s => s.id === item?.states?.[0])?.color;
  return (
    <dialog ref={ref} className="drawer" aria-label={entry ? `${TYPE_LABEL[entry.type]} : ${entry.name}` : undefined}
      onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === ref.current) close(); }}>
      {entry && (
        <div className="drawer-body" style={color ? ({ '--tint': color } as React.CSSProperties) : undefined}>
          <button type="button" className="drawer-close" onClick={close} aria-label="Fermer"><Icon name="fermer" size={18} /></button>
          {entry.type === 'state' && <StateSheet s={states.find(s => s.id === id)!} />}
          {entry.type === 'stat' && <StatSheet s={stats.find(s => s.id === id)!} />}
          {entry.type === 'item' && <ItemSheet key={id} i={items.find(i => i.id === id)!} />}
          <Backlinks of={key!} />
        </div>
      )}
    </dialog>
  );
}

function Head({ icon, color, kind, name, status }: { icon: string; color?: string; kind: string; name: string; status?: State['status'] }) {
  return (
    <header className="drawer-head">
      <span className="emblem"><Icon name={icon} size={40} color={color} /></span>
      <div><p className="kind">{kind} <StatusTag status={status} /></p><h2>{name}</h2></div>
    </header>
  );
}

const TARGET = { tous: 'Héros et ennemis', heros: 'Les héros seulement', ennemis: 'Les ennemis seulement' };

function StateSheet({ s }: { s: State }) {
  return <>
    <Head icon={s.id} color={s.color} kind={s.kind === 'etat' ? 'État' : 'Entrave'} name={s.name} status={s.status} />
    <p className="lead"><Rich text={s.summary} /></p>
    <dl className="figures"><div><dt>Durée</dt><dd>{s.duration}</dd></div>{s.target && <div><dt>Touche</dt><dd>{TARGET[s.target]}</dd></div>}</dl>
    <Bullets items={s.rules} />
  </>;
}

function StatSheet({ s }: { s: Stat }) {
  return <>
    <Head icon={statIcon(s)} kind={`Stat, ${s.family.toLowerCase()}`} name={s.name} status={s.status} />
    <p className="lead"><Rich text={s.summary} /></p>
    <dl className="figures">{s.base && <div><dt>{s.common ? 'Tous les héros' : valueLabel(s)}</dt><dd>{s.base}</dd></div>}{s.serpico && <div><dt>Serpico</dt><dd>{s.serpico}</dd></div>}{s.bounds && <div><dt>Limites</dt><dd>{s.bounds}</dd></div>}</dl>
    {s.formula.length > 0 && <><h3>Calcul</h3><Bullets items={s.formula} /></>}
  </>;
}

const RARITY = ['Commun', 'Rare', 'Épique', 'Légendaire'];
/** Prix de boutique : Rare = Commun × 1,75 arrondi à la dizaine, Épique = Commun × 3, jamais de Légendaire en vente. */
export const prices = (i: Item) => {
  const base = Number(i.price);
  if (!i.price || Number.isNaN(base)) return i.price ? [i.price] : [];
  return i.kind === 'partage' && !i.flat ? [base, Math.round((base * 1.75) / 10) * 10, base * 3].map(String) : [String(base)];
};

function ItemSheet({ i }: { i: Item }) {
  const cost = prices(i), rarities = i.values?.length || (i.kind === 'partage' && !i.flat && cost.length > 1);
  // Une seule valeur par stat (Malins) : pas de tableau par rareté.
  const single = !!i.values?.length && cost.length < 2 && i.values.every(v => v.values.length === 1);
  return <>
    <Head icon={itemIcon(i)} color={i.states?.[0] ? states.find(s => s.id === i.states![0])?.color : undefined} kind={i.kind === 'consommable' ? 'Consommable' : `Objet ${i.kind === 'aventure' ? "d'aventure" : KIND_LABEL[i.kind].toLowerCase()}, ${i.family.toLowerCase()}`} name={i.name} status={i.status} />
    {(i.model || i.image) && <ModelStage name={i.name} model={i.model} image={imageOf(i)} icon={i.kind} />}
    {i.nameTbd && <p className="aside">Nom provisoire.</p>}
    <p className="lead">{i.effect ? <Rich text={i.effect} /> : 'Effet à concevoir.'}</p>
    {i.quest && <p><b>Quête.</b> <Rich text={i.quest} /></p>}
    {i.malus && <p className="malus"><b>Contrepartie.</b> <Rich text={i.malus} /></p>}
    {i.legendary && <p className="legendary"><b>Légendaire.</b> <Rich text={i.legendary} /></p>}
    {single && <dl className="figures">{i.values!.map(v => <div key={v.stat ?? v.label}><dt>{v.stat ? <EntryLink to={`stat:${v.stat}`} /> : v.label}</dt><dd>{v.values[0]}</dd></div>)}</dl>}
    {rarities && !single ? (
      <div className="table-wrap"><table className="moves rarity">
        <thead><tr><th scope="col">Rareté</th>{RARITY.map(r => <th key={r} scope="col">{r}</th>)}</tr></thead>
        <tbody>
          {i.values?.map(v => <tr key={v.stat ?? v.label}><th scope="row">{v.stat ? <EntryLink to={`stat:${v.stat}`} /> : v.label}</th>{RARITY.map((r, k) => <td key={r}>{v.values[k] ?? '–'}</td>)}</tr>)}
          {cost.length > 1 && <tr><th scope="row">Prix (or)</th>{RARITY.map((r, k) => <td key={r}>{cost[k] ?? '–'}</td>)}</tr>}
        </tbody></table></div>
    ) : cost.length > 0 && <dl className="figures"><div><dt>Prix</dt><dd>{cost[0]} or</dd></div></dl>}
    <dl className="ties">
      {i.states?.length ? <div><dt>États</dt><dd><StateChips ids={i.states} /></dd></div> : null}
      {i.stats?.length ? <div><dt>Stats</dt><dd>{i.stats.map(s => <EntryLink key={s} to={`stat:${s}`} className="chip" />)}</dd></div> : null}
      {i.spells?.length ? <div><dt>Sorts</dt><dd>{i.spells.map(s => { const h = heroes.find(x => x.id === (i.hero ?? 'guts'))!, sp = h.spells.find(x => x.id === s); return sp ? <EntryLink key={s} to={`spell:${h.id}.${s}`} className="chip">{sp.slot}</EntryLink> : null; })}</dd></div> : null}
      {i.hero ? <div><dt>Héros</dt><dd><EntryLink to={`hero:${i.hero}`} className="chip" /></dd></div> : null}
    </dl>
  </>;
}
