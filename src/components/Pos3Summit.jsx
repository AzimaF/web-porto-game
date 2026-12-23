import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { getTerrainHeight, LANDMARKS } from '../utils/terrain';
import { WORLD_LAYOUT } from '../utils/worldLayout';
import { SOCIAL_LINKS } from '../data/portfolioData';

// Menara Pandang Puncak (Summit Watchtower — kokoh & solid, tidak tembus!)
function SummitWatchtower({ position, isNight }) {
  const beaconRef = useRef();

  useFrame(({ clock }) => {
    if (beaconRef.current) {
      beaconRef.current.rotation.y = clock.getElapsedTime() * 0.8;
    }
  });

  const pillarCoords = [
    [-1.45, -1.45],
    [1.45, -1.45],
    [-1.45, 1.45],
    [1.45, 1.45],
  ];

  return (
    <group position={position} rotation={[0, 0.25, 0]}>
      {/* Fondasi batu kokoh tertanam dalam ke lereng gunung */}
      <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.45, 2.5, 4.45]} />
        <meshStandardMaterial color="#64748b" flatShading roughness={0.9} />
      </mesh>

      {/* 4 Tiang Utama Menara */}
      {pillarCoords.map(([px, pz], idx) => (
        <mesh key={idx} position={[px, 3.1, pz]} castShadow>
          <boxGeometry args={[0.28, 4.6, 0.28]} />
          <meshStandardMaterial color="#5c3a21" flatShading />
        </mesh>
      ))}

      {/* Palang silang penguat struktur menara */}
      {[0, Math.PI / 2].map((rot, idx) => (
        <group key={idx} rotation={[0, rot, 0]}>
          <mesh position={[0, 2.7, 1.45]} rotation={[0, 0, 0.72]} castShadow>
            <boxGeometry args={[3.7, 0.14, 0.12]} />
            <meshStandardMaterial color="#7f5539" flatShading />
          </mesh>
          <mesh position={[0, 2.7, -1.45]} rotation={[0, 0, -0.72]} castShadow>
            <boxGeometry args={[3.7, 0.14, 0.12]} />
            <meshStandardMaterial color="#7f5539" flatShading />
          </mesh>
        </group>
      ))}

      {/* Tangga kayu beranak-tangga di sisi kanan */}
      <group position={[1.95, 2.8, 0]} rotation={[0, 0, 0.25]}>
        <mesh position={[0, 0, -0.34]} castShadow>
          <boxGeometry args={[0.14, 4.5, 0.1]} />
          <meshStandardMaterial color="#7f5539" flatShading />
        </mesh>
        <mesh position={[0, 0, 0.34]} castShadow>
          <boxGeometry args={[0.14, 4.5, 0.1]} />
          <meshStandardMaterial color="#7f5539" flatShading />
        </mesh>
        {[-1.7, -1.1, -0.5, 0.1, 0.7, 1.3, 1.85].map((ry, i) => (
          <mesh key={i} position={[0, ry, 0]} castShadow>
            <boxGeometry args={[0.1, 0.08, 0.68]} />
            <meshStandardMaterial color="#a47551" flatShading />
          </mesh>
        ))}
      </group>

      {/* Dek Balkon Menara Pandang */}
      <mesh position={[0, 5.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 0.28, 4.6]} />
        <meshStandardMaterial color="#8c5a36" flatShading />
      </mesh>

      {/* Tiang Sudut & Pagar Pengaman Balkon */}
      {[
        [-2.18, -2.18],
        [2.18, -2.18],
        [-2.18, 2.18],
        [2.18, 2.18],
      ].map(([rx, rz], idx) => (
        <mesh key={`post-${idx}`} position={[rx, 5.65, rz]} castShadow>
          <boxGeometry args={[0.14, 0.72, 0.14]} />
          <meshStandardMaterial color="#7f5539" flatShading />
        </mesh>
      ))}
      {[
        [0, 5.92, 2.18, 4.5, 0.12, 0.12],
        [0, 5.92, -2.18, 4.5, 0.12, 0.12],
        [2.18, 5.92, 0, 0.12, 0.12, 4.5],
        [-2.18, 5.92, 0, 0.12, 0.12, 4.5],
      ].map(([x, y, z, w, h, d], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#a47551" flatShading />
        </mesh>
      ))}

      {/* Kabin Pengawas / Ruang Lentera Puncak */}
      <mesh position={[0, 6.45, 0]} castShadow>
        <boxGeometry args={[2.9, 2.2, 2.9]} />
        <meshStandardMaterial color="#3b2615" flatShading />
      </mesh>

      {/* Jendela Kabin yang menyala hangat di malam hari */}
      <mesh position={[0, 6.6, 0]}>
        <boxGeometry args={[2.98, 1.05, 2.98]} />
        <meshStandardMaterial
          color={isNight ? '#fef08a' : '#bae6fd'}
          emissive={isNight ? '#f59e0b' : '#38bdf8'}
          emissiveIntensity={isNight ? 1.85 : 0.15}
          roughness={0.25}
        />
      </mesh>

      {/* Atap Piramida Menara */}
      <mesh position={[0, 8.35, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.2, 1.75, 4]} />
        <meshStandardMaterial color="#991b1b" flatShading roughness={0.8} />
      </mesh>

      {/* Mercusuar / Penunjuk Angin di Ujung Atap */}
      <group ref={beaconRef} position={[0, 9.45, 0]}>
        <mesh>
          <cylinderGeometry args={[0.05, 0.07, 0.9, 6]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, 0]}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#f59e0b"
            emissiveIntensity={isNight ? 2.8 : 0.6}
          />
        </mesh>
      </group>

      {isNight && (
        <pointLight position={[0, 6.8, 0]} color="#fbbf24" intensity={6.5} distance={24} />
      )}
    </group>
  );
}

