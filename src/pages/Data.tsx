import { Fragment, useState } from 'react';
import { NotFound } from '../App';
import { HeroStat, heroStatName } from '../components/HeroStats';
import { Icon } from '../components/Icon';
import { Bullets, EntryLink, Rich, StatusTag, useFocus } from '../components/ui';
import { backlinks, dataInfo, frames, gameMoves, heroes, plain, states, stats, valueLabel } from '../lib/data';
import { MOVE_COLUMNS } from '../lib/format';
import { fold } from '../lib/search';
import type { State, Term } from '../lib/types';

const SECTIONS = [{ id: 'stats', label: 'Stats' }, { id: 'combat', label: 'Dégâts et temps de combat' }, { id: 'etats', label: 'États et entraves' }, { id: 'glossaire', label: 'Glossaire' }];

export function Data({ path }: { path: string[] }) {
  const section = path[0] ?? 'stats';
  return (
    <div className="page">
      <nav className="subtabs plain" aria-label="Data">{SECTIONS.map(s => <a key={s.id} href={`#/data/${s.id}`} aria-current={s.id === section ? 'page' : undefined}><span>{s.label}</span></a>)}</nav>
      {section === 'stats' ? <Stats focus={path[1]} /> : section === 'combat' ? <Combat focus={path[1]} /> : section === 'etats' ? <States /> : section === 'glossaire' ? <Glossary focus={path[1]} /> : <NotFound />}
    </div>
  );
}

const statById = new Map(stats.map(s => [s.id, s]));

function Stats({ focus }: { focus?: string }) {
  const [text, setText] = useState(''), root = useFocus(focus, `stat${focus}`), want = fold(text.trim());
  const families = dataInfo.families.map(f => ({ ...f, shown: f.stats.map(s => statById.get(s.id)!).filter(s => !want || fold(`${s.name} ${f.name} ${s.summary} ${plain(s.formula.join(' '))}`).includes(want)) })).filter(f => f.shown.length);
  return <>
    <header className="page-head data-head"><h1>Stats</h1><p className="lead">{dataInfo.lead}</p><p className="aside">{dataInfo.note}</p></header>
    <div className="data" ref={root}>
      <nav className="data-nav" aria-label="Familles de stats">
        <input type="search" value={text} onChange={e => setText(e.target.value)} placeholder="Filtrer les stats" aria-label="Filtrer les stats" />
        <ul>{!want && <li><button type="button" onClick={() => document.getElementById('famille-heros')?.scrollIntoView()}>Stats par héros</button></li>}{families.map(f => <li key={f.id}><button type="button" onClick={() => document.getElementById(`famille-${f.id}`)?.scrollIntoView()}>{f.name}</button></li>)}</ul>
      </nav>
      <div>
        {!want && <section id="famille-heros" className="data-family">
          <h2><Icon name="heros" size={28} />Stats par héros</h2>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Stats de départ de chaque héros">
            <table className="moves compare">
              <thead><tr><th scope="col">Stat</th>{heroes.map(h => <th key={h.id} scope="col"><EntryLink to={`hero:${h.id}`} /></th>)}</tr></thead>
              <tbody>{dataInfo.heroStats.map(id => <tr key={id}><th scope="row">{heroStatName(id)}</th>{heroes.map(h => <td key={h.id}><HeroStat hero={h} id={id} /></td>)}</tr>)}</tbody>
            </table>
          </div>
          <h3 className="common-title">La même base pour tous les héros</h3>
          <dl className="ledger wide">{stats.filter(s => s.common).map(s => <div key={s.id}><dt><EntryLink to={`stat:${s.id}`} /></dt><dd>{s.base}</dd></div>)}</dl>
        </section>}
        {families.map(f => (
          <section key={f.id} id={`famille-${f.id}`} className="data-family">
            <h2><Icon name={f.icon} size={28} />{f.name}</h2>
            {f.shown.map(s => {
              const links = backlinks(`stat:${s.id}`).length;
              return (
                <article key={s.id} className="stat-row" data-anchor={s.id}>
                  <div>
                    <h3><EntryLink to={`stat:${s.id}`}>{s.name}</EntryLink>{s.status && <StatusTag status={s.status} />}{links > 0 && <EntryLink to={`stat:${s.id}`} className="kind">{links} {links > 1 ? 'fiches liées' : 'fiche liée'}</EntryLink>}</h3>
                    <p>{s.summary}</p>
                    <Bullets items={s.formula} />
                  </div>
                  <dl className="stat-values">
                    {s.base && <div><dt>{valueLabel(s)}</dt><dd>{s.base}</dd></div>}
                    {s.serpico && <div><dt>Serpico</dt><dd>{s.serpico}</dd></div>}
                    {s.bounds && <div className="limit"><dt>Limites</dt><dd>{s.bounds}</dd></div>}
                  </dl>
                </article>
              );
            })}
          </section>
        ))}
        {!families.length && <p className="aside">Aucune stat ne correspond. <button type="button" className="linklike" onClick={() => setText('')}>Effacer le filtre</button></p>}
      </div>
    </div>
  </>;
}

