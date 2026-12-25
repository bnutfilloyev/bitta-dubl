/** Packs a baked set for the web: blender/out/<id> -> public/sets/<id>. */
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { compress, makeFarCopy } from './set-geometry.ts';

const USAGE = 'usage: npm run pack-set -- <id> [<id> ...]';
const ROOT = path.resolve(import.meta.dirname, '..');
const BAKED = path.join(ROOT, 'blender/out');

/** One picture per value of Quality.textureSuffix. */
const TEXTURE_SIZES = [
  { suffix: '', scale: 1, quality: 92 },
  { suffix: '_m', scale: 0.5, quality: 88 },
  { suffix: '_s', scale: 0.25, quality: 88 },
];
const SMALLEST_TEXTURE = 128;

/** Only scenes are seen from afar in the last shot, and these two are not scenes. */
const WITHOUT_FAR_COPY = ['finale', 'rail'];

async function packSet(id: string) {
  const source = path.join(BAKED, id);
  const target = path.join(ROOT, 'public/sets', id);
  const textures = (await fs.readdir(source)).filter((file) => /^tex_.*\.png$/.test(file));
  await fs.mkdir(target, { recursive: true });
  await Promise.all([
    packDescription(source, target),
    packGeometry(source, target, !WITHOUT_FAR_COPY.includes(id)),
    ...textures.map((file) => packTexture(path.join(source, file), target)),
  ]);
  console.log(`${id}: ${((await totalSize(target)) / 1e6).toFixed(1)} MB`);
}

async function packDescription(source: string, target: string) {
  const description: unknown = JSON.parse(await fs.readFile(path.join(source, 'set.json'), 'utf8'));
  await fs.writeFile(path.join(target, 'set.json'), JSON.stringify(description));
}

async function packGeometry(source: string, target: string, withFarCopy: boolean) {
  const scene = await compress(await fs.readFile(path.join(source, 'scene.glb')));
  await fs.writeFile(path.join(target, 'scene.glb'), scene);
  if (withFarCopy) await fs.writeFile(path.join(target, 'far.glb'), await makeFarCopy(scene));
}

/** tex_<part>.png becomes <part>.webp in three sizes. */
async function packTexture(file: string, target: string) {
  const part = path.basename(file, '.png').slice('tex_'.length);
  const { width } = await sharp(file).metadata();
  await Promise.all(
    TEXTURE_SIZES.map(({ suffix, scale, quality }) =>
      sharp(file)
        .resize(Math.max(SMALLEST_TEXTURE, Math.round(width * scale)))
        .webp({ quality, effort: 5, smartSubsample: true })
        .toFile(path.join(target, `${part}${suffix}.webp`)),
    ),
  );
}

async function totalSize(folder: string) {
  const files = await fs.readdir(folder);
  const stats = await Promise.all(files.map((file) => fs.stat(path.join(folder, file))));
  return stats.reduce((sum, { size }) => sum + size, 0);
}

const ids = process.argv.slice(2);
// Blender writes set.json last, and a preview does not write it at all
const missing = ids.filter((id) => !existsSync(path.join(BAKED, id, 'set.json')));
for (const id of missing) {
  console.error(
    `blender/out/${id} has no baked set. Bake it first: ./blender/bl.sh <set script> bake`,
  );
}
if (!ids.length || missing.length) {
  console.error(USAGE);
  process.exit(1);
}
for (const id of ids) await packSet(id);
