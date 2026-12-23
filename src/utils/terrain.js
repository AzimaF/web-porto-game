// Sistem topografi gunung prosedural + dataran tak terbatas (infinite plains)
// Jarak Pos 2 -> Pos 3 (Puncak) dibuat jauh & menanjak dramatis dengan jurang di belakang puncak!

export const LANDMARKS = {
  basecamp: { x: 0, z: 48, radius: 8.5, targetY: 0.45 },
  pos1: { x: -9.5, z: 20, radius: 10.5, targetY: 6.4 },
  pos2: { x: 9.5, z: -8, radius: 10.5, targetY: 13.6 },
  pos3: { x: 0, z: -68, radius: 11.2, targetY: 30.5 },
};

// Jalur pendakian berkelok alami: Basecamp -> Pos 1 -> Pos 2 -> Tanjakan Panjang -> Pos 3 (Puncak)
export const TRAIL_POINTS = [
  [0, 48],     // Basecamp
  [1.5, 41],
  [-3.0, 34],
  [-8.0, 28],
  [-9.5, 20],  // Pos 1: Pengalaman
  [-8.0, 12],
  [-2.5, 6],
  [4.5, 1],
  [9.5, -3],
  [9.5, -8],   // Pos 2: Proyek & Warung Nyak John
  [11.0, -17],
  [7.0, -26],
  [-3.5, -34],
  [-9.5, -42],
  [-6.5, -51],
  [2.5, -58],
  [1.0, -63],
  [0, -68],    // Pos 3: Puncak & Media Sosial
];

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function distanceToTrail(x, z) {
  let minDist = Infinity;
  for (let i = 0; i < TRAIL_POINTS.length - 1; i++) {
    const [ax, az] = TRAIL_POINTS[i];
    const [bx, bz] = TRAIL_POINTS[i + 1];
    const abx = bx - ax;
    const abz = bz - az;
    const apx = x - ax;
    const apz = z - az;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / lenSq)) : 0;
    const cx = ax + t * abx;
    const cz = az + t * abz;
    const dist = Math.hypot(x - cx, z - cz);
    if (dist < minDist) minDist = dist;
  }
  return minDist;
}

// Masker luar gunung agar melandai mulus ke y = 0 di hamparan tak terbatas
export function getMountainMask(x, z) {
  const dx = x / 62;
  const dz = (z + 18) / 88;
  const radial = Math.hypot(dx, dz);
  return 1 - smoothstep(0.74, 1.04, radial);
}

export function getTerrainHeight(x, z) {
  const mask = getMountainMask(x, z);
  if (mask <= 0.0001) {
    return 0;
  }

  // 1. Profil utama gunung dari Basecamp (z=52) naik tinggi ke Puncak (z=-68)
  const climb = smoothstep(52, -69, z);
  let h = climb * 30.5;

  // 2. Punggung gunung yang lebar di kiri-kanan
  const ridge = Math.exp(-(x * x) / 760);
  h = h * (0.28 + 0.72 * ridge);

  // 3. Kontur bukit & bebatuan organik di lereng
  const detail =
    Math.sin(x * 0.13 + z * 0.11) * 1.65 +
    Math.cos(x * 0.24 - z * 0.19) * 0.85 +
    Math.sin(x * 0.07 - z * 0.08) * 1.9;
  h += detail * (0.22 + 0.65 * (1 - ridge));

  h = Math.max(0, h) * mask;

  // 4. Datarkan plateau Basecamp, Pos 1, Pos 2, dan Pos 3
  const plateaus = [
    { ...LANDMARKS.basecamp, flatR: 5.5, blendR: 11.0 },
    { ...LANDMARKS.pos1, flatR: 7.4, blendR: 14.0 },
    { ...LANDMARKS.pos2, flatR: 7.8, blendR: 14.5 },
    { ...LANDMARKS.pos3, flatR: 8.0, blendR: 13.5 },
  ];

  for (const p of plateaus) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.blendR) {
      const blend = 1 - smoothstep(p.flatR, p.blendR, d);
      h = h * (1 - blend) + p.targetY * blend;
    }
  }

  // 5. Jurang curam & mulus di belakang puncak (diterapkan SETELAH plateau agar tidak patah/bergaris!)
  if (z < -76.5) {
    const cliffDrop = smoothstep(-76.5, -98, z);
    h *= 1 - cliffDrop;
  }

  // 6. Jalur setapak sedikit dipadatkan agar nyaman didaki
  const dTrail = distanceToTrail(x, z);
  if (dTrail < 2.5) {
    const trailBlend = 1 - smoothstep(1.2, 2.5, dTrail);
    h = Math.max(0, h - trailBlend * 0.14);
  }

  return h;
}

export function getTerrainSlope(x, z) {
  const eps = 0.7;
  const hx = getTerrainHeight(x + eps, z) - getTerrainHeight(x - eps, z);
  const hz = getTerrainHeight(x, z + eps) - getTerrainHeight(x, z - eps);
  return Math.hypot(hx, hz) / (2 * eps);
}

export function getCurrentZone(x, z) {
  if (Math.hypot(x - LANDMARKS.pos3.x, z - LANDMARKS.pos3.z) < LANDMARKS.pos3.radius + 1.5) {
    return 'pos3';
  }
  if (Math.hypot(x - LANDMARKS.pos2.x, z - LANDMARKS.pos2.z) < LANDMARKS.pos2.radius + 1.5) {
    return 'pos2';
  }
  if (Math.hypot(x - LANDMARKS.pos1.x, z - LANDMARKS.pos1.z) < LANDMARKS.pos1.radius + 1.5) {
    return 'pos1';
  }
  if (Math.hypot(x - LANDMARKS.basecamp.x, z - LANDMARKS.basecamp.z) < LANDMARKS.basecamp.radius + 1.5) {
    return 'basecamp';
  }
  if (getMountainMask(x, z) < 0.05) {
    return 'plains';
  }
  return 'trail';
}

export function getAltitudeMeters(y) {
  return Math.round(1200 + Math.max(0, y) * 72);
}