const Terms = ({ list }: { list: Term[] }) => <dl className="terms">{list.map(t => <div key={t.id} data-anchor={t.id}><dt>{t.name}</dt><dd><Rich text={t.text} /></dd></div>)}</dl>;

function Combat({ focus }: { focus?: string }) {
  const [hero, setHero] = useState('guts'), root = useFocus(focus, `temps${focus}`), { damage, timing, moves } = dataInfo;
  return (
    <div ref={root}>
      <header className="page-head"><h1>Dégâts et temps de combat</h1></header>
      <section className="block first">
        <h2>Du coup aux dégâts</h2>
        <ol className="calc">{damage.steps.map(s => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
        <p>{damage.example}</p>
      </section>
      <section className="block">
        <h2>Temps de combat</h2>
        <p className="aside">{timing.lead}</p>
        <Terms list={timing.terms} />
      </section>
      <section className="block">
        <h2>Coup par coup</h2>
        <p className="aside">{timing.note}</p>
        <div className="filters"><div className="seg" role="group" aria-label="Héros">{Object.keys(moves).map(h => <button key={h} type="button" aria-pressed={h === hero} onClick={() => setHero(h)}>{heroes.find(x => x.id === h)?.name ?? h}</button>)}</div></div>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Dégâts et temps de chaque coup">
          <table className="moves">
            <thead><tr><th scope="col">Coup</th><th scope="col">Dégâts</th><th scope="col">Temps jusqu'à l'impact</th><th scope="col">Récupération</th></tr></thead>
            <tbody>{moves[hero].map(m => {
              const row = gameMoves[m.source], impact = row.impactFrames as number | undefined;
              return <tr key={m.source}><th scope="row">{m.name}</th><td>{MOVE_COLUMNS[0].value(row)}</td><td>{impact ? frames(impact) : 'Aussitôt'}{m.note && <small>{m.note}</small>}</td><td>{frames(m.recovery)}</td></tr>;
            })}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

const StateList = ({ list }: { list: State[] }) => (
  <ul className="lex">{list.map(s => <li key={s.id}><EntryLink to={`state:${s.id}`} className="lex-link"><Icon name={s.id} size={26} color={s.color} /><strong>{s.name}</strong><span>{s.summary}</span><StatusTag status={s.status} /></EntryLink></li>)}</ul>
);

const TARGETS = [
  { id: 'tous', title: 'Sur les héros et les ennemis', text: 'Chaque camp peut les infliger à l\'autre.' },
  { id: 'heros', title: 'Sur les héros seulement', text: 'Seuls les ennemis les infligent.' },
  { id: 'ennemis', title: 'Sur les ennemis seulement', text: 'Les héros ne la subissent jamais.' },
];

function States() {
  const wrath = states.find(s => s.id === 'courroux');
  return (
    <section className="block first">
      <h1>États et entraves</h1>
      <h2>États partagés</h2>
      <p className="aside">Tous les héros peuvent les poser, par les objets et l'arbre de compétences.</p>
      <StateList list={states.filter(s => s.kind === 'etat' && !s.hero && s !== wrath)} />

      <h2>États spéciaux</h2>
      <p className="aside">Chacun appartient à un seul héros.</p>
      <ul className="own-states">{states.filter(s => s.hero).map(s => (
        <li key={s.id} style={{ '--tint': s.color } as React.CSSProperties}>
          <p className="kind">État de <EntryLink to={`hero:${s.hero}`} /></p>
          <EntryLink to={`state:${s.id}`} className="own-link"><Icon name={s.id} size={34} color={s.color} /><strong>{s.name}</strong></EntryLink>
          <p><Rich text={s.summary.replace(/^État propre à [^.]+\. /, '')} /></p>
          <StatusTag status={s.status} />
        </li>
      ))}</ul>

      {wrath && <div className="wrath" style={{ '--tint': wrath.color } as React.CSSProperties}>
        <Icon name={wrath.id} size={64} color={wrath.color} />
        <div><h2><EntryLink to={`state:${wrath.id}`} /></h2><p className="lead">Quatre états différents en même temps sur un ennemi le déclenchent, partagés ou spéciaux.</p>{wrath.rules.map((r, n) => <p key={n}><Rich text={r} /></p>)}</div>
      </div>}

      <h2>Entraves</h2>
      <p className="aside">Elles gênent sans compter comme un état.</p>
      {TARGETS.map(t => <Fragment key={t.id}><h3>{t.title}</h3><p className="aside">{t.text}</p><StateList list={states.filter(s => s.kind === 'entrave' && s.target === t.id)} /></Fragment>)}
    </section>
  );
}

function Glossary({ focus }: { focus?: string }) {
  const root = useFocus(focus, `mot${focus}`);
  return (
    <div ref={root}>
      <header className="page-head"><h1>Glossaire</h1><p className="lead">Les mots du jeu, de A à Z. Les durées ont leur propre liste dans <a className="xlink" href="#/data/combat">Dégâts et temps de combat</a>.</p></header>
      <Terms list={dataInfo.words} />
    </div>
  );
}
