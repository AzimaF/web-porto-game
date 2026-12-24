import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { assetUrl } from '../utils/assetUrl';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { soundEngine } from '../utils/soundEngine';

// Posisi awal tepat di depan plang awal (Gerbang_Base_Camp [0, 1, 64])
const START_POS = { x: 0, y: 1.0, z: 68.5 };

function normalizeModel(scene, targetHeight = 1.78, forcedScale = null) {
  const clone = SkeletonUtils.clone(scene);
  clone.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          m.transparent = false;
          m.opacity = 1;
          m.depthWrite = true;
          m.alphaTest = 0;
          m.needsUpdate = true;
        });
      }
    }
  });
  const box = new THREE.Box3().setFromObject(clone);
  const sizeY = box.max.y - box.min.y;
  const scale = forcedScale !== null ? forcedScale : (sizeY > 0.01 ? targetHeight / sizeY : 1);
  const yOffset = -box.min.y * scale;
  return { clone, scale, yOffset };
}

// Hilangkan root-motion X/Z pada animasi Mixamo agar karakter berjalan mulus "In Place" tanpa loncat balik!
function stripRootMotion(animations) {
  return animations.map((clip) => {
    const cloned = clip.clone();
    cloned.tracks = cloned.tracks.map((track) => {
      if (track.name.includes('Hips') && track.name.endsWith('.position')) {
        const t = track.clone();
        const vals = new Float32Array(t.values);
        const baseX = vals[0] || 0;
        const baseZ = vals[2] || 0;
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = baseX;
          vals[i + 2] = baseZ;
        }
        t.values = vals;
        return t;
      }
      return track;
    });
    return cloned;
  });
}

