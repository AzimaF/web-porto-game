import React from 'react';

// Wajah 3D lengkap (mata berkilau, alis, hidung, pipi, senyum, opsional kumis)
export default function CharacterFace({ y = 1.72, z = 0.21, hasMustache = false }) {
  return (
    <group position={[0, y, z]}>
      {/* Mata Kiri & Kanan */}
      <mesh position={[-0.08, 0.03, 0.02]}>
        <sphereGeometry args={[0.03, 10, 10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.15} metalness={0.1} />
      </mesh>
      <mesh position={[0.08, 0.03, 0.02]}>
        <sphereGeometry args={[0.03, 10, 10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.15} metalness={0.1} />
      </mesh>

      {/* Kilau Putih Mata */}
      <mesh position={[-0.072, 0.04, 0.046]}>
        <sphereGeometry args={[0.01, 6, 6]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.088, 0.04, 0.046]}>
        <sphereGeometry args={[0.01, 6, 6]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Alis */}
      <mesh position={[-0.08, 0.085, 0.025]} rotation={[0, 0, 0.08]}>
        <boxGeometry args={[0.065, 0.016, 0.016]} />
        <meshStandardMaterial color="#3b2615" />
      </mesh>
      <mesh position={[0.08, 0.085, 0.025]} rotation={[0, 0, -0.08]}>
        <boxGeometry args={[0.065, 0.016, 0.016]} />
        <meshStandardMaterial color="#3b2615" />
      </mesh>

      {/* Hidung 3D */}
      <mesh position={[0, -0.015, 0.042]}>
        <sphereGeometry args={[0.026, 8, 8]} />
        <meshStandardMaterial color="#f5b88a" roughness={0.6} />
      </mesh>

      {/* Pipi merona lembut */}
      <mesh position={[-0.125, -0.025, 0.005]}>
        <sphereGeometry args={[0.024, 8, 8]} />
        <meshStandardMaterial color="#fda4af" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0.125, -0.025, 0.005]}>
        <sphereGeometry args={[0.024, 8, 8]} />
        <meshStandardMaterial color="#fda4af" transparent opacity={0.55} />
      </mesh>

      {/* Kumis khas untuk Nyak John */}
      {hasMustache && (
        <mesh position={[0, -0.055, 0.042]}>
          <boxGeometry args={[0.14, 0.032, 0.024]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
      )}

      {/* Mulut tersenyum */}
      <mesh position={[0, -0.082, 0.03]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.042, 0.011, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#9f1239" roughness={0.6} />
      </mesh>
    </group>
  );
}
