// La tour de l'arène : un croquis de travers dont chaque étage se clique.
import { tower } from '../../lib/data';
import { pen } from './pen';

const INK = '#1c1714', RED = '#9c1a22', BIOME: Record<string, string> = { Caverne: '#8d8069', Aride: '#c4a672', Neige: '#e9e4d8', Marecage: '#8d927a', Foret: '#8f9466', Mine: '#8a7560', Terrasse: '#c9c2ae', Canyon: '#b9825e', Koka: '#8c7a72', Marin: '#93aab0', Plage: '#cdbb92', Cimetiere: '#7d8078', Bibliotheque: '#a5805c', Arcanique: '#9488a6', Volcan: '#99604f', Temple: '#cbbd98', Verre: '#a9bdb8', Toits: '#7f8794', Nid: '#c9b56e', Autel: '#8f6a60', Chasse: '#b9b3a2', Jungle: '#7f9468', Abysse: '#6f7f92', Samourai: '#c4a59a', Palais: '#c79a5c', Eclipse: '#7d5552' };
const BOSS = new Set(['etage-05', 'etage-10', 'etage-15', 'etage-20', 'etage-30']);
const H = 38, W = 520, BASE = tower.floors.length * H + 110;

export function TowerSketch({ current }: { current: string }) {
  const p = pen(5), n = tower.floors.length;
  const at = (i: number) => { const lean = Math.sin(i * 0.5) * 7, half = 150 - i * 2.9 + (i % 5 === 0 ? 14 : 0); return { y: BASE - 40 - i * H, x: W / 2 + lean, half }; };
  const top = at(n);
  return (
    <svg className="tower" viewBox={`0 0 ${W} ${BASE + 20}`} aria-label="La tour de l'arène, étage par étage" role="group">
      <rect width={W} height={BASE + 20} fill="#d6c9ae" />
      <g stroke={INK} strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <g filter="url(#sk-wobble)">
          <circle cx="430" cy="74" r="30" fill={INK} /><circle cx="430" cy="74" r="38" stroke={RED} strokeWidth="4" strokeDasharray="11 7" />
          <path d="M10 872q60 -22 120 -6t130 0t130 2t120 4" strokeWidth="3" transform={`translate(0 ${BASE - 900})`} /><path transform={`translate(0 ${BASE - 900})`} d="M46 866q2 -30 -2 -54M44 838l-14 -14M46 830l14 -16M470 868q-3 -34 2 -60M470 838l14 -15M471 828l-12 -12" strokeWidth="3" />
          <path d={`M${top.x - top.half - 8} ${top.y + H}l-6 -26h16v10h16v-10h18v10h18v-10h18v10h18v-10h18v10h14v-10h18l-7 26Z`} fill="#a89a7e" />
        </g>
        {tower.floors.map((f, i) => {
          const a = at(i), b = at(i + 1), boss = BOSS.has(f.id);
          const d = p.line([[a.x - a.half, a.y + H], [b.x - (i % 5 === 0 ? a.half : b.half), a.y], [b.x + (i % 5 === 0 ? a.half : b.half), a.y], [a.x + a.half, a.y + H]], 1.6, true);
          return (
            <a key={f.id} href={`#/maps/arene/${f.id}`} aria-current={f.id === current ? 'true' : undefined} aria-label={f.number ? `Étage ${f.number}, ${f.title}` : f.title} className="floor">
              <path d={d} fill={boss ? '#3a2c28' : BIOME[f.biome ?? ''] ?? '#b8aa8e'} strokeWidth="2.4" />
              <path d={`M${a.x - a.half * .8} ${a.y + 9}h${p.j(18, 6)}M${a.x + a.half * .55} ${a.y + H - 9}h${p.j(20, 6)}M${a.x - a.half * .45} ${a.y + H - 8}h${p.j(12, 4)}`} opacity=".45" stroke={boss ? '#d6c9ae' : INK} />
              <text x={a.x} y={a.y + H / 2 + 8} textAnchor="middle" className="sk-label" fontSize={boss ? 25 : 22} fill={boss ? '#f0e4c8' : INK} stroke="none">{f.number || 'Entrée'}</text>
            </a>
          );
        })}
      </g>
    </svg>
  );
}
