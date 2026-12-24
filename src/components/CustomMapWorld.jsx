import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { EXPERIENCES, PROJECTS, SOCIAL_LINKS } from '../data/portfolioData';
import { assetUrl } from '../utils/assetUrl';
import CharacterFace from './CharacterFace';
import KickableNameLetters from './KickableNameLetters';
import MixamoPos1Camper from './MixamoPos1Camper';
import { MixamoWarungKeeper, MixamoShelterKeeper } from './MixamoKeeper';

// Hamparan rumput PBR tak terbatas di luar batas Terrain_Gunung agar warna tanah tetap menyatu!
function InfiniteOuterGrass({ hikerPosRef, grassMaps }) {
  const groundRef = useRef();
  const outerMaps = useMemo(() => {
    const map = grassMaps.map.clone();
    const normalMap = grassMaps.normalMap.clone();
    const roughnessMap = grassMaps.roughnessMap.clone();
    [map, normalMap, roughnessMap].forEach((t, idx) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(73.6, 73.6);
      if (idx === 0) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
    });
    return { map, normalMap, roughnessMap };
  }, [grassMaps]);

  useFrame(() => {
    if (!groundRef.current || !hikerPosRef?.current) return;
    const step = 460 / 73.6;
    const gx = Math.round(hikerPosRef.current.x / step) * step;
    const gz = Math.round(hikerPosRef.current.z / step) * step;
    // Sedikit di bawah tepi Terrain_Gunung (0.02) agar tidak pernah Z-fighting / goyang-goyang!
    groundRef.current.position.set(gx, -0.02, gz);
  });

  return (
    <mesh ref={groundRef} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[460, 460]} />
      <meshStandardMaterial
        color="#ffffff"
        map={outerMaps.map}
        normalMap={outerMaps.normalMap}
        normalScale={new THREE.Vector2(1.05, 1.05)}
        roughnessMap={outerMaps.roughnessMap}
        roughness={0.88}
        metalness={0.02}
        polygonOffset
        polygonOffsetFactor={2}
        polygonOffsetUnits={2}
      />
    </mesh>
  );
}

// NPC 3D Rapi (Penjaga Warung Nyak John & Ranger Basecamp)
function StylizedNPC({ position, rotationY = 0, jacketColor, hatColor, hasMustache = false }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 2 + position[0]) * 0.015;
    }
  });

  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[-0.14, 0.36, 0]} castShadow>
        <capsuleGeometry args={[0.085, 0.34, 8, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
      <mesh position={[0.14, 0.36, 0]} castShadow>
        <capsuleGeometry args={[0.085, 0.34, 8, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.98, 0]} castShadow>
        <capsuleGeometry args={[0.25, 0.34, 10, 16]} />
        <meshStandardMaterial color={jacketColor} roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.56, 0]} castShadow>
        <sphereGeometry args={[0.22, 18, 16]} />
        <meshStandardMaterial color="#fed7aa" roughness={0.55} />
      </mesh>
      <CharacterFace y={1.56} z={0.18} hasMustache={hasMustache} />
      <mesh position={[0, 1.76, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.16, 14]} />
        <meshStandardMaterial color={hatColor} roughness={0.75} />
      </mesh>
    </group>
  );
}

// NPC Duduk Memanggang Jagung Bakar (otomatis lari masuk ke tenda saat hujan!)
function SittingBBQCamper({ position, tentPos, rotationY = 0, isRainy }) {
  const { scene } = useGLTF(assetUrl('/assets/models/03_pendaki_memanggang_jagung.glb'));
  const groupRef = useRef();
  const cornRef = useRef(null);
  const posRef = useRef(new THREE.Vector3(position[0], position[1], position[2]));

  const cloned = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name === 'corn_cob') cornRef.current = obj;
      }
    });
    return c;
  }, [scene]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!groupRef.current) return;

    const tx = isRainy ? tentPos[0] : position[0];
    const tz = isRainy ? tentPos[2] : position[2];
    const dx = tx - posRef.current.x;
    const dz = tz - posRef.current.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.18) {
      const speed = isRainy ? 4.8 : 3.2;
      const step = Math.min(dist, speed * dt);
      posRef.current.x += (dx / dist) * step;
      posRef.current.z += (dz / dist) * step;
      groupRef.current.rotation.y = Math.atan2(dx, dz);
    } else if (!isRainy) {
      groupRef.current.rotation.y = rotationY;
    }

    const hiddenInTent = isRainy && dist < 1.1;
    groupRef.current.visible = !hiddenInTent;
    groupRef.current.position.copy(posRef.current);

    if (cornRef.current && !isRainy) {
      cornRef.current.rotation.z = clock.getElapsedTime() * 1.4;
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]}>
      <group rotation={[-Math.PI / 2, 0, 0]} scale={0.85}>
        <primitive object={cloned} />
      </group>
    </group>
  );
}

// Papan tanda 3D di atas setiap Tenda Pos 1 (Role + Tempat/Instansi + Tahun dari CV)
function TentExperienceSign({ position, title, company, period, onClick }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 190;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 544, 174, 24);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shortTitle = title.length > 30 ? `${title.slice(0, 29)}…` : title;
    ctx.fillText(shortTitle, 280, 52);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    const shortCompany = company.length > 34 ? `${company.slice(0, 33)}…` : company;
    ctx.fillText(shortCompany, 280, 96);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(period, 280, 142);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [title, company, period]);

  return (
    <sprite
      position={position}
      scale={[2.85, 0.98, 1]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    >
      <spriteMaterial map={texture} transparent depthTest={true} />
    </sprite>
  );
}

