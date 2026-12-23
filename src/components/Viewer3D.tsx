// Vue 3D d'un modèle GLB : tourner (glisser), zoomer (molette après un clic, pincement, boutons), animation d'attente.
import { useEffect, useRef, useState } from 'react';
import {
  ACESFilmicToneMapping, AnimationMixer, Box3, DirectionalLight, LoopRepeat, Mesh, PerspectiveCamera, PMREMGenerator, Scene, Timer, Vector3, WebGLRenderer,
  type Material, type Object3D, type Texture,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { modelUrl } from '../lib/data';
import { Icon } from './Icon';

interface Api { zoom: (f: number) => void; reset: () => void; play: (on: boolean) => void; turn: (a: number) => void }
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

function dispose(root: Object3D) {
  root.traverse(o => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    for (const m of (Array.isArray(o.material) ? o.material : [o.material]) as Material[]) {
      for (const v of Object.values(m)) if ((v as Texture | null)?.isTexture) (v as Texture).dispose();
      m.dispose();
    }
  });
}

export default function Viewer3D({ id, name, onReady, onError }: { id: string; name: string; onReady: () => void; onError: () => void }) {
  const host = useRef<HTMLDivElement>(null), api = useRef<Api | null>(null);
  const [playing, setPlaying] = useState(true), [animated, setAnimated] = useState(false);

  useEffect(() => {
    const el = host.current!, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: WebGLRenderer;
    try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { onError(); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    el.append(renderer.domElement);

    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.01, 200);
    const pmrem = new PMREMGenerator(renderer), env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture; scene.environmentIntensity = 0.55;
    const key = new DirectionalLight('#fff1dc', 2.6), rim = new DirectionalLight('#ff4a4a', 2.4), cold = new DirectionalLight('#9fb9ff', 1.1);
    key.position.set(2, 3, 3); rim.position.set(-2.5, 2, -3); cold.position.set(3, 1.5, -2); scene.add(key, rim, cold);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false; controls.maxPolarAngle = Math.PI * 0.62; controls.minPolarAngle = Math.PI * 0.1;
    controls.autoRotate = !calm; controls.autoRotateSpeed = 1;
    renderer.domElement.style.touchAction = 'pan-y'; // sur mobile, la page défile toujours sous le doigt
    const engage = () => { controls.enableZoom = true; controls.autoRotate = false; }, release = (e: PointerEvent) => { if (e.pointerType === 'mouse') controls.enableZoom = false; };
    renderer.domElement.addEventListener('pointerdown', engage); el.addEventListener('pointerleave', release);

    let mixer: AnimationMixer | null = null, model: Object3D | null = null, dead = false, frame = 0, visible = true;
    const home = new Vector3(), center = new Vector3(), size = new Vector3(), timer = new Timer();
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      const half = Math.tan((camera.fov * Math.PI) / 360), radius = Math.hypot(size.x, size.z) / 2;
      const dist = Math.max(size.y / 2 / half, radius / (half * camera.aspect)) * 1.12 + radius * 0.6;
      home.copy(center).add(new Vector3(0.42, 0.16, 1).normalize().multiplyScalar(dist));
      controls.minDistance = dist * 0.25; controls.maxDistance = dist * 1.8;
    };
    const reset = () => { controls.target.copy(center); camera.position.copy(home); controls.update(); };

    loader.loadAsync(modelUrl(id)).then(gltf => {
      if (dead) { dispose(gltf.scene); return; }
      model = gltf.scene; scene.add(model);
      model.traverse(o => { if (o instanceof Mesh) o.frustumCulled = false; });
      if (gltf.animations.length) {
        mixer = new AnimationMixer(model); const action = mixer.clipAction(gltf.animations[0]); action.setLoop(LoopRepeat, Infinity).play();
        mixer.update(0); setAnimated(true); if (calm) { mixer.timeScale = 0; setPlaying(false); }
      }
      model.updateMatrixWorld(true);
      const box = new Box3().setFromObject(model, true); box.getCenter(center); box.getSize(size);
      fit(); reset(); loop(); onReady();
    }).catch(() => { if (!dead) onError(); });

    const loop = (now?: number) => {
      if (dead) return;
      frame = requestAnimationFrame(loop);
      timer.update(now); if (!visible) return;
      mixer?.update(Math.min(timer.getDelta(), 0.1)); controls.update(); renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(() => { if (!model) return; const dir = camera.position.clone().sub(controls.target), ratio = dir.length() / (home.distanceTo(center) || 1); fit(); camera.position.copy(controls.target).add(dir.setLength(home.distanceTo(center) * ratio)); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(el);

    api.current = {
      zoom: f => { controls.autoRotate = false; const d = camera.position.clone().sub(controls.target); d.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, d.length() * f))); camera.position.copy(controls.target).add(d); },
      turn: a => { controls.autoRotate = false; camera.position.sub(controls.target).applyAxisAngle(new Vector3(0, 1, 0), a).add(controls.target); },
      reset: () => { reset(); controls.autoRotate = !calm; },
      play: on => { if (mixer) mixer.timeScale = on ? 1 : 0; },
    };
    return () => {
      dead = true; cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); controls.dispose(); api.current = null;
      if (model) dispose(model); env.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    };
  }, [id]); // eslint-disable-line

  const onKey = (e: React.KeyboardEvent) => {
    const a = api.current; if (!a) return;
    const act: Record<string, () => void> = { ArrowLeft: () => a.turn(-0.25), ArrowRight: () => a.turn(0.25), '+': () => a.zoom(0.85), '=': () => a.zoom(0.85), '-': () => a.zoom(1.18), '0': a.reset };
    if (act[e.key]) { act[e.key](); e.preventDefault(); }
  };
  return (
    <>
      <div ref={host} className="viewer" tabIndex={0} role="img" aria-label={`Modèle 3D de ${name}. Flèches pour tourner, plus et moins pour zoomer.`} onKeyDown={onKey} />
      <div className="viewer-tools">
        {animated && <button type="button" onClick={() => { api.current?.play(!playing); setPlaying(!playing); }} aria-label={playing ? "Mettre l'animation en pause" : "Lancer l'animation"} title={playing ? 'Pause' : 'Animer'}><Icon name={playing ? 'pause' : 'lecture'} size={16} /></button>}
        <button type="button" onClick={() => api.current?.zoom(0.8)} aria-label="Zoomer" title="Zoomer"><Icon name="plus" size={16} /></button>
        <button type="button" onClick={() => api.current?.zoom(1.25)} aria-label="Dézoomer" title="Dézoomer"><Icon name="moins" size={16} /></button>
        <button type="button" onClick={() => api.current?.reset()} aria-label="Recentrer la vue" title="Recentrer"><Icon name="recentrer" size={16} /></button>
      </div>
    </>
  );
}
