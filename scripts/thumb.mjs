// Vignette carrée 160 × 160 tirée de l'image d'un modèle. Usage seul : node scripts/thumb.mjs [id ...]
import sharp from 'sharp';
import { mkdirSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), src = join(root, 'public/images/models'), out = join(root, 'public/images/thumbs');
// Cadrage à la main, en parts de l'image rognée : [centre x, haut y, côté en part de la hauteur]. Utile quand une arme dépasse de la tête.
const FRAME = { 'sir-bayrou': [0.6, 0.33, 0.42], 'garde-lancier': [0.62, 0.25, 0.42], 'garde-epee': [0.42, 0, 0.42], guts: [0.44, 0.15, 0.4], 'guts-armure': [0.44, 0.13, 0.4], 'baron-serpent': [0.42, 0.12, 0.5] };

export async function thumb(id) {
  mkdirSync(out, { recursive: true });
  const { data, info: { width: w, height: h } } = await sharp(join(src, `${id}.webp`)).trim().toBuffer({ resolveWithObject: true });
  const f = FRAME[id], side = Math.min(h, Math.round(f ? h * f[2] : Math.max(w * 0.8, h * 0.5)));
  const width = Math.min(side, w), left = Math.round(Math.min(w - width, Math.max(0, w * (f ? f[0] : 0.5) - width / 2))), top = Math.round(Math.min(h - side, f ? h * f[1] : 0));
  const pic = !f && w > h * 1.4 ? sharp(data) : sharp(data).extract({ left, top, width, height: side });
  await pic.resize(160, 160, { fit: 'contain', background: '#0000' }).webp({ quality: 82 }).toFile(join(out, `${id}.webp`));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2);
  for (const f of readdirSync(src)) { const id = f.replace('.webp', ''); if (!ids.length || ids.includes(id)) await thumb(id); }
}
