import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight, LANDMARKS } from '../utils/terrain';
import { updateDynamicCollider } from '../utils/worldLayout';
import { EXPERIENCES } from '../data/portfolioData';

// Api unggun memakai aset 04_api_unggun.glb + animasi nyala api & partikel bara
function Campfire({ position, isNight }) {
  const { scene } = useGLTF('/assets/models/04_api_unggun.glb');
  const lightRef = useRef();
  const emberRefs = useRef([]);

  const { fireScene, orangeFlame, yellowFlame } = useMemo(() => {
    const clone = scene.clone(true);
    let oFlame = null;
    let yFlame = null;
    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name === 'orange_flame') {
          oFlame = obj;
          obj.material = obj.material.clone();
          obj.material.emissive = new THREE.Color('#ea580c');
          obj.material.emissiveIntensity = 1.6;
        }
        if (obj.name === 'yellow_flame') {
          yFlame = obj;
          obj.material = obj.material.clone();
          obj.material.emissive = new THREE.Color('#facc15');
          obj.material.emissiveIntensity = 2.0;
        }
      }
    });
    return { fireScene: clone, orangeFlame: oFlame, yellowFlame: yFlame };
  }, [scene]);

  const embers = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        angle: (i / 10) * Math.PI * 2,
        radius: 0.15 + (i % 3) * 0.12,
        speed: 0.9 + (i % 4) * 0.35,
        offset: i * 0.7,
      })),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (orangeFlame) {
      orangeFlame.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.cos(t * 7) * 0.08, 0.9 + Math.sin(t * 11) * 0.16);
    }
    if (yellowFlame) {
      yellowFlame.scale.set(1 + Math.cos(t * 10) * 0.09, 1 + Math.sin(t * 8) * 0.09, 0.9 + Math.cos(t * 13) * 0.18);
    }
    if (lightRef.current) {
      const baseInt = isNight ? 5.2 : 2.2;
      lightRef.current.intensity = baseInt + Math.sin(t * 13) * 0.6;
    }
    embers.forEach((e, idx) => {
      const mesh = emberRefs.current[idx];
      if (!mesh) return;
      const life = ((t * e.speed + e.offset) % 1.8) / 1.8;
      mesh.position.set(
        Math.cos(e.angle + t * 1.5) * e.radius * (1 + life),
        0.55 + life * 2.3,
        Math.sin(e.angle + t * 1.5) * e.radius * (1 + life)
      );
      mesh.scale.setScalar(Math.max(0.01, (1 - life) * 0.075));
    });
  });

  return (
    <group position={position}>
      <group rotation={[-Math.PI / 2, 0, 0]} scale={1.15}>
        <primitive object={fireScene} />
      </group>

      {embers.map((_, idx) => (
        <mesh key={idx} ref={(el) => (emberRefs.current[idx] = el)}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      ))}

      <pointLight
        ref={lightRef}
        position={[0, 1.3, 0]}
        color="#fb923c"
        distance={isNight ? 18 : 10}
        intensity={isNight ? 5.2 : 2.2}
      />
    </group>
  );
}

// Bangku Batang Kayu di dekat Api Unggun
function LogBench({ position, rotationY = 0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.26, 1.85, 8]} />
        <meshStandardMaterial color="#7f5539" roughness={0.9} />
      </mesh>
      <mesh position={[-0.62, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.28, 6]} />
        <meshStandardMaterial color="#582f0e" />
      </mesh>
      <mesh position={[0.62, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.28, 6]} />
        <meshStandardMaterial color="#582f0e" />
      </mesh>
    </group>
  );
}

