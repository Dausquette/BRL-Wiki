import { useEffect, useRef } from 'react';
import { NotFound } from '../App';
import { iconBody, Icon } from '../components/Icon';
import { TowerSketch } from '../components/sketch/Tower';
import { TownPlan, World1 } from '../components/sketch/World1';
import { Backlinks, Bullets, Rich, StatusTag, Thumb } from '../components/ui';
import { get, maps, parseWave, tower } from '../lib/data';
import { useRoute, resolveHref } from '../lib/router';
import type { GameMap, Poi } from '../lib/types';

const adventure = maps.filter(m => m.mode === 'aventure'), arena = maps.find(m => m.mode === 'arene')!;

export function Maps({ path }: { path: string[] }) {
  const id = path[0] ?? 'monde-1', map = maps.find(m => m.id === id);
  return (
    <div className="page">
      <nav className="modes" aria-label="Choisir une map">
        <div><h2>Mode Aventure</h2><p>{adventure.map(m => <a key={m.id} href={`#/maps/${m.id}`} aria-current={m.id === id ? 'page' : undefined}><strong>Monde {m.order}</strong><StatusTag status={m.status} label={m.statusLabel} /></a>)}</p></div>
        <div><h2>Mode Arène</h2><p><a href="#/maps/arene" aria-current={id === arena.id ? 'page' : undefined}><strong>La tour</strong><StatusTag status={arena.status} label={arena.statusLabel} /></a></p></div>
      </nav>
      {!map ? <NotFound /> : map.mode === 'arene' ? <Arena map={map} floor={path[1]} /> : map.pois?.length ? <World map={map} poi={path[1]} /> : <Soon map={map} />}
    </div>
  );
}

const Head = ({ map }: { map: GameMap }) => <header className="page-head"><h1>{map.name}</h1><p className="lead">{map.tagline}</p></header>;
const Facts = ({ map }: { map: GameMap }) => map.facts?.length ? <dl className="ledger wide">{map.facts.map(f => <div key={f.label}><dt>{f.label}</dt><dd><Rich text={f.value} /></dd></div>)}</dl> : null;
export const SketchDefs = () => <svg width="0" height="0" className="defs" aria-hidden="true"><filter id="sk-wobble"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="5" /></filter></svg>;

function Soon({ map }: { map: GameMap }) {
  return <><Head map={map} /><section className="block soon">{map.description.map((t, i) => <p key={i}><Rich text={t} /></p>)}<Facts map={map} /><p className="aside">Pas encore de croquis : ce monde n'est pas commencé.</p></section></>;
}

/** Sur petit écran la fiche est sous le croquis : on y descend quand un lieu est choisi. */
function useReveal(key: string | undefined) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (key && ref.current && matchMedia('(max-width: 960px)').matches) ref.current.scrollIntoView({ block: 'start' }); }, [key]);
  return ref;
}