// Tugu & Bendera Puncak Gunung (POS 3)
function SummitMonument({ position, isNight }) {
  const flagRef = useRef();

  useFrame(({ clock }) => {
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 3.8) * 0.18;
    }
  });

  return (
    <group position={position}>
      {/* Tugu batu bertingkat tertanam kokoh di puncak */}
      <mesh position={[0, -0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.25, 1.65, 1.5, 7]} />
        <meshStandardMaterial color="#475569" flatShading />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.8, 1.05, 0.5, 7]} />
        <meshStandardMaterial color="#64748b" flatShading />
      </mesh>
      {/* Tiang bendera puncak */}
      <mesh position={[0, 3.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 4.4, 8]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[0, 5.38, 0]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#f59e0b"
          emissiveIntensity={isNight ? 1.4 : 0.25}
          metalness={0.5}
        />
      </mesh>

      {/* Bendera Puncak Berkibar (rapi & terbaca jelas di sisi depan maupun belakang) */}
      <group ref={flagRef} position={[0, 4.65, 0]}>
        <mesh position={[1.45, 0, 0]} castShadow>
          <boxGeometry args={[2.85, 1.25, 0.06]} />
          <meshStandardMaterial color="#dc2626" roughness={0.75} />
        </mesh>
        {/* Garis tepi putih/emas rapi */}
        <mesh position={[1.45, 0.56, 0]}>
          <boxGeometry args={[2.86, 0.07, 0.07]} />
          <meshStandardMaterial color="#fef08a" />
        </mesh>
        <mesh position={[1.45, -0.56, 0]}>
          <boxGeometry args={[2.86, 0.07, 0.07]} />
          <meshStandardMaterial color="#fef08a" />
        </mesh>

        {/* Teks Sisi Depan */}
        <Text
          position={[1.45, 0.2, 0.05]}
          fontSize={0.28}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          maxWidth={2.5}
        >
          PUNCAK
        </Text>
        <Text
          position={[1.45, -0.18, 0.05]}
          fontSize={0.17}
          color="#fef08a"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          maxWidth={2.5}
        >
          3.100 MDPL
        </Text>

        {/* Teks Sisi Belakang */}
        <Text
          position={[1.45, 0.2, -0.05]}
          rotation={[0, Math.PI, 0]}
          fontSize={0.28}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          maxWidth={2.5}
        >
          PUNCAK
        </Text>
        <Text
          position={[1.45, -0.18, -0.05]}
          rotation={[0, Math.PI, 0]}
          fontSize={0.17}
          color="#fef08a"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          maxWidth={2.5}
        >
          3.100 MDPL
        </Text>
      </group>
    </group>
  );
}

// Bangku Pandang Puncak
function SummitBench({ position }) {
  return (
    <group position={position} rotation={[0, -0.45, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 0.14, 0.72]} />
        <meshStandardMaterial color="#8c5a36" flatShading />
      </mesh>
      <mesh position={[0, 0.88, -0.32]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[2.5, 0.55, 0.12]} />
        <meshStandardMaterial color="#7f5539" flatShading />
      </mesh>
      {[-0.95, 0.95].map((lx, idx) => (
        <mesh key={idx} position={[lx, 0.22, 0]} castShadow>
          <boxGeometry args={[0.16, 0.44, 0.62]} />
          <meshStandardMaterial color="#334155" flatShading />
        </mesh>
      ))}
    </group>
  );
}

