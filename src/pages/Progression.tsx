import { useState } from 'react';
import { NotFound } from '../App';
import { prices } from '../components/Drawer';
import { Icon } from '../components/Icon';
import { Bullets, EntryLink, StatusTag, Thumb, useFocus } from '../components/ui';
import { blessings, get, heroes, items, itemIcon, thumbOf, KIND_LABEL, plain, states, trees } from '../lib/data';
import { num } from '../lib/format';
import { resolveHref, setQuery, useRoute } from '../lib/router';
import { fold } from '../lib/search';
import { Companions } from './Companions';
import type { Blessing, Item, TreeNode } from '../lib/types';

const SECTIONS = [{ id: 'objets', label: 'Objets' }, { id: 'benedictions', label: 'Bénédictions' }, { id: 'arbre', label: 'Arbre de compétences' }, { id: 'compagnons', label: 'Compagnons' }];

export function Progression({ path }: { path: string[] }) {
  const section = path[0] ?? 'objets';
  return (
    <div className="page">
      <nav className="subtabs plain" aria-label="Bonus et progression">{SECTIONS.map(s => <a key={s.id} href={`#/progression/${s.id}`} aria-current={s.id === section ? 'page' : undefined}><span>{s.label}</span></a>)}</nav>
      {section === 'objets' ? <Items /> : section === 'benedictions' ? <Blessings focus={path[1]} /> : section === 'arbre' ? <Tree hero={path[1] ?? 'guts'} node={path[2]} /> : section === 'compagnons' ? <Companions focus={path[1]} /> : <NotFound />}
    </div>
  );
}

const KINDS = ['partage', 'mythique', 'malin', 'unique', 'consommable', 'aventure'];
const PLURAL = (k: string) => (k === 'aventure' ? 'Aventure' : `${KIND_LABEL[k]}s`);
const KIND_NOTE: Record<string, string> = {
  partage: 'Pour tous les héros, en quatre raretés.', mythique: 'Une quête à remplir, puis une règle qui change la partie.', malin: 'Un gain fort contre une vraie contrepartie.',
  unique: "Propres à un héros et à son état.", consommable: "Achetés chez le marchand de l'arène, utilisés une fois.", aventure: 'Trouvés dans le monde, en mode Aventure.',
};

function Items() {
  const route = useRoute(), kind = route.query.get('genre'), state = route.query.get('etat');
  const [text, setText] = useState('');
  const match = (i: Item) => (!kind || i.kind === kind) && (!state || i.states?.includes(state)) && (!text || fold(`${i.name} ${i.family} ${plain(i.effect ?? '')} ${i.legendary ?? ''}`).includes(fold(text)));
  const shown = items.filter(match), used = states.filter(s => items.some(i => i.states?.includes(s.id)));
  return <>
    <header className="page-head"><h1>Objets</h1><p className="lead">Les objets se choisissent entre deux étages de l'arène ou s'achètent chez le marchand. Beaucoup sont encore à l'étude : leur statut le dit.</p></header>
    <div className="filters">
      <div className="seg" role="group" aria-label="Genre d'objet"><button type="button" aria-pressed={!kind} onClick={() => setQuery('genre', null)}>Tous</button>{KINDS.map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setQuery('genre', k)}>{PLURAL(k)}</button>)}</div>
      <label className="select">État<select value={state ?? ''} onChange={e => setQuery('etat', e.target.value || null)}><option value="">Tous</option>{used.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label className="select">Contient<input type="text" value={text} onChange={e => setText(e.target.value)} placeholder="critique, bouclier…" /></label>
    </div>
    {KINDS.filter(k => shown.some(i => i.kind === k)).map(k => (
      <section key={k} className="block">
        <h2>{PLURAL(k)}</h2><p className="aside">{KIND_NOTE[k]}</p>
        <ul className={`items items-${k}`}>{shown.filter(i => i.kind === k).map(i => {
          const color = states.find(s => s.id === i.states?.[0])?.color, cost = prices(i);
          return <li key={i.id}><a className="item" href={resolveHref(`?voir=item:${i.id}`, route)} style={color ? ({ '--tint': color } as React.CSSProperties) : undefined}>
            <Thumb entry={{ icon: itemIcon(i), color, image: thumbOf(i) }} size={56} />
            <span className="item-text"><strong>{i.name}</strong><span>{i.effect ? plain(i.effect) : 'Effet à concevoir.'}</span>
              <small>{i.family}{cost[0] ? `, ${cost[0]} or` : ''} <StatusTag status={i.status} /></small></span>
          </a></li>;
        })}</ul>
      </section>
    ))}
    {!shown.length && <p className="aside">Aucun objet ne correspond. <button type="button" className="linklike" onClick={() => { setText(''); setQuery('genre', null); setQuery('etat', null); }}>Effacer les filtres</button></p>}
  </>;
}

