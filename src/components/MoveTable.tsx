import { gameMoves, labels } from '../lib/data';
import { MOVE_COLUMNS } from '../lib/format';

/** Chiffres d'un coup, lus dans les tables du jeu. Une ligne : liste de valeurs ; plusieurs : tableau. */
export function MoveTable({ sources, hero = false }: { sources: string[]; hero?: boolean }) {
  const rows = sources.map(s => ({ s, label: labels[s] ?? "L'ensemble", row: gameMoves[s] })).filter(r => r.row && MOVE_COLUMNS.some(c => c.value(r.row)));
  if (!rows.length) return null;
  // Les coups d'un héros ne se parent pas : la colonne ne vaut que pour les créatures.
  const cols = MOVE_COLUMNS.filter(c => !(hero && c.label === 'Parade')).filter(c => rows.some(r => c.value(r.row)));
  if (rows.length === 1) return (
    <dl className="figures">{cols.map(c => <div key={c.label} title={c.title}><dt>{c.label}</dt><dd>{c.value(rows[0].row)}</dd></div>)}</dl>
  );
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Chiffres du coup">
      <table className="moves">
        <thead><tr><th scope="col">Coup</th>{cols.map(c => <th key={c.label} scope="col" title={c.title}>{c.label}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={r.s}><th scope="row">{r.label}</th>{cols.map(c => <td key={c.label}>{c.value(r.row) || <span className="none">–</span>}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
