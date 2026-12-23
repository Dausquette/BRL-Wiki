import { stats, states, statIcon } from '../lib/data';
import { EntryLink, StatusTag } from '../components/ui';
import { Icon } from '../components/Icon';

export function Lexicon(_: { path: string[] }) {
  const families = [...new Set(stats.map(s => s.family))];
  return (
    <div className="page">
      <section className="block first">
        <h1>Lexique</h1>
        <p className="lead">Les états, les entraves et les stats du jeu, avec leurs règles et leurs calculs.</p>
        {(['etat', 'entrave'] as const).map(k => (
          <div key={k}>
            <h2>{k === 'etat' ? 'États' : 'Entraves'}</h2>
            <p className="aside">{k === 'etat' ? "Posés par les objets et l'arbre de compétences. Quatre états différents en même temps déclenchent le Courroux." : 'Elles gênent sans compter comme un état.'}</p>
            <ul className="lex">{states.filter(s => s.kind === k).map(s => <li key={s.id}><EntryLink to={`state:${s.id}`} className="lex-link"><Icon name={s.id} size={26} color={s.color} /><strong>{s.name}</strong><span>{s.summary}</span><StatusTag status={s.status} /></EntryLink></li>)}</ul>
          </div>
        ))}
        <h2>Stats</h2>
        {families.map(f => (
          <div key={f} className="lex-family"><h3><Icon name={statIcon(stats.find(s => s.family === f)!)} size={18} /> {f}</h3>
            <ul>{stats.filter(s => s.family === f).map(s => <li key={s.id}><EntryLink to={`stat:${s.id}`} /><span>{s.base}</span></li>)}</ul>
          </div>
        ))}
      </section>
    </div>
  );
}
