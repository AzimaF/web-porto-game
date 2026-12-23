import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  getTerrainHeight,
  getTerrainSlope,
  getMountainMask,
  distanceToTrail,
  LANDMARKS,
} from '../utils/terrain';
import { WORLD_LAYOUT } from '../utils/worldLayout';
import { PROFILE } from '../data/portfolioData';

function configureRepeat(tex, rx, ry, isColor = false) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
}

// Warna permukaan gunung per vertex (dipadukan dengan tekstur PBR rumput/tanah nyata)
function getMountainVertexColor(x, y, z) {
  const color = new THREE.Color();
  const mask = getMountainMask(x, z);
  const basePlainColor = new THREE.Color('#c8d9b8');

  if (mask < 0.02) return basePlainColor;

  const dTrail = distanceToTrail(x, z);
  const slope = getTerrainSlope(x, z);
  const dP3 = Math.hypot(x - LANDMARKS.pos3.x, z - LANDMARKS.pos3.z);

  if (y < 6.0) {
    color.set('#c8d9b8');
  } else if (y < 14.0) {
    color.set('#bfd1ad');
  } else if (y < 21.0) {
    color.set('#b8c2b0');
  } else if (y < 26.0) {
    color.set('#cdd4db');
  } else {
    color.set('#f4f8fc');
  }

  if (dP3 < 10.5) {
    color.lerp(new THREE.Color('#f4f8fc'), 0.85);
  }

  // Tebing curam menjadi abu-abu batu
  if (slope > 0.36) {
    const rockFactor = Math.min(1, (slope - 0.36) * 2.2);
    color.lerp(new THREE.Color('#9ea3a8'), rockFactor * 0.85);
  }

  if (mask < 0.35) {
    color.lerp(basePlainColor, 1 - mask / 0.35);
  }

  return color;
}

// Dataran Hijau Tak Terbatas dengan tekstur PBR rumput asli
function InfiniteGround({ hikerPosRef, isRainy, grassMaps }) {
  const groundRef = useRef();

  const plainMaps = useMemo(() => {
    const map = grassMaps.map.clone();
    const normalMap = grassMaps.normalMap.clone();
    const roughnessMap = grassMaps.roughnessMap.clone();
    configureRepeat(map, 64, 64, true);
    configureRepeat(normalMap, 64, 64, false);
    configureRepeat(roughnessMap, 64, 64, false);
    return { map, normalMap, roughnessMap };
  }, [grassMaps]);

  useFrame(() => {
    if (!groundRef.current) return;
    const step = 460 / 64;
    const gx = Math.round(hikerPosRef.current.x / step) * step;
    const gz = Math.round(hikerPosRef.current.z / step) * step;
    groundRef.current.position.set(gx, -0.02, gz);
  });

  return (
    <mesh ref={groundRef} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[460, 460]} />
      <meshStandardMaterial
        color="#c8d9b8"
        map={plainMaps.map}
        normalMap={plainMaps.normalMap}
        roughnessMap={plainMaps.roughnessMap}
        roughness={isRainy ? 0.45 : 0.92}
        metalness={isRainy ? 0.08 : 0.0}
        polygonOffset
        polygonOffsetFactor={1}
        polygonOffsetUnits={1}
      />
    </mesh>
  );
}

// Batu Hasil Scan 3D Asli (Poly Haven rock_moss_set_01 — instanced 60 FPS!)
function ScannedRocks({ isRainy }) {
  const { scene } = useGLTF('/assets/models/rock_moss_set_01/rock_moss_set_01.gltf');

  // Ambil mesh pertama yang valid dari set batu berlumut hasil scan
  const rockAsset = useMemo(() => {
    let found = null;
    scene.traverse((obj) => {
      if (!found && obj.isMesh) {
        found = { geometry: obj.geometry, material: obj.material.clone() };
      }
    });
    return found;
  }, [scene]);

  const instRef = useRef();

  useEffect(() => {
    if (!instRef.current || !rockAsset) return;
    const dummy = new THREE.Object3D();

    WORLD_LAYOUT.rocks.forEach((rock, idx) => {
      const slope = getTerrainSlope(rock.x, rock.z);
      const sinkOffset = rock.scale * (0.2 + slope * 0.72);
      dummy.position.set(rock.x, rock.y - sinkOffset, rock.z);
      dummy.rotation.set(0, rock.rotY, 0);
      dummy.scale.set(rock.scale * 1.15, rock.scale * 1.05, rock.scale * 1.15);
      dummy.updateMatrix();
      instRef.current.setMatrixAt(idx, dummy.matrix);
    });
    instRef.current.instanceMatrix.needsUpdate = true;
  }, [rockAsset]);

  useEffect(() => {
    if (rockAsset?.material) {
      rockAsset.material.roughness = isRainy ? 0.35 : 0.85;
      rockAsset.material.needsUpdate = true;
    }
  }, [isRainy, rockAsset]);

  if (!rockAsset) return null;

  return (
    <instancedMesh
      ref={instRef}
      args={[rockAsset.geometry, rockAsset.material, WORLD_LAYOUT.rocks.length]}
      castShadow
      receiveShadow
    />
  );
}

