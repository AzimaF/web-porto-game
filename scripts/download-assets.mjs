// Mengunduh aset 3D gratis ke public/assets.
// Poly Haven = CC0 (bebas dipakai). Soldier.glb = contoh three.js (animasi Mixamo).
// Jalankan: node scripts/download-assets.mjs
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const OUT = 'public/assets';
const API = 'https://api.polyhaven.com/files/';

// Tekstur PBR (diff + normal + arm[AO/rough/metal]) resolusi 1K
const TEXTURES = {
  grass: ['aerial_grass_rock', 'grass_ground'],
  dirt: ['brown_mud_leaves_01', 'dirt'],
  rock: ['rock_face', 'rocky_terrain_02', 'aerial_rocks_02'],
  snow: ['snow_02', 'snow_field_aerial'],
  bark: ['bark_brown_02', 'bark_willow'],
  fabric: ['denim_fabric_03', 'fabric_pattern_07'],
  wood: ['brown_planks_03', 'wood_planks', 'old_planks_02'],
};

const MODELS = ['rock_moss_set_01', 'rock_07', 'boulder_01', 'fern_02'];
const HDRI = 'kloofendal_48d_partly_cloudy_puresky';
const SOLDIER = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function download(url, dest) {
  if (await exists(dest)) return;
  await mkdir(dirname(dest), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
  console.log('  ✓', dest);
}

async function files(id) {
  const res = await fetch(API + id);
  if (!res.ok) return null;
  return res.json();
}

async function getTexture(key, candidates) {
  for (const id of candidates) {
    const f = await files(id);
    const pick = (k) => f?.[k]?.['1k']?.jpg?.url;
    if (!f || !pick('Diffuse')) continue;
    const maps = { diff: pick('Diffuse'), nor: pick('nor_gl'), arm: pick('arm') };
    for (const [name, url] of Object.entries(maps)) {
      if (url) await download(url, join(OUT, 'textures', key, `${name}.jpg`));
    }
    console.log(`tekstur ${key} <- ${id}`);
    return;
  }
  console.warn(`! tekstur ${key} tidak ditemukan`);
}

async function getModel(id) {
  const f = await files(id);
  const g = f?.gltf?.['1k']?.gltf;
  if (!g) return console.warn(`! model ${id} tidak ditemukan`);
  const dir = join(OUT, 'models', id);
  await download(g.url, join(dir, `${id}.gltf`));
  for (const [rel, info] of Object.entries(g.include)) {
    await download(info.url, join(dir, rel));
  }
  console.log(`model ${id}`);
}

for (const [key, ids] of Object.entries(TEXTURES)) await getTexture(key, ids);
for (const id of MODELS) await getModel(id);

const hdri = await files(HDRI);
await download(hdri.hdri['1k'].hdr.url, join(OUT, 'hdri', 'sky_1k.hdr'));
await download(SOLDIER, join(OUT, 'models', 'Soldier.glb'));
console.log('Selesai.');
