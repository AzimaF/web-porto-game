import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from '../utils/assetUrl';
import * as THREE from 'three';
import { soundEngine } from '../utils/soundEngine';

const LAYOUT_HURUF = [
  { char: 'F', model: assetUrl('/models/huruf/huruf_F.glb'), name: 'Huruf_01_F', pos: [-5.048, 0.417, 67.6], size: [0.469, 0.834, 0.49] },
  { char: 'A', model: assetUrl('/models/huruf/huruf_A.glb'), name: 'Huruf_02_A', pos: [-4.125, 0.419, 67.6], size: [0.843, 0.839, 0.49] },
  { char: 'U', model: assetUrl('/models/huruf/huruf_U.glb'), name: 'Huruf_03_U', pos: [-3.174, 0.422, 67.6], size: [0.725, 0.845, 0.49] },
  { char: 'Z', model: assetUrl('/models/huruf/huruf_Z.glb'), name: 'Huruf_04_Z', pos: [-2.224, 0.417, 67.6], size: [0.806, 0.834, 0.49] },
  { char: 'A', model: assetUrl('/models/huruf/huruf_A.glb'), name: 'Huruf_05_A', pos: [-1.275, 0.419, 67.6], size: [0.843, 0.839, 0.49] },
  { char: 'N', model: assetUrl('/models/huruf/huruf_N.glb'), name: 'Huruf_06_N', pos: [-0.326, 0.417, 67.6], size: [0.777, 0.834, 0.49] },
  { char: 'A', model: assetUrl('/models/huruf/huruf_A.glb'), name: 'Huruf_07_A', pos: [1.275, 0.419, 67.6], size: [0.843, 0.839, 0.49] },
  { char: 'Z', model: assetUrl('/models/huruf/huruf_Z.glb'), name: 'Huruf_08_Z', pos: [2.226, 0.417, 67.6], size: [0.806, 0.834, 0.49] },
  { char: 'I', model: assetUrl('/models/huruf/huruf_I.glb'), name: 'Huruf_09_I', pos: [3.175, 0.417, 67.6], size: [0.163, 0.834, 0.49] },
  { char: 'M', model: assetUrl('/models/huruf/huruf_M.glb'), name: 'Huruf_10_M', pos: [4.126, 0.417, 67.6], size: [0.781, 0.834, 0.49] },
  { char: 'A', model: assetUrl('/models/huruf/huruf_A.glb'), name: 'Huruf_11_A', pos: [5.075, 0.419, 67.6], size: [0.843, 0.839, 0.49] },
];

const UNIQUE_MODELS = [
  assetUrl('/models/huruf/huruf_F.glb'),
  assetUrl('/models/huruf/huruf_A.glb'),
  assetUrl('/models/huruf/huruf_U.glb'),
  assetUrl('/models/huruf/huruf_Z.glb'),
  assetUrl('/models/huruf/huruf_N.glb'),
  assetUrl('/models/huruf/huruf_I.glb'),
  assetUrl('/models/huruf/huruf_M.glb'),
];