// Layar 3D Proyek besar menempel rapi di depan Dinding_Belakang Warung Nyak John (0% terpotong dinding!)
function WarungBackScreen3D({ project, index, total, position = [10.0, 10.95, -18.52] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 960, 540);
    ctx.lineWidth = 10;
    ctx.strokeStyle = project.color || '#38bdf8';
    ctx.strokeRect(10, 10, 940, 520);

    ctx.fillStyle = project.accent || '#7dd3fc';
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`PROYEK ${index + 1} / ${total}   •   ${project.category} (${project.year})`, 480, 76);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    const title = project.title.length > 34 ? `${project.title.slice(0, 33)}…` : project.title;
    ctx.fillText(title, 480, 152);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 28px system-ui, -apple-system, sans-serif';
    const desc = project.shortDesc || '';
    const mid = Math.min(desc.length, 52);
    ctx.fillText(desc.slice(0, mid), 480, 224);
    if (desc.length > mid) ctx.fillText(desc.slice(mid, mid + 52), 480, 266);

    ctx.fillStyle = '#fde047';
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText((project.tech || []).slice(0, 4).join('   •   '), 480, 344);

    ctx.fillStyle = project.color || '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(230, 396, 500, 76, 38);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.fillText('🔗 KLIK BUKA PROJECT / WEB', 480, 444);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [project, index, total]);

  return (
    <mesh
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        const url = project.liveUrl || project.repoUrl;
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    >
      <planeGeometry args={[2.46, 1.42]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}

// Buat tekstur kanvas proyek langsung untuk ditempel pada masing-masing Sachet Kopi di Warung Nyak John!
function createSachetProjectTexture(project, idx) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = project.color || '#38bdf8';
  ctx.fillRect(0, 0, 256, 340);

  // Bingkai gelap elegan di dalam sachet
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.beginPath();
  ctx.roundRect(12, 14, 232, 312, 18);
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`PROYEK #${idx + 1}`, 128, 50);

  // Pecah judul menjadi 2-3 baris agar terbaca tajam di sachet
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  const words = project.title.split(' ');
  const lines = [];
  let cur = '';
  words.forEach((w) => {
    if ((cur + ' ' + w).trim().length > 13 && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  });
  if (cur) lines.push(cur);
  lines.slice(0, 3).forEach((ln, i) => ctx.fillText(ln, 128, 96 + i * 30));

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(project.year || '2025', 128, 206);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  ctx.fillText((project.tech || []).slice(0, 2).join(' • '), 128, 238);

  // Tombol klik link di bawah sachet
  ctx.fillStyle = project.color || '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(34, 266, 188, 42, 21);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('🔗 BUKA WEB', 128, 293);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Prompt Berlian Interaktif ala Bruno Simon ("MAP ◆↵" & "PROJECTS ◆↵") — muncul saat didekati, bisa diklik atau tekan Enter!
function BrunoDiamondPrompt({ position, label, hikerPosRef, triggerRadius = 7.5, onTrigger }) {
  const spriteRef = useRef();
  const nearRef = useRef(false);

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 460;
    canvas.height = 130;
    const ctx = canvas.getContext('2d');

    // Teks judul gelap bersih di kiri (gaya Bruno Simon)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(14, 24, 290, 82, 16);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 159, 66);

    // Ikon Berlian (Diamond) dengan simbol Enter (↵) di kanan
    ctx.save();
    ctx.translate(362, 65);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.fillRect(-38, -38, 76, 76);
    ctx.strokeRect(-38, -38, 76, 76);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
    ctx.fillText('↵', 362, 68);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [label]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Enter' && nearRef.current) {
        onTrigger();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onTrigger]);

  useFrame(({ clock }) => {
    if (!spriteRef.current || !hikerPosRef?.current) return;
    if (hikerPosRef.current.focusCam) {
      spriteRef.current.visible = false;
      return;
    }
    const dx = hikerPosRef.current.x - position[0];
    const dz = hikerPosRef.current.z - position[2];
    const dist = Math.hypot(dx, dz);
    const isNear = dist < triggerRadius;
    nearRef.current = isNear;

    // Hanya muncul saat karakter benar-benar dekat (hilang total jika jauh!)
    const targetScale = isNear ? 1.0 : 0.001;
    const curX = spriteRef.current.scale.x;
    const next = curX + (targetScale * 2.35 - curX) * 0.18;
    spriteRef.current.scale.set(next, next * (130 / 460), 1);
    spriteRef.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 3.2) * 0.08;
    spriteRef.current.visible = next > 0.08;
  });

  return (
    <sprite
      ref={spriteRef}
      position={position}
      scale={[2.4, 0.68, 1]}
      onClick={(e) => {
        e.stopPropagation();
        onTrigger();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
      }}
    >
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

// Bendera Merah-Putih Puncak berkibar realistis tertiup angin saat cerah, dan lesu/basah terkulai saat hujan!
function AnimatedSummitFlag({ position = [-6, 24.5, -61], isRainy }) {
  const redRef = useRef();
  const whiteRef = useRef();
  const wetFactorRef = useRef(0);

  const { redGeo, whiteGeo, redBase, whiteBase } = useMemo(() => {
    const makeCloth = () => {
      const geo = new THREE.PlaneGeometry(1.44, 0.46, 20, 6);
      // Geser agar tepi kiri (x = 0) menempel tepat di tiang bendera
      geo.translate(0.72, 0, 0);
      const pos = geo.attributes.position;
      const base = new Float32Array(pos.array.length);
      base.set(pos.array);
      return { geo, base };
    };
    const r = makeCloth();
    const w = makeCloth();
    return { redGeo: r.geo, whiteGeo: w.geo, redBase: r.base, whiteBase: w.base };
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const targetWet = isRainy ? 1 : 0;
    wetFactorRef.current += (targetWet - wetFactorRef.current) * Math.min(1, dt * 2.5);
    const wet = wetFactorRef.current;

    const updateCloth = (geo, base, phaseOffset) => {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        // u = 0 di tiang, u = 1 di ujung luar bendera
        const u = Math.max(0, bx / 1.44);

        // Saat cerah: berkibar kencang; saat hujan: lesu & terkulai berat ke bawah
        const waveAmp = (1 - wet) * 0.16 + wet * 0.025;
        const waveSpeed = (1 - wet) * 6.8 + wet * 2.0;
        const waveZ = Math.sin(u * 5.2 - t * waveSpeed + phaseOffset) * waveAmp * u
          + Math.sin(u * 9.0 - t * waveSpeed * 1.4) * (waveAmp * 0.28) * u;
        const droopY = -wet * (u * u * 0.48) + (1 - wet) * Math.sin(u * 3.5 - t * 4.5) * 0.03 * u;
        const pullX = bx * (1 - wet * 0.18 * u);

        pos.setXYZ(i, pullX, by + droopY, waveZ);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    };

    updateCloth(redGeo, redBase, 0);
    updateCloth(whiteGeo, whiteBase, 0.15);

    if (redRef.current?.material) {
      redRef.current.material.color.set(isRainy ? '#991b1b' : '#dc2626');
      redRef.current.material.roughness = isRainy ? 0.28 : 0.72;
    }
    if (whiteRef.current?.material) {
      whiteRef.current.material.color.set(isRainy ? '#cbd5e1' : '#f8fafc');
      whiteRef.current.material.roughness = isRainy ? 0.28 : 0.72;
    }
  });

  return (
    <group position={position}>
      <mesh ref={redRef} geometry={redGeo} position={[0, 3.99, 0]} castShadow>
        <meshStandardMaterial color="#dc2626" roughness={0.72} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={whiteRef} geometry={whiteGeo} position={[0, 3.53, 0]} castShadow>
        <meshStandardMaterial color="#f8fafc" roughness={0.72} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// Partikel Bara Api Naik & Cahaya Berkedip (otomatis padam saat hujan!)
function FireEffects({ position, isNight, isRainy }) {
  const lightRef = useRef();
  const emberRefs = useRef([]);

  const embers = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        angle: (i / 12) * Math.PI * 2,
        radius: 0.15 + (i % 3) * 0.14,
        speed: 0.9 + (i % 4) * 0.35,
        offset: i * 0.65,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (isRainy) return;
    const t = clock.getElapsedTime();
    if (lightRef.current) {
      lightRef.current.intensity = (isNight ? 6.5 : 2.8) + Math.sin(t * 14) * 0.9;
    }
    embers.forEach((e, idx) => {
      const m = emberRefs.current[idx];
      if (!m) return;
      const life = ((t * e.speed + e.offset) % 1.9) / 1.9;
      m.position.set(
        Math.cos(e.angle + t * 1.8) * e.radius * (1 + life * 1.2),
        0.5 + life * 2.6,
        Math.sin(e.angle + t * 1.8) * e.radius * (1 + life * 1.2)
      );
      m.scale.setScalar(Math.max(0.01, (1 - life) * 0.08));
    });
  });

  if (isRainy) return null;

  return (
    <group position={position}>
      {embers.map((_, idx) => (
        <mesh key={idx} ref={(el) => (emberRefs.current[idx] = el)}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      ))}
      <pointLight ref={lightRef} position={[0, 1.4, 0]} color="#fb923c" distance={isNight ? 22 : 12} intensity={isNight ? 6.5 : 2.8} />
    </group>
  );
}

export default function CustomMapWorld({
  hikerPosRef,
  terrainMeshRef,
  mapCollidersRef,
  onSelectExperience,
  onSelectProject,
  onOpenMap,
  onCloseMap,
  timeOfDay,
  weather,
}) {
  const isNight = timeOfDay === 'night';
  const isRainy = weather === 'rainy';
  const [warungProjIdx, setWarungProjIdx] = useState(0);
  // Gunakan map-porto.glb lengkap (semua pohon, batu, 12 tenda, warung, shelter, puncak, danau, teks Fauzan Azima)
  const { scene } = useGLTF(assetUrl('/map-porto.glb'));

  const fireConesRef = useRef([]);
  const shelterLampsRef = useRef([]);
  const seaCloudsRef = useRef([]);
  const mapCloudsRef = useRef([]);
  const tentTextsRef = useRef([]);
  const warungScreenMatRef = useRef(null);
  const warungSlideAnimRef = useRef(1.0);
  const tentZippersRef = useRef([]);
  const tentDoorsRef = useRef([]);
  const prevBtnRef = useRef(null);
  const nextBtnRef = useRef(null);
  const prevSwingRef = useRef({ angle: 0, vel: 0 });
  const nextSwingRef = useRef({ angle: 0, vel: 0 });
  const doorOpenTimerRef = useRef(0);
  const prevRainyForDoorsRef = useRef(isRainy);
  const treeFoliageRef = useRef([]);
  const TRAIL_LEN = 24;
  const grassUniformsRef = useRef({
    uTime: { value: 0 },
    uWind: { value: 1.0 },
    uTrail: { value: Array.from({ length: TRAIL_LEN }, () => new THREE.Vector3(9999, 9999, 0)) },
  });
  const trailCursorRef = useRef(0);
  const lastTrailPosRef = useRef(new THREE.Vector2(9999, 9999));
  const lakeNormalRef = useRef(null);
  const lakeMeshRef = useRef(null);
  const lakeBaseYRef = useRef(null);

  // Layar proyek Full HD (1920x1080) & tajam (anisotropy 16) di Dinding_Belakang Warung
  const warungScreenTexture = useMemo(() => {
    const project = PROJECTS[warungProjIdx];
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1920, 1080);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    // Tampilkan gambar proyek 1:1 utuh Full HD di area terlihat atas meja konter (1920 x 848)
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.drawImage(img, 0, 0, 1920, 848);
      tex.needsUpdate = true;
    };
    img.src = assetUrl(project.image || `/projects/proj-${warungProjIdx + 1}.png`);

    return tex;
  }, [warungProjIdx]);

  const grassMaps = useTexture({
    map: assetUrl('/assets/textures/grass/diff.jpg'),
    normalMap: assetUrl('/assets/textures/grass/nor.jpg'),
    roughnessMap: assetUrl('/assets/textures/grass/arm.jpg'),
  });

  useEffect(() => {
    [grassMaps.map, grassMaps.normalMap, grassMaps.roughnessMap].forEach((t, idx) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1, 1);
      if (idx === 0) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
    });
  }, [grassMaps]);

  useEffect(() => {
    const colliders = [];
    const terrainMeshes = [];
    const flames = [];
    const lamps = [];
    const seaClouds = [];
    const mapClouds = [];
    const tentTexts = [];
    const tentZippers = [];
    const tentDoors = [];
    const treeFoliage = [];

    scene.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }

      const name = obj.name || '';

      // Sembunyikan kain bendera statis agar diganti AnimatedSummitFlag yang berkibar tertiup angin / lesu saat hujan!
      if (name === 'Kain_Bendera_Merah' || name === 'Kain_Bendera_Putih') {
        obj.visible = false;
      }

      // Sembunyikan teks statis (Teks_3D_Fauzan_Azima & Huruf_*) agar tidak dobel dengan huruf yang bisa ditendang!
      if (name === 'Teks_3D_Fauzan_Azima' || name.includes('Fauzan_Azima') || name.startsWith('Huruf_')) {
        obj.visible = false;
      }

      // 1. Tanah Gunung PBR cerah & 3D nyata (tanpa vertexColors gelap!)
      if (name === 'Terrain_Gunung' || name.startsWith('Terrain_Gunung')) {
        const applyTerrain = (mesh) => {
          terrainMeshes.push(mesh);
          if (mesh.geometry) {
            const posAttr = mesh.geometry.attributes.position;
            if (posAttr) {
              // Hitung batas tepi Terrain_Gunung agar pinggirannya melandai mulus ke dataran luar (y = 0.02)
              let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
              for (let i = 0; i < posAttr.count; i++) {
                const vx = posAttr.getX(i);
                const vz = posAttr.getZ(i);
                if (vx < minX) minX = vx;
                if (vx > maxX) maxX = vx;
                if (vz < minZ) minZ = vz;
                if (vz > maxZ) maxZ = vz;
              }
              const fadeWidth = 10.0;
              const outerY = 0.02;
              const uvs = new Float32Array(posAttr.count * 2);
              for (let i = 0; i < posAttr.count; i++) {
                const vx = posAttr.getX(i);
                const vy = posAttr.getY(i);
                const vz = posAttr.getZ(i);
                const edgeDist = Math.min(vx - minX, maxX - vx, vz - minZ, maxZ - vz);
                // Hanya landaikan tepi dataran rendah (vy < 3.5) agar tidak memotong/meretakkan lereng gunung tinggi
                if (edgeDist < fadeWidth && vy < 3.5) {
                  const t = Math.max(0, Math.min(1, edgeDist / fadeWidth));
                  const smooth = t * t * (3 - 2 * t);
                  posAttr.setY(i, outerY + (vy - outerY) * smooth);
                }
                uvs[i * 2] = vx * 0.16;
                uvs[i * 2 + 1] = vz * 0.16;
              }
              posAttr.needsUpdate = true;
              mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
              mesh.geometry.attributes.uv.needsUpdate = true;
              mesh.geometry.computeBoundingBox();
              mesh.geometry.computeBoundingSphere();
            }
            mesh.geometry.computeVertexNormals();
          }
          mesh.material = new THREE.MeshStandardMaterial({
            color: new THREE.Color('#ffffff'),
            map: grassMaps.map,
            normalMap: grassMaps.normalMap,
            normalScale: new THREE.Vector2(1.05, 1.05),
            roughnessMap: grassMaps.roughnessMap,
            roughness: 0.88,
            metalness: 0.02,
            side: THREE.DoubleSide,
          });
        };
        if (obj.isMesh) applyTerrain(obj);
        else obj.traverse((c) => { if (c.isMesh) applyTerrain(c); });
      }

      // 2. Air Danau Segara Anak bergerak dengan gelombang 3D nyata!
      if (name === 'Danau_Segara_Anak') {
        const applyWater = (mesh) => {
          lakeMeshRef.current = mesh;
          if (mesh.geometry?.attributes?.position) {
            const pos = mesh.geometry.attributes.position;
            const baseY = new Float32Array(pos.count);
            const uvs = new Float32Array(pos.count * 2);
            for (let i = 0; i < pos.count; i++) {
              baseY[i] = pos.getY(i);
              uvs[i * 2] = pos.getX(i) * 0.12;
              uvs[i * 2 + 1] = pos.getZ(i) * 0.12;
            }
            lakeBaseYRef.current = baseY;
            mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
            mesh.geometry.computeVertexNormals();
          }

          const waterNor = grassMaps.normalMap.clone();
          waterNor.wrapS = THREE.RepeatWrapping;
          waterNor.wrapT = THREE.RepeatWrapping;
          waterNor.repeat.set(4, 4);
          waterNor.needsUpdate = true;
          lakeNormalRef.current = waterNor;

          mesh.material = new THREE.MeshStandardMaterial({
            color: new THREE.Color('#1a7fa3'),
            normalMap: waterNor,
            normalScale: new THREE.Vector2(0.45, 0.45),
            roughness: 0.12,
            metalness: 0.25,
            flatShading: false,
            transparent: true,
            opacity: 0.92,
          });
        };
        if (obj.isMesh) applyWater(obj);
        else obj.traverse((c) => { if (c.isMesh) applyWater(c); });
      }

      // 3. Animasi lidah api ApiUnggun_Pos_1 & ApiUnggun_Pos_2
      if (name === 'ApiUnggun_Pos_1' || name === 'ApiUnggun_Pos_2') {
        obj.traverse((child) => {
          if (child.isMesh && child.name.startsWith('Cone')) {
            const mat = child.material ? child.material.clone() : new THREE.MeshStandardMaterial();
            const isInner = child.name.endsWith('004') || child.name.endsWith('009');
            mat.color = new THREE.Color(isInner ? '#fef08a' : '#f97316');
            mat.emissive = new THREE.Color(isInner ? '#facc15' : '#ea580c');
            mat.emissiveIntensity = isInner ? 2.6 : 1.9;
            child.material = mat;
            child.castShadow = false;
            flames.push({ mesh: child, phase: flames.length * 1.3 });
          }
        });
      }

      // Kumpulkan lampu Shelter agar otomatis MATI saat siang dan MENYALA saat malam
      if (name === 'Shelter_Darurat_Danau') {
        obj.traverse((child) => {
          if (child.isMesh && child.material && (child.material.emissiveIntensity > 0 || (child.material.emissive && child.material.emissive.getHex() !== 0) || child.name.toLowerCase().includes('lampu'))) {
            child.material = child.material.clone();
            lamps.push(child.material);
          }
        });
      }

      // Tinggikan Gerbang Basecamp agar lega dilewati karakter
      if (name === 'Gerbang_Base_Camp') {
        obj.scale.set(1.22, 1.38, 1.22);
      }

      // Perbesar Plang Pos 1, Pos 2, dan Plang Puncak secara proporsional (teks & garis ikut membesar rapi)
      if (name === 'Papan_Pos_1' || name === 'Papan_Pos_2' || name === 'Papan_Jalur_Danau') {
        obj.scale.set(1.85, 1.85, 1.85);
      }

      // Kumpulkan Aset_Lautan_Awan (sembunyikan saat hujan) & Awan_Biasa (gelapkan saat mendung/malam)
      if (name.startsWith('Aset_Lautan_Awan')) {
        seaClouds.push(obj);
      }
      if (name.startsWith('Aset_Awan_Biasa') || name.startsWith('Awan_Biasa')) {
        obj.traverse((child) => {
          if (child.isMesh && child.material) {
            child.material = child.material.clone();
            mapClouds.push(child.material);
          }
        });
      }

      // Hapus/sembunyikan batu bulat Semak_Danau di sekitar shelter & danau sesuai permintaan
      if (name.startsWith('Semak_Danau')) {
        obj.visible = false;
      }

      // 3b. Material PBR realistis untuk Batu (warna bervariasi alami, tidak putih seragam) & Pohon
      const lowName = name.toLowerCase();
      if (lowName.includes('batu')) {
        const rockPalette = ['#575c63', '#6e6559', '#495057', '#7a7267', '#5e646b', '#524b43'];
        let hash = 0;
        for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
        const rockColor = rockPalette[Math.abs(hash) % rockPalette.length];
        obj.traverse((child) => {
          if (child.isMesh && child.material) {
            child.material = new THREE.MeshStandardMaterial({
              color: new THREE.Color(rockColor),
              normalMap: grassMaps.normalMap,
              normalScale: new THREE.Vector2(1.4, 1.4),
              roughnessMap: grassMaps.roughnessMap,
              roughness: 0.94,
              metalness: 0.04,
            });
          }
        });
      } else if (lowName.includes('cemara') || lowName.includes('pinus') || lowName.includes('kiara') || lowName.includes('pohon')) {
        obj.traverse((child) => {
          if (child.isMesh && child.material && child.material.color) {
            const c = child.material.color;
            const isTrunk = c.r > c.g * 1.05 || child.name.toLowerCase().includes('batang') || child.name.toLowerCase().includes('cylinder');
            const mat = child.material.clone();
            if (isTrunk) {
              mat.color = new THREE.Color('#4a3423');
              mat.roughness = 0.95;
            } else {
              mat.color = lowName.includes('kiara') ? new THREE.Color('#2d5a27') : new THREE.Color('#1f4d36');
              mat.roughness = 0.86;
              treeFoliage.push({
                mesh: child,
                baseRotX: child.rotation.x,
                baseRotZ: child.rotation.z,
                phase: (treeFoliage.length * 0.73) % (Math.PI * 2),
              });
            }
            mat.normalMap = grassMaps.normalMap;
            mat.normalScale = new THREE.Vector2(0.55, 0.55);
            mat.metalness = 0.02;
            child.material = mat;
          }
        });
      }

      // Geser bangku & meja pengunjung Warung ke sebelah kanan (+1.65) agar tas carrier karakter tidak menghalangi layar proyek di HP/desktop!
      if (
        name === 'Bangku_Pengunjung' ||
        name === 'Meja_Pengunjung' ||
        name.startsWith('Kaki_Bangku_') ||
        name.startsWith('Kaki_Meja_')
      ) {
        if (obj.userData.baseX === undefined) {
          obj.userData.baseX = obj.position.x;
        }
        obj.position.x = obj.userData.baseX + 1.65;
      }

      // Kumpulkan teks ukiran di 6 tenda Pos 1 agar otomatis MENYALA saat karakter mendekat/melewati tenda!
      if (name.startsWith('Ukiran_Tenda_Pos1_')) {
        if (!obj.userData.baseScale) {
          obj.userData.baseScale = obj.scale.clone();
        }
        // Perbesar tulisan pengalaman ~18% agar lebih jelas terbaca namun tetap pas di bidang tenda
        obj.scale.copy(obj.userData.baseScale).multiplyScalar(1.18);
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        obj.traverse((child) => {
          if (child.isMesh && child.material) {
            const mat = child.material.clone();
            mat.emissive = new THREE.Color('#fde047');
            mat.emissiveIntensity = 0;
            child.material = mat;
            tentTexts.push({ mat, x: wp.x, z: wp.z });
          }
        });
      }

      // Pasang shader rumput: akar tetap menancap di tanah, ujung bergoyang angin lembut, & meninggalkan bekas injakan (trail)!
      if (name.startsWith('Rumput_') || name.startsWith('Rumpun_Alang')) {
        obj.traverse((child) => {
          if (child.isMesh && child.material) {
            const mat = child.material.clone();
            mat.onBeforeCompile = (shader) => {
              shader.uniforms.uTime = grassUniformsRef.current.uTime;
              shader.uniforms.uWind = grassUniformsRef.current.uWind;
              shader.uniforms.uTrail = grassUniformsRef.current.uTrail;
              shader.vertexShader =
                `uniform float uTime;\nuniform float uWind;\nuniform vec3 uTrail[24];\n` +
                shader.vertexShader.replace(
                  '#include <begin_vertex>',
                  `#include <begin_vertex>
                   // Gunakan local position.y & uv.y agar SEMUA jenis rumput (Rumput_* & Rumpun_Alang*) rebah terinjak!
                   float tip = clamp(max(uv.y, position.y * 1.25), 0.0, 1.0);
                   vec4 wPos = modelMatrix * vec4(transformed, 1.0);

                   float trample = 0.0;
                   vec2 pushDir = vec2(0.0);
                   for (int i = 0; i < 24; i++) {
                     vec3 tp = uTrail[i];
                     if (tp.z > 0.01) {
                       vec2 diff = wPos.xz - tp.xy;
                       float d = length(diff);
                       if (d < 1.15) {
                         float f = (1.0 - d / 1.15) * tp.z;
                         if (f > trample) {
                           trample = f;
                           pushDir = d > 0.01 ? diff / d : vec2(1.0, 0.0);
                         }
                       }
                     }
                   }
                   if (trample > 0.001) {
                     transformed.y -= trample * tip * 0.48;
                     transformed.x += pushDir.x * trample * tip * 0.24;
                     transformed.z += pushDir.y * trample * tip * 0.24;
                   }`
                );
            };
            child.material = mat;
          }
        });
      }

      // Pasang layar proyek langsung pada mesh Dinding_Belakang + buat UV planar rapi agar gambar tampil 100% pas!
      if (name === 'Dinding_Belakang') {
        obj.traverse((child) => {
          if (child.isMesh && child.geometry) {
            child.geometry.computeBoundingBox();
            const bb = child.geometry.boundingBox;
            const posAttr = child.geometry.attributes.position;
            if (bb && posAttr) {
              const dx = Math.max(bb.max.x - bb.min.x, 0.001);
              const dy = Math.max(bb.max.y - bb.min.y, 0.001);
              const uvs = new Float32Array(posAttr.count * 2);
              for (let i = 0; i < posAttr.count; i++) {
                uvs[i * 2] = (posAttr.getX(i) - bb.min.x) / dx;
                uvs[i * 2 + 1] = (posAttr.getY(i) - bb.min.y) / dy;
              }
              child.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
              child.geometry.attributes.uv.needsUpdate = true;
            }
            const mat = new THREE.MeshBasicMaterial({ map: warungScreenTexture });
            child.material = mat;
            warungScreenMatRef.current = mat;
          }
        });
      }

      // Simpan referensi tombol gantung < dan > di Warung agar bisa berayun fleksibel saat diklik/ditekan!
      if (name === 'Tombol_Prev_Kopi') {
        if (obj.userData.baseRotX === undefined) obj.userData.baseRotX = obj.rotation.x;
        prevBtnRef.current = obj;
      }
      if (name === 'Tombol_Next_Kopi') {
        if (obj.userData.baseRotX === undefined) obj.userData.baseRotX = obj.rotation.x;
        nextBtnRef.current = obj;
      }

      // Kumpulkan pintu lingkaran tenda (Pintu_Tenda_Pos1/2_*) dari map-porto.glb terbaru agar membuka & menutup rapat!
      if (/^Pintu_Tenda_Pos[12]_\d+$/.test(name)) {
        tentDoors.push({
          obj,
          baseScaleX: obj.scale.x,
        });
      }

      // Kumpulkan resleting tenda Pos 1 & Pos 2 agar otomatis terbuka saat orang masuk/keluar tenda!
      if (name.startsWith('Tenda_Resleting_Puller_') || name.startsWith('Tenda_Resleting_Tengah_')) {
        tentZippers.push({ obj, baseY: obj.position.y, baseScaleY: obj.scale.y });
      }

      // Perbesar ukuran semua tenda agar lebih proporsional & lega
      if (name.match(/^Tenda_Pos[12]_\d+$/)) {
        obj.scale.set(1.45, 1.45, 1.45);
      }

      // 4. Collider lengkap (termasuk Aset_Kiara, Semak_Danau, Rumpun_Alang, Aset_Mancing_Danau, Plang Shelter, Tenda, dll.)
      const low = name.toLowerCase();
      if (
        name.match(/^Tenda_Pos[12]_\d+$/) ||
        name.startsWith('Tenda_Kanopi_') ||
        name.startsWith('Tenda_Tali_') ||
        name.startsWith('Tenda_Tiang_') ||
        low.includes('batu') ||
        low.includes('cemara') ||
        low.includes('kiara') ||
        low.includes('pohon') ||
        low.includes('pinus') ||
        low.includes('tree') ||
        name === 'Aset_Mancing_Danau' ||
        (name.startsWith('Papan_') && !name.includes('Gerbang') && !name.includes('Nama_Warung')) ||
        name.startsWith('Teks_Plang_Shelter3') ||
        name.startsWith('Tempat_Duduk') ||
        name.startsWith('Batang_') ||
        name === 'Warung_Nyak_John' ||
        name === 'Bangku_Pengunjung' ||
        name === 'Meja_Pengunjung' ||
        name === 'Shelter_Darurat_Danau' ||
        name === 'Gazebo_Basecamp' ||
        name.startsWith('ApiUnggun_Pos_') ||
        /^Tugu_Puncak_(Instagram|Email|GitHub|LinkedIn|Browser|X|Threads|\d+)$/i.test(name) ||
        name === 'Bendera_Puncak'
      ) {
        obj.updateWorldMatrix(true, false);
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        const radius = name === 'Warung_Nyak_John' || name === 'Shelter_Darurat_Danau'
          ? 2.8
          : name === 'Bangku_Pengunjung' || name === 'Meja_Pengunjung'
            ? 0.85
            : name === 'Gazebo_Basecamp'
            ? 1.75
            : name.startsWith('Tenda_Kanopi_')
              ? 1.18
              : name.startsWith('Tenda_Tali_')
                ? 0.48
                : name.startsWith('Tenda_Tiang_')
                  ? 0.35
                  : name.startsWith('Tenda_')
                    ? 1.42
                    : /^Tugu_Puncak_/i.test(name)
                      ? 0.48
                      : name === 'Bendera_Puncak'
                        ? 0.32
              : name === 'Papan_Pos_1' || name === 'Papan_Pos_2' || name === 'Papan_Jalur_Danau'
                ? 1.35
                : name.startsWith('Papan_') || name.startsWith('Teks_Plang_Shelter3')
                  ? 0.62
                : name.startsWith('Semak_Danau') || name.startsWith('Rumpun_Alang')
                  ? 0.75
                  : name === 'Aset_Mancing_Danau'
                    ? 1.15
                    : low.includes('batu')
                      ? 1.25
                      : low.includes('cemara_danau')
                        ? 1.32
                        : low.includes('cemara') || low.includes('pinus')
                          ? 1.65
                          : low.includes('kiara') || low.includes('pohon') || low.includes('tree')
                            ? 1.45
                            : 1.3;
        colliders.push({ x: wp.x, z: wp.z, radius, tag: low });
      }
    });

    // Collider 4 tiang Gerbang_Base_Camp (bagian tengah tetap lega untuk dilewati)
    colliders.push({ x: -2.4, z: 64.9, radius: 0.55, tag: 'gate' });
    colliders.push({ x: 2.4, z: 64.9, radius: 0.55, tag: 'gate' });
    colliders.push({ x: -2.4, z: 63.1, radius: 0.55, tag: 'gate' });
    colliders.push({ x: 2.4, z: 63.1, radius: 0.55, tag: 'gate' });

    // Collider batang kayu duduk & NPC di Pos 2 saja (bekas api unggun lama Pos 1 di z=32 sudah dihapus!)
    colliders.push({ x: 27.2, z: -13.5, radius: 0.65, tag: 'npc' });
    // Collider Penjaga Shelter agar karakter tidak menembus saat berdiri di depan Mading MAP
    colliders.push({ x: 15.52, z: -73.78, radius: 0.65, tag: 'npc' });

    fireConesRef.current = flames;
    shelterLampsRef.current = lamps;
    seaCloudsRef.current = seaClouds;
    mapCloudsRef.current = mapClouds;
    tentTextsRef.current = tentTexts;
    tentZippersRef.current = tentZippers;
    tentDoorsRef.current = tentDoors;
    treeFoliageRef.current = treeFoliage;
    terrainMeshRef.current = terrainMeshes;
    mapCollidersRef.current = colliders;
  }, [scene, grassMaps, terrainMeshRef, mapCollidersRef]);

  // Perbarui tekstur proyek pada Dinding_Belakang + picu animasi transisi halus setiap ganti slide!
  useEffect(() => {
    if (!warungScreenMatRef.current) return;
    warungScreenMatRef.current.map = warungScreenTexture;
    warungScreenMatRef.current.needsUpdate = true;
    warungSlideAnimRef.current = 0.0;
  }, [warungScreenTexture]);

  // Dukungan keyboard: tombol Panah Kiri / < dan Panah Kanan / > untuk geser proyek saat di Warung Nyak John!
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!hikerPosRef?.current?.isSitting) return;
      if (e.code === 'ArrowRight' || e.key === '>' || e.key === '.') {
        nextSwingRef.current.vel = -8.5;
        setWarungProjIdx((i) => (i + 1) % PROJECTS.length);
      } else if (e.code === 'ArrowLeft' || e.key === '<' || e.key === ',') {
        prevSwingRef.current.vel = -8.5;
        setWarungProjIdx((i) => (i - 1 + PROJECTS.length) % PROJECTS.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hikerPosRef]);

  // Matikan lampu shelter saat siang, nyalakan saat malam
  useEffect(() => {
    shelterLampsRef.current.forEach((mat) => {
      mat.emissiveIntensity = isNight ? 2.6 : 0.0;
      mat.needsUpdate = true;
    });
  }, [isNight]);

  // Sembunyikan lautan awan saat hujan & sesuaikan warna awan map dengan cuaca (mendung/malam/cerah)
  useEffect(() => {
    seaCloudsRef.current.forEach((obj) => {
      obj.visible = !isRainy;
    });
    const cloudHex = isRainy ? '#5c6675' : isNight ? '#2b3447' : '#ffffff';
    mapCloudsRef.current.forEach((mat) => {
      mat.color = new THREE.Color(cloudHex);
      mat.needsUpdate = true;
    });
  }, [isRainy, isNight]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    for (let i = 0; i < fireConesRef.current.length; i++) {
      const f = fireConesRef.current[i];
      // Matikan lidah api saat hujan turun!
      f.mesh.visible = !isRainy;
      if (!isRainy) {
        const fy = 0.82 + Math.sin(t * 11 + f.phase) * 0.24 + Math.cos(t * 17 + f.phase) * 0.1;
        const fxz = 0.9 + Math.cos(t * 9 + f.phase) * 0.12;
        f.mesh.scale.set(fxz, fy, fxz);
        f.mesh.rotation.y = t * 1.6 + f.phase;
      }
    }

    // Animasi goyang daun seluruh pohon (sepoi-sepoi saat cerah/malam, lebih kencang saat hujan!)
    const swayAmp = isRainy ? 0.095 : 0.048;
    const swaySpd = isRainy ? 3.4 : 1.7;
    for (let i = 0; i < treeFoliageRef.current.length; i++) {
      const f = treeFoliageRef.current[i];
      f.mesh.rotation.z = f.baseRotZ + Math.sin(t * swaySpd + f.phase) * swayAmp;
      f.mesh.rotation.x = f.baseRotX + Math.cos(t * (swaySpd * 0.85) + f.phase) * (swayAmp * 0.65);
    }

    // Animasi transisi fade-in halus saat ganti slide proyek di Warung Nyak John
    if (warungSlideAnimRef.current < 1.0 && warungScreenMatRef.current) {
      warungSlideAnimRef.current = Math.min(1.0, warungSlideAnimRef.current + dt * 4.2);
      const ease = 0.25 + 0.75 * (1 - Math.pow(1 - warungSlideAnimRef.current, 3));
      warungScreenMatRef.current.color.setRGB(ease, ease, ease);
    }

    // Picu pintu tenda terbuka selama 3.8 detik saat hujan mulai/reda, lalu langsung tutup rapat kembali ke posisi awal!
    if (isRainy !== prevRainyForDoorsRef.current) {
      prevRainyForDoorsRef.current = isRainy;
      doorOpenTimerRef.current = 3.8;
    }
    if (doorOpenTimerRef.current > 0) {
      doorOpenTimerRef.current = Math.max(0, doorOpenTimerRef.current - dt);
    }
    const doorsOpen = doorOpenTimerRef.current > 0;

    // Animasi ayunan fleksibel (pendulum teredam) seperti ditoyor saat tombol < atau > di Warung diklik!
    [
      [prevBtnRef.current, prevSwingRef.current],
      [nextBtnRef.current, nextSwingRef.current],
    ].forEach(([btn, sw]) => {
      if (!btn) return;
      if (Math.abs(sw.angle) > 0.0005 || Math.abs(sw.vel) > 0.0005) {
        const acc = -48 * sw.angle - 5.2 * sw.vel;
        sw.vel += acc * dt;
        sw.angle += sw.vel * dt;
        btn.rotation.x = (btn.userData.baseRotX || 0) + sw.angle;
      }
    });

    // Animasi pintu oval kiri & kanan tenda membuka mulus ke tepi oval (scale.x) & menutup 100% rapat kembali!
    for (let i = 0; i < tentDoorsRef.current.length; i++) {
      const d = tentDoorsRef.current[i];
      const targetScaleX = doorsOpen ? d.baseScaleX * 0.08 : d.baseScaleX;
      d.obj.scale.x += (targetScaleX - d.obj.scale.x) * Math.min(1, dt * 6.5);
      if (!doorsOpen && Math.abs(d.obj.scale.x - d.baseScaleX) < 0.005) {
        d.obj.scale.x = d.baseScaleX;
      }
    }

    // Animasi resleting tenda terbuka halus saat pintu sedang terbuka, lalu kembali 100% rapat!
    for (let i = 0; i < tentZippersRef.current.length; i++) {
      const z = tentZippersRef.current[i];
      const targetScale = doorsOpen ? z.baseScaleY * 0.05 : z.baseScaleY;
      z.obj.scale.y += (targetScale - z.obj.scale.y) * Math.min(1, dt * 6.5);
      if (!doorsOpen && Math.abs(z.obj.scale.y - z.baseScaleY) < 0.005) {
        z.obj.scale.y = z.baseScaleY;
      }
    }

    // Update shader rumput: rekam jejak injakan kaki (24 titik yang membekas & perlahan bangkit lagi dalam ~8 detik!)
    grassUniformsRef.current.uTime.value = t;
    grassUniformsRef.current.uWind.value = isRainy ? 0.12 : 1.0;
    const trail = grassUniformsRef.current.uTrail.value;
    for (let i = 0; i < trail.length; i++) {
      if (trail[i].z > 0) trail[i].z = Math.max(0, trail[i].z - dt * 0.12);
    }
    if (hikerPosRef?.current) {
      const hx = hikerPosRef.current.x;
      const hz = hikerPosRef.current.z;
      if (Math.hypot(hx - lastTrailPosRef.current.x, hz - lastTrailPosRef.current.y) > 0.45) {
        trail[trailCursorRef.current].set(hx, hz, 1.0);
        trailCursorRef.current = (trailCursorRef.current + 1) % trail.length;
        lastTrailPosRef.current.set(hx, hz);
      }
    }

    // Sesuaikan warna & nyala teks Ukiran_Tenda_Pos1_* dengan cuaca (siang gelap kontras, malam menyala terang!)
    if (hikerPosRef?.current && tentTextsRef.current.length > 0) {
      const hx = hikerPosRef.current.x;
      const hz = hikerPosRef.current.z;
      for (let i = 0; i < tentTextsRef.current.length; i++) {
        const tt = tentTextsRef.current[i];
        const d = Math.hypot(hx - tt.x, hz - tt.z);
        const isNear = d < 6.5;
        if (isNight) {
          tt.mat.color.set('#ffffff');
          tt.mat.emissive.set('#fde047');
          const targetGlow = isNear ? 2.4 : 0.65;
          tt.mat.emissiveIntensity += (targetGlow - tt.mat.emissiveIntensity) * Math.min(1, dt * 8);
        } else {
          tt.mat.color.set(isNear ? '#0f172a' : '#1e293b');
          tt.mat.emissive.set('#000000');
          tt.mat.emissiveIntensity += (0 - tt.mat.emissiveIntensity) * Math.min(1, dt * 8);
        }
      }
    }

    // Animasi gelombang riak air nyata pada permukaan Danau Segara Anak!
    if (lakeNormalRef.current) {
      lakeNormalRef.current.offset.x += dt * 0.08;
      lakeNormalRef.current.offset.y += dt * 0.06;
    }
    if (lakeMeshRef.current && lakeBaseYRef.current) {
      const pos = lakeMeshRef.current.geometry.attributes.position;
      const baseY = lakeBaseYRef.current;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const wave = Math.sin(vx * 0.45 + t * 2.2) * 0.09 + Math.cos(vz * 0.5 - t * 1.8) * 0.07;
        pos.setY(i, baseY[i] + wave);
      }
      pos.needsUpdate = true;
    }
  });

  const handlePointerClick = (e) => {
    let curr = e.object;
    while (curr) {
      const name = curr.name || '';
      if (
        name === 'Papan_Informasi_Shelter' ||
        name === 'Mading_Papan' ||
        name === 'Mading_Bingkai' ||
        name === 'Teks_Plang_Mading_MAP' ||
        name.includes('Mading')
      ) {
        e.stopPropagation();
        onOpenMap();
        return;
      }
      // Tombol 3D < dan > di Warung Nyak John untuk geser proyek kiri/kanan + ayunan fleksibel!
      if (name.startsWith('Tombol_Prev_Kopi')) {
        e.stopPropagation();
        prevSwingRef.current.vel = -8.5;
        setWarungProjIdx((i) => (i - 1 + PROJECTS.length) % PROJECTS.length);
        return;
      }
      if (name.startsWith('Tombol_Next_Kopi')) {
        e.stopPropagation();
        nextSwingRef.current.vel = -8.5;
        setWarungProjIdx((i) => (i + 1) % PROJECTS.length);
        return;
      }
      // Klik papan Mading MAP sendiri tidak keluar dari Mading (harus klik di luar Mading)
      if (
        hikerPosRef?.current?.focusCam &&
        !hikerPosRef.current.isSitting &&
        /mading|peta3d|poster|map_porto/i.test(name)
      ) {
        e.stopPropagation();
        return;
      }
      // Klik Dinding_Belakang Warung (layar proyek) langsung buka link web/proyek yang sedang tampil!
      if (name === 'Dinding_Belakang') {
        e.stopPropagation();
        const url = PROJECTS[warungProjIdx]?.liveUrl || PROJECTS[warungProjIdx]?.repoUrl;
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
        return;
      }
      if (name === 'Warung_Nyak_John') {
        e.stopPropagation();
        onSelectProject(PROJECTS[warungProjIdx]);
        return;
      }
      const mPos1 = name.match(/^Tenda_Pos1_(\d+)/);
      if (mPos1) {
        e.stopPropagation();
        onSelectExperience(EXPERIENCES[(parseInt(mPos1[1], 10) - 1) % EXPERIENCES.length]);
        return;
      }
      const mPos2 = name.match(/^Tenda_Pos2_(\d+)/);
      if (mPos2) {
        e.stopPropagation();
        onSelectProject(PROJECTS[(parseInt(mPos2[1], 10) - 1) % PROJECTS.length]);
        return;
      }
      const mTugu = name.match(/^Tugu_Puncak_(Instagram|Email|GitHub|LinkedIn|Browser|X|Threads|\d+)/i);
      if (mTugu) {
        e.stopPropagation();
        const key = mTugu[1].toLowerCase();
        const social = /^\d+$/.test(key)
          ? SOCIAL_LINKS[(parseInt(key, 10) - 1) % SOCIAL_LINKS.length]
          : SOCIAL_LINKS.find((s) => s.id === key);
        if (social?.url) {
          if (social.url.startsWith('mailto:')) {
            window.location.href = social.url;
          } else {
            window.open(social.url, '_blank', 'noopener,noreferrer');
          }
        }
        return;
      }
      curr = curr.parent;
    }

    // Jika sedang zoom-in di Warung atau Mading dan user klik area luar (tanah/pohon/dll), langsung keluar rapi!
    if (hikerPosRef?.current?.focusCam) {
      if (hikerPosRef.current.isSitting) {
        hikerPosRef.current.isSitting = false;
        hikerPosRef.current.focusCam = null;
        hikerPosRef.current.z = Math.max(hikerPosRef.current.z, -13.45);
        onSelectProject(null);
      } else {
        hikerPosRef.current.focusCam = null;
        if (onCloseMap) onCloseMap();
      }
    }
  };

  return (
    <group>
      {/* Hamparan rumput PBR tak terbatas di luar map */}
      <InfiniteOuterGrass hikerPosRef={hikerPosRef} grassMaps={grassMaps} />

      {/* Huruf "FAUZAN AZIMA" digeser ke depan-kanan di luar lingkaran awal */}
      {hikerPosRef && (
        <KickableNameLetters
          hikerPosRef={hikerPosRef}
          mapCollidersRef={mapCollidersRef}
          terrainMeshRef={terrainMeshRef}
          origin={[7.5, 1.0, 58.0]}
        />
      )}

      <primitive
        object={scene}
        onClick={handlePointerClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          let curr = e.object;
          let isInteractive = false;
          while (curr) {
            const n = curr.name || '';
            if (
              n === 'Dinding_Belakang' ||
              n.startsWith('Tombol_Prev_Kopi') ||
              n.startsWith('Tombol_Next_Kopi') ||
              /^Tugu_Puncak_(Instagram|Email|GitHub|LinkedIn|Browser|X|Threads|\d+)/i.test(n) ||
              /mading|peta3d|poster|map_porto/i.test(n)
            ) {
              isInteractive = true;
              break;
            }
            curr = curr.parent;
          }
          document.body.style.cursor = isInteractive ? 'pointer' : 'auto';
        }}
        onPointerOut={(e) => {
          if (e.intersections.length === 0) {
            document.body.style.cursor = 'auto';
          }
        }}
      />

      <FireEffects position={[-26, 4.74, 20.88]} isNight={isNight} isRainy={isRainy} />
      <FireEffects position={[29, 9.2, -13.5]} isNight={isNight} isRainy={isRainy} />
      <AnimatedSummitFlag position={[-6, 24.5, -61]} isRainy={isRainy} />

      {/* Prompt Berlian Ala Bruno Simon di Warung Nyak John (PROJECTS ◆↵) — jalan dulu ke bangku lalu duduk & zoom-in! */}
      <BrunoDiamondPrompt
        position={[10.0, 12.15, -15.6]}
        label="PROJECTS"
        hikerPosRef={hikerPosRef}
        triggerRadius={5.6}
        onTrigger={() => {
          if (hikerPosRef?.current) {
            hikerPosRef.current.autoWalkTo = {
              x: 11.65,
              z: -14.61,
              yaw: Math.PI + 0.32,
              sitOnArrive: true,
              focusCam: {
                pos: [10.0, 10.95, -15.2],
                look: [10.0, 10.85, -18.78],
              },
            };
          }
          onSelectProject(PROJECTS[warungProjIdx]);
        }}
      />

      {/* Prompt Berlian Ala Bruno Simon di Mading Basecamp (MAP ◆↵) — jalan dulu ke depan mading lalu berdiri & zoom-in! */}
      <BrunoDiamondPrompt
        position={[-10.6, 3.4, 62.8]}
        label="MAP"
        hikerPosRef={hikerPosRef}
        triggerRadius={5.2}
        onTrigger={() => {
          if (hikerPosRef?.current) {
            hikerPosRef.current.autoWalkTo = {
              x: -12.0,
              z: 64.7,
              yaw: Math.PI - 0.35,
              sitOnArrive: false,
              focusCam: {
                pos: [-11.05, 2.44, 64.85],
                look: [-11.05, 2.38, 62.8],
              },
            };
          }
          onOpenMap();
        }}
      />

      {/* Prompt Berlian Hitam Ala Bruno Simon di 7 Tugu Media Sosial & Portofolio Puncak (muncul saat didekati, klik / Enter langsung buka link!) */}
      {[
        { pos: [-7.97, 27.6, -57.81], id: 'instagram' },
        { pos: [-1.53, 27.6, -62.58], id: 'email' },
        { pos: [-9.31, 27.6, -59.87], id: 'github' },
        { pos: [-3.10, 27.6, -64.47], id: 'linkedin' },
        { pos: [-7.80, 27.6, -64.32], id: 'browser' },
        { pos: [-5.48, 27.6, -65.13], id: 'x' },
        { pos: [-9.25, 27.6, -62.33], id: 'threads' },
      ].map(({ pos, id }) => {
        const social = SOCIAL_LINKS.find((s) => s.id === id);
        if (!social) return null;
        return (
          <BrunoDiamondPrompt
            key={social.id}
            position={pos}
            label={social.label}
            hikerPosRef={hikerPosRef}
            triggerRadius={2.6}
            onTrigger={() => {
              if (social.url.startsWith('mailto:')) {
                window.location.href = social.url;
              } else {
                window.open(social.url, '_blank', 'noopener,noreferrer');
              }
            }}
          />
        );
      })}

      {/* Prompt MAP di Shelter sudah dihapus karena Mading sudah dipindah ke Basecamp */}

      {isNight && (
        <>
          <pointLight position={[10, 11.5, -16.5]} color="#fbbf24" intensity={6} distance={18} />
          {/* Lampu penerangan diarahkan ke Papan Informasi / Mading MAP agar Shelter cukup 1 lampu depan */}
          <pointLight position={[19.25, 17.6, -75.4]} color="#fde68a" intensity={4.5} distance={14} />
          <pointLight position={[-6, 27, -61]} color="#facc15" intensity={5} distance={20} />
        </>
      )}

      {/* Penjaga Warung Nyak John berdiri di perbatasan Pintu_Warung_Kanan agar 100% tidak menghalangi layar proyek */}
      <Suspense fallback={null}>
        <MixamoWarungKeeper position={[11.42, 9.2, -17.55]} rotationY={-0.45} />
      </Suspense>
      {/* Penjaga Shelter berdiri tepat lurus di tengah tangga kayu pintu Shelter (0% menyenggol kusen/dinding kanan!) */}
      <Suspense fallback={null}>
        <MixamoShelterKeeper
          idlePos={[12.7, 15.46, -75.9]}
          doorPos={[14.0, 15.46, -76.9]}
          shelterPos={[15.4, 15.46, -77.9]}
          rotationY={-0.92}
          isRainy={isRainy}
        />
      </Suspense>
      {/* 6 Karakter Mixamo Pos 1 (lewat koridor tengah x=-26 + collider dinamis agar tidak tembus dengan David!) */}
      <Suspense fallback={null}>
        <MixamoPos1Camper name="Leonard" position={[-28.0, 4.74, 21.8]} aisleX={-26.0} tentPos={[-30.6, 4.75, 36.06]} rotationY={2.2} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>
      <Suspense fallback={null}>
        <MixamoPos1Camper name="Remy" position={[-28.0, 4.74, 20.0]} aisleX={-26.0} tentPos={[-30.6, 4.75, 30.86]} rotationY={1.3} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>
      <Suspense fallback={null}>
        <MixamoPos1Camper name="James" position={[-26.5, 4.74, 18.8]} aisleX={-26.0} tentPos={[-30.6, 4.75, 25.66]} rotationY={0.25} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>
      <Suspense fallback={null}>
        <MixamoPos1Camper name="Bryce" position={[-25.1, 4.74, 18.9]} aisleX={-26.0} tentPos={[-21.4, 4.75, 25.66]} rotationY={-0.35} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>
      <Suspense fallback={null}>
        <MixamoPos1Camper name="Brian" position={[-24.0, 4.74, 20.0]} aisleX={-26.0} tentPos={[-21.4, 4.75, 30.86]} rotationY={-1.3} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>
      <Suspense fallback={null}>
        <MixamoPos1Camper name="Sophie" position={[-24.0, 4.74, 21.8]} aisleX={-26.0} tentPos={[-21.4, 4.75, 36.06]} rotationY={-2.2} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>

      {/* 3 Karakter Mixamo Pos 2 (duduk tepat di tengah batang kayu Batang_Pohon_Pos2_3, _2, _1 menghadap api unggun) */}
      <Suspense fallback={null}>
        <MixamoPos1Camper name="Leonard" position={[27.34, 9.2, -15.16]} tentPos={[23.4, 9.2, -14.9]} rotationY={0.785} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>
      <Suspense fallback={null}>
        <MixamoPos1Camper name="Bryce" position={[29.61, 9.2, -15.77]} tentPos={[26.55, 9.2, -18.58]} rotationY={-0.26} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>
      <Suspense fallback={null}>
        <MixamoPos1Camper name="Sophie" position={[31.27, 9.2, -14.11]} tentPos={[34.6, 9.2, -14.95]} rotationY={-1.31} isRainy={isRainy} mapCollidersRef={mapCollidersRef} />
      </Suspense>
    </group>
  );
}

useGLTF.preload(assetUrl('/map-porto.glb'));
useGLTF.preload(assetUrl('/assets/models/03_pendaki_memanggang_jagung.glb'));