// Tenda Pengalaman memakai aset 05_tenda.glb
function ExperienceTent({ exp, basePos, hikerPosRef, onSelectExperience, isNight }) {
  const { scene } = useGLTF('/assets/models/05_tenda.glb');
  const [hovered, setHovered] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const boardRef = useRef();

  const x = basePos[0] + exp.offset[0];
  const z = basePos[2] + exp.offset[1];
  const y = getTerrainHeight(x, z);

  const tentScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          const mat = obj.material.clone();
          if (obj.name === 'green_dome_tent') {
            mat.color.set(exp.tentColor);
          }
          obj.material = mat;
        }
      }
    });
    return clone;
  }, [scene, exp.tentColor]);

  useFrame(({ clock }) => {
    const dist = Math.hypot(hikerPosRef.current.x - x, hikerPosRef.current.z - z);
    const nearNow = dist < 4.8;
    if (nearNow !== isNear) setIsNear(nearNow);

    if (boardRef.current) {
      const targetY = nearNow || hovered ? 3.2 + Math.sin(clock.getElapsedTime() * 3) * 0.08 : 3.0;
      boardRef.current.position.y += (targetY - boardRef.current.position.y) * 0.12;
    }
  });

  const active = hovered || isNear;

  return (
    <group
      position={[x, y, z]}
      rotation={[0, exp.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelectExperience(exp);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Model 05_tenda.glb (Z-up -> Y-up) */}
      <group rotation={[-Math.PI / 2, 0, 0]} scale={1.55}>
        <primitive object={tentScene} />
      </group>

      {isNight && (
        <pointLight position={[0, 1.1, 0.4]} color="#fbbf24" intensity={2.2} distance={8} />
      )}

      {/* Papan Pengalaman di atas tenda */}
      <group ref={boardRef} position={[0, 3.0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[3.5, 1.32, 0.14]} />
          <meshStandardMaterial
            color={active ? '#0f172a' : '#1e293b'}
            roughness={0.45}
            emissive={active ? exp.accentColor : '#000000'}
            emissiveIntensity={active ? 0.2 : 0}
          />
        </mesh>
        <mesh position={[0, 0.59, 0.08]}>
          <boxGeometry args={[3.26, 0.09, 0.04]} />
          <meshStandardMaterial
            color={exp.accentColor}
            emissive={exp.accentColor}
            emissiveIntensity={active || isNight ? 0.6 : 0.1}
          />
        </mesh>

        <Text position={[0, 0.36, 0.09]} fontSize={0.16} color={exp.accentColor} anchorX="center" anchorY="middle" fontWeight="bold">
          {exp.period}
        </Text>
        <Text position={[0, 0.05, 0.09]} fontSize={0.23} color="#ffffff" anchorX="center" anchorY="middle" fontWeight="bold" maxWidth={3.15} textAlign="center">
          {exp.role}
        </Text>
        <Text position={[0, -0.25, 0.09]} fontSize={0.15} color="#cbd5e1" anchorX="center" anchorY="middle" maxWidth={3.15} textAlign="center">
          {exp.company}
        </Text>
        <Text position={[0, -0.5, 0.09]} fontSize={0.13} color={active ? '#fde047' : '#94a3b8'} anchorX="center" anchorY="middle">
          {active ? '★ Klik untuk baca pengalaman' : 'Klik tenda untuk detail'}
        </Text>
      </group>
    </group>
  );
}

// NPC Pendaki memakai aset 03_pendaki_memanggang_jagung.glb + animasi memanggang & lari ke tenda saat hujan
function CampNPC({ id, homeTentPos, homeTentRotY, firePos, spotAngle, isRainy }) {
  const { scene } = useGLTF('/assets/models/03_pendaki_memanggang_jagung.glb');
  const groupRef = useRef();
  const animRef = useRef();

  const { npcScene, cornCob } = useMemo(() => {
    const clone = scene.clone(true);
    let corn = null;
    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name === 'corn_cob') corn = obj;
      }
    });
    return { npcScene: clone, cornCob: corn };
  }, [scene]);

  const bbqX = firePos[0] + Math.cos(spotAngle) * 2.15;
  const bbqZ = firePos[2] + Math.sin(spotAngle) * 2.15;
  const doorX = homeTentPos[0] + Math.sin(homeTentRotY) * 2.25;
  const doorZ = homeTentPos[2] + Math.cos(homeTentRotY) * 2.25;

  const posRef = useRef(new THREE.Vector3(bbqX, getTerrainHeight(bbqX, bbqZ), bbqZ));
  const stateRef = useRef('bbq');
  const walkRef = useRef(0);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;

    const st = stateRef.current;
    if (isRainy) {
      if (st === 'bbq' || st === 'toFire' || st === 'exiting') stateRef.current = 'toDoor';
    } else {
      if (st === 'inside' || st === 'entering') stateRef.current = 'exiting';
      else if (st === 'toDoor') stateRef.current = 'toFire';
    }

    const curState = stateRef.current;
    let targetX = posRef.current.x;
    let targetZ = posRef.current.z;
    let speed = 3.2;
    let isMoving = false;

    if (curState === 'toDoor') {
      targetX = doorX; targetZ = doorZ; speed = 5.0; isMoving = true;
    } else if (curState === 'entering') {
      targetX = homeTentPos[0]; targetZ = homeTentPos[2]; speed = 2.4; isMoving = true;
    } else if (curState === 'exiting') {
      targetX = doorX; targetZ = doorZ; speed = 2.2; isMoving = true;
    } else if (curState === 'toFire') {
      targetX = bbqX; targetZ = bbqZ; speed = 3.4; isMoving = true;
    }

    if (isMoving) {
      const dx = targetX - posRef.current.x;
      const dz = targetZ - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.18) {
        const step = Math.min(dist, speed * dt);
        posRef.current.x += (dx / dist) * step;
        posRef.current.z += (dz / dist) * step;
        posRef.current.y = getTerrainHeight(posRef.current.x, posRef.current.z);

        const targetAng = Math.atan2(dx, dz);
        let diff = targetAng - groupRef.current.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        groupRef.current.rotation.y += diff * Math.min(1, dt * 10);

        walkRef.current += dt * (speed > 4 ? 14 : 9.5);
      } else {
        if (curState === 'toDoor') stateRef.current = 'entering';
        else if (curState === 'entering') stateRef.current = 'inside';
        else if (curState === 'exiting') stateRef.current = 'toFire';
        else if (curState === 'toFire') stateRef.current = 'bbq';
      }
    } else if (curState === 'bbq') {
      const fireAng = Math.atan2(firePos[0] - posRef.current.x, firePos[2] - posRef.current.z);
      let diff = fireAng - groupRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      groupRef.current.rotation.y += diff * Math.min(1, dt * 8);
    }

    // Animasi prosedural NPC (berlari, membungkuk masuk tenda, atau menggoyang jagung saat memanggang)
    if (animRef.current) {
      if (isMoving) {
        const isDucking = curState === 'entering' || curState === 'exiting';
        animRef.current.position.y = Math.abs(Math.sin(walkRef.current)) * 0.08 - (isDucking ? 0.2 : 0);
        animRef.current.rotation.z = Math.sin(walkRef.current) * 0.06;
        animRef.current.rotation.x = isDucking ? 0.35 : 0.08;
      } else {
        animRef.current.position.y = Math.sin(t * 2.4 + spotAngle) * 0.03;
        animRef.current.rotation.z = Math.sin(t * 1.8 + spotAngle) * 0.03;
        animRef.current.rotation.x = 0;
      }
    }
    if (cornCob && curState === 'bbq') {
      cornCob.rotation.z = t * 1.5;
    }

    const isInside = stateRef.current === 'inside';
    groupRef.current.visible = !isInside;
    groupRef.current.position.copy(posRef.current);

    updateDynamicCollider(id, posRef.current.x, posRef.current.z, 0.52, !isInside);
  });

  return (
    <group ref={groupRef} position={[bbqX, getTerrainHeight(bbqX, bbqZ), bbqZ]}>
      <group ref={animRef}>
        <group rotation={[-Math.PI / 2, 0, 0]} scale={0.95}>
          <primitive object={npcScene} />
        </group>
      </group>
    </group>
  );
}