// Pakis / Tanaman Hasil Scan 3D Asli (Poly Haven fern_02 — instanced)
function ScannedFerns() {
  const { scene } = useGLTF('/assets/models/fern_02/fern_02.gltf');

  const fernAsset = useMemo(() => {
    let found = null;
    scene.traverse((obj) => {
      if (!found && obj.isMesh) {
        const mat = obj.material.clone();
        mat.side = THREE.DoubleSide;
        mat.alphaTest = 0.4;
        found = { geometry: obj.geometry, material: mat };
      }
    });
    return found;
  }, [scene]);

  const instRef = useRef();

  useEffect(() => {
    if (!instRef.current || !fernAsset) return;
    const dummy = new THREE.Object3D();

    WORLD_LAYOUT.bushes.forEach((b, idx) => {
      dummy.position.set(b.x, b.y - 0.05, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.setScalar(b.scale * 2.1);
      dummy.updateMatrix();
      instRef.current.setMatrixAt(idx, dummy.matrix);
    });
    instRef.current.instanceMatrix.needsUpdate = true;
  }, [fernAsset]);

  if (!fernAsset) return null;

  return (
    <instancedMesh
      ref={instRef}
      args={[fernAsset.geometry, fernAsset.material, WORLD_LAYOUT.bushes.length]}
      castShadow
      receiveShadow
    />
  );
}

// Ribuan Helai Rumput 3D Bergoyang Tertiup Angin (InstancedMesh ringan 60 FPS)
function SwayingGrass() {
  const count = 1800;
  const instRef = useRef();

  const blades = useMemo(() => {
    const arr = [];
    let s = 515;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const x = (rand() - 0.5) * 96;
      const z = rand() * 124 - 66;
      if (distanceToTrail(x, z) < 1.9) continue;
      const y = getTerrainHeight(x, z);
      if (y > 20 || getTerrainSlope(x, z) > 0.55) continue;

      arr.push({
        x,
        y,
        z,
        scaleY: 0.45 + rand() * 0.65,
        rotY: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    if (!instRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < blades.length; i++) {
      const b = blades[i];
      const sway = Math.sin(t * 2.1 + b.phase + b.x * 0.2) * 0.18;
      dummy.position.set(b.x, b.y + 0.16 * b.scaleY, b.z);
      dummy.rotation.set(sway, b.rotY, sway * 0.5);
      dummy.scale.set(0.08, b.scaleY, 0.08);
      dummy.updateMatrix();
      instRef.current.setMatrixAt(i, dummy.matrix);
    }
    instRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={instRef} args={[null, null, blades.length]} receiveShadow>
      <coneGeometry args={[0.7, 1.0, 3]} />
      <meshStandardMaterial color="#4a7c44" roughness={0.85} />
    </instancedMesh>
  );
}

// Pohon Pinus Realistis dengan tekstur kulit kayu PBR & daun bertekstur normal-map
function StylizedTree({ tree, barkMaps, grassMaps }) {
  const palettes = {
    pine: ['#284b36', '#315c42', '#3a6e4f', '#46825e'],
    snowy: ['#2b4740', '#385c53', '#cbd5e1', '#f1f5f9'],
    autumn: ['#8c3818', '#b04b1c', '#cc611e', '#dd7c2e'],
  };
  const colors = palettes[tree.style] || palettes.pine;

  return (
    <group
      position={[tree.x, tree.y - 0.15, tree.z]}
      rotation={[tree.leanX, tree.rotY, tree.leanZ]}
      scale={tree.scale}
    >
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.3, 1.6, 10]} />
        <meshStandardMaterial
          map={barkMaps.map}
          normalMap={barkMaps.normalMap}
          roughnessMap={barkMaps.roughnessMap}
          roughness={0.92}
        />
      </mesh>

      <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.38, 1.9, 12]} />
        <meshStandardMaterial
          color={colors[0]}
          map={grassMaps.map}
          normalMap={grassMaps.normalMap}
          roughness={0.9}
        />
      </mesh>
      <mesh position={[0, 2.8, 0]} rotation={[0, 0.4, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.1, 1.75, 12]} />
        <meshStandardMaterial
          color={colors[1]}
          map={grassMaps.map}
          normalMap={grassMaps.normalMap}
          roughness={0.88}
        />
      </mesh>
      <mesh position={[0, 3.72, 0]} rotation={[0, 0.8, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.8, 1.5, 12]} />
        <meshStandardMaterial
          color={colors[2]}
          map={grassMaps.map}
          normalMap={grassMaps.normalMap}
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, 4.48, 0]} castShadow>
        <coneGeometry args={[0.48, 1.15, 10]} />
        <meshStandardMaterial
          color={colors[3]}
          map={grassMaps.map}
          normalMap={grassMaps.normalMap}
          roughness={0.84}
        />
      </mesh>
    </group>
  );
}

