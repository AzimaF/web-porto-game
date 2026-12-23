import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Grid Hijau 3D + Cincin Neon Asli di Ruang 3D ala bruno-simon.com:
// Sebelum klik START: hanya area di dalam lingkaran 3D (David, huruf FAUZAN AZIMA, gapura) yang terlihat;
// dunia luar & langit tertutup grid hijau gelap.
// Saat klik START: cincin neon hijau menyapu perlahan keluar menyingkap seluruh gunung secara bertahap (~2.2 detik)!
export default function IntroReveal3D({ started }) {
  const matRef = useRef();
  const radiusRef = useRef(3.9);
  const progressRef = useRef(0);
  const [done, setDone] = useState(false);

  const uniforms = useMemo(
    () => ({
      uCenter: { value: new THREE.Vector2(0.0, 68.4) },
      uRadius: { value: 3.9 },
      uOpacity: { value: 1.0 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (done || !matRef.current) return;
    const dt = Math.min(delta, 0.05);
    if (started) {
      progressRef.current = Math.min(1, progressRef.current + dt / 2.2);
      const p = progressRef.current;
      // Ease-in-out kubik agar sapuan cincin hijau terlihat dramatis & mulus menyingkap seluruh map
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      radiusRef.current = 3.9 + ease * 175.0;
      const opacity = p > 0.78 ? 1 - (p - 0.78) / 0.22 : 1.0;

      matRef.current.uniforms.uRadius.value = radiusRef.current;
      matRef.current.uniforms.uOpacity.value = Math.max(0, opacity);
      if (p >= 1) setDone(true);
    }
  });

  if (done) return null;

  return (
    <mesh position={[0, 1.08, 68.4]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
      {/* Subdivided plane agar tepi luar bisa melengkung naik menutupi gunung jauh & langit sebelum START */}
      <planeGeometry args={[320, 320, 64, 64]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={!started}
        depthTest={true}
        uniforms={uniforms}
        vertexShader={`
          uniform vec2 uCenter;
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            float d = length(wp.xz - uCenter);
            // Lengkungan lembut ke atas jauh di luar lingkaran agar menutupi bukit & langit sebelum klik START
            float bowl = smoothstep(8.0, 48.0, d) * 42.0;
            wp.y += bowl;
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform vec2 uCenter;
          uniform float uRadius;
          uniform float uOpacity;
          varying vec3 vWorldPos;

          void main() {
            float d = length(vWorldPos.xz - uCenter);
            if (d < uRadius - 0.14) discard;

            // Grid 3D hijau hutan + tanda silang kecil (+) ala bruno-simon.com
            vec2 g = abs(fract(vWorldPos.xz * 0.45 - 0.5) - 0.5) / fwidth(vWorldPos.xz * 0.45);
            float line = 1.0 - min(min(g.x, g.y), 1.0);

            vec3 bgCol = vec3(0.015, 0.055, 0.13);
            vec3 gridCol = vec3(0.22, 0.68, 0.98);
            vec3 col = mix(bgCol, gridCol, line * 0.32);

            // Cincin neon biru terang yang menyapu keluar saat START
            float ring = smoothstep(0.35, 0.0, abs(d - uRadius));
            float outerGlow = smoothstep(1.8, 0.0, abs(d - uRadius)) * 0.5;
            col += vec3(0.45, 0.85, 1.0) * (ring * 1.6 + outerGlow);

            float alpha = uOpacity;
            gl_FragColor = vec4(col, alpha);
          }
        `}
      />
    </mesh>
  );
}
