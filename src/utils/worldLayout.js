// Single Source of Truth untuk seluruh posisi prop (batu, pohon, tenda, stand proyek, menara)
// sekaligus data collider-nya, agar karakter pendaki TIDAK PERNAH menembus objek 3D!

import {
  LANDMARKS,
  TRAIL_POINTS,
  distanceToTrail,
  getTerrainHeight,
  getTerrainSlope,
  getMountainMask,
} from './terrain';
import { EXPERIENCES, PROJECTS } from '../data/portfolioData';

// Pseudo-random deterministik agar hasil layout selalu konsisten antara render & collision
function createRng(seedInit = 1337) {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function buildWorldLayout() {
  const rand = createRng(2026);
  const colliders = [];

  const trees = [];
  const rocks = [];
  const bushes = [];
  const flowers = [];
  const grassTufts = [];
  const trailLanterns = [];
  const steppingStones = [];

  const addCircleCollider = (x, z, radius, tag = 'prop') => {
    colliders.push({ type: 'circle', x, z, radius, tag });
  };

  const addBoxCollider = (x, z, hx, hz, rotY = 0, tag = 'box') => {
    colliders.push({ type: 'box', x, z, hx, hz, rotY, tag });
  };

  // 1. Collider Gerbang Basecamp (2 tiang kiri & kanan) + Papan Penunjuk Arah Jalur
  const gateX = LANDMARKS.basecamp.x;
  const gateZ = LANDMARKS.basecamp.z - 5.2;
  addCircleCollider(gateX - 3.0, gateZ, 0.55, 'gate');
  addCircleCollider(gateX + 3.0, gateZ, 0.55, 'gate');

  const trailSigns = [
    { x: -4.8, z: 34, rotY: 0.45, label: 'POS 1: PENGALAMAN ↑', sublabel: 'Area Tenda & Api Unggun' },
    { x: 3.2, z: 4.5, rotY: -0.38, label: 'POS 2: PROYEK ↑', sublabel: 'Tenda Karya & Warung' },
    { x: -5.5, z: -36, rotY: 0.42, label: 'POS 3: PUNCAK ↑', sublabel: 'Tanjakan Menuju Puncak' },
  ];
  trailSigns.forEach((s, idx) => addCircleCollider(s.x, s.z, 0.45, `trail-sign-${idx}`));

  // 2. Collider Pos 1: Api unggun, bangku kayu, plang, & 4 Tenda Pengalaman
  const p1x = LANDMARKS.pos1.x;
  const p1z = LANDMARKS.pos1.z;
  addCircleCollider(p1x, p1z + 0.6, 1.35, 'campfire');
  addCircleCollider(p1x - 2.3, p1z + 0.6, 0.75, 'bench');
  addCircleCollider(p1x + 2.3, p1z + 0.6, 0.75, 'bench');
  addCircleCollider(p1x - 1.8, p1z + 7.2, 0.5, 'sign');

  EXPERIENCES.forEach((exp) => {
    const tx = p1x + exp.offset[0];
    const tz = p1z + exp.offset[1];
    // Tenda berbentuk kotak/prisma A-frame
    addBoxCollider(tx, tz, 1.85, 2.05, exp.rotationY, `tent-${exp.id}`);
  });

  // 3. Collider Pos 2: Warung Nyak John + 4 Tenda Proyek Interaktif
  const p2x = LANDMARKS.pos2.x;
  const p2z = LANDMARKS.pos2.z;
  // Warung Nyak John di sisi tengah-belakang Pos 2
  const warungPos = { x: p2x, z: p2z - 4.6 };
  addBoxCollider(warungPos.x, warungPos.z, 2.75, 1.75, 0, 'warung-nyak-john');
  // Bangku panjang depan warung
  addBoxCollider(warungPos.x, warungPos.z + 2.5, 1.85, 0.55, 0, 'warung-bench');
  addCircleCollider(p2x + 2.4, p2z + 7.2, 0.5, 'sign');

  PROJECTS.forEach((proj) => {
    const kx = p2x + proj.offset[0];
    const kz = p2z + proj.offset[1];
    addBoxCollider(kx, kz, 1.85, 2.05, proj.rotationY, `project-tent-${proj.id}`);
  });

  // 4. Collider Pos 3 (Puncak): Menara Pandang (Watchtower) + Tugu Bendera Puncak
  const p3x = LANDMARKS.pos3.x;
  const p3z = LANDMARKS.pos3.z;
  // Menara Pandang megah di sisi kiri belakang puncak (tidak bisa ditembus!)
  const towerPos = { x: p3x - 6.8, z: p3z - 6.2 };
  addBoxCollider(towerPos.x, towerPos.z, 2.35, 2.35, 0.25, 'summit-tower');
  // Tugu bendera puncak di belakang tengah
  const monumentPos = { x: p3x + 0.4, z: p3z - 7.8 };
  addCircleCollider(monumentPos.x, monumentPos.z, 1.55, 'summit-monument');
  // Bangku pandang puncak di kanan belakang
  const summitBenchPos = { x: p3x + 6.4, z: p3z - 5.8 };
  addBoxCollider(summitBenchPos.x, summitBenchPos.z, 1.4, 0.65, -0.45, 'summit-bench');

  // 5. Lentera Jalur & Batu Pijakan di sepanjang jalur pendakian
  for (let i = 0; i < TRAIL_POINTS.length - 1; i++) {
    const [ax, az] = TRAIL_POINTS[i];
    const [bx, bz] = TRAIL_POINTS[i + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(2, Math.floor(segLen / 2.2));
    const nx = -(bz - az) / segLen;
    const nz = (bx - ax) / segLen;

    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const sx = ax + (bx - ax) * t;
      const sz = az + (bz - az) * t;

      // Batu pijakan datar di jalur (tidak menghalangi gerak)
      steppingStones.push({
        x: sx + (rand() - 0.5) * 0.7,
        z: sz + (rand() - 0.5) * 0.7,
        y: getTerrainHeight(sx, sz),
        scale: 0.45 + rand() * 0.35,
        rotY: rand() * Math.PI * 2,
      });
    }
  }

  // Helper cek area bebas landmark & jalur
  const isClearArea = (x, z, extraMargin = 0) => {
    if (distanceToTrail(x, z) < 3.2 + extraMargin) return false;
    if (Math.hypot(x - LANDMARKS.basecamp.x, z - LANDMARKS.basecamp.z) < 8.5 + extraMargin) return false;
    if (Math.hypot(x - p1x, z - p1z) < 10.2 + extraMargin) return false;
    if (Math.hypot(x - p2x, z - p2z) < 10.2 + extraMargin) return false;
    if (Math.hypot(x - p3x, z - p3z) < 11.2 + extraMargin) return false;
    return true;
  };

  // 6. Generate Batu Pahatan Berklaster (Boulders)
  // Batu besar (scale > 1.25) solid menahan pendaki; batu kecil bisa diinjak/dilewati!
  for (let i = 0; i < 120; i++) {
    const x = (rand() - 0.5) * 116;
    const z = rand() * 150 - 92;
    if (!isClearArea(x, z, 0.6)) continue;

    const y = getTerrainHeight(x, z);
    const scale = 0.75 + rand() * 1.45;
    const overlaps = rocks.some((r) => Math.hypot(r.x - x, r.z - z) < (r.scale + scale) * 1.4);
    if (overlaps) continue;

    const variant = Math.floor(rand() * 3);
    const hasSnow = y > 22.0;
    const hasMoss = y < 13.0 && rand() > 0.35;

    rocks.push({
      x,
      y,
      z,
      scale,
      rotY: rand() * Math.PI * 2,
      variant,
      hasSnow,
      hasMoss,
    });

    // Batu sedang & besar (scale > 0.95) solid sesuai ukuran asli rock_moss_set_01; hanya batu sangat kecil yang bisa diinjak
    if (scale > 0.95) {
      addCircleCollider(x, z, scale * 1.38, 'rock');
    }
  }

  // 7. Generate Pohon Pinus & Cemara Gunung — batang solid/tidak tembus!
  for (let i = 0; i < 200; i++) {
    const x = (rand() - 0.5) * 124;
    const z = rand() * 148 - 88;
    if (!isClearArea(x, z, 0.8)) continue;

    const y = getTerrainHeight(x, z);
    const slope = getTerrainSlope(x, z);
    if (y > 23.5 || slope > 0.75) continue;

    const tooClose =
      rocks.some((r) => Math.hypot(r.x - x, r.z - z) < r.scale * 1.4 + 1.4) ||
      trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.6);
    if (tooClose) continue;

    const scale = 0.85 + rand() * 0.85;
    const style = rand() > 0.84 && y < 10 ? 'autumn' : y > 16.5 ? 'snowy' : 'pine';

    trees.push({
      x,
      y,
      z,
      scale,
      rotY: rand() * Math.PI * 2,
      leanX: (rand() - 0.5) * 0.08,
      leanZ: (rand() - 0.5) * 0.08,
      style,
    });

    addCircleCollider(x, z, 0.55 * scale, 'tree');
  }

  // 8. Semak-semak, Rumpun Rumput & Bunga Liar (dekorasi cantik non-blocking / semak kecil)
  for (let i = 0; i < 140; i++) {
    const x = (rand() - 0.5) * 110;
    const z = rand() * 124 - 54;
    if (distanceToTrail(x, z) < 2.1) continue;
    const y = getTerrainHeight(x, z);
    if (y > 14.5) continue;

    if (rand() > 0.65 && isClearArea(x, z, 0)) {
      const bScale = 0.65 + rand() * 0.65;
      bushes.push({
        x,
        y,
        z,
        scale: bScale,
        rotY: rand() * Math.PI * 2,
        hasBerries: rand() > 0.6,
      });
      // Collider solid untuk tanaman/semak agar tidak tembus
      addCircleCollider(x, z, 0.52 * bScale, 'bush');
    } else if (rand() > 0.45) {
      flowers.push({
        x,
        y,
        z,
        color: ['#fef08a', '#f9a8d4', '#93c5fd', '#ffffff'][Math.floor(rand() * 4)],
        scale: 0.7 + rand() * 0.5,
      });
    } else {
      grassTufts.push({
        x,
        y,
        z,
        scale: 0.7 + rand() * 0.65,
        rotY: rand() * Math.PI * 2,
      });
    }
  }

  return {
    colliders,
    trees,
    rocks,
    bushes,
    flowers,
    grassTufts,
    trailLanterns,
    trailSigns,
    steppingStones,
    towerPos,
    monumentPos,
    summitBenchPos,
    warungPos,
    gatePos: { x: gateX, z: gateZ },
  };
}

