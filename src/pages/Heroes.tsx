import { NotFound } from '../App';
import { Icon } from '../components/Icon';
import { ModelStage } from '../components/ModelStage';
import { MoveTable } from '../components/MoveTable';
import { Backlinks, Bullets, EntryLink, Rich, StateChips, StatusTag, Thumb, useFocus } from '../components/ui';
import { gameStats, get, heroes, imageOf, trees, upcomingHeroes } from '../lib/data';
import { GAME_STATS } from '../lib/format';
import type { Hero } from '../lib/types';

export function Heroes({ path }: { path: string[] }) {
  const id = path[0] ?? 'guts', hero = heroes.find(h => h.id === id);
  return (
    <div className="page">
      <nav className="subtabs" aria-label="Choisir un héros">
        {heroes.map(h => <a key={h.id} href={`#/heros/${h.id}`} aria-current={h.id === id ? 'page' : undefined}><Thumb entry={get('hero', h.id)!} size={44} /><span>{h.name}</span></a>)}
        <a href="#/heros/a-venir" aria-current={id === 'a-venir' ? 'page' : undefined}><Thumb entry={{ icon: 'heros' }} size={44} /><span>À venir <small>{upcomingHeroes.length}</small></span></a>
      </nav>
      {hero ? <HeroSheet key={hero.id} hero={hero} focus={path[1]} /> : id === 'a-venir' ? <Upcoming focus={path[1]} /> : <NotFound />}
    </div>
  );
}

function HeroSheet({ hero, focus }: { hero: Hero; focus?: string }) {
  const root = useFocus(focus, `${hero.id}/${focus}`), base = hero.gameId ? gameStats[hero.gameId] : undefined;
  return (
    <div ref={root}>
      <div className="sheet">
        <ModelStage name={hero.name} model={hero.model} models={hero.models} image={imageOf(hero)} icon="heros" />
        <div className="sheet-text">
          <p className="kind">{hero.role}, {hero.era} <StatusTag status={hero.status} /></p>
          <h1>{hero.name}</h1>
          <p className="epithet">{hero.title}</p>
          <p className="lead">{hero.tagline}</p>
          {hero.description.map((t, i) => <p key={i}><Rich text={t} /></p>)}
          <h2>États prédisposés</h2>
          {hero.predisposedStates.length ? <StateChips ids={hero.predisposedStates} /> : <p className="aside">À décider.</p>}
          {base && <>
            <h2>Stats de départ</h2>
            <dl className="ledger">
              {Object.entries(base).filter(([k, v]) => GAME_STATS[k] && v !== 0 && !(k === 'CrossbowBoltReloadTime' && !base.MaxCrossbowBolts)).map(([k, v]) => { const [label, stat, format] = GAME_STATS[k]; return <div key={k}><dt>{stat ? <EntryLink to={`stat:${stat}`}>{label}</EntryLink> : label}</dt><dd>{format(v)}</dd></div>; })}
            </dl>
          </>}
        </div>
      </div>

      <section className="block">
        <h2>Sorts</h2>
        <div className="spells">
          {hero.spells.map(s => (
            <details key={s.id} className="spell" data-anchor={s.id} open={focus === s.id || undefined}>
              <summary>
                <span className="emblem"><Icon name={s.icon} size={28} /></span>
                <span className="spell-name"><small>{s.slot}</small><strong>{s.name}</strong></span>
                {s.kana && <span className="kana" lang="ja" title={`Réplique : « ${s.kana.meaning} »`}>{s.kana.text}</span>}
                {s.status !== 'ready' && <StatusTag status={s.status} />}
                <span className="spell-desc"><Rich text={s.description} /></span>
              </summary>
              <div className="spell-more">
                <MoveTable sources={s.sources} hero />
                <Bullets items={s.details} />
                {s.kana && <p className="aside">Réplique au sweet spot ou au bon moment : <span lang="ja">{s.kana.text}</span>, « {s.kana.meaning} »</p>}
                <StateChips ids={s.states} />
                {trees[hero.id]?.some(n => n.spell === s.id) && <p><a className="xlink" href={`#/progression/arbre/${hero.id}/${trees[hero.id].find(n => n.spell === s.id)!.id}`}>Voir ses améliorations dans l'arbre</a></p>}
                <Backlinks of={`spell:${hero.id}.${s.id}`} only={['item']} title="Objets qui le touchent" />
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="block">
        <h2>Jouer {hero.name}</h2>
        <dl className="advice">{hero.gameplay.map(g => <div key={g.title}><dt>{g.title}</dt><dd><Rich text={g.text} /></dd></div>)}</dl>
        {hero.notes?.length ? <><h3>À savoir</h3><Bullets items={hero.notes} /></> : null}
      </section>
    </div>
  );
}

function Upcoming({ focus }: { focus?: string }) {
  const root = useFocus(focus, focus ?? '');
  return (
    <div ref={root}>
      <header className="page-head"><h1>Héros à venir</h1><p className="lead">Les prochains héros du jeu. Leurs modèles et leurs valeurs restent à faire.</p></header>
      {upcomingHeroes.map(h => (
        <section key={h.id} className="block coming" data-anchor={h.id}>
          <div><h2>{h.name}</h2><p className="kind">{h.role}, {h.era} <StatusTag status="soon" /></p><p className="lead">{h.signature}</p>
            {h.companion && <p>Son compagnon : <EntryLink to={`companion:${h.companion}`} />.</p>}</div>
          <div>
            {h.kit.length ? <><h3>{h.kitTitle}</h3><dl className="advice">{h.kit.map(k => <div key={k.title}><dt>{k.title}</dt><dd><Rich text={k.text} /></dd></div>)}</dl></> : <p className="aside">Ses sorts restent à concevoir.</p>}
            {h.synergies.length > 0 && <><h3>Synergies prévues à plusieurs</h3><Bullets items={h.synergies.map(s => `${s.name} : ${s.text}`)} /></>}
          </div>
        </section>
      ))}
    </div>
  );
}
