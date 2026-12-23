import { lazy, Suspense, useEffect, useState, Component, type ReactNode } from 'react';
import { hasModel, posterUrl, modelFiles } from '../lib/data';
import type { ModelRef } from '../lib/types';
import { Icon } from './Icon';

const Viewer = lazy(() => import('./Viewer3D'));

class Guard extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Scène d'une fiche : modèle 3D manipulable, avec une image fixe avant le chargement et si la 3D n'est pas possible. */
export function ModelStage({ name, model, models, note, image, icon }: { name: string; model?: string; models?: ModelRef[]; note?: string; image?: string; icon: string }) {
  const list = (models ?? (model ? [{ id: model, label: name }] : [])).filter(m => hasModel(m.id));
  const [current, setCurrent] = useState(list[0]?.id);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => { setCurrent(list[0]?.id); }, [model]); // eslint-disable-line
  useEffect(() => { setState('loading'); }, [current]);

  return (
    <figure className={`stage stage-${current ? state : 'empty'}`}>
      <Eclipse />
      {current ? (
        <>
          <img className="stage-poster" src={posterUrl(current)} alt={`${name}, vue fixe`} />
          <Guard key={current} onError={() => setState('failed')}>
            <Suspense fallback={null}>
              <Viewer id={current} name={name} onReady={() => setState('ready')} onError={() => setState('failed')} />
            </Suspense>
          </Guard>
          {state === 'loading' && <p className="stage-note" role="status">Chargement du modèle ({(modelFiles[current].size / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo)</p>}
          {state === 'ready' && note && <p className="stage-note">{note}</p>}
          {state === 'failed' && <p className="stage-note">La 3D ne s'affiche pas ici : voici une image fixe.</p>}
        </>
      ) : image ? <img className="stage-poster" src={image} alt={name} /> : (
        <div className="stage-none"><Icon name={icon} size={96} /><p>Modèle 3D à venir</p></div>
      )}
      {list.length > 1 && (
        <div className="stage-forms" role="group" aria-label="Forme affichée">
          {list.map(m => <button key={m.id} type="button" aria-pressed={m.id === current} onClick={() => setCurrent(m.id)}>{m.label}</button>)}
        </div>
      )}
    </figure>
  );
}

/** L'éclipse : disque noir cerné d'encre rouge, derrière chaque modèle. */
function Eclipse() {
  return (
    <svg className="eclipse" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <radialGradient id="halo"><stop offset=".55" stopColor="#c4202c" stopOpacity=".55" /><stop offset=".72" stopColor="#7d141c" stopOpacity=".22" /><stop offset="1" stopColor="#7d141c" stopOpacity="0" /></radialGradient>
        <filter id="ink" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="8" /><feDisplacementMap in="SourceGraphic" scale="22" /></filter>
      </defs>
      <circle cx="200" cy="200" r="195" fill="url(#halo)" />
      <g filter="url(#ink)"><circle cx="200" cy="200" r="122" fill="none" stroke="#c4202c" strokeWidth="9" /><circle cx="200" cy="200" r="118" fill="#080709" /></g>
    </svg>
  );
}
