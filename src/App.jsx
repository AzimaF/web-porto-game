import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';

import Atmosphere from './components/Atmosphere';
import CustomMapWorld from './components/CustomMapWorld';
import IntroReveal3D from './components/IntroReveal3D';
import Hiker from './components/Hiker';
import HUD from './components/HUD';
import LoadingScreen from './components/LoadingScreen';
import { soundEngine } from './utils/soundEngine';

// Siklus otomatis setiap 30 detik (setengah menit):
// 0: Panas (Siang Cerah) -> 1: Hujan (Siang Hujan) -> 2: Malam (Malam Cerah) -> berulang
const WEATHER_CYCLE = [
  { timeOfDay: 'day', weather: 'sunny' },
  { timeOfDay: 'day', weather: 'rainy' },
  { timeOfDay: 'night', weather: 'sunny' },
];

export default function App() {
  const [started, setStarted] = useState(false);
  const [cycleIndex, setCycleIndex] = useState(0);

  const [selectedExperience, setSelectedExperience] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showMap, setShowMap] = useState(false);

  const hikerPosRef = useRef(new THREE.Vector3(0, 1.0, 68.5));
  const terrainMeshRef = useRef([]);
  const mapCollidersRef = useRef([]);

  // Pergantian otomatis Panas -> Hujan -> Malam tiap 30 detik setelah mulai
  useEffect(() => {
    if (!started) return;
    const interval = setInterval(() => {
      setCycleIndex((prev) => (prev + 1) % WEATHER_CYCLE.length);
    }, 30000);
    return () => clearInterval(interval);
  }, [started]);

  const { timeOfDay, weather } = WEATHER_CYCLE[cycleIndex];

  useEffect(() => {
    if (!started) return;
    soundEngine.setWeather(weather, timeOfDay);
  }, [started, weather, timeOfDay]);

  const isModalOpen = !started || Boolean(selectedExperience || selectedProject || showMap);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        camera={{ fov: 50, near: 0.1, far: 460, position: [0, 5.4, 77] }}
        onPointerMissed={() => {
          if (hikerPosRef?.current?.focusCam) {
            if (hikerPosRef.current.isSitting) {
              hikerPosRef.current.z = Math.max(hikerPosRef.current.z, -13.45);
              hikerPosRef.current.isSitting = false;
              setSelectedProject(null);
            } else {
              setShowMap(false);
            }
            hikerPosRef.current.focusCam = null;
          }
        }}
      >
        <Suspense fallback={null}>
          {/* Langit, HDRI, Awan, Lautan Awan, Hujan 3D & Petir */}
          <Atmosphere
            timeOfDay={timeOfDay}
            weather={weather}
            hikerPosRef={hikerPosRef}
          />

          {/* Dunia Map 3D Kustom kamu (map-porto.glb) + NPC + Huruf Nama Bisa Ditendang */}
          <CustomMapWorld
            hikerPosRef={hikerPosRef}
            terrainMeshRef={terrainMeshRef}
            mapCollidersRef={mapCollidersRef}
            onSelectExperience={(exp) => setSelectedExperience(exp)}
            onSelectProject={(proj) => setSelectedProject(proj)}
            onOpenMap={() => setShowMap(true)}
            onCloseMap={() => setShowMap(false)}
            timeOfDay={timeOfDay}
            weather={weather}
          />

          {/* Karakter Utama mulai tepat di depan Plang Awal */}
          <Hiker
            hikerPosRef={hikerPosRef}
            terrainMeshRef={terrainMeshRef}
            mapCollidersRef={mapCollidersRef}
            isModalOpen={isModalOpen}
            timeOfDay={timeOfDay}
            weather={weather}
          />

          {/* Grid Hijau & Cincin Neon 3D Nyata di Tanah (berpotongan langsung dengan huruf & gapura 3D!) */}
          <IntroReveal3D started={started} />

          {/* Efek Kamera Sinematik */}
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.08} intensity={0.42} />
            <Vignette eskil={false} offset={0.18} darkness={0.35} />
          </EffectComposer>
        </Suspense>
      </Canvas>

      {/* Animasi Loading & Transisi Grid Ungu + Lingkaran Neon ala Bruno Simon */}
      {!started && <LoadingScreen onStart={() => setStarted(true)} />}

      {/* Modal Detail Pengalaman, Proyek, dan Peta Pendakian (Shelter) */}
      {started && (
        <HUD
          hikerPosRef={hikerPosRef}
          selectedExperience={selectedExperience}
          onCloseExperience={() => setSelectedExperience(null)}
          selectedProject={selectedProject}
          onCloseProject={() => setSelectedProject(null)}
          showMap={showMap}
          onCloseMap={() => setShowMap(false)}
        />
      )}
    </div>
  );
}
