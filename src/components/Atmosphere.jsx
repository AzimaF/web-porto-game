import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight } from '../utils/terrain';
import { soundEngine } from '../utils/soundEngine';
import { assetUrl } from '../utils/assetUrl';

// Preset warna langit, kabut, dan pencahayaan untuk 4 kombinasi (Siang/Malam x Panas/Hujan)
const MOOD_PRESETS = {
  'day-sunny': {
    top: '#2474d6',
    mid: '#7ac4f5',
    horizon: '#fce7c5',
    fog: '#d8e9f5',
    fogNear: 52,
    fogFar: 175,
    ambient: '#fff5e4',
    ambientInt: 0.62,
    hemiSky: '#93d5ff',
    hemiGround: '#4a6b35',
    hemiInt: 0.55,
    dirColor: '#fff1cc',
    dirInt: 1.95,
    dirPos: [55, 58, 34],
    cloudColor: '#ffffff',
    cloudOpacity: 0.94,
  },
  'day-rainy': {
    top: '#3f5161',
    mid: '#677c8e',
    horizon: '#99acb8',
    fog: '#899ca8',
    fogNear: 28,
    fogFar: 118,
    ambient: '#cbd5e1',
    ambientInt: 0.55,
    hemiSky: '#94a3b8',
    hemiGround: '#334139',
    hemiInt: 0.45,
    dirColor: '#dbeafe',
    dirInt: 0.72,
    dirPos: [25, 45, 20],
    cloudColor: '#64748b',
    cloudOpacity: 0.96,
  },
  'night-sunny': {
    top: '#050a18',
    mid: '#101d3b',
    horizon: '#20335c',
    fog: '#14223d',
    fogNear: 38,
    fogFar: 145,
    ambient: '#6b8cc7',
    ambientInt: 0.36,
    hemiSky: '#3b5998',
    hemiGround: '#111827',
    hemiInt: 0.3,
    dirColor: '#b8d4ff',
    dirInt: 0.68,
    dirPos: [-42, 48, -24],
    cloudColor: '#33486e',
    cloudOpacity: 0.72,
  },
  'night-rainy': {
    top: '#04070f',
    mid: '#0c1424',
    horizon: '#182438',
    fog: '#0f1826',
    fogNear: 22,
    fogFar: 102,
    ambient: '#475e80',
    ambientInt: 0.28,
    hemiSky: '#29384d',
    hemiGround: '#090d16',
    hemiInt: 0.24,
    dirColor: '#94b3d8',
    dirInt: 0.42,
    dirPos: [-30, 42, -18],
    cloudColor: '#1e293b',
    cloudOpacity: 0.88,
  },
};

// Kubah langit gradasi halus (mengikuti posisi kamera agar tak pernah tercapai tepinya)
function SkyDome({ preset, hikerPosRef }) {
  const meshRef = useRef();
  const matRef = useRef();

  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(preset.top) },
      uMidColor: { value: new THREE.Color(preset.mid) },
      uHorizonColor: { value: new THREE.Color(preset.horizon) },
    }),
    []
  );

  const targetTop = useMemo(() => new THREE.Color(), []);
  const targetMid = useMemo(() => new THREE.Color(), []);
  const targetHorizon = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (meshRef.current) {
      meshRef.current.position.set(hikerPosRef.current.x, 0, hikerPosRef.current.z);
    }
    if (matRef.current) {
      targetTop.set(preset.top);
      targetMid.set(preset.mid);
      targetHorizon.set(preset.horizon);
      matRef.current.uniforms.uTopColor.value.lerp(targetTop, dt * 3.5);
      matRef.current.uniforms.uMidColor.value.lerp(targetMid, dt * 3.5);
      matRef.current.uniforms.uHorizonColor.value.lerp(targetHorizon, dt * 3.5);
    }
  });

  return (
    <mesh ref={meshRef} scale={[240, 240, 240]}>
      <sphereGeometry args={[1, 32, 24]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPos;
          void main() {
            vWorldPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.04, 0.28, h));
            col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));
            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