export default function Pos1Camp({ hikerPosRef, onSelectExperience, timeOfDay, weather }) {
  const isNight = timeOfDay === 'night';
  const isRainy = weather === 'rainy';

  const cx = LANDMARKS.pos1.x;
  const cz = LANDMARKS.pos1.z;
  const cy = getTerrainHeight(cx, cz);
  const firePos = [cx, cy, cz + 0.6];

  const npcConfigs = [
    { tentIdx: 0, angle: 2.3 },
    { tentIdx: 1, angle: -2.2 },
    { tentIdx: 2, angle: -0.7 },
  ];

  return (
    <group>
      <Campfire position={firePos} isNight={isNight} />
      <LogBench position={[cx - 2.3, getTerrainHeight(cx - 2.3, cz + 0.6), cz + 0.6]} rotationY={1.55} />
      <LogBench position={[cx + 2.3, getTerrainHeight(cx + 2.3, cz + 0.6), cz + 0.6]} rotationY={-1.55} />

      {npcConfigs.map((npc, idx) => {
        const exp = EXPERIENCES[npc.tentIdx];
        const tentPos = [cx + exp.offset[0], cy, cz + exp.offset[1]];
        return (
          <CampNPC
            key={`npc-${idx}`}
            id={`pos1-npc-${idx}`}
            homeTentPos={tentPos}
            homeTentRotY={exp.rotationY}
            firePos={firePos}
            spotAngle={npc.angle}
            isRainy={isRainy}
          />
        );
      })}

      {/* Plang Penanda POS 1 */}
      <group
        position={[cx - 1.8, getTerrainHeight(cx - 1.8, cz + 7.2), cz + 7.2]}
        rotation={[0, 0.22, 0]}
      >
        <mesh position={[0, 1.15, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.13, 2.3, 6]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
        <mesh position={[0, 2.02, 0.08]} castShadow>
          <boxGeometry args={[3.15, 0.72, 0.15]} />
          <meshStandardMaterial color="#8c5a36" />
        </mesh>
        <Text position={[0, 2.13, 0.17]} fontSize={0.25} color="#fef3c7" anchorX="center" anchorY="middle" fontWeight="bold">
          POS 1 — PENGALAMAN
        </Text>
        <Text position={[0, 1.84, 0.17]} fontSize={0.14} color="#fde68a" anchorX="center" anchorY="middle">
          Klik tenda untuk melihat detail
        </Text>
      </group>

      {EXPERIENCES.map((exp) => (
        <ExperienceTent
          key={exp.id}
          exp={exp}
          basePos={[cx, cy, cz]}
          hikerPosRef={hikerPosRef}
          onSelectExperience={onSelectExperience}
          isNight={isNight}
        />
      ))}
    </group>
  );
}

useGLTF.preload('/assets/models/03_pendaki_memanggang_jagung.glb');
useGLTF.preload('/assets/models/04_api_unggun.glb');
useGLTF.preload('/assets/models/05_tenda.glb');
