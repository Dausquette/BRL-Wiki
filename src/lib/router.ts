// Routes dans le # de l'adresse : aucune règle de serveur nécessaire sur GitHub Pages.
import { useSyncExternalStore } from 'react';

export interface Route { path: string[]; query: URLSearchParams; pathname: string }
const parse = (hash: string): Route => {
  const [p, q = ''] = hash.replace(/^#/, '').split('?');
  return { path: p.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q), pathname: p || '/' };
};
let current = parse(location.hash);
const listeners = new Set<() => void>();
window.addEventListener('hashchange', () => { current = parse(location.hash); listeners.forEach(l => l()); });
export const useRoute = () => useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l); }, () => current);

/** Adresse avec un panneau ouvert (`?voir=state:gel`) sans quitter la page courante. */
export const withPanel = (route: Route, panel: string | null) => {
  const q = new URLSearchParams(route.query);
  if (panel) q.set('voir', panel); else q.delete('voir');
  const s = q.toString().replace(/%3A/g, ':');
  return `#${route.pathname}${s ? `?${s}` : ''}`;
};
/** Un `href` du registre commençant par « ? » s'ouvre par-dessus la page courante. */
export const resolveHref = (href: string, route: Route) => href.startsWith('?voir=') ? withPanel(route, href.slice(6)) : href;
export const go = (href: string) => { location.hash = resolveHref(href, current).slice(1); };
export const setQuery = (key: string, value: string | null) => {
  const q = new URLSearchParams(current.query);
  if (value) q.set(key, value); else q.delete(key);
  history.replaceState(null, '', `#${current.pathname}${q.size ? `?${q.toString().replace(/%3A/g, ':')}` : ''}`);
  current = parse(location.hash); listeners.forEach(l => l());
};