// Matahari & Bulan
function CelestialBodies({ isNight, isRainy, hikerPosRef }) {
  const groupRef = useRef();

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.set(hikerPosRef.current.x, 0, hikerPosRef.current.z);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Matahari bersinar saat siang cerah/panas */}
      {!isNight && !isRainy && (
        <group position={[76, 68, -62]}>
          <mesh>
            <sphereGeometry args={[6.2, 24, 24]} />
            <meshBasicMaterial color="#fff8d6" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[9.5, 24, 24]} />
            <meshBasicMaterial color="#fde047" transparent opacity={0.28} fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[14.5, 24, 24]} />
            <meshBasicMaterial color="#fb923c" transparent opacity={0.12} fog={false} />
          </mesh>
        </group>
      )}

      {/* Bulan purnama saat malam */}
      {isNight && (
        <group position={[-66, 62, -68]}>
          <mesh>
            <sphereGeometry args={[4.8, 24, 24]} />
            <meshBasicMaterial color="#eef6ff" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[7.8, 24, 24]} />
            <meshBasicMaterial color="#93c5fd" transparent opacity={isRainy ? 0.1 : 0.22} fog={false} />
          </mesh>
        </group>
      )}

      {/* Bintang berkilau saat malam */}
      {isNight && (
        <Stars
          radius={145}
          depth={45}
          count={isRainy ? 700 : 2800}
          factor={4.2}
          saturation={0.25}
          fade
          speed={0.6}
        />
      )}
    </group>
  );
}

// Awan lembut bergumpal gaya Ghibli / Firewatch (smooth spheres berlapis & bergerak pelan)
function StylizedClouds({ preset, isRainy, hikerPosRef }) {
  const groupRef = useRef();

  const cloudData = useMemo(() => {
    const puffsTemplate = [
      [0, 0.35, 0, 2.3],
      [-2.1, 0.0, 0.3, 1.75],
      [2.2, 0.05, -0.2, 1.85],
      [-1.0, 0.9, -0.4, 1.6],
      [1.1, 0.85, 0.45, 1.5],
      [-3.3, -0.25, -0.1, 1.2],
      [3.4, -0.25, 0.2, 1.25],
      [0.1, -0.15, 1.2, 1.45],
      [-0.3, -0.15, -1.2, 1.4],
    ];

    const list = [];
    let seed = 77;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 18; i++) {
      list.push({
        baseX: (rand() - 0.5) * 160,
        y: 45 + rand() * 13,
        baseZ: (rand() - 0.5) * 160,
        scale: 0.95 + rand() * 1.15,
        speed: 0.55 + rand() * 0.85,
        rotY: rand() * Math.PI * 2,
        puffs: puffsTemplate,
      });
    }
    return list;
  }, []);

  const cloudRefs = useRef([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const hx = hikerPosRef.current.x;
    const hz = hikerPosRef.current.z;
    const speedMul = isRainy ? 2.1 : 1.0;

    cloudData.forEach((c, idx) => {
      const ref = cloudRefs.current[idx];
      if (!ref) return;
      // Bungkus posisi awan di sekitar pendaki agar langit selalu berawan di map tanpa batas
      const span = 170;
      const rawX = c.baseX + t * c.speed * speedMul;
      const relX = ((((rawX - hx + span / 2) % span) + span) % span) - span / 2;
      const relZ = ((((c.baseZ - hz + span / 2) % span) + span) % span) - span / 2;

      ref.position.set(hx + relX, c.y + Math.sin(t * 0.4 + idx) * 0.35, hz + relZ);
    });
  });

  return (
    <group ref={groupRef}>
      {cloudData.map((c, idx) => (
        <group
          key={idx}
          ref={(el) => (cloudRefs.current[idx] = el)}
          rotation={[0, c.rotY, 0]}
          scale={[c.scale * 1.15, c.scale * 0.68, c.scale]}
        >
          {c.puffs.map(([px, py, pz, r], pIdx) => (
            <mesh key={pIdx} position={[px, py, pz]}>
              <sphereGeometry args={[r, 14, 12]} />
              <meshStandardMaterial
                color={preset.cloudColor}
                roughness={0.95}
                metalness={0}
                transparent
                opacity={preset.cloudOpacity}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// Efek Hujan 3D yang terus mengikuti posisi pendaki (InstancedMesh ringan 60fps)
function RainSystem({ active, hikerPosRef }) {
  const count = 580;
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const drops = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        ox: (Math.random() - 0.5) * 48,
        oy: Math.random() * 28,
        oz: (Math.random() - 0.5) * 48,
        speed: 24 + Math.random() * 12,
        len: 0.75 + Math.random() * 0.55,
      });
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!active || !meshRef.current) return;
    const dt = Math.min(delta, 0.05);
    const hx = hikerPosRef.current.x;
    const hy = hikerPosRef.current.y;
    const hz = hikerPosRef.current.z;

    for (let i = 0; i < count; i++) {
      const d = drops[i];
      d.oy -= d.speed * dt;
      d.ox -= 2.2 * dt; // Hujan miring tertiup angin gunung
      if (d.oy < -2) {
        d.oy = 26 + Math.random() * 4;
        d.ox = (Math.random() - 0.5) * 48;
        d.oz = (Math.random() - 0.5) * 48;
      }

      dummy.position.set(hx + d.ox, hy + d.oy, hz + d.oz);
      dummy.rotation.set(0, 0, -0.09);
      dummy.scale.set(1, d.len, 1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!active) return null;

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} frustumCulled={false}>
      <cylinderGeometry args={[0.015, 0.015, 1.0, 4]} />
      <meshBasicMaterial color="#cfe8ff" transparent opacity={0.48} depthWrite={false} />
    </instancedMesh>
  );
}

// Kunang-kunang (malam) atau Partikel Cahaya Hangat (siang panas)
function AmbientParticles({ isNight, isRainy, hikerPosRef }) {
  const count = 45;
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        ox: (Math.random() - 0.5) * 34,
        oz: (Math.random() - 0.5) * 34,
        hOffset: 0.7 + Math.random() * 3.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 0.9,
      });
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (isRainy || !meshRef.current) return;
    const t = clock.getElapsedTime();
    const hx = hikerPosRef.current.x;
    const hz = hikerPosRef.current.z;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const wx = hx + p.ox + Math.sin(t * p.speed + p.phase) * 1.4;
      const wz = hz + p.oz + Math.cos(t * p.speed * 0.8 + p.phase) * 1.4;
      const wy = getTerrainHeight(wx, wz) + p.hOffset + Math.sin(t * 2 + p.phase) * 0.35;
      const pulse = 0.55 + 0.45 * Math.sin(t * 3.5 + p.phase);

      dummy.position.set(wx, wy, wz);
      dummy.scale.setScalar(isNight ? 0.09 * pulse : 0.06 * pulse);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (isRainy) return null;

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial
        color={isNight ? '#fde047' : '#fff7cc'}
        transparent
        opacity={isNight ? 0.9 : 0.45}
      />
    </instancedMesh>
  );
}

