// Croquis du monde 1, nord en haut, 1200 × 900. Positions relatives tirées de la carte du jeu ; tout est dessiné par le code.
import { memo } from 'react';
import { pen } from './pen';

const INK = '#1c1714', PAPER = '#d6c9ae', RED = '#9c1a22';
const { r, j, line, scatter } = pen(77);

const LAND: [number, number][] = [[190, 235], [260, 205], [350, 215], [440, 196], [545, 205], [640, 192], [740, 206], [830, 196], [905, 212], [912, 330], [908, 470], [914, 610], [905, 760], [840, 808], [720, 800], [610, 822], [500, 818], [400, 805], [290, 812], [205, 780], [184, 660], [196, 540], [180, 420], [194, 320]];
const land = line(LAND, 4, true);
// Zones à laisser libres pour les repères.
const PINS: [number, number, number][] = [[555, 770, 62], [232, 520, 62], [568, 395, 40], [758, 597, 40], [367, 393, 40], [687, 478, 40], [793, 737, 42], [314, 750, 40], [675, 310, 40], [426, 672, 40], [797, 393, 42], [652, 684, 40], [474, 299, 40]];

type P = { x: number; y: number; s?: number };
const Fir = ({ x, y, s = 1 }: P) => <g><path d={line([[x, y - 34 * s], [x - 9 * s, y - 16 * s], [x - 5 * s, y - 17 * s], [x - 13 * s, y], [x + 13 * s, y], [x + 5 * s, y - 17 * s], [x + 9 * s, y - 16 * s]], 1, true)} fill="#eae2cf" /><path d={`M${x + 2} ${y - 28 * s}L${x + 7 * s} ${y - 3}M${x} ${y}v${6 * s}`} /></g>;
const Tree = ({ x, y, s = 1 }: P) => <g><path d={line([[x - 13 * s, y - 14 * s], [x - 8 * s, y - 27 * s], [x + 4 * s, y - 31 * s], [x + 14 * s, y - 21 * s], [x + 10 * s, y - 9 * s], [x - 4 * s, y - 8 * s]], 1.5, true)} fill="#8f8a6c" /><path d={`M${x} ${y - 9 * s}V${y + 3}M${x + 3} ${y - 24 * s}q6 3 6 9M${x - 6} ${y - 14}q3 3 7 2`} /></g>;
const Dead = ({ x, y, s = 1 }: P) => <path d={`M${x} ${y}q${j(0, 4)} ${-14 * s} ${j(1, 2)} ${-30 * s}M${x} ${y - 14 * s}l${-10 * s} ${-9 * s}l-2 -7M${x} ${y - 18 * s}l${9 * s} ${-11 * s}l6 -1M${x - 6 * s} ${y - 19 * s}l-7 1M${x + 5 * s} ${y - 24 * s}l0 -7`} fill="none" strokeWidth="2" />;
const Reed = ({ x, y }: P) => <path d={`M${x} ${y}q-3 -10 -7 -15M${x + 2} ${y}q0 -12 1 -20M${x + 4} ${y}q4 -9 9 -13M${x - 9} ${y + 2}h24M${x - 3} ${y + 6}h14`} fill="none" />;
const Rock = ({ x, y, s = 1 }: P) => <g><path d={line([[x - 16 * s, y], [x - 9 * s, y - 20 * s], [x, y - 30 * s], [x + 8 * s, y - 17 * s], [x + 17 * s, y]], 2, true)} fill="#3a322d" /><path d={`M${x} ${y - 27 * s}l-3 ${13 * s}l5 ${10 * s}`} stroke={RED} strokeWidth="1.6" fill="none" /></g>;
const Hill = ({ x, y, s = 1 }: P) => <path d={`M${x - 22 * s} ${y}q${20 * s} ${-22 * s} ${44 * s} 0M${x + 4 * s} ${y - 9 * s}l4 6M${x + 10 * s} ${y - 7 * s}l3 5`} fill="none" />;
const House = ({ x, y, s = 1, lean = 0, dark = false }: P & { lean?: number; dark?: boolean }) => (
  <g transform={`rotate(${lean} ${x} ${y})`}>
    <path d={line([[x - 13 * s, y], [x - 12 * s, y - 15 * s], [x + 12 * s, y - 15 * s], [x + 13 * s, y]], .8, true)} fill={PAPER} />
    <path d={line([[x - 17 * s, y - 14 * s], [x - 3 * s, y - 33 * s], [x + 17 * s, y - 14 * s]], 1, true)} fill={dark ? '#4a3d35' : '#8b7a63'} />
    <path d={`M${x - 3 * s} ${y}v${-9 * s}h${6 * s}v${9 * s}`} fill={INK} />
  </g>
);
const Tower = ({ x, y, w = 14, h = 60, cone = false }: P & { w?: number; h?: number; cone?: boolean }) => (
  <g><path d={line([[x - w, y], [x - w * 0.85, y - h], [x + w * 0.85, y - h], [x + w, y]], 1, true)} fill="#b8aa8e" />
    {cone ? <path d={line([[x - w * 1.3, y - h + 2], [x - 2, y - h - w * 3.2], [x + w * 1.3, y - h + 2]], 1, true)} fill="#3a302a" />
      : <path d={`M${x - w} ${y - h}v-8h${w * 0.5}v5h${w * 0.5}v-5h${w * 0.5}v5h${w * 0.5}v8Z`} fill="#b8aa8e" />}
    <path d={`M${x} ${y - h * 0.7}v9M${x - 3} ${y - h * 0.350}v8`} strokeWidth="3" /></g>
);
const Label = ({ x, y, children, size = 22, spin = 0, faint = false, sea = false }: P & { children: string; size?: number; spin?: number; faint?: boolean; sea?: boolean }) => <text x={x} y={y} transform={spin ? `rotate(${spin} ${x} ${y})` : undefined} fontSize={size} className={`sk-label${sea ? ' sk-sea' : ''}`} opacity={faint ? .72 : 1}>{children}</text>;

