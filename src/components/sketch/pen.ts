// Une « plume » à tirage fixe : tremble toujours pareil, le croquis ne bouge pas d'un affichage à l'autre.
export const pen = (seed: number) => {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const j = (v: number, a: number) => v + (r() - 0.5) * 2 * a;
  /** Trait à main levée entre des points. */
  const line = (pts: [number, number][], shake = 2, close = false) => {
    const p = pts.map(([x, y]) => [j(x, shake), j(y, shake)]);
    let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    for (let i = 1; i < p.length + (close ? 1 : 0); i++) {
      const [x, y] = p[i % p.length], [a, b] = p[i - 1];
      d += `Q${j((a + x) / 2, shake * 1.6).toFixed(1)} ${j((b + y) / 2, shake * 1.6).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return close ? `${d}Z` : d;
  };
  const scatter = (n: number, x0: number, y0: number, x1: number, y1: number, gap: number, avoid: [number, number, number][] = []) => {
    const out: [number, number][] = [];
    for (let k = 0; k < n * 30 && out.length < n; k++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
      if (out.every(([a, b]) => Math.hypot(a - x, b - y) > gap) && avoid.every(([a, b, c]) => Math.hypot(a - x, b - y) > c)) out.push([x, y]);
    }
    return out.sort((a, b) => a[1] - b[1]);
  };
  return { r, j, line, scatter };
};
