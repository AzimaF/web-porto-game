import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight, LANDMARKS } from '../utils/terrain';
import { WORLD_LAYOUT } from '../utils/worldLayout';
import { PROJECTS } from '../data/portfolioData';

// Warung Gunung "WARUNG NYAK JOHN" memakai aset 06_warung.glb + papan nama & lampu malam
function WarungNyakJohn({ position, isNight }) {
  const { scene } = useGLTF('/assets/models/06_warung.glb');

  const warungScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name === 'lantern_body' && obj.material) {
          const mat = obj.material.clone();
          mat.emissive = new THREE.Color('#f59e0b');
          mat.emissiveIntensity = isNight ? 2.5 : 0.2;
          obj.material = mat;
        }
      }
    });
    return clone;
  }, [scene, isNight]);

  return (
    <group position={position}>
      {/* Model 06_warung.glb (Z-up -> Y-up) */}
      <group rotation={[-Math.PI / 2, 0, 0]} scale={1.45}>
        <primitive object={warungScene} />
      </group>

      {/* Papan Nama "WARUNG NYAK JOHN" di atas depan warung agar selalu terbaca jelas */}
      <group position={[0, 3.65, 1.5]}>
        <mesh castShadow>
          <boxGeometry args={[4.4, 0.88, 0.14]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.4, 0.08]}>
          <boxGeometry args={[4.2, 0.07, 0.04]} />
          <meshStandardMaterial
            color="#facc15"
            emissive="#f59e0b"
            emissiveIntensity={isNight ? 1.8 : 0.4}
          />
        </mesh>
        <Text position={[0, 0.12, 0.09]} fontSize={0.34} color="#fef08a" anchorX="center" anchorY="middle" fontWeight="bold">
          WARUNG NYAK JOHN
        </Text>
        <Text position={[0, -0.22, 0.09]} fontSize={0.14} color="#f8fafc" anchorX="center" anchorY="middle">
          Kopi Hangat • Mie Rebus • Gorengan
        </Text>
      </group>

      {isNight && (
        <pointLight position={[0, 2.5, 1.5]} color="#fbbf24" intensity={6.0} distance={18} />
      )}
    </group>
  );
}

// Tenda Proyek Interaktif di Pos 2 memakai aset 05_tenda.glb
function ProjectTent({ project, basePos, hikerPosRef, onSelectProject, isNight }) {
  const { scene } = useGLTF('/assets/models/05_tenda.glb');
  const [hovered, setHovered] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const boardRef = useRef();

  const x = basePos[0] + project.offset[0];
  const z = basePos[2] + project.offset[1];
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
            mat.color.set(project.color);
          }
          obj.material = mat;
        }
      }
    });
    return clone;
  }, [scene, project.color]);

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
      rotation={[0, project.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelectProject(project);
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
        <pointLight position={[0, 1.1, 0.4]} color={project.color} intensity={2.2} distance={8} />
      )}

      {/* Papan Info Proyek */}
      <group ref={boardRef} position={[0, 3.0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[3.55, 1.32, 0.14]} />
          <meshStandardMaterial
            color={active ? '#0b1324' : '#162033'}
            roughness={0.4}
            emissive={active ? project.color : '#000000'}
            emissiveIntensity={active ? 0.18 : 0}
          />
        </mesh>
        <mesh position={[0, 0.59, 0.08]}>
          <boxGeometry args={[3.35, 0.08, 0.04]} />
          <meshStandardMaterial color={project.color} emissive={project.color} emissiveIntensity={0.8} />
        </mesh>

        <Text position={[0, 0.36, 0.09]} fontSize={0.14} color={project.accent} anchorX="center" anchorY="middle" fontWeight="bold">
          {`${project.category.toUpperCase()} • ${project.year}`}
        </Text>
        <Text position={[0, 0.05, 0.09]} fontSize={0.23} color="#ffffff" anchorX="center" anchorY="middle" fontWeight="bold" maxWidth={3.2} textAlign="center">
          {project.title}
        </Text>
        <Text position={[0, -0.25, 0.09]} fontSize={0.13} color="#cbd5e1" anchorX="center" anchorY="middle" maxWidth={3.2} textAlign="center">
          {project.tech.slice(0, 3).join(' • ')}
        </Text>
        <Text position={[0, -0.5, 0.09]} fontSize={0.13} color={active ? '#fde047' : '#94a3b8'} anchorX="center" anchorY="middle" fontWeight="bold">
          {active ? '★ Klik tenda untuk detail proyek ↗' : 'Klik tenda untuk detail'}
        </Text>
      </group>
    </group>
  );
}

export default function Pos2Projects({ hikerPosRef, onSelectProject, timeOfDay }) {
  const isNight = timeOfDay === 'night';

  const cx = LANDMARKS.pos2.x;
  const cz = LANDMARKS.pos2.z;
  const cy = getTerrainHeight(cx, cz);
  const { warungPos } = WORLD_LAYOUT;

  return (
    <group>
      {/* Warung Nyak John (06_warung.glb) */}
      <WarungNyakJohn
        position={[warungPos.x, getTerrainHeight(warungPos.x, warungPos.z), warungPos.z]}
        isNight={isNight}
      />

      {/* Plang Penanda POS 2 */}
      <group
        position={[cx + 2.4, getTerrainHeight(cx + 2.4, cz + 7.2), cz + 7.2]}
        rotation={[0, -0.22, 0]}
      >
        <mesh position={[0, 1.15, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.13, 2.3, 8]} />
          <meshStandardMaterial color="#6b4423" roughness={0.85} />
        </mesh>
        <mesh position={[0, 2.02, 0.08]} castShadow>
          <boxGeometry args={[3.2, 0.72, 0.15]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.75} />
        </mesh>
        <Text position={[0, 2.13, 0.17]} fontSize={0.24} color="#e0f2fe" anchorX="center" anchorY="middle" fontWeight="bold">
          POS 2 — PROYEK & WARUNG
        </Text>
        <Text position={[0, 1.84, 0.17]} fontSize={0.14} color="#7dd3fc" anchorX="center" anchorY="middle">
          Klik tenda untuk melihat detail proyek
        </Text>
      </group>

      {PROJECTS.map((project) => (
        <ProjectTent
          key={project.id}
          project={project}
          basePos={[cx, cy, cz]}
          hikerPosRef={hikerPosRef}
          onSelectProject={onSelectProject}
          isNight={isNight}
        />
      ))}
    </group>
  );
}

useGLTF.preload('/assets/models/06_warung.glb');
