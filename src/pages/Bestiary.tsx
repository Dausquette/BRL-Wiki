import { useState } from 'react';
import { NotFound } from '../App';
import { Icon } from '../components/Icon';
import { ModelStage } from '../components/ModelStage';
import { MoveTable } from '../components/MoveTable';
import { Backlinks, Bullets, EntryLink, Rich, StateChips, StatusTag, useFocus } from '../components/ui';
import { coop, elites, gameMoves, gameStats, imageOf, mobs, RANK_LABEL, rankLabel, tierLabel } from '../lib/data';
import { GAME_STATS } from '../lib/format';
import { setQuery, useRoute } from '../lib/router';
import type { Mob } from '../lib/types';

const RANKS: { id: string; label: string; ranks: string[]; note?: string }[] = [
  { id: 'apotre', label: 'Apôtres', ranks: ['boss', 'miniboss', 'apostle'], note: 'Les boss et les mini-boss en font partie.' },
  { id: 'ennemi', label: 'Ennemis', ranks: ['normal'] }, { id: 'invocation', label: 'Invocations', ranks: ['summon'], note: "Appelés au combat par un boss ou un lanceur de sorts. Certains se croisent aussi seuls." }, { id: 'animal', label: 'Animaux', ranks: ['animal'] },
];

export function Bestiary({ path }: { path: string[] }) {
  if (!path[0]) return <MobList />;
  const mob = mobs.find(m => m.id === path[0]);
  return mob ? <MobSheet key={mob.id} mob={mob} focus={path[1]} /> : <NotFound />;
}

function MobList() {
  const { query } = useRoute(), rank = query.get('rang'), family = query.get('famille'), tier = query.get('tier');
  const families = [...new Set(mobs.map(m => m.family))].sort((a, b) => a.localeCompare(b, 'fr'));
  const tiers = [...new Set(mobs.flatMap(m => m.tier ?? []))].sort();
  const shown = mobs.filter(m => (!family || m.family === family) && (!tier || String(m.tier) === tier));
  const groups = RANKS.filter(r => !rank || r.id === rank).map(r => ({ ...r, list: r.ranks.flatMap(k => shown.filter(m => m.rank === k)) })).filter(g => g.list.length);
  return (
    <div className="page">
      <header className="page-head"><h1>Bestiaire</h1><p className="lead">Tout ce qui mord, brûle ou empale dans le monde 1 et dans la tour de l'arène.</p></header>
      <div className="filters">
        <div className="seg" role="group" aria-label="Rang">
          <button type="button" aria-pressed={!rank} onClick={() => setQuery('rang', null)}>Tous</button>
          {RANKS.map(r => <button key={r.id} type="button" aria-pressed={rank === r.id} onClick={() => setQuery('rang', r.id)}>{r.label}</button>)}
        </div>
        <div className="seg" role="group" aria-label="Tier">
          <button type="button" aria-pressed={!tier} onClick={() => setQuery('tier', null)}>Tous les tiers</button>
          {tiers.map(n => <button key={n} type="button" aria-pressed={tier === String(n)} aria-label={`Tier ${n}`} onClick={() => setQuery('tier', String(n))}>{n}</button>)}
        </div>
        <label className="select">Famille
          <select value={family ?? ''} onChange={e => setQuery('famille', e.target.value || null)}><option value="">Toutes</option>{families.map(f => <option key={f}>{f}</option>)}</select>
        </label>
      </div>
      {groups.length ? groups.map(g => (
        <section key={g.id} className="block">
          <h2>{g.label}</h2>
          {g.note && <p className="aside">{g.note}</p>}
          <ul className="gallery">{g.list.map(m => <li key={m.id}><MobCard mob={m} /></li>)}</ul>
        </section>
      )) : <p className="aside">Aucune créature ne correspond à ces filtres. <button type="button" className="linklike" onClick={() => ['rang', 'tier', 'famille'].forEach(k => setQuery(k, null))}>Effacer les filtres</button></p>}
    </div>
  );
}

function MobCard({ mob }: { mob: Mob }) {
  const img = imageOf(mob);
  return (
    <a className={`card rank-${mob.rank}`} href={`#/bestiaire/${mob.id}`}>
      <span className="card-art">{img ? <img src={img} alt="" loading="lazy" width={320} height={400} /> : <Icon name="crane" size={64} />}</span>
      <span className="card-text"><strong>{mob.name}</strong><small>{mob.tier ? tierLabel(mob).replace('t', 'T') : RANK_LABEL[mob.rank]}{mob.eliteOf && <span>Version élite</span>}{mob.status !== 'ready' && <StatusTag status={mob.status} />}</small></span>
    </a>
  );
}

