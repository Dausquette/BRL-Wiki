// Compresse les GLB bruts (Blender) pour le web : textures WebP 1024, géométrie et animation meshopt.
// L'image de remplacement (webp transparent) donne aussi une vignette carrée cadrée sur la créature.
// Usage : npm run models:optimize -- <dossier_brut> [id ...]   ; écrit public/models/<id>.glb et public/images/models/<id>.webp
import { readdirSync, writeFileSync, copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { thumb } from './thumb.mjs';
const run = promisify(execFile), root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [src, ...only] = process.argv.slice(2); if (!src) { console.error('Indiquer le dossier des GLB bruts'); process.exit(1); }
const cli = join(root, 'node_modules/@gltf-transform/cli/bin/cli.js');
const ids = readdirSync(src).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).filter(i => !only.length || only.includes(i));
mkdirSync(join(root, 'public/models'), { recursive: true }); mkdirSync(join(root, 'public/images/models'), { recursive: true });
let total = 0;
async function one(id) {
  const out = join(root, 'public/models', `${id}.glb`);
  try {
    await run(process.execPath, [cli, 'optimize', join(src, `${id}.glb`), out, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024', '--simplify', 'false', '--palette', 'false', '--join', 'false', '--flatten', 'false', '--instance', 'false'], { maxBuffer: 1e8 });
    const img = join(src, `${id}.webp`); if (existsSync(img)) { copyFileSync(img, join(root, 'public/images/models', `${id}.webp`)); await thumb(id); }
    const s = statSync(out).size; total += s; console.log(`${id} : ${(s / 1e6).toFixed(2)} Mo`);
  } catch (e) { console.error(`! ${id} : ${String(e.stderr || e).slice(0, 300)}`); process.exitCode = 1; }
}
const queue = [...ids]; await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));
const files = readdirSync(join(root, 'public/models')).filter(f => f.endsWith('.glb')).sort();
writeFileSync(join(root, 'src/data/generated/models.json'), JSON.stringify(Object.fromEntries(files.map(f => [f.slice(0, -4), { size: statSync(join(root, 'public/models', f)).size }])), null, 1) + '\n');
console.log(`Total : ${(total / 1e6).toFixed(1)} Mo`);