// Papan Penunjuk Arah Kayu dengan tekstur kayu PBR
function TrailSign({ position, rotationY = 0, label, sublabel, woodMaps }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.11, 2.0, 8]} />
        <meshStandardMaterial map={woodMaps.map} normalMap={woodMaps.normalMap} roughness={0.88} />
      </mesh>
      <mesh position={[0, 1.72, 0.08]} castShadow>
        <boxGeometry args={[2.35, 0.66, 0.12]} />
        <meshStandardMaterial map={woodMaps.map} normalMap={woodMaps.normalMap} roughness={0.82} />
      </mesh>
      <Text
        position={[0, 1.82, 0.15]}
        fontSize={0.21}
        color="#fef3c7"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {label}
      </Text>
      {sublabel && (
        <Text
          position={[0, 1.56, 0.15]}
          fontSize={0.13}
          color="#fde68a"
          anchorX="center"
          anchorY="middle"
        >
          {sublabel}
        </Text>
      )}
    </group>
  );
}

// Gerbang Basecamp Nyak John dengan tekstur kayu PBR asli
function BasecampGate({ isNight, woodMaps }) {
  const { x, z } = WORLD_LAYOUT.gatePos;
  const y = getTerrainHeight(x, z);

  return (
    <group position={[x, y, z]}>
      {[-3.0, 3.0].map((px, i) => (
        <group key={i} position={[px, 0, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.48, 0.62, 0.9, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.35, 0]} castShadow>
            <cylinderGeometry args={[0.19, 0.24, 3.9, 10]} />
            <meshStandardMaterial map={woodMaps.map} normalMap={woodMaps.normalMap} roughness={0.85} />
          </mesh>
          <mesh position={[px < 0 ? 0.42 : -0.42, 3.15, 0]}>
            <boxGeometry args={[0.28, 0.34, 0.28]} />
            <meshStandardMaterial
              color={isNight ? '#fef08a' : '#e2e8f0'}
              emissive={isNight ? '#f59e0b' : '#000000'}
              emissiveIntensity={isNight ? 2.5 : 0}
            />
          </mesh>
          {isNight && (
            <pointLight
              position={[px < 0 ? 0.5 : -0.5, 3.0, 0.3]}
              color="#fbbf24"
              intensity={2.4}
              distance={11}
            />
          )}
        </group>
      ))}

      <mesh position={[0, 4.35, 0]} castShadow>
        <boxGeometry args={[7.2, 0.22, 1.15]} />
        <meshStandardMaterial color="#4a311e" roughness={0.85} />
      </mesh>

      <mesh position={[0, 3.78, 0]} castShadow>
        <boxGeometry args={[6.5, 1.05, 0.24]} />
        <meshStandardMaterial map={woodMaps.map} normalMap={woodMaps.normalMap} roughness={0.82} />
      </mesh>
      <Text
        position={[0, 3.95, 0.14]}
        fontSize={0.34}
        color="#fef3c7"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {PROFILE.basecampTitle}
      </Text>
      <Text
        position={[0, 3.54, 0.14]}
        fontSize={0.17}
        color="#fde68a"
        anchorX="center"
        anchorY="middle"
      >
        {PROFILE.basecampSubtitle}
      </Text>
    </group>
  );
}