// Tile Media Sosial Interaktif ala Bruno Simon (bisa diinjak atau diklik!)
function SocialTile({ social, basePos, hikerPosRef, isNight }) {
  const [hovered, setHovered] = useState(false);
  const [isStepped, setIsStepped] = useState(false);
  const tileRef = useRef();

  const x = basePos[0] + social.offset[0];
  const z = basePos[2] + social.offset[1];
  const y = getTerrainHeight(x, z);

  const openLink = () => {
    window.open(social.url, '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    if (!isStepped) return;
    const onKeyDown = (e) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        openLink();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isStepped]);

  useFrame(() => {
    const dist = Math.hypot(hikerPosRef.current.x - x, hikerPosRef.current.z - z);
    const steppedNow = dist < 1.9;
    if (steppedNow !== isStepped) setIsStepped(steppedNow);

    if (tileRef.current) {
      const targetY = steppedNow ? 0.1 : hovered ? 0.28 : 0.2;
      tileRef.current.position.y += (targetY - tileRef.current.position.y) * 0.18;
    }
  });

  const active = hovered || isStepped;

  return (
    <group
      position={[x, y, z]}
      onClick={(e) => {
        e.stopPropagation();
        openLink();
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
      {/* Bingkai Dasar Batu & Aksen Glow */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.3, 0.16, 2.45]} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[3.1, 0.04, 2.25]} />
        <meshStandardMaterial
          color={social.glow}
          emissive={social.glow}
          emissiveIntensity={active || isNight ? 1.4 : 0.25}
        />
      </mesh>

      {/* Tombol Tile 3D yang bisa diinjak / diklik */}
      <group ref={tileRef} position={[0, 0.2, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.9, 0.22, 2.05]} />
          <meshStandardMaterial
            color={social.color}
            roughness={0.35}
            metalness={0.15}
            emissive={social.color}
            emissiveIntensity={active ? 0.65 : isNight ? 0.35 : 0.08}
          />
        </mesh>

        <Text
          position={[0, 0.13, -0.22]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.35}
          color={social.accent}
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {social.label}
        </Text>

        <Text
          position={[0, 0.13, 0.36]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.18}
          color="#e2e8f0"
          anchorX="center"
          anchorY="middle"
        >
          {social.handle}
        </Text>
      </group>

      {/* Prompt interaktif saat diinjak / di-hover */}
      {active && (
        <Text
          position={[0, 1.35, 0]}
          fontSize={0.21}
          color="#fde047"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {isStepped ? 'Tekan ENTER / Klik untuk Buka ↗' : 'Klik untuk Buka ↗'}
        </Text>
      )}
    </group>
  );
}

export default function Pos3Summit({ hikerPosRef, timeOfDay }) {
  const isNight = timeOfDay === 'night';
  const sx = LANDMARKS.pos3.x;
  const sz = LANDMARKS.pos3.z;
  const sy = getTerrainHeight(sx, sz);

  const { towerPos, monumentPos, summitBenchPos } = WORLD_LAYOUT;

  return (
    <group>
      {/* Menara Pandang Puncak (Solid — tidak bisa ditembus!) */}
      <SummitWatchtower
        position={[towerPos.x, getTerrainHeight(towerPos.x, towerPos.z), towerPos.z]}
        isNight={isNight}
      />

      {/* Tugu & Bendera Puncak */}
      <SummitMonument
        position={[monumentPos.x, getTerrainHeight(monumentPos.x, monumentPos.z), monumentPos.z]}
        isNight={isNight}
      />

      {/* Bangku Pandang */}
      <SummitBench
        position={[
          summitBenchPos.x,
          getTerrainHeight(summitBenchPos.x, summitBenchPos.z),
          summitBenchPos.z,
        ]}
      />

      {/* Deretan Tile Media Sosial Interaktif ala Bruno Simon */}
      {SOCIAL_LINKS.map((social) => (
        <SocialTile
          key={social.id}
          social={social}
          basePos={[sx, sy, sz]}
          hikerPosRef={hikerPosRef}
          isNight={isNight}
        />
      ))}
    </group>
  );
}
