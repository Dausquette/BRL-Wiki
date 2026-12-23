import { useEffect } from 'react';
import { Drawer } from './components/Drawer';
import { SearchBar } from './components/SearchBar';
import { registry } from './lib/data';
import { useRoute } from './lib/router';
import { Bestiary } from './pages/Bestiary';
import { Data } from './pages/Data';
import { Heroes } from './pages/Heroes';
import { Maps } from './pages/Maps';
import { Progression } from './pages/Progression';

const TABS = [
  { id: 'heros', label: 'Héros', short: 'Héros', page: Heroes },
  { id: 'progression', label: 'Bonus et progression', short: 'Bonus', page: Progression },
  { id: 'maps', label: 'Maps', short: 'Maps', page: Maps },
  { id: 'bestiaire', label: 'Bestiaire', short: 'Bestiaire', page: Bestiary },
  { id: 'data', label: 'Data', short: 'Data', page: Data },
];

export function App() {
  // L'ancienne adresse #/lexique mène aux états de l'onglet Data.
  const route = useRoute(), old = route.path[0] === 'lexique', path = old ? ['data', 'etats'] : route.path, tab = path[0] ?? 'heros', page = path.slice(0, 2).join('/');
  const current = TABS.find(t => t.id === tab), Page = current?.page;

  useEffect(() => { if (route.path.length < 3 || tab === 'maps' || route.path[1] === 'arbre') window.scrollTo(0, 0); }, [page]); // eslint-disable-line
  useEffect(() => { document.title = `${current?.label ?? 'Page introuvable'} · Wiki BRL`; }, [current]);

  return (
    <>
      <a className="skip" href="#contenu" onClick={e => { e.preventDefault(); document.getElementById('contenu')?.focus(); }}>Aller au contenu</a>
      <header className="top">
        <div className="top-in">
          <a className="mark" href="#/heros/guts" aria-label="Wiki BRL, accueil">Wiki BRL</a>
          <SearchBar />
          <nav className="tabs" aria-label="Sections">
            {TABS.map(t => <a key={t.id} href={`#/${t.id}`} aria-current={t.id === tab ? 'page' : undefined}><span className="long">{t.label}</span><span className="short">{t.short}</span></a>)}
          </nav>
        </div>
      </header>
      <main id="contenu" tabIndex={-1}>{Page ? <Page path={path.slice(1)} /> : <NotFound />}</main>
      <footer className="foot">
        <p>Projet de fan non commercial, sans lien avec les ayants droit. {registry.size} fiches ; les chiffres viennent des tables du jeu.</p>
        <p>Modèle 3D de Guts adapté de <a className="xlink" href="https://sketchfab.com/3d-models/berserk-guts-ps2-d065bdd5e4e545a99aa3f3755ffd7a23">Berserk Guts PS2</a>, par <a className="xlink" href="https://sketchfab.com/guts2">guts2</a> (<a className="xlink" href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</a>).</p>
        <p><a className="xlink" href="#/data">Toutes les stats et le glossaire</a></p>
      </footer>
      <Drawer />
    </>
  );
}

export function NotFound() {
  return <div className="page notfound"><h1>Page introuvable</h1><p>Cette fiche a changé de nom ou n'existe pas encore. Cherchez-la dans la barre du haut, ou repartez des <a className="xlink" href="#/heros/guts">héros</a>.</p></div>;
}