export default function MountainTerrain({ hikerPosRef, timeOfDay, weather }) {
  const isNight = timeOfDay === 'night';
  const isRainy = weather === 'rainy';

  // Muat tekstur PBR asli dari Poly Haven
  const grassMaps = useTexture({
    map: '/assets/textures/grass/diff.jpg',
    normalMap: '/assets/textures/grass/nor.jpg',
    roughnessMap: '/assets/textures/grass/arm.jpg',
  });
  const barkMaps = useTexture({
    map: '/assets/textures/bark/diff.jpg',
    normalMap: '/assets/textures/bark/nor.jpg',
    roughnessMap: '/assets/textures/bark/arm.jpg',
  });
  const woodMaps = useTexture({
    map: '/assets/textures/wood/diff.jpg',
    normalMap: '/assets/textures/wood/nor.jpg',
    roughnessMap: '/assets/textures/wood/arm.jpg',
  });

  useMemo(() => {
    configureRepeat(grassMaps.map, 26, 34, true);
    configureRepeat(grassMaps.normalMap, 26, 34, false);
    configureRepeat(grassMaps.roughnessMap, 26, 34, false);
    configureRepeat(barkMaps.map, 2, 2, true);
    configureRepeat(barkMaps.normalMap, 2, 2, false);
    configureRepeat(woodMaps.map, 2, 1, true);
    configureRepeat(woodMaps.normalMap, 2, 1, false);
  }, [grassMaps, barkMaps, woodMaps]);

  const terrainGeo = useMemo(() => {
    const width = 166;
    const depth = 216;
    const segW = 120;
    const segD = 152;
    const geo = new THREE.PlaneGeometry(width, depth, segW, segD);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 18;
      pos.setZ(i, z);

      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const c = getMountainVertexColor(x, y, z);
      colors.push(c.r, c.g, c.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <group>
      {/* Dataran Hijau Tak Terbatas dengan Tekstur PBR */}
      <InfiniteGround hikerPosRef={hikerPosRef} isRainy={isRainy} grassMaps={grassMaps} />

      {/* Gunung Utama Resolusi Tinggi dengan Tekstur PBR + Normal Map Asli */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={grassMaps.map}
          normalMap={grassMaps.normalMap}
          normalScale={new THREE.Vector2(0.85, 0.85)}
          roughnessMap={grassMaps.roughnessMap}
          roughness={isRainy ? 0.45 : 0.9}
          metalness={isRainy ? 0.08 : 0.02}
        />
      </mesh>

      {/* Gerbang Base Camp Nyak John */}
      <BasecampGate isNight={isNight} woodMaps={woodMaps} />

      {/* Papan Penunjuk Arah 3 Pos */}
      {WORLD_LAYOUT.trailSigns.map((s, idx) => (
        <TrailSign
          key={`sign-${idx}`}
          position={[s.x, getTerrainHeight(s.x, s.z), s.z]}
          rotationY={s.rotY}
          label={s.label}
          sublabel={s.sublabel}
          woodMaps={woodMaps}
        />
      ))}

      {/* Batu Hasil Scan 3D Asli (batu kecil bisa diinjak!) */}
      <ScannedRocks isRainy={isRainy} />

      {/* Tanaman Pakis Hasil Scan 3D Asli */}
      <ScannedFerns />

      {/* Ribuan Helai Rumput 3D Bergoyang Tertiup Angin */}
      <SwayingGrass />

      {/* Pohon Pinus, Cemara Salju & Pohon Gugur dengan Kulit Kayu & Daun PBR */}
      {WORLD_LAYOUT.trees.map((tree, idx) => (
        <StylizedTree key={`tree-${idx}`} tree={tree} barkMaps={barkMaps} grassMaps={grassMaps} />
      ))}
    </group>
  );
}

useGLTF.preload('/assets/models/rock_moss_set_01/rock_moss_set_01.gltf');
useGLTF.preload('/assets/models/fern_02/fern_02.gltf');