const waves = Array.from({ length: 44 }, () => [40 + r() * 1120, 30 + r() * 150]).filter(([x, y]) => !(x > 860 && x < 1110 && y > 20) && !(x > 480 && x < 640 && y > 70));
const firs = scatter(20, 212, 235, 345, 350, 24, PINS), marsh = scatter(20, 385, 218, 620, 285, 26, PINS), rocks = scatter(13, 838, 450, 890, 780, 30, PINS);
const forest = scatter(46, 420, 440, 640, 640, 23, PINS), dead = scatter(17, 215, 580, 400, 790, 34, PINS), hills = scatter(12, 640, 520, 830, 800, 44, PINS), few = scatter(9, 700, 225, 880, 440, 42, PINS);

export const World1 = memo(function World1() {
  return (
    <g stroke={INK} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* Mer du nord */}
      <path d="M20 20H1180V200Q900 235 600 205T20 235Z" fill="#a9ab9c" stroke="none" opacity=".75" />
      {waves.map(([x, y], i) => <path key={i} d={`M${x} ${y}q6 -7 12 0t12 0`} opacity=".55" />)}
      <path d={land} fill="#cbbc9c" strokeWidth="3.5" />
      <path d={land} transform="translate(5 7)" opacity=".35" />
      {/* Plage */}
      <path d={line([[195, 240], [330, 224], [470, 212], [620, 214], [760, 218], [900, 222]], 4)} strokeWidth="13" stroke="#e6dabd" /><path d={line([[196, 250], [330, 234], [470, 222], [620, 224], [760, 228], [900, 232]], 3)} strokeDasharray="2 9" />
      {/* Digue et galion */}
      <path d="M536 206 543 128M552 206 556 128M534 190h22M538 172h20M540 152h18" strokeWidth="2.5" />
      <g transform="translate(566 60)"><path d="M-46 38q46 26 92 -2l10 -20l-16 6h-70l-22 -8Z" fill="#5a4a3c" strokeWidth="2.5" /><path d="M-18 20V-34M16 20V-42" strokeWidth="3" /><path d="M-36 8q8 -20 0 -36q22 6 36 0q-6 18 2 36q-20 -7 -38 0ZM2 6q8 -22 0 -42q18 6 32 0q-6 22 2 42q-18 -6 -34 0Z" fill="#e4d9c0" /><path d="M16 -42l14 5l-14 5" fill={RED} /></g>
      {/* Île de Bayrout */}
      <path d={line([[890, 122], [930, 96], [990, 88], [1050, 100], [1090, 126], [1040, 148], [960, 152], [905, 142]], 3, true)} fill="#cbbc9c" strokeWidth="3" />
      <House x={925} y={124} s={.8} lean={-7} dark /><House x={1052} y={130} s={.9} lean={6} dark /><House x={1022} y={140} s={.7} lean={-3} /><Tower x={985} y={134} w={11} h={34} cone />
      <path d="M880 160q20 -8 40 0t40 0t40 0t40 0t40 0" opacity=".6" />
      {/* Monstre marin */}
      <g strokeWidth="2.5"><path d="M118 142q-6 -50 22 -66q30 -10 34 18q-2 16 -16 12M190 146q2 -34 24 -34q22 4 16 34M246 148q4 -22 18 -20q12 6 8 22" /><path d="M150 82l3 3M166 92l8 4M96 150q90 14 190 0" /></g>
      {/* Régions */}
      {firs.map(([x, y], i) => <Fir key={i} x={x} y={y} s={.8 + r() * .35} />)}
      {marsh.map(([x, y], i) => i % 4 === 0 ? <ellipse key={i} cx={x} cy={y} rx={j(20, 5)} ry="6" fill="#85897a" /> : <Reed key={i} x={x} y={y} />)}
      {rocks.map(([x, y], i) => <Rock key={i} x={x} y={y} s={.7 + r() * .4} />)}
      <path d="M868 436q-10 -16 3 -28t-2 -28q-8 -14 8 -26M848 560q-9 -12 2 -24t0 -22" opacity=".6" strokeWidth="2.5" />
      {forest.map(([x, y], i) => <Tree key={i} x={x} y={y} s={.8 + r() * .35} />)}
      {dead.map(([x, y], i) => i % 3 === 2 ? <Hill key={i} x={x} y={y} /> : <Dead key={i} x={x} y={y} s={.9} />)}
      {hills.map(([x, y], i) => i % 2 ? <Dead key={i} x={x} y={y} s={.8} /> : <Hill key={i} x={x} y={y} s={1.1} />)}
      {few.map(([x, y], i) => i % 2 ? <Dead key={i} x={x} y={y} s={.8} /> : <Hill key={i} x={x} y={y} s={1.1} />)}
      {/* Chemins */}
      <g strokeDasharray="7 8" strokeWidth="3" stroke="#5b4a3a" opacity=".85">
        <path d={line([[555, 735], [560, 660], [600, 560], [660, 520], [780, 470], [905, 452]], 5)} />
        <path d={line([[548, 735], [470, 700], [380, 610], [262, 530]], 6)} /><path d={line([[590, 565], [575, 460], [560, 340], [548, 215]], 6)} />
        <path d={line([[205, 540], [150, 585], [105, 650]], 5)} /><path d={line([[575, 735], [690, 715], [785, 722]], 5)} />
      </g>
      {/* Hub clos au sud */}
      <path d={line([[470, 815], [476, 742], [540, 738]], 3)} strokeWidth="6" /><path d={line([[576, 738], [640, 744], [646, 815]], 3)} strokeWidth="6" />
      {/* Hameau */}
      <House x={207} y={492} lean={-6} /><House x={262} y={486} s={.8} lean={5} /><House x={272} y={548} s={.9} lean={-3} /><path d="M192 562l60 14M200 556v14M218 560v14M236 566v14" />
      {/* Muraille du comte et escalier */}
      <path d={line([[918, 205], [924, 330], [920, 420]], 2)} strokeWidth="13" /><path d={line([[920, 484], [926, 620], [918, 775]], 2)} strokeWidth="13" />
      {[215, 262, 309, 356, 520, 567, 614, 661, 708, 755].map(y => <path key={y} d={`M930 ${y}h9v16h-9`} fill={INK} />)}
      <Tower x={922} y={432} w={13} h={52} /><Tower x={922} y={508} w={13} h={40} />
      <path d="M880 440h30M877 449h33M874 458h36M871 467h39" strokeWidth="2.5" />
      {/* Ville du comte */}
      <path d={line([[948, 350], [1010, 330], [1090, 326], [1165, 346], [1178, 450], [1168, 590], [1080, 612], [1000, 606], [946, 580]], 3, true)} fill="#bfb090" strokeWidth="6" />
      {[[968, 396, -5], [1002, 380, 4], [1036, 392, -3], [965, 520, 6], [975, 566, -4], [1012, 590, 3], [1068, 590, -5], [1110, 580, 5], [1080, 540, -2], [1146, 560, 4], [1146, 520, -4]].map(([x, y, a], i) => <House key={i} x={x} y={y} s={.85} lean={a} dark={i % 3 === 0} />)}
      <Tower x={1062} y={402} w={9} h={34} cone />
      {/* Château, grotesque : une limace couronnée sur le donjon */}
      <Tower x={1086} y={468} w={13} h={74} cone /><Tower x={1152} y={468} w={13} h={74} cone /><Tower x={1119} y={474} w={24} h={96} />
      <path d="M1103 372q-8 -30 12 -34q22 -2 20 18q0 14 14 16" fill="#6c5a4a" strokeWidth="2.5" /><path d="M1110 338l-5 -12M1120 336l3 -13" strokeWidth="2" /><path d="M1109 336l-3 -9l7 5l4 -9l4 9l7 -5l-2 9Z" fill={RED} stroke="none" /><path d="M1112 350h.5M1122 349h.5M1111 358q6 5 13 0" strokeWidth="3" />
      {/* Koka, hors carte */}
      <path d={line([[28, 620], [92, 604], [158, 622], [172, 700], [156, 790], [84, 806], [24, 786], [16, 700]], 4, true)} fill="#85897a" strokeWidth="3" strokeDasharray="13 6" />
      <path d={line([[48, 672], [92, 652], [142, 672], [146, 736], [98, 768], [46, 744]], 4, true)} fill="#b5a88a" strokeWidth="2.5" />
      <House x={66} y={686} s={.75} lean={-6} dark /><House x={122} y={690} s={.75} lean={6} dark /><House x={74} y={752} s={.7} lean={4} /><House x={116} y={752} s={.7} lean={-5} />
      <path d="M100 654L110 624M112 656L121 626M103 644h12M106 634h12" /><path d="M30 776q12 -14 24 -2t24 0M34 640q10 -8 18 0t16 -2" strokeWidth="3" /><path d="M78 774l5 -3l-2 5" fill={RED} />
      {/* Éclipse et rose des vents */}
      <circle cx="68" cy="68" r="31" fill={INK} /><path d={Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 6.283, l = i % 2 ? 44 : 53; return `M${68 + 36 * Math.cos(a)} ${68 + 36 * Math.sin(a)}L${68 + l * Math.cos(a)} ${68 + l * Math.sin(a)}`; }).join('')} strokeWidth="2.5" stroke={RED} />
      <g transform="translate(1110 820)"><path d="M0 -46L7 -7L0 0L-7 -7ZM0 46L7 7L0 0L-7 7Z" fill={INK} /><path d="M-40 0L-7 -6L0 0L-7 6ZM40 0L7 -6L0 0L7 6Z" fill={PAPER} /><text x="0" y="-52" textAnchor="middle" className="sk-label" fontSize="24">N</text></g>
      <g className="sk-names">
        <Label x={300} y={95} size={27} sea>Mer du nord</Label><Label x={228} y={376} size={24} faint>Zone froide</Label><Label x={398} y={262} size={24} faint>Marécage</Label>
        <Label x={458} y={545} size={26}>Forêt verdoyante</Label><Label x={862} y={690} size={24} spin={-90} faint>Pierre volcanique</Label><Label x={752} y={216} size={23} faint>Plage</Label>
      </g>
    </g>
  );
});