const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v))}`;
// Un fragment ne se coupe pas : il arrive tous les 2 rangs.
const bonus = (l: Blessing['lines'][number], rank: number) => l.stat === 'tree' ? `+${num(Math.floor(l.perRank * rank))}` : l.unit === '×' ? `+×${num(l.perRank * rank)}` : `${signed(l.perRank * rank)}${l.unit ? ` ${l.unit}` : ''}`;

function Blessings({ focus }: { focus?: string }) {
  const root = useFocus(focus, focus ?? ''), [rank, setRank] = useState(1), max = Math.max(...blessings.map(b => b.maxRank));
  return (
    <div ref={root}>
      <header className="page-head"><h1>Bénédictions</h1><p className="lead">Des bonus de stats qui se cumulent rang après rang. Glissez le curseur pour voir ce que donne chaque bénédiction. Chaque niveau en offre une, à choisir parmi trois. 5 rangs par bénédiction, 20 bénédictions au plus par partie. Les valeurs sont encore proposées.</p></header>
      <div className="filters sticky"><label className="range">Rang <output>{rank}</output><input type="range" min={1} max={max} value={rank} onChange={e => setRank(Number(e.target.value))} /><span>sur {max}</span></label></div>
      <div className="blessings">
        {blessings.map(b => (
          <article key={b.id} className="blessing" data-anchor={b.id}>
            <span className="sigil">{b.image ? <img src={`./${b.image}`} alt="" /> : <Icon name={`bless-${b.id}`} size={60} />}</span>
            <h2>{b.name}</h2>
            <p className="kind">{b.group} <StatusTag status={b.status} /></p>
            {b.summary && <p>{b.summary}</p>}
            {b.lines.length ? <dl className="ledger">{b.lines.map(l => { const bad = l.label.startsWith('Durée des états subis') || l.label.startsWith('Prix') || l.label.startsWith('Préparation') || l.label.startsWith('Recharge') || l.label.startsWith('Dégâts reçus') ? l.perRank > 0 : l.perRank < 0; return <div key={l.label}><dt>{l.stat ? <EntryLink to={`stat:${l.stat}`}>{l.label}</EntryLink> : l.label}</dt><dd className={bad ? 'neg' : undefined}>{bonus(l, Math.min(rank, b.maxRank))}</dd></div>; })}</dl> : <p className="aside">Contenu à définir.</p>}
          </article>
        ))}
      </div>
    </div>
  );
}

function Tree({ hero, node }: { hero: string; node?: string }) {
  const h = heroes.find(x => x.id === hero), nodes = trees[hero];
  if (!h) return <NotFound />;
  const current = nodes?.find(n => n.id === node) ?? nodes?.[0];
  return <>
    <header className="page-head"><h1>Arbre de compétences</h1><p className="lead">24 rangs pour Guts, 23 à 25 selon le héros, et 1 fragment de sortilège par rang : passif 3, parade ou esquive 3, projectile ou contrôle 5, coup lourd 5, soutien 3, ultime 3, plus 2 rangs optionnels. Tous les sorts s'utilisent dès le départ : on renforce l'arbalète ou le canon, et l'esquive ou la parade. L'arbre est en conception : ce qui n'est pas décidé est noté « à définir ».</p></header>
    <nav className="subtabs" aria-label="Choisir un héros">{heroes.map(x => <a key={x.id} href={`#/progression/arbre/${x.id}`} aria-current={x.id === hero ? 'page' : undefined}><Thumb entry={get('hero', x.id)!} size={44} /><span>{x.name}</span></a>)}</nav>
    {!nodes || !current ? <p className="aside big">L'arbre de {h.name} reste à concevoir. Ses sorts sont sur <EntryLink to={`hero:${h.id}`}>sa fiche</EntryLink>.</p> : (
      <div className="tree">
        <ul className="tree-nodes">{nodes.map(n => <li key={n.id}><a href={`#/progression/arbre/${hero}/${n.id}`} aria-current={n.id === current.id ? 'true' : undefined}><span className="emblem"><Icon name={n.spell} size={30} /></span><span>{n.name}</span></a></li>)}</ul>
        <NodeSheet hero={hero} n={current} />
      </div>
    )}
  </>;
}

function NodeSheet({ hero, n }: { hero: string; n: TreeNode }) {
  const spell = get('spell', `${hero}.${n.spell}`);
  return (
    <article className="node">
      <header><h2>{n.name}</h2><StatusTag status={n.status} />{spell && <p>Améliore <EntryLink to={`spell:${hero}.${n.spell}`}>{spell.name}</EntryLink>, en {n.levels} rangs.</p>}</header>
      <div className="fork">
        <div className="fork-root"><span className="emblem big"><Icon name={n.spell} size={44} /></span></div>
        {n.trunk && <ol className="branches trunk">{n.trunk.map((s, i) => <li key={i}>{s}</li>)}</ol>}
        <svg className="fork-lines" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path d={n.paths.map((_, i) => { const x = (600 / n.paths.length) * (i + .5); return `M300 0V18C300 40 ${x} 24 ${x} 60`; }).join('')} /></svg>
        <div className="fork-paths" data-paths={n.paths.length}>{n.paths.map(p => {
          const st = p.state ? states.find(s => s.id === p.state) : undefined;
          return <section key={p.id} style={st ? ({ '--tint': st.color } as React.CSSProperties) : undefined}>
            <h3>{st && <Icon name={st.id} size={22} color={st.color} />}{p.name}</h3>
            {st && <p>Peut poser <EntryLink to={`state:${st.id}`} /></p>}
            <ol className="branches">{p.steps?.length ? p.steps.map((s, i) => <li key={i}>{s}</li>) : Array.from({ length: Math.max(p.branches, 1) }, (_, i) => <li key={i} className="todo">{p.branches ? `Branche ${i + 1} à définir` : 'Contenu à définir'}</li>)}</ol>
          </section>;
        })}</div>
      </div>
      {n.upgrades.length > 0 && <><h3>Déjà retenu</h3><Bullets items={n.upgrades} /></>}
      {n.ideas.length > 0 && <><h3>Pistes à l'étude</h3><Bullets items={n.ideas.map(t => t[0].toUpperCase() + t.slice(1))} /></>}
      {n.stats.length > 0 && <><h3>Stats concernées</h3><p className="chips">{n.stats.map(s => <EntryLink key={s} to={`stat:${s}`} className="chip" />)}</p></>}
    </article>
  );
}