function World({ map, poi }: { map: GameMap; poi?: string }) {
  const pois = map.pois!, current = pois.find(p => p.id === poi), panel = useReveal(poi), s = map.sketch;
  const w = s?.width ?? 1200, h = s?.height ?? 900, scroller = useRef<HTMLDivElement>(null), at = current?.x ?? 45;
  // Sur petit écran le croquis défile de gauche à droite : on le cale sur le lieu choisi.
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = (at / 100) * el.scrollWidth - el.clientWidth / 2; }, [at]);
  return <>
    <SketchDefs />
    <Head map={map} />
    <div className="atlas">
      <div className="sketch">
        <div className="sketch-scroll" ref={scroller}>
        <svg viewBox={`0 0 ${w} ${h}`} role="group" aria-label={`Croquis de ${map.name}. Chaque sceau ouvre la fiche d'un lieu.`}>
          <rect width={w} height={h} fill="#d6c9ae" />
          {s?.image ? <image href={`./${s.image}`} width={w} height={h} preserveAspectRatio="xMidYMid slice" /> : <g filter="url(#sk-wobble)"><World1 /></g>}
          {pois.map(p => {
            const x = (p.x / 100) * w, y = (p.y / 100) * h, big = p.group === 'lieu', rad = big ? 25 : 20;
            return (
              <a key={p.id} href={`#/maps/${map.id}/${p.id}`} className={`pin pin-${p.status}`} aria-current={p.id === current?.id ? 'true' : undefined} aria-label={p.name}>
                <title>{p.name}</title>
                <circle cx={x} cy={y} r={rad + 12} fill="transparent" />
                <circle className="pin-seal" cx={x} cy={y} r={rad} />
                <g transform={`translate(${x - rad * .62} ${y - rad * .62}) scale(${(rad * 1.24) / 24})`} className="pin-icon" strokeWidth="2">{iconBody(p.icon)}</g>
                <text x={x} y={y + rad + 21} textAnchor="middle" className="pin-name" fontSize={big ? 25 : 22}>{p.name}</text>
              </a>
            );
          })}
        </svg>
        </div>
        <p className="aside">Croquis de travail : les places suivent la carte de test, une partie générée les redistribue. Hors de la carte : l'île au large, Koka dans son marais.</p>
      </div>
      <div className="atlas-panel" ref={panel}>{current ? <PoiSheet map={map} p={current} /> : <MapIntro map={map} />}</div>
    </div>
    <section className="block">
      <h2>Tous les lieux</h2>
      <ul className="places">{pois.map(p => <li key={p.id}><a href={`#/maps/${map.id}/${p.id}`} aria-current={p.id === current?.id ? 'true' : undefined}><Icon name={p.icon} size={24} /><span><strong>{p.name}</strong><small><Rich2 text={p.objective} /></small></span>{p.status !== 'ready' && <StatusTag status={p.status} />}</a></li>)}</ul>
    </section>
    {map.regions && <section className="block"><h2>Régions</h2><dl className="advice">{map.regions.map(r => <div key={r.name}><dt>{r.name}</dt><dd><Rich text={r.text} /></dd></div>)}</dl></section>}
    {map.cycle && <section className="block narrow"><h2>Le jour et la nuit</h2><p><Rich text={map.cycle} /></p></section>}
  </>;
}
/** Texte sans liens, pour l'intérieur d'un lien. */
const Rich2 = ({ text }: { text: string }) => <>{text.replace(/\[\[([a-z]+):([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, t, id, l) => l ?? get(t, id)?.name ?? id)}</>;

function MapIntro({ map }: { map: GameMap }) {
  return <div><p className="hint">Choisissez un sceau sur le croquis.</p>{map.description.map((t, i) => <p key={i}><Rich text={t} /></p>)}<Facts map={map} /></div>;
}

function PoiSheet({ map, p }: { map: GameMap; p: Poi }) {
  const route = useRoute();
  return (
    <article className="poi" key={p.id}>
      <header><span className="emblem big"><Icon name={p.icon} size={36} /></span><div><p className="kind">{p.group === 'lieu' ? 'Lieu' : "Point d'intérêt"} <StatusTag status={p.status} /></p><h2>{p.name}</h2></div></header>
      <p className="lead"><Rich text={p.summary} /></p>
      {p.image && <img src={`./${p.image}`} alt={p.name} className="poi-image" />}
      {p.plan === 'ville' && <TownPlan />}
      <h3>Objectif</h3><p><Rich text={p.objective} /></p>
      <h3>À faire</h3><ol className="steps">{p.actions.map((a, i) => <li key={i}><Rich text={a} /></li>)}</ol>
      {p.reward && <><h3>Récompense</h3><p><Rich text={p.reward} /></p></>}
      {p.fail && <><h3>Échec</h3><p><Rich text={p.fail} /></p></>}
      {p.mobs.length > 0 && <><h3>On y croise</h3><ul className="faces">{p.mobs.map(m => { const e = get('mob', m)!; return <li key={m}><a href={resolveHref(e.href, route)}><Thumb entry={e} size={56} /><span>{e.name}</span></a></li>; })}</ul></>}
      {p.details?.map(d => <details key={d.title} className="more"><summary>{d.title}</summary><p><Rich text={d.text} /></p></details>)}
      <Bullets items={p.notes} />
      <Backlinks of={`poi:${map.id}.${p.id}`} />
    </article>
  );
}

const LABEL: Record<string, string> = {
  Marecage: 'Marécage', Foret: 'Forêt des trolls', Caverne: 'Caverne des trolls', Aride: 'Terres arides', Ronde: 'Salle ronde', Mine: 'Mine abandonnée', Terrasse: 'Terrasse de Versailles', Cimetiere: 'Cimetière', Bibliotheque: 'Bibliothèque', Plage: "Plage à l'épave", Koka: 'Rues de Koka', Marin: 'Bord de mer',
  Arcanique: 'Salle des arcanes', Verre: 'Salle de verre', Toits: 'Toits de cathédrale', Nid: 'Champ aux criquets', Autel: 'Autel de sacrifice', Chasse: 'Terrain de chasse', Jungle: 'Jungle maya',
  Samourai: 'École de sabre', Palais: 'Palais impérial', Eclipse: 'Éclipse', Ambre: "Tour d'ambre",
};
const NPC: Record<string, string> = {
  Encapuchonne: 'Encapuchonné', Rafuke: 'Rafuké', Commere: 'Commère', MarchandBleu: 'Marchand de Koka', MarchandCapuche: 'Marchand encapuchonné', MarchandPanier: 'Marchande au panier',
  MarchandMagique: 'Marchand magique', GarconPauvre: 'Garçon pauvre', FillePauvre: 'Fillette pauvre', Penitent: 'Pénitent', GarconEgare: 'Garçon égaré', FilleEgaree: 'Fillette égarée',
  GarconVillage: 'Garçon de Koka', FilleVillage: 'Fillette de Koka', Eveque: 'Évêque', Menagere: 'Ménagère',
};
/** « A + B » dans la table : l'un des deux, tiré à chaque partie. */
const landing = (npc: string) => npc.split('+').map(n => NPC[n.trim()] ?? n.trim()).join(' ou ');

function Arena({ map, floor }: { map: GameMap; floor?: string }) {
  const f = tower.floors.find(x => x.id === floor) ?? tower.floors[1], panel = useReveal(floor), i = tower.floors.indexOf(f), note = map.floorNotes?.[f.id];
  return <>
    <SketchDefs />
    <Head map={map} />
    <div className="atlas atlas-tower">
      <div className="sketch"><TowerSketch current={f.id} /></div>
      <div className="atlas-panel" ref={panel}>
        <article className="poi">
          <p className="kind">{f.number ? `Étage ${f.number}` : 'Départ'}</p><h2>{f.title}</h2>
          {note && <p className="lead"><Rich text={note} /></p>}
          {(f.biome || f.room || f.npc) && <dl className="figures">{(f.biome || f.room) && <div><dt>Décor</dt><dd>{LABEL[f.biome ?? f.room!] ?? f.biome ?? f.room}</dd></div>}{f.npc && <div><dt>{f.number ? 'Après cet étage' : 'Sur le palier'}</dt><dd>{landing(f.npc)}</dd></div>}</dl>}
          {f.waves.length > 0 && <><h3>Vagues</h3><ol className="waves">{f.waves.map((w, k) => <li key={k}><Wave wave={w} /></li>)}</ol></>}
          {f.coop && <><h3>Renfort à plusieurs</h3><Wave wave={f.coop} /></>}
          {!f.waves.length && !f.number && <p>Le groupe se rassemble ici avant la première porte.</p>}
          <p className="pager">{i > 0 ? <a className="xlink" href={`#/maps/arene/${tower.floors[i - 1].id}`}>Descendre</a> : <span />}{i < tower.floors.length - 1 && <a className="xlink" href={`#/maps/arene/${tower.floors[i + 1].id}`}>Monter</a>}</p>
        </article>
      </div>
    </div>
    <section className="block">{map.description.map((t, k) => <p key={k}><Rich text={t} /></p>)}<Facts map={map} /></section>
    {map.rules && <section className="block"><h2>Règles</h2><dl className="advice">{map.rules.map(r => <div key={r.title}><dt>{r.title}</dt><dd><Rich text={r.text} /></dd></div>)}</dl></section>}
    {map.npcs && <section className="block"><h2>Rencontres sur les paliers</h2><dl className="advice">{map.npcs.map(r => <div key={r.id}><dt>{r.name}</dt><dd><Rich text={r.role} /></dd></div>)}</dl></section>}
  </>;
}

function Wave({ wave }: { wave: string }) {
  return <div className="wave">{parseWave(wave).map((g, k) => <div key={k}>{k > 0 && <p className="then">puis en renfort</p>}<ul className="faces">{g.map((u, i) => {
    const e = u.mob && get('mob', u.mob.id), label = <>{u.name}{u.count > 1 && ` ×${u.count}`}{u.elite && <em>élite</em>}{u.horde && <em>horde</em>}</>;
    return <li key={i} className={u.elite ? 'is-elite' : undefined}>{e ? <a href={e.href}><Thumb entry={e} size={56} /><span>{label}</span></a> : <span>{label}</span>}</li>;
  })}</ul></div>)}</div>;
}
