import { Icon } from '../components/Icon';
import { Backlinks, Bullets, EntryLink, Rich, StatusTag, useFocus } from '../components/ui';
import { companions, companionInfo as info } from '../lib/data';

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
            <span className="bond-bar" aria-hidden="true"><i style={{ height: `${l.power}%` }} /></span>
            <strong>Niveau {l.level}</strong><span>{l.power} %</span><small>{l.cost ? `${l.cost} friandise${l.cost > 1 ? 's' : ''}` : 'Au départ'}</small>
          </li>
        ))}</ol>
        <p className="aside">{info.levelsNote}</p>
        <Bullets items={info.notes} />
      </section>

      <section className="block">
        <h2>Les {info.planned} compagnons</h2>
        <ul className="companions">
          {companions.map(c => (
            <li key={c.id} data-anchor={c.id}>
              <span className="emblem big"><Icon name={c.icon} size={44} /></span>
              <div>
                <h3>{c.name}</h3><p className="kind">{c.kind} <StatusTag status={c.status} /></p>
                {c.description.map((t, i) => <p key={i}><Rich text={t} /></p>)}
                <dl className="ledger">
                  <div><dt>Passif</dt><dd>{c.passive ? <Rich text={c.passive} /> : 'À définir'}</dd></div>
                  <div><dt>État posé au niveau 4</dt><dd>{c.state ? <EntryLink to={`state:${c.state}`} /> : 'À définir'}</dd></div>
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
