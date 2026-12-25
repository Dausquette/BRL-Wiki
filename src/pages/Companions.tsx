import { Icon } from '../components/Icon';
import { ModelStage } from '../components/ModelStage';
import { Backlinks, Bullets, EntryLink, Rich, StatusTag, useFocus } from '../components/ui';
import { companions, companionInfo as info, imageOf } from '../lib/data';
import type { Companion } from '../lib/types';

/** Compagnons : règles communes, montée en niveau, puis une fiche par compagnon. */
export function Companions({ focus }: { focus?: string }) {
  const root = useFocus(focus, focus ?? ''), left = info.planned - companions.length;
  return (
    <div ref={root}>
      <header className="page-head"><h1>Compagnons</h1><p className="kind">Familiers <StatusTag status={info.status} /></p><p className="lead">{info.lead}</p></header>
      <dl className="advice">{info.rules.map(r => <div key={r.title}><dt>{r.title}</dt><dd><Rich text={r.text} /></dd></div>)}</dl>

      <section className="block">
        <h2>Ses 5 niveaux</h2>
        <ol className="bond">{info.levels.map(l => (
          <li key={l.level}>
            <strong>Niveau {l.level}</strong><span>{l.gain}</span><small>{l.cost ? `${l.cost} friandise${l.cost > 1 ? 's' : ''}` : 'Au départ'}</small>
          </li>
        ))}</ol>
        <p className="aside">{info.levelsNote}</p>
        <Bullets items={info.notes} />
      </section>

      <section className="block">
        <h2>Les {info.planned} compagnons</h2>
        <ul className="companions">
          {companions.map(c => c.actions ? <Sheet key={c.id} c={c} /> : (
            <li key={c.id} data-anchor={c.id}>
              <span className="emblem big"><Icon name={c.icon} size={44} /></span>
              <div>
                <h3>{c.name}</h3><p className="kind">{c.kind} <StatusTag status={c.status} /></p>
                {c.description.map((t, i) => <p key={i}><Rich text={t} /></p>)}
                <dl className="ledger">
                  <div><dt>Passif</dt><dd>{c.passive ? <Rich text={c.passive} /> : 'À définir'}</dd></div>
                  <div><dt>État posé</dt><dd>{c.state ? <EntryLink to={`state:${c.state}`} /> : 'À définir'}</dd></div>
                  <div><dt>Stats augmentées</dt><dd>{c.stats.length ? c.stats.map((s, i) => <span key={s}>{i > 0 && ', '}<EntryLink to={`stat:${s}`} /></span>) : 'À définir'}</dd></div>
                </dl>
                <Bullets items={c.notes} />
                <Backlinks of={`companion:${c.id}`} />
              </div>
            </li>
          ))}
          {left > 0 && <li className="todo"><span className="emblem big"><Icon name="plus" size={32} /></span><div><h3>{left} autres à choisir</h3><p>Sur les {info.planned} compagnons prévus, 2 ou 3 sont des elfes.</p></div></li>}
        </ul>
      </section>
    </div>
  );
}

/** Fiche complète d'un compagnon : modèle 3D, vie par niveau, puis ses actions dans l'ordre des niveaux. */
function Sheet({ c }: { c: Companion }) {
  return (
    <li className="companion-sheet" data-anchor={c.id}>
      <div className="companion-intro">
        <ModelStage name={c.name} model={c.model} models={c.models} image={imageOf(c)} icon={c.icon} />
        <div>
          <h3>{c.name}</h3><p className="kind">{c.kind} <StatusTag status={c.status} /></p>
          {c.description.map((t, i) => <p key={i}><Rich text={t} /></p>)}
          {c.look && <p className="aside">{c.look}</p>}
          {c.health && <div className="table-wrap" tabIndex={0} role="region" aria-label="Vie par niveau"><table className="moves">
            <thead><tr><th scope="col">Niveau</th>{c.health.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}</tr></thead>
            <tbody><tr><th scope="row">Vie</th>{c.health.map((v, i) => <td key={i}>{v}</td>)}</tr></tbody>
          </table></div>}
          <dl className="ledger">
            {c.facts?.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
            <div><dt>État posé</dt><dd>{c.state ? <EntryLink to={`state:${c.state}`} /> : 'À définir'}</dd></div>
            <div><dt>Stats augmentées</dt><dd>{c.stats.length ? c.stats.map((s, i) => <span key={s}>{i > 0 && ', '}<EntryLink to={`stat:${s}`} /></span>) : 'À définir'}</dd></div>
          </dl>
        </div>
      </div>
      <h4>Ce qu'il fait, niveau par niveau</h4>
      <p className="aside">Les pourcentages sont ceux de l'Attaque et de la Puissance de son maître.</p>
      <ol className="companion-actions">{c.actions?.map(a => (
        <li key={a.id}>
          <span className="emblem"><Icon name={a.icon} size={28} /></span>
          <div>
            <p className="action-name"><small>Niveau {a.level}, {a.kind.toLowerCase()}</small><strong>{a.name}</strong></p>
            <p><Rich text={a.description} /></p>
            <dl className="figures">{a.figures.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
            <Bullets items={a.details} />
          </div>
        </li>
      ))}</ol>
      {c.tips?.length ? <><h4>Bien jouer avec lui</h4><Bullets items={c.tips} /></> : null}
      <Bullets items={c.notes} />
      <Backlinks of={`companion:${c.id}`} />
    </li>
  );
}