function MobSheet({ mob, focus }: { mob: Mob; focus?: string }) {
  const root = useFocus(focus, `${mob.id}/${focus}`);
  const phases = [...new Set(mob.moves.map(v => v.phase ?? ''))];
  const near = mobs.filter(m => m.family === mob.family && m.id !== mob.id);
  return (
    <div className="page" ref={root}>
      <p className="crumbs"><a className="xlink" href="#/bestiaire">Bestiaire</a></p>
      {mob.forms && (
        <nav className="seg forms" aria-label="Formes">
          {mob.forms.map(f => <a key={f.id} href={`#/bestiaire/${f.id}`} aria-current={f.id === mob.id ? 'page' : undefined}>{f.label}</a>)}
        </nav>
      )}
      <div className="sheet">
        <ModelStage name={mob.name} model={mob.model} models={mob.models} note={mob.modelNote} image={imageOf(mob)} icon="crane" />
        <div className="sheet-text">
          <p className="kind">{rankLabel(mob)}{mob.eliteOf ? ', version élite' : ''}{mob.tier ? `, ${tierLabel(mob)}` : ''}{mob.family !== 'Apôtres' && `, ${mob.family.toLowerCase()}`} <StatusTag status={mob.status} /></p>
          <h1>{mob.name}</h1>
          <p className="lead">{mob.tagline}</p>
          {mob.kana && <p className="mob-kana"><span className="kana" lang="ja">{mob.kana.text}</span> <span>« {mob.kana.meaning} »</span></p>}
          {mob.description.map((t, i) => <p key={i}><Rich text={t} /></p>)}
          {mob.summonedBy && <p>Invoqué par : {mob.summonedBy.map((k, i) => <span key={k}>{i > 0 && ', '}<EntryLink to={k} /></span>)}.</p>}
          {mob.gameId && gameStats[mob.gameId] && <MobStats mob={mob} />}
          {mob.states.length > 0 && <><h2>États infligés</h2><StateChips ids={mob.states} /></>}
        </div>
      </div>

      {mob.moves.length > 0 && (
        <section className="block">
          <h2>Coups et sorts</h2>
          {phases.map(p => (
            <div key={p}>
              {p && <h3 className="phase">{p}</h3>}
              <div className="moves-list">
                {mob.moves.filter(v => (v.phase ?? '') === p).map(v => (
                  <article key={v.id} className="move" data-anchor={v.id}>
                    <header><Icon name={`kind-${v.kind}`} size={24} /><h4>{v.name}</h4>{v.parry && new Set(v.sources.map(s => gameMoves[s]?.parry).filter(Boolean)).size < 2 && <span className={`parry parry-${v.parry}`}>{{ stun: 'Parade étourdissante', deflect: 'Parade qui dévie', unparryable: 'Imparable' }[v.parry]}</span>}</header>
                    <p><Rich text={v.description} /></p>
                    <MoveTable sources={v.sources} />
                    <StateChips ids={v.states} />
                  </article>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="block two">
        {mob.tips?.length ? <div><h2>Le combattre</h2><Bullets items={mob.tips} /></div> : null}
        {mob.notes?.length ? <div><h2>À savoir</h2><Bullets items={mob.notes} /></div> : null}
      </section>
      {mob.lore && <section className="block"><h2>Son histoire</h2>{[mob.lore].flat().map((t, i) => <p key={i}><Rich text={t} /></p>)}</section>}
      <section className="block">
        <Backlinks of={`mob:${mob.id}`} only={['poi', 'floor']} title="Où le croiser" />
        {(near.length > 0 || mob.related?.length) ? <div className="backlinks"><h3>Voir aussi</h3><p className="linkrow">{[...new Set([...(mob.related ?? []), ...near.map(m => `mob:${m.id}`)])].map(k => <EntryLink key={k} to={k} />)}</p></div> : null}
      </section>
    </div>
  );
}

/** Stats du jeu, recalculées pour le nombre de joueurs et pour la version élite. */
function MobStats({ mob }: { mob: Mob }) {
  const [players, setPlayers] = useState('1'), [elite, setElite] = useState(false);
  const canElite = !mob.eliteOf && (mob.rank === 'summon' || (mob.rank === 'normal' && !mob.forms));
  const mult = canElite && elite ? elites.Default : null;
  const animal = mob.rank === 'animal';
  const value = (k: string, v: number) => k === 'MaxHealth' ? v * (mult?.HealthMultiplier ?? 1) * (animal ? 1 : coop[players].HealthMultiplier) : k === 'MaxWalkSpeed' ? v * (mult?.SpeedMultiplier ?? 1) : v;
  return <>
    <h2>Stats</h2>
    {!animal && <div className="filters compact">
      <div className="seg" role="group" aria-label="Nombre de joueurs">{Object.keys(coop).map(n => <button key={n} type="button" aria-pressed={players === n} onClick={() => setPlayers(n)}>{n === '1' ? '1 joueur' : n}</button>)}</div>
      {canElite && <label className="check"><input type="checkbox" checked={elite} onChange={e => setElite(e.target.checked)} /> Version élite</label>}
    </div>}
    <dl className="ledger">
      {Object.entries(gameStats[mob.gameId!]).filter(([k]) => GAME_STATS[k]).map(([k, v]) => { const [label, stat, format] = GAME_STATS[k]; return <div key={k}><dt>{stat ? <EntryLink to={`stat:${stat}`}>{label}</EntryLink> : label}</dt><dd>{format(value(k, v))}</dd></div>; })}
      {mult && <><div><dt>Dégâts</dt><dd>×{mult.DamageMultiplier.toLocaleString('fr-FR')}</dd></div><div><dt>Taille</dt><dd>×{mult.SizeMultiplier.toLocaleString('fr-FR')}</dd></div></>}
    </dl>
    {!animal && <p className="aside">Valeurs du mode Aventure. Dans la tour, vie, dégâts et vitesse montent à chaque étage.</p>}
  </>;
}