// Lautan Awan (Sea of Clouds) megah di belakang puncak — muncul saat cuaca PANAS (siang cerah)!
function SeaOfClouds({ visible }) {
  const groupRef = useRef();
  const matRefs = useRef([]);

  const seaClusters = useMemo(() => {
    const arr = [];
    let seed = 314;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Hamparan awan tebal di jurang belakang puncak (z = -80 s/d -165, tepat di bawah puncak!)
    for (let i = 0; i < 48; i++) {
      arr.push({
        x: (rand() - 0.5) * 165,
        y: 22.5 + rand() * 4.5,
        z: -80 - rand() * 85,
        scaleX: 6.5 + rand() * 8.5,
        scaleY: 2.0 + rand() * 2.2,
        scaleZ: 5.5 + rand() * 7.5,
        speed: 0.25 + rand() * 0.45,
        phase: rand() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const targetOp = visible ? 0.9 : 0.0;

    if (groupRef.current) {
      groupRef.current.children.forEach((mesh, idx) => {
        const c = seaClusters[idx];
        if (!c) return;
        mesh.position.x = c.x + Math.sin(t * 0.12 * c.speed + c.phase) * 4.5;
        mesh.position.y = c.y + Math.sin(t * 0.35 + c.phase) * 0.35;
      });
    }

    matRefs.current.forEach((mat) => {
      if (!mat) return;
      mat.opacity += (targetOp - mat.opacity) * Math.min(1, dt * 2.2);
      mat.visible = mat.opacity > 0.015;
    });
  });

  return (
    <group ref={groupRef}>
      {seaClusters.map((c, idx) => (
        <mesh
          key={idx}
          position={[c.x, c.y, c.z]}
          scale={[c.scaleX, c.scaleY, c.scaleZ]}
        >
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial
            ref={(el) => (matRefs.current[idx] = el)}
            color="#fffaf0"
            emissive="#fde68a"
            emissiveIntensity={0.12}
            roughness={0.95}
            transparent
            opacity={visible ? 0.9 : 0}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function Atmosphere({ timeOfDay, weather, hikerPosRef }) {
  const isNight = timeOfDay === 'night';
  const isRainy = weather === 'rainy';
  const moodKey = `${timeOfDay}-${weather}`;
  const preset = MOOD_PRESETS[moodKey] || MOOD_PRESETS['day-sunny'];

  const { scene } = useThree();
  const dirLightRef = useRef();
  const lightningRef = useRef();
  const nextFlashRef = useRef(5);

  const fogColorTarget = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);

    // Transisi halus warna kabut & background
    fogColorTarget.set(preset.fog);
    if (scene.fog) {
      scene.fog.color.lerp(fogColorTarget, dt * 3);
      scene.fog.near += (preset.fogNear - scene.fog.near) * dt * 3;
      scene.fog.far += (preset.fogFar - scene.fog.far) * dt * 3;
    }

    // Geser posisi shadow camera mengikuti pendaki agar bayangan selalu tajam di mana pun
    if (dirLightRef.current) {
      const [dx, dy, dz] = preset.dirPos;
      const hx = hikerPosRef.current.x;
      const hz = hikerPosRef.current.z;
      dirLightRef.current.position.set(hx + dx * 0.65, dy, hz + dz * 0.65);
      dirLightRef.current.target.position.set(hx, hikerPosRef.current.y, hz);
      dirLightRef.current.target.updateMatrixWorld();
    }

    // Kilatan petir + suara gemuruh petir nyata sesekali saat hujan
    if (lightningRef.current) {
      if (isRainy) {
        const t = clock.getElapsedTime();
        if (t > nextFlashRef.current) {
          lightningRef.current.intensity = 3.6;
          soundEngine.playThunder();
          nextFlashRef.current = t + 5.5 + Math.random() * 7.5;
        } else {
          lightningRef.current.intensity *= 0.84;
        }
      } else {
        lightningRef.current.intensity = 0;
      }
    }
  });

  return (
    <>
      <fog attach="fog" args={[preset.fog, preset.fogNear, preset.fogFar]} />

      {/* Pencahayaan HDRI Langit Asli (Poly Haven sky_1k.hdr) untuk refleksi & kedalaman PBR nyata */}
      <Environment
        files={assetUrl('/assets/hdri/sky_1k.hdr')}
        environmentIntensity={isNight ? 0.16 : isRainy ? 0.42 : 0.85}
      />

      <SkyDome preset={preset} hikerPosRef={hikerPosRef} />
      <CelestialBodies isNight={isNight} isRainy={isRainy} hikerPosRef={hikerPosRef} />
      <StylizedClouds preset={preset} isRainy={isRainy} hikerPosRef={hikerPosRef} />
      <SeaOfClouds visible={!isNight && !isRainy} />
      <RainSystem active={isRainy} hikerPosRef={hikerPosRef} />
      <AmbientParticles isNight={isNight} isRainy={isRainy} hikerPosRef={hikerPosRef} />

      {/* Pencahayaan Dinamis */}
      <ambientLight intensity={preset.ambientInt} color={preset.ambient} />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiInt]} />
      <directionalLight
        ref={dirLightRef}
        position={preset.dirPos}
        intensity={preset.dirInt}
        color={preset.dirColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={5}
        shadow-camera-far={165}
        shadow-camera-left={-44}
        shadow-camera-right={44}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
        shadow-bias={-0.0004}
      />

      {/* Kilat petir lembut saat hujan */}
      <directionalLight ref={lightningRef} position={[10, 60, -20]} color="#c7e2ff" intensity={0} />
    </>
  );
}