export const WORLD_LAYOUT = buildWorldLayout();

// Registry collider dinamis (untuk NPC yang bergerak agar tidak bisa ditembus!)
const DYNAMIC_COLLIDERS = new Map();

export function updateDynamicCollider(id, x, z, radius = 0.52, active = true) {
  if (!active) {
    DYNAMIC_COLLIDERS.delete(id);
    return;
  }
  DYNAMIC_COLLIDERS.set(id, { type: 'circle', x, z, radius });
}

// Resolver collision 2D (Circle vs Circle & Circle vs Oriented Box)
// Mengembalikan posisi (x, z) yang mulus meluncur di tepi objek & NPC tanpa pernah tembus!
export function resolveCollision(x, z, actorRadius = 0.52) {
  let px = x;
  let pz = z;
  let hitTag = null;

  const list = WORLD_LAYOUT.colliders;

  // 3 iterasi agar sudut antara 2 objek tetap aman dan tidak glitch
  for (let iter = 0; iter < 3; iter++) {
    // Cek semua collider dinamis (NPC pendaki)
    DYNAMIC_COLLIDERS.forEach((c) => {
      const dx = px - c.x;
      const dz = pz - c.z;
      const minDist = actorRadius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        hitTag = 'npc';
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = minDist - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          px += minDist;
        }
      }
    });

    for (let i = 0; i < list.length; i++) {
      const c = list[i];

      if (c.type === 'circle') {
        const dx = px - c.x;
        const dz = pz - c.z;
        const minDist = actorRadius + c.radius;
        const distSq = dx * dx + dz * dz;

        if (distSq < minDist * minDist) {
          hitTag = c.tag;
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = minDist - dist;
            px += (dx / dist) * push;
            pz += (dz / dist) * push;
          } else {
            px += minDist;
          }
        }
      } else if (c.type === 'box') {
        // Transformasi posisi aktor ke ruang lokal box yang terotasi
        const dx = px - c.x;
        const dz = pz - c.z;
        const cos = Math.cos(-c.rotY);
        const sin = Math.sin(-c.rotY);
        const localX = dx * cos - dz * sin;
        const localZ = dx * sin + dz * cos;

        // Titik terdekat di dalam AABB lokal
        const closestX = Math.max(-c.hx, Math.min(c.hx, localX));
        const closestZ = Math.max(-c.hz, Math.min(c.hz, localZ));

        const diffX = localX - closestX;
        const diffZ = localZ - closestZ;
        const distSq = diffX * diffX + diffZ * diffZ;

        if (distSq < actorRadius * actorRadius) {
          hitTag = c.tag;
          let pushLocalX = 0;
          let pushLocalZ = 0;

          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const overlap = actorRadius - dist;
            pushLocalX = (diffX / dist) * overlap;
            pushLocalZ = (diffZ / dist) * overlap;
          } else {
            // Jika titik berada di dalam box, dorong keluar lewat sisi terdekat
            const penX = c.hx - Math.abs(localX) + actorRadius;
            const penZ = c.hz - Math.abs(localZ) + actorRadius;
            if (penX < penZ) {
              pushLocalX = localX >= 0 ? penX : -penX;
            } else {
              pushLocalZ = localZ >= 0 ? penZ : -penZ;
            }
          }

          // Putar vektor dorongan kembali ke ruang dunia
          const invCos = Math.cos(c.rotY);
          const invSin = Math.sin(c.rotY);
          px += pushLocalX * invCos - pushLocalZ * invSin;
          pz += pushLocalX * invSin + pushLocalZ * invCos;
        }
      }
    }
  }

  // Batas belakang puncak (Pos 3): saat berada di area puncak, tidak bisa lewat ke jurang belakang puncak!
  if (Math.abs(px - LANDMARKS.pos3.x) < 15.5 && pz < LANDMARKS.pos3.z - 8.2 && pz > LANDMARKS.pos3.z - 22) {
    pz = LANDMARKS.pos3.z - 8.2;
  }

  return { x: px, z: pz, hitTag };
}