export default function Hiker({
  hikerPosRef,
  terrainMeshRef,
  mapCollidersRef,
  isModalOpen,
  timeOfDay,
  weather,
}) {
  const isNight = timeOfDay === 'night';
  const isRainy = weather === 'rainy';

  const groupRef = useRef();
  const bodyTiltRef = useRef();
  const swimRippleRef = useRef();
  const diveDepthRef = useRef(0); // 0 = permukaan air, >0 = menyelam ke bawah air!

  // 10 model David: berdiri (idle), duduk, jalan, berenang, & mengapung (masing-masing versi tas carrier & jas hujan)
  const dryWalkGltf = useGLTF(assetUrl('/karakter/tascarier.glb'));
  const rainWalkGltf = useGLTF(assetUrl('/karakter/jashujan.glb'));
  const dryIdleGltf = useGLTF(assetUrl('/karakter/tascarier-berdiri.glb'));
  const rainIdleGltf = useGLTF(assetUrl('/karakter/jashujan-berdiri.glb'));
  const drySitGltf = useGLTF(assetUrl('/karakter/tascarier-duduk.glb'));
  const rainSitGltf = useGLTF(assetUrl('/karakter/jashujan-duduk.glb'));
  const drySwimGltf = useGLTF(assetUrl('/karakter/tascarier-berenang.glb'));
  const rainSwimGltf = useGLTF(assetUrl('/karakter/jashujan-berenang.glb'));
  const dryFloatGltf = useGLTF(assetUrl('/karakter/tascarier-ngapung.glb'));
  const rainFloatGltf = useGLTF(assetUrl('/karakter/jashujan-ngapung.glb'));

  // Gunakan skala yang sama persis dengan model berdiri agar semua transisi seragam
  const dryWalk = useMemo(() => normalizeModel(dryWalkGltf.scene, 2.1), [dryWalkGltf.scene]);
  const rainWalk = useMemo(() => normalizeModel(rainWalkGltf.scene, 2.1, dryWalk.scale), [rainWalkGltf.scene, dryWalk.scale]);
  const dryIdle = useMemo(() => normalizeModel(dryIdleGltf.scene, 2.1, dryWalk.scale), [dryIdleGltf.scene, dryWalk.scale]);
  const rainIdle = useMemo(() => normalizeModel(rainIdleGltf.scene, 2.1, dryWalk.scale), [rainIdleGltf.scene, dryWalk.scale]);
  const drySit = useMemo(() => normalizeModel(drySitGltf.scene, 2.1, dryWalk.scale), [drySitGltf.scene, dryWalk.scale]);
  const rainSit = useMemo(() => normalizeModel(rainSitGltf.scene, 2.1, dryWalk.scale), [rainSitGltf.scene, dryWalk.scale]);
  const drySwim = useMemo(() => normalizeModel(drySwimGltf.scene, 2.1, dryWalk.scale), [drySwimGltf.scene, dryWalk.scale]);
  const rainSwim = useMemo(() => normalizeModel(rainSwimGltf.scene, 2.1, dryWalk.scale), [rainSwimGltf.scene, dryWalk.scale]);
  const dryFloat = useMemo(() => normalizeModel(dryFloatGltf.scene, 2.1, dryWalk.scale), [dryFloatGltf.scene, dryWalk.scale]);
  const rainFloat = useMemo(() => normalizeModel(rainFloatGltf.scene, 2.1, dryWalk.scale), [rainFloatGltf.scene, dryWalk.scale]);

  const dryWalkClips = useMemo(() => stripRootMotion(dryWalkGltf.animations), [dryWalkGltf.animations]);
  const rainWalkClips = useMemo(() => stripRootMotion(rainWalkGltf.animations), [rainWalkGltf.animations]);
  const dryIdleClips = useMemo(() => stripRootMotion(dryIdleGltf.animations), [dryIdleGltf.animations]);
  const rainIdleClips = useMemo(() => stripRootMotion(rainIdleGltf.animations), [rainIdleGltf.animations]);
  const drySitClips = useMemo(() => stripRootMotion(drySitGltf.animations), [drySitGltf.animations]);
  const rainSitClips = useMemo(() => stripRootMotion(rainSitGltf.animations), [rainSitGltf.animations]);
  const drySwimClips = useMemo(() => stripRootMotion(drySwimGltf.animations), [drySwimGltf.animations]);
  const rainSwimClips = useMemo(() => stripRootMotion(rainSwimGltf.animations), [rainSwimGltf.animations]);
  const dryFloatClips = useMemo(() => stripRootMotion(dryFloatGltf.animations), [dryFloatGltf.animations]);
  const rainFloatClips = useMemo(() => stripRootMotion(rainFloatGltf.animations), [rainFloatGltf.animations]);

  const dryWalkAnims = useAnimations(dryWalkClips, dryWalk.clone);
  const rainWalkAnims = useAnimations(rainWalkClips, rainWalk.clone);
  const dryIdleAnims = useAnimations(dryIdleClips, dryIdle.clone);
  const rainIdleAnims = useAnimations(rainIdleClips, rainIdle.clone);
  const drySitAnims = useAnimations(drySitClips, drySit.clone);
  const rainSitAnims = useAnimations(rainSitClips, rainSit.clone);
  const drySwimAnims = useAnimations(drySwimClips, drySwim.clone);
  const rainSwimAnims = useAnimations(rainSwimClips, rainSwim.clone);
  const dryFloatAnims = useAnimations(dryFloatClips, dryFloat.clone);
  const rainFloatAnims = useAnimations(rainFloatClips, rainFloat.clone);

  const modelRefs = useRef({});

  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    dive: false,
    surface: false,
  });

  const orbitRef = useRef({
    yaw: 0,
    pitch: 0.36,
    distance: 8.5,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const facingAngleRef = useRef(Math.PI);
  const stepTimerRef = useRef(0);
  const camTargetRef = useRef(new THREE.Vector3(START_POS.x, START_POS.y + 1.5, START_POS.z));
  // Transisi animasi halus saat ganti jas hujan <-> tas carrier (berputar 360° + pop ringan)
  const displayedRainRef = useRef(isRainy);
  const rainSwapTimerRef = useRef(0);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const downDir = useMemo(() => new THREE.Vector3(0, -1, 0), []);
  const rayOrigin = useMemo(() => new THREE.Vector3(), []);

  const waterObjRef = useRef(null);
  const sampleWaterHeight = (x, z) => {
    if (!waterObjRef.current && rootScene) {
      waterObjRef.current = rootScene.getObjectByName('Danau_Segara_Anak') || null;
    }
    const wObj = waterObjRef.current;
    if (!wObj) return null;
    rayOrigin.set(x, 80, z);
    raycaster.set(rayOrigin, downDir);
    const hits = raycaster.intersectObject(wObj, true);
    return hits.length > 0 ? hits[0].point.y : null;
  };

  const { camera, gl, scene: rootScene } = useThree();

  // Pre-compile shader semua 6 model di GPU sekali saat awal agar transisi hujan & berenang ringan tanpa lag!
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        gl.compile(rootScene, camera);
      } catch {
        // ignore
      }
    }, 300);
    return () => clearTimeout(t);
  }, [gl, rootScene, camera]);

  // Siapkan semua animasi (jalan, berenang, mengapung)
  useEffect(() => {
    [
      dryWalkAnims.actions,
      rainWalkAnims.actions,
      drySwimAnims.actions,
      rainSwimAnims.actions,
      dryFloatAnims.actions,
      rainFloatAnims.actions,
      dryIdleAnims.actions,
      rainIdleAnims.actions,
      drySitAnims.actions,
      rainSitAnims.actions,
    ].forEach((acts, idx) => {
      const first = acts && Object.values(acts)[0];
      if (first) {
        first.reset().play();
        if (idx < 2) first.paused = true; // Walk mulai paused; idle, sit, swim & float selalu aktif saat tampil
      }
    });
  }, [
    dryWalkAnims.actions,
    rainWalkAnims.actions,
    dryIdleAnims.actions,
    rainIdleAnims.actions,
    drySitAnims.actions,
    rainSitAnims.actions,
    drySwimAnims.actions,
    rainSwimAnims.actions,
    dryFloatAnims.actions,
    rainFloatAnims.actions,
  ]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keysRef.current.forward = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.backward = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keysRef.current.sprint = true;
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') keysRef.current.dive = true;
      if (e.code === 'Space') keysRef.current.surface = true;
    };
    const onKeyUp = (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keysRef.current.forward = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.backward = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keysRef.current.sprint = false;
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') keysRef.current.dive = false;
      if (e.code === 'Space') keysRef.current.surface = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const dom = gl.domElement;
    const onPointerDown = (e) => {
      if (isModalOpen) return;
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!orbitRef.current.dragging || isModalOpen) return;
      const dx = e.clientX - orbitRef.current.lastX;
      const dy = e.clientY - orbitRef.current.lastY;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      orbitRef.current.yaw -= dx * 0.0065;
      orbitRef.current.pitch = Math.max(0.14, Math.min(1.28, orbitRef.current.pitch + dy * 0.0055));
    };
    const onPointerUp = () => {
      orbitRef.current.dragging = false;
    };
    const onWheel = (e) => {
      if (isModalOpen) return;
      orbitRef.current.distance = Math.max(
        3.8,
        Math.min(58, orbitRef.current.distance + e.deltaY * 0.018)
      );
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl, isModalOpen]);

  useEffect(() => {
    hikerPosRef.current.set(START_POS.x, START_POS.y, START_POS.z);
    if (groupRef.current) {
      groupRef.current.position.set(START_POS.x, START_POS.y, START_POS.z);
    }
    camera.position.set(START_POS.x, START_POS.y + 4.4, START_POS.z + 8.6);
    camTargetRef.current.set(START_POS.x, START_POS.y + 1.5, START_POS.z);
  }, [camera, hikerPosRef]);

  // Selalu tembak raycast dari y = 120 (di atas puncak tertinggi) agar tidak pernah meleset!
  const sampleMapHeight = (x, z, fallbackY) => {
    const meshes = terrainMeshRef.current;
    if (!meshes || meshes.length === 0) return fallbackY;
    rayOrigin.set(x, 120, z);
    raycaster.set(rayOrigin, downDir);
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) return hits[0].point.y;
    return fallbackY;
  };

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;

    let inputX = 0;
    let inputZ = 0;
    if (!isModalOpen) {
      const k = keysRef.current;
      if (k.forward) inputZ -= 1;
      if (k.backward) inputZ += 1;
      if (k.left) inputX -= 1;
      if (k.right) inputX += 1;
    }

    const isMoving = inputX !== 0 || inputZ !== 0;
    const isSprinting = isMoving && keysRef.current.sprint;

    // Deteksi air nyata via raycast langsung ke mesh Danau_Segara_Anak!
    // Tidak akan pernah berenang di daratan atau di tepian dangkal (kedalaman air harus > 1.05m).
    const OUTER_GROUND_Y = 0.02;
    const groundYNow = sampleMapHeight(hikerPosRef.current.x, hikerPosRef.current.z, OUTER_GROUND_Y);
    const waterYNow = sampleWaterHeight(hikerPosRef.current.x, hikerPosRef.current.z);
    const isSwimming = waterYNow !== null && (waterYNow - groundYNow) > 1.05;

    // Kontrol menyelam (tahan C / Ctrl) & naik ke permukaan (Space) saat di air dalam
    if (isSwimming && !isModalOpen) {
      if (keysRef.current.dive) {
        diveDepthRef.current = Math.min(3.5, diveDepthRef.current + dt * 2.4);
      } else if (keysRef.current.surface) {
        diveDepthRef.current = Math.max(0, diveDepthRef.current - dt * 3.0);
      }
    } else {
      diveDepthRef.current = 0;
    }

    // Ketinggian renang mengikuti permukaan air raycast (waterY) secara presisi:
    // berenang maju (waterY - 0.92) & mengapung diam (waterY - 1.42) agar badan masuk ke dalam air (tidak di atas air)!
    const computeSwimY = (floorY, waterY, movingNow) => {
      const baseSurface = movingNow ? waterY - 0.92 : waterY - 1.42;
      const surfaceY = baseSurface + Math.sin(t * 2.5) * 0.05;
      return Math.max(floorY + 0.25, surfaceY - diveDepthRef.current);
    };

    // Auto-walk halus menuju Mading (berdiri) atau Bangku Warung (duduk) sebelum kamera zoom-in!
    const autoGoal = hikerPosRef.current.autoWalkTo;
    let isAutoWalking = false;
    if (autoGoal) {
      const adx = autoGoal.x - hikerPosRef.current.x;
      const adz = autoGoal.z - hikerPosRef.current.z;
      const adist = Math.hypot(adx, adz);
      if (adist > 0.16) {
        isAutoWalking = true;
        const step = Math.min(adist, 4.2 * dt);
        const nx = hikerPosRef.current.x + (adx / adist) * step;
        const nz = hikerPosRef.current.z + (adz / adist) * step;
        const ny = sampleMapHeight(nx, nz, OUTER_GROUND_Y) + 0.1;
        hikerPosRef.current.set(nx, ny, nz);
        const walkAngle = Math.atan2(adx, adz);
        let dAng = walkAngle - facingAngleRef.current;
        while (dAng > Math.PI) dAng -= Math.PI * 2;
        while (dAng < -Math.PI) dAng += Math.PI * 2;
        facingAngleRef.current += dAng * Math.min(1, dt * 12);
      } else {
        facingAngleRef.current = autoGoal.yaw;
        hikerPosRef.current.isSitting = Boolean(autoGoal.sitOnArrive);
        hikerPosRef.current.focusCam = autoGoal.focusCam;
        hikerPosRef.current.autoWalkTo = null;
      }
    }

    // Jalankan animasi transisi berputar 360° halus saat berganti jas hujan <-> tas carrier
    if (isRainy !== displayedRainRef.current && rainSwapTimerRef.current <= 0) {
      rainSwapTimerRef.current = 0.52;
    }
    let swapSpinY = 0;
    if (rainSwapTimerRef.current > 0) {
      rainSwapTimerRef.current = Math.max(0, rainSwapTimerRef.current - dt);
      const progress = 1 - rainSwapTimerRef.current / 0.52;
      swapSpinY = progress * Math.PI * 2;
      if (progress >= 0.5) displayedRainRef.current = isRainy;
    }

    // Pilih mode model aktif: sit (duduk di bangku warung), idle (berdiri diam / lihat mading), walk (jalan), swim, float
    const isSittingNow = Boolean(hikerPosRef.current.isSitting) && !isMoving && !isAutoWalking;
    const activeMode = isSittingNow
      ? 'sit'
      : isSwimming
        ? (isMoving ? 'swim' : 'float')
        : (isMoving || isAutoWalking ? 'walk' : 'idle');
    const activeKey = `${displayedRainRef.current ? 'rain' : 'dry'}_${activeMode}`;

    Object.entries(modelRefs.current).forEach(([k, grp]) => {
      if (grp) grp.visible = k === activeKey;
    });

    // Jalankan animasi jalan saat bergerak manual maupun auto-walk ke Mading/Warung; animasi swim & float terus berjalan mulus
    const walkActs = displayedRainRef.current ? rainWalkAnims.actions : dryWalkAnims.actions;
    const walkFirst = walkActs && Object.values(walkActs)[0];
    if (walkFirst) {
      walkFirst.paused = !(isMoving || isAutoWalking) || isSwimming;
      walkFirst.timeScale = isSprinting ? 1.35 : 0.95;
    }

    if (isMoving) {
      const len = Math.hypot(inputX, inputZ);
      inputX /= len;
      inputZ /= len;

      const yaw = orbitRef.current.yaw;
      const moveX = inputX * Math.cos(yaw) + inputZ * Math.sin(yaw);
      const moveZ = -inputX * Math.sin(yaw) + inputZ * Math.cos(yaw);

      // Kecepatan jalan natural (tidak terlalu cepat) & lebih pelan saat berenang
      const speed = isSwimming ? 2.6 : isSprinting ? 6.8 : 3.8;
      let nextX = hikerPosRef.current.x + moveX * speed * dt;
      let nextZ = hikerPosRef.current.z + moveZ * speed * dt;

      // 3 iterasi collision agar tidak pernah menembus pohon, batu, atau tenda
      const cols = mapCollidersRef.current || [];
      let hitTag = null;
      const actorR = 0.58;
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          const dx = nextX - c.x;
          const dz = nextZ - c.z;
          const minDist = actorR + c.radius;
          const dSq = dx * dx + dz * dz;
          if (dSq < minDist * minDist) {
            hitTag = c.tag;
            const d = Math.sqrt(dSq);
            if (d > 0.0001) {
              nextX += (dx / d) * (minDist - d);
              nextZ += (dz / d) * (minDist - d);
            }
          }
        }
      }
      if (hitTag) soundEngine.playBump(hitTag);

      const sampledY = sampleMapHeight(nextX, nextZ, OUTER_GROUND_Y);
      const nextWaterY = sampleWaterHeight(nextX, nextZ);
      const nextInLake = nextWaterY !== null && (nextWaterY - sampledY) > 1.05;
      const targetY = nextInLake ? computeSwimY(sampledY, nextWaterY, true) : sampledY + 0.01;
      // Transisi Y halus agar sepatu selalu menapak pas di tanah/tanjakan (tidak melayang!)
      const smoothY = hikerPosRef.current.y + (targetY - hikerPosRef.current.y) * Math.min(1, dt * (nextInLake ? 9 : 22));
      hikerPosRef.current.set(nextX, smoothY, nextZ);

      const targetAngle = Math.atan2(moveX, moveZ);
      let diff = targetAngle - facingAngleRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      facingAngleRef.current += diff * Math.min(1, dt * 12);

      if (!nextInLake) {
        stepTimerRef.current += dt;
        if (stepTimerRef.current >= (isSprinting ? 0.34 : 0.52)) {
          stepTimerRef.current = 0;
          soundEngine.playFootstep();
        }
      }
    } else {
      const targetY = isSwimming ? computeSwimY(groundYNow, waterYNow, false) : groundYNow + 0.01;
      hikerPosRef.current.y += (targetY - hikerPosRef.current.y) * Math.min(1, dt * 14);
      stepTimerRef.current = 0.25;
    }

    // Tidak perlu miring paksa lagi karena sudah pakai animasi berenang & mengapung asli dari Mixamo!
    if (bodyTiltRef.current) {
      bodyTiltRef.current.rotation.x = 0;
      bodyTiltRef.current.rotation.z = 0;
    }

    // Animasi riak air melingkar tepat di permukaan air raycast (waterYNow) saat berenang
    if (swimRippleRef.current) {
      swimRippleRef.current.visible = isSwimming && waterYNow !== null && diveDepthRef.current < 0.8;
      if (swimRippleRef.current.visible) {
        const pulse = (t * 0.9) % 1;
        swimRippleRef.current.scale.setScalar(0.7 + pulse * 1.4);
        swimRippleRef.current.position.y = (waterYNow + 0.04) - hikerPosRef.current.y;
      }
    }

    if (hikerPosRef.current.targetYaw !== undefined) {
      facingAngleRef.current = hikerPosRef.current.targetYaw;
      hikerPosRef.current.targetYaw = undefined;
    }

    groupRef.current.position.copy(hikerPosRef.current);
    groupRef.current.rotation.y = facingAngleRef.current + swapSpinY;

    const isPortrait = camera.aspect < 0.85;
    const camDist = orbitRef.current.distance * (isPortrait ? 1.2 : 1.0);
    const { yaw, pitch } = orbitRef.current;

    const offsetX = Math.sin(yaw) * Math.cos(pitch) * camDist;
    const offsetY = Math.sin(pitch) * camDist + 1.5;
    const offsetZ = Math.cos(yaw) * Math.cos(pitch) * camDist;

    let camX = hikerPosRef.current.x + offsetX;
    let camZ = hikerPosRef.current.z + offsetZ;

    // Anti-clipping kamera terhadap pohon: tarik kamera mendekat jika terhalang daun/batang pohon!
    const colsForCam = mapCollidersRef.current || [];
    for (let i = 0; i < colsForCam.length; i++) {
      const c = colsForCam[i];
      if (
        c.tag &&
        (c.tag.includes('cemara') || c.tag.includes('kiara') || c.tag.includes('pinus') || c.tag.includes('pohon') || c.tag.includes('tree'))
      ) {
        const treeR = c.radius + 1.15;
        const dx = camX - c.x;
        const dz = camZ - c.z;
        if (dx * dx + dz * dz < treeR * treeR) {
          camX = hikerPosRef.current.x + offsetX * 0.42;
          camZ = hikerPosRef.current.z + offsetZ * 0.42;
          break;
        }
      }
    }

    // Anti-clipping kamera terhadap tanah: pastikan kamera selalu di atas permukaan bukit/puncak!
    const camGroundY = sampleMapHeight(camX, camZ, -100);
    const camY = Math.max(hikerPosRef.current.y + offsetY, camGroundY + 1.85);

    // Responsif FOV otomatis untuk semua device (HP portrait, tablet, dan desktop)
    const targetFov = camera.aspect < 0.85 ? 62 : camera.aspect < 1.2 ? 56 : 50;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 8));
      camera.updateProjectionMatrix();
    }

    // Jika sedang melihat Mading MAP atau Proyek Warung: arahkan kamera 3D zoom-in responsif untuk semua rasio layar!
    if (hikerPosRef.current.focusCam) {
      const { pos, look } = hikerPosRef.current.focusCam;
      const lookVec = new THREE.Vector3(look[0], look[1], look[2]);
      const basePos = new THREE.Vector3(pos[0], pos[1], pos[2]);
      const aspect = camera.aspect || 1;
      const distMult = aspect < 1.25 ? Math.min(2.25, 1.32 / Math.max(aspect, 0.45)) : 1.0;
      const responsivePos = lookVec.clone().add(basePos.clone().sub(lookVec).multiplyScalar(distMult));
      camera.position.lerp(responsivePos, Math.min(1, dt * 6.5));
      camTargetRef.current.lerp(lookVec, Math.min(1, dt * 8));
      camera.lookAt(camTargetRef.current);
      return;
    }

    const desiredCamPos = new THREE.Vector3(camX, camY, camZ);
    camera.position.lerp(desiredCamPos, Math.min(1, dt * 6.5));

    const desiredLookAt = new THREE.Vector3(
      hikerPosRef.current.x,
      hikerPosRef.current.y + 1.5,
      hikerPosRef.current.z
    );
    camTargetRef.current.lerp(desiredLookAt, Math.min(1, dt * 8));
    camera.lookAt(camTargetRef.current);
  });

  return (
    <group ref={groupRef}>
      <group ref={bodyTiltRef}>
        <group ref={(el) => (modelRefs.current.dry_walk = el)} position={[0, dryWalk.yOffset, 0]} scale={dryWalk.scale}>
          <primitive object={dryWalk.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.rain_walk = el)} visible={false} position={[0, rainWalk.yOffset, 0]} scale={rainWalk.scale}>
          <primitive object={rainWalk.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.dry_idle = el)} visible={false} position={[0, dryIdle.yOffset, 0]} scale={dryIdle.scale}>
          <primitive object={dryIdle.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.rain_idle = el)} visible={false} position={[0, rainIdle.yOffset, 0]} scale={rainIdle.scale}>
          <primitive object={rainIdle.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.dry_sit = el)} visible={false} position={[0, drySit.yOffset, 0]} scale={drySit.scale}>
          <primitive object={drySit.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.rain_sit = el)} visible={false} position={[0, rainSit.yOffset, 0]} scale={rainSit.scale}>
          <primitive object={rainSit.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.dry_swim = el)} visible={false} position={[0, drySwim.yOffset, 0]} scale={drySwim.scale}>
          <primitive object={drySwim.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.rain_swim = el)} visible={false} position={[0, rainSwim.yOffset, 0]} scale={rainSwim.scale}>
          <primitive object={rainSwim.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.dry_float = el)} visible={false} position={[0, dryFloat.yOffset, 0]} scale={dryFloat.scale}>
          <primitive object={dryFloat.clone} />
        </group>
        <group ref={(el) => (modelRefs.current.rain_float = el)} visible={false} position={[0, rainFloat.yOffset, 0]} scale={rainFloat.scale}>
          <primitive object={rainFloat.clone} />
        </group>
      </group>

      {/* Riak lingkaran air halus saat berenang di danau */}
      <mesh ref={swimRippleRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.68, 0.74, 28]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.24} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

useGLTF.preload(assetUrl('/karakter/tascarier.glb'));
useGLTF.preload(assetUrl('/karakter/jashujan.glb'));
useGLTF.preload(assetUrl('/karakter/tascarier-berenang.glb'));
useGLTF.preload(assetUrl('/karakter/jashujan-berenang.glb'));
useGLTF.preload(assetUrl('/karakter/tascarier-ngapung.glb'));
useGLTF.preload(assetUrl('/karakter/jashujan-ngapung.glb'));