/** Plan de la ville du comte : l'ouest (l'entrée) à gauche, le château au fond à droite. */
export const TownPlan = memo(function TownPlan() {
  const p = pen(12);
  const houses = [...p.scatter(15, 120, 75, 560, 160, 46), ...p.scatter(15, 120, 290, 560, 385, 46)].filter(([x, y]) => !(x > 270 && x < 400 && y < 175) && !(x > 250 && x < 390 && y > 280));
  return (
    <svg className="plan" viewBox="0 0 800 440" role="img" aria-label="Croquis de la ville du comte : la grande porte à l'ouest, la grand-rue, le marché, l'église, la caserne, le parvis et le château au fond.">
      <rect width="800" height="440" fill={PAPER} />
      <g stroke={INK} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#sk-wobble)">
        <path d={p.line([[62, 60], [240, 36], [480, 40], [740, 56], [766, 220], [742, 388], [480, 408], [230, 402], [60, 380]], 4, true)} fill="#bfb090" strokeWidth="9" />
        <path d={p.line([[60, 222], [220, 226], [420, 220], [590, 222]], 3)} stroke="#e2d6ba" strokeWidth="34" /><path d="M325 226V165M330 226V300M500 222V120M490 222V340" stroke="#e2d6ba" strokeWidth="16" />
        <path d={p.line([[590, 130], [660, 126], [668, 318], [592, 312]], 3, true)} fill="#d8ccb0" />
        {houses.map(([x, y], i) => <House key={i} x={x} y={y + 14} s={.95} lean={p.j(0, 6)} dark={i % 3 === 0} />)}
        <path d={p.line([[285, 105], [378, 102], [382, 165], [283, 168]], 3, true)} fill="#e2d6ba" /><path d="M298 128h22l-3 14h-16ZM345 122h22l-3 14h-16ZM318 150h22l-3 10h-16Z" fill="#8b7a63" />
        <path d="M290 372v-38h64v38ZM282 336l40 -28l40 28ZM318 308v-34M308 286h20" fill="#a99a7e" strokeWidth="2.5" />
        <path d="M430 378v-34h62v34Z" fill="#6f6152" /><path d="M430 344v-9h10v6h10v-6h10v6h10v-6h12v6h10v3" />
        <Tower x={684} y={262} w={16} h={92} cone /><Tower x={744} y={262} w={16} h={92} cone /><Tower x={714} y={272} w={28} h={112} /><path d="M704 272v-24q10 -12 20 0v24Z" fill={INK} />
        <Tower x={62} y={206} w={14} h={50} /><Tower x={62} y={290} w={14} h={46} />
      </g>
      <g fill={INK} className="sk-label" fontSize="21">
        <text x="88" y="230">Grande porte</text><text x="418" y="229">Grand-rue</text><text x="292" y="96">Marché</text><text x="294" y="396">Église</text><text x="426" y="398">Caserne</text><text x="600" y="306">Parvis</text><text x="672" y="304">Château</text>
      </g>
    </svg>
  );
});