function LetterGLB({ modelPath }) {
  const { scene } = useGLTF(modelPath);

  const cloned = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((child) => {
      if (child.isMesh) {
        // Aktifkan bayangan penuh agar huruf berdiri kokoh di tanah ala Bruno Simon
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return c;
  }, [scene]);

  // Biarkan rotasi (0, 0, 0) sesuai ekspor Blender transform_apply(rotation=True)
  return <primitive object={cloned} rotation={[0, 0, 0]} />;
}

// Huruf 3D "FAUZAN AZIMA" dari /models/huruf/ + layout_huruf.json dengan raycast tanah & pantulan aset!
export default function KickableNameLetters({ hikerPosRef, mapCollidersRef, terrainMeshRef, origin = [0, 1.0, 66.2] }) {
  const meshRefs = useRef([]);
  const groundY = origin[1];
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const rayOrigin = useMemo(() => new THREE.Vector3(), []);
  const downDir = useMemo(() => new THREE.Vector3(0, -1, 0), []);

  const sampleGroundY = (x, z) => {
    const meshes = terrainMeshRef?.current;
    if (!meshes || meshes.length === 0) return groundY;
    const hitAt = (px, pz) => {
      rayOrigin.set(px, 120, pz);
      raycaster.set(rayOrigin, downDir);
      const hits = raycaster.intersectObjects(meshes, false);
      return hits.length > 0 ? hits[0].point.y : groundY;
    };
    // Sample 5 titik (tengah + 4 sisi 0.42m) agar sudut huruf tidak pernah terbenam di lereng miring!
    const r = 0.42;
    return (
      Math.max(
        hitAt(x, z),
        hitAt(x + r, z),
        hitAt(x - r, z),
        hitAt(x, z + r),
        hitAt(x, z - r)
      ) + 0.04
    );
  };

  const letters = useMemo(() => {
    const offsetX = origin[0];
    const offsetZ = origin[2] - 67.6;
    return LAYOUT_HURUF.map((item, idx) => {
      const [w, h, d] = item.size;
      return {
        id: idx,
        name: item.name,
        model: item.model,
        halfH: h * 0.5,
        halfD: d * 0.5,
        hitRadius: Math.max(w, d) * 0.5 + 0.55,
        pos: new THREE.Vector3(item.pos[0] + offsetX, groundY + item.pos[1], item.pos[2] + offsetZ),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(0, 0, 0),
        angVel: new THREE.Vector3(),
        active: false, // Diam total sampai ditabrak (0% goyang!)
        cooldown: 0,
      };
    });
  }, [groundY, origin]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.04);
    const hiker = hikerPosRef?.current;

    for (let i = 0; i < letters.length; i++) {
      const b = letters[i];
      const mesh = meshRefs.current[i];
      if (!mesh) continue;

      if (b.cooldown > 0) b.cooldown -= dt;

      if (hiker && b.cooldown <= 0) {
        const dx = b.pos.x - hiker.x;
        const dz = b.pos.z - hiker.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < b.hitRadius * b.hitRadius) {
          const dist = Math.max(0.05, Math.sqrt(distSq));
          const nx = dx / dist;
          const nz = dz / dist;
          const kickPower = 5.2 + Math.random() * 2.0;

          b.vel.x = nx * kickPower + (Math.random() - 0.5) * 0.9;
          b.vel.z = nz * kickPower + (Math.random() - 0.5) * 0.9;
          b.vel.y = Math.max(b.vel.y, 2.6 + Math.random() * 1.4);

          b.angVel.x = nz * (4.2 + Math.random() * 2.6);
          b.angVel.z = -nx * (4.2 + Math.random() * 2.6);
          b.angVel.y = (Math.random() - 0.5) * 3.0;

          b.active = true;
          b.cooldown = 0.25;
          soundEngine.playBump('letter');
        }
      }

      if (!b.active) continue;

      b.vel.y -= 16.5 * dt;
      b.pos.addScaledVector(b.vel, dt);

      // Pantulkan huruf jika menabrak aset (tiang gerbang, gazebo, pohon, batu, dll.) agar tidak pernah tembus!
      const cols = mapCollidersRef?.current;
      if (cols && cols.length > 0) {
        const letterR = 0.42;
        for (let cIdx = 0; cIdx < cols.length; cIdx++) {
          const c = cols[cIdx];
          const cdx = b.pos.x - c.x;
          const cdz = b.pos.z - c.z;
          const minDist = letterR + c.radius;
          const dSq = cdx * cdx + cdz * cdz;
          if (dSq < minDist * minDist && dSq > 0.0001) {
            const d = Math.sqrt(dSq);
            const nx = cdx / d;
            const nz = cdz / d;
            b.pos.x = c.x + nx * minDist;
            b.pos.z = c.z + nz * minDist;
            const vn = b.vel.x * nx + b.vel.z * nz;
            if (vn < 0) {
              b.vel.x -= 1.55 * vn * nx;
              b.vel.z -= 1.55 * vn * nz;
            }
          }
        }
      }

      b.rot.x += b.angVel.x * dt;
      b.rot.y += b.angVel.y * dt;
      b.rot.z += b.angVel.z * dt;

      const localGroundY = sampleGroundY(b.pos.x, b.pos.z);
      const isLyingFlat = Math.abs(Math.sin(b.rot.x)) > 0.65 || Math.abs(Math.sin(b.rot.z)) > 0.65;
      const floorY = localGroundY + (isLyingFlat ? b.halfD : b.halfH);

      if (b.pos.y <= floorY) {
        b.pos.y = floorY;
        b.vel.y = Math.abs(b.vel.y) > 1.3 ? -b.vel.y * 0.32 : 0;
        b.vel.x *= Math.max(0, 1 - dt * 5.5);
        b.vel.z *= Math.max(0, 1 - dt * 5.5);
        b.angVel.multiplyScalar(Math.max(0, 1 - dt * 6.5));

        if (Math.abs(b.vel.y) < 0.2 && b.angVel.length() < 1.0) {
          const snapX = Math.round(b.rot.x / (Math.PI / 2)) * (Math.PI / 2);
          const snapZ = Math.round(b.rot.z / (Math.PI / 2)) * (Math.PI / 2);
          b.rot.x += (snapX - b.rot.x) * Math.min(1, dt * 12);
          b.rot.z += (snapZ - b.rot.z) * Math.min(1, dt * 12);

          if (b.vel.lengthSq() < 0.03 && b.angVel.lengthSq() < 0.03) {
            b.rot.x = snapX;
            b.rot.z = snapZ;
            const flatAfter = Math.abs(Math.sin(snapX)) > 0.7 || Math.abs(Math.sin(snapZ)) > 0.7;
            b.pos.y = localGroundY + (flatAfter ? b.halfD : b.halfH);
            b.vel.set(0, 0, 0);
            b.angVel.set(0, 0, 0);
            b.active = false;
          }
        }
      }

      mesh.position.copy(b.pos);
      mesh.rotation.copy(b.rot);
    }
  });

  return (
    <group>
      {letters.map((b, idx) => (
        <group
          key={b.name}
          ref={(el) => (meshRefs.current[idx] = el)}
          position={[b.pos.x, b.pos.y, b.pos.z]}
        >
          <LetterGLB modelPath={b.model} />
        </group>
      ))}
    </group>
  );
}

UNIQUE_MODELS.forEach((m) => useGLTF.preload(m));
