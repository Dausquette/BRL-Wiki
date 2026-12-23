import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import { backlinks, get, registry, STATUS_LABEL, TYPE_LABEL } from '../lib/data';
import { resolveHref, useRoute } from '../lib/router';
import type { Entry, EntryType, Status } from '../lib/types';
import { Icon } from './Icon';

export function StatusTag({ status, label }: { status?: Status; label?: string }) {
  return status ? <span className={`status status-${status}`}>{label ?? STATUS_LABEL[status]}</span> : null;
}

/** Lien vers une entrée du wiki, quel que soit son type. */
export function EntryLink({ to, children, className = 'xlink', icon = false }: { to: string; children?: ReactNode; className?: string; icon?: boolean }) {
  const route = useRoute(), e = registry.get(to);
  if (!e) return <>{children ?? to}</>;
  return (
    <a className={className} href={resolveHref(e.href, route)} style={e.color ? ({ '--tint': e.color } as React.CSSProperties) : undefined} title={`${TYPE_LABEL[e.type]} : ${e.name}`}>
      {icon && <Icon name={e.icon} size={16} color={e.color} />}{children ?? e.name}
    </a>
  );
}

/** Texte avec liens croisés [[type:id|texte]]. */
export function Rich({ text }: { text: string }) {
  return <>{text.split(/(\[\[[^\]]+\]\])/).map((part, i) => {
    const m = part.match(/^\[\[([a-z]+:[^\]|]+)(?:\|([^\]]+))?\]\]$/);
    return m ? <EntryLink key={i} to={m[1]}>{m[2]}</EntryLink> : <Fragment key={i}>{part}</Fragment>;
  })}</>;
}

export function StateChips({ ids }: { ids?: string[] }) {
  if (!ids?.length) return null;
  return <span className="chips">{ids.map(id => <EntryLink key={id} to={`state:${id}`} className="chip chip-state" icon />)}</span>;
}

export function Bullets({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return <ul className="bullets">{items.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>;
}

/** Vignette : image si elle existe, sinon emblème. */
export function Thumb({ entry, size = 40 }: { entry: Pick<Entry, 'image' | 'icon' | 'color'>; size?: number }) {
  return (
    <span className="thumb" style={{ width: size, height: size }}>
      {entry.image ? <img src={entry.image} alt="" loading="lazy" width={size} height={size} /> : <Icon name={entry.icon} size={Math.round(size * 0.55)} color={entry.color} />}
    </span>
  );
}

const GROUPS: { title: string; types: EntryType[] }[] = [
  { title: 'Héros et sorts', types: ['hero', 'spell'] }, { title: 'Objets', types: ['item'] }, { title: 'Bénédictions', types: ['bless'] }, { title: 'Compagnons', types: ['companion'] },
  { title: 'Arbre de compétences', types: ['node'] }, { title: 'Créatures', types: ['mob', 'move'] }, { title: 'Lieux', types: ['poi'] },
  { title: "Étages de l'arène", types: ['floor'] }, { title: 'États et entraves', types: ['state'] },
];
/** « Lié à » : toutes les fiches qui citent cette entrée. */
export function Backlinks({ of, only, title = 'Lié à' }: { of: string; only?: EntryType[]; title?: string }) {
  const list = backlinks(of, only);
  if (!list.length) return null;
  return (
    <section className="backlinks">
      <h3>{title}</h3>
      {GROUPS.map(g => {
        const found = list.filter(e => g.types.includes(e.type));
        return found.length ? (
          <div key={g.title} className="backlinks-row"><span>{g.title}</span>
            <p>{found.map(e => <EntryLink key={`${e.type}:${e.id}`} to={`${e.type}:${e.id}`}>{e.type === 'move' ? `${e.name} (${get('mob', e.id.split('.')[0])?.name})` : e.name}</EntryLink>)}</p>
          </div>
        ) : null;
      })}
    </section>
  );
}

/** Fait défiler jusqu'à l'élément visé par l'adresse et le signale un instant. */
export function useFocus(id: string | undefined, key: string) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!id) return;
    const el = root.current?.querySelector<HTMLElement>(`[data-anchor="${CSS.escape(id)}"]`);
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    const show = () => el.scrollIntoView({ block: el.offsetHeight > innerHeight * 0.6 ? 'start' : 'center' });
    let live = true;
    const t = setTimeout(() => { show(); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }, 60);
    // Les polices changent la hauteur du texte : on se recale une fois qu'elles sont là.
    if (document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (live) show(); });
    return () => { live = false; clearTimeout(t); };
  }, [id, key]);
  return root;
}
