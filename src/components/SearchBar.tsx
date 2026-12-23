import { useEffect, useMemo, useRef, useState } from 'react';
import { TYPE_LABEL } from '../lib/data';
import { go } from '../lib/router';
import { search } from '../lib/search';
import type { EntryType } from '../lib/types';
import { Icon } from './Icon';
import { StatusTag, Thumb } from './ui';

const FILTERS: { label: string; types: EntryType[] }[] = [
  { label: 'Héros', types: ['hero'] }, { label: 'Sorts', types: ['spell'] }, { label: 'Stats', types: ['stat'] }, { label: 'États', types: ['state'] }, { label: 'Glossaire', types: ['term'] },
  { label: 'Objets', types: ['item'] }, { label: 'Bénédictions', types: ['bless'] }, { label: 'Compagnons', types: ['companion'] }, { label: 'Arbre', types: ['node'] },
  { label: 'Maps et lieux', types: ['map', 'poi', 'floor'] }, { label: 'Créatures', types: ['mob', 'move'] },
];
const LIMIT = 40;

/** Barre globale : filtre toutes les fiches à la frappe, clavier compris ( / ou Ctrl+K, flèches, Entrée, Échap). */
export function SearchBar() {
  const [query, setQuery] = useState(''), [open, setOpen] = useState(false), [filter, setFilter] = useState<string | null>(null), [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null);
  const found = useMemo(() => search(query), [query]);
  const counts = useMemo(() => FILTERS.map(f => ({ ...f, n: found.filter(e => f.types.includes(e.type)).length })).filter(f => f.n), [found]);
  const active = counts.find(f => f.label === filter);
  const shown = (active ? found.filter(e => active.types.includes(e.type)) : found).slice(0, LIMIT);
  const total = active ? active.n : found.length;

  useEffect(() => setAt(0), [query, filter]);
  useEffect(() => { list.current?.children[at]?.scrollIntoView({ block: 'nearest' }); }, [at]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName);
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); input.current?.focus(); input.current?.select(); }
    };
    const click = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('keydown', key); addEventListener('pointerdown', click);
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', click); };
  }, []);

  const pick = (i: number) => { const e = shown[i]; if (!e) return; setOpen(false); setQuery(''); setFilter(null); input.current?.blur(); go(e.href); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt(i => Math.min(i + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(at); }
    else if (e.key === 'Escape') { setOpen(false); input.current?.blur(); }
  };
  const panel = open && query.trim().length > 0;
  return (
    <div className="search" ref={root} role="search">
      <label className="search-field">
        <Icon name="recherche" size={18} />
        <input ref={input} type="search" value={query} placeholder="Chercher un sort, un objet, un état, une créature…" aria-label="Chercher dans tout le wiki"
          role="combobox" aria-expanded={panel} aria-controls="search-list" aria-activedescendant={panel && shown[at] ? `result-${at}` : undefined} autoComplete="off" spellCheck={false}
          onChange={e => { setQuery(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey} />
        <kbd aria-hidden="true">/</kbd>
      </label>
      {panel && (
        <div className="search-panel">
          {found.length ? <>
            <div className="search-filters" role="group" aria-label="Filtrer par type">
              <button type="button" aria-pressed={!active} onClick={() => setFilter(null)}>Tout <b>{found.length}</b></button>
              {counts.map(f => <button key={f.label} type="button" aria-pressed={active?.label === f.label} onClick={() => { setFilter(f.label); input.current?.focus(); }}>{f.label} <b>{f.n}</b></button>)}
            </div>
            <ul id="search-list" role="listbox" ref={list} aria-label="Résultats">
              {shown.map((e, i) => (
                <li key={`${e.type}:${e.id}`} id={`result-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => pick(i)}>
                  <Thumb entry={e} size={38} />
                  <span className="search-name"><strong>{e.name}</strong><small>{e.subtitle}</small></span>
                  <span className="search-type">{TYPE_LABEL[e.type]}</span>
                  {e.status && e.status !== 'ready' ? <StatusTag status={e.status} /> : <span />}
                </li>
              ))}
            </ul>
            {total > LIMIT && <p className="search-more">{LIMIT} premiers résultats sur {total}. Précisez la recherche ou choisissez un type.</p>}
          </> : <p className="search-none">Rien ne correspond à « {query.trim()} ». Essayez un mot plus court ou le nom d'une stat.</p>}
        </div>
      )}
    </div>
  );
}
