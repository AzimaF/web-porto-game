import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { assetUrl } from '../utils/assetUrl';
import { SkeletonUtils } from 'three-stdlib';
import * as THREE from 'three';

function stripRootMotion(clips) {
  return clips.map((clip) => {
    const cloned = clip.clone();
    cloned.tracks = cloned.tracks.map((track) => {
      if (track.name.endsWith('.position') && track.name.toLowerCase().includes('hips')) {
        const t = track.clone();
        const vals = t.values;
        const x0 = vals[0];
        const z0 = vals[2];
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = x0;
          vals[i + 2] = z0;
        }
        return t;
      }
      return track;
    });
    return cloned;
  });
}

function fixMixamoMaterials(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        m.transparent = false;
        m.opacity = 1;
        m.alphaTest = 0;
        m.depthWrite = true;
        m.depthTest = true;
        m.side = THREE.FrontSide;
        m.needsUpdate = true;
      });
    }
  });
}

function measureModel(root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  return { height: Math.max(size.y, 0.01), minY: box.min.y };
}

// Karakter Mixamo (Pos 1 & Pos 2):
// Duduk di api unggun -> Jalan ke depan tenda -> Jongkok (berdiri-jongkok) masuk tenda saat hujan;
// Saat hujan reda -> Keluar tenda sambil berdiri (jongkok-berdiri) -> Jalan kembali duduk di api unggun!
export default function MixamoPos1Camper({ name, position, tentPos, aisleX = null, rotationY = 0, isRainy, mapCollidersRef }) {
  const crouchPrefix = name === 'Remy' ? 'Remy' : name.toLowerCase();
  const sitUrl = assetUrl(`/karakter/Orang-Tenda/${name}-Sitting.glb`);
  const walkUrl = assetUrl(`/karakter/Orang-Tenda/${name}-Walking.glb`);
  const crouchInUrl = assetUrl(`/karakter/Orang-Tenda/${crouchPrefix}-berdiri-jongkok.glb`);
  const standOutUrl = assetUrl(`/karakter/Orang-Tenda/${crouchPrefix}-jongkok-berdiri.glb`);

  const sitGltf = useGLTF(sitUrl);
  const walkGltf = useGLTF(walkUrl);
  const crouchInGltf = useGLTF(crouchInUrl);
  const standOutGltf = useGLTF(standOutUrl);

  const groupRef = useRef();
  const sitRef = useRef();
  const walkRef = useRef();
  const crouchInRef = useRef();
  const standOutRef = useRef();
  const posRef = useRef(new THREE.Vector3(position[0], position[1], position[2]));
  // Stage: 0 = duduk, 1 = masuk koridor tengah (x=-26), 2 = susuri koridor sampai depan tenda sendiri, 3 = jongkok di pintu tenda, 4 = di dalam tenda
  const stageRef = useRef(0);
  const crouchTimerRef = useRef(0);
  const dynColliderRef = useRef({ x: position[0], z: position[2], radius: 0.55, tag: 'npc' });

  useEffect(() => {
    const col = dynColliderRef.current;
    if (mapCollidersRef?.current && !mapCollidersRef.current.includes(col)) {
      mapCollidersRef.current.push(col);
    }
    return () => {
      if (mapCollidersRef?.current) {
        const idx = mapCollidersRef.current.indexOf(col);
        if (idx >= 0) mapCollidersRef.current.splice(idx, 1);
      }
    };
  }, [mapCollidersRef]);

  const {
    sitScene,
    walkScene,
    crouchInScene,
    standOutScene,
    scale,
    sitYOffset,
    walkYOffset,
    crouchInYOffset,
    standOutYOffset,
    sitClips,
    walkClips,
    crouchInClips,
    standOutClips,
  } = useMemo(() => {
    const sScene = SkeletonUtils.clone(sitGltf.scene);
    const wScene = SkeletonUtils.clone(walkGltf.scene);
    const ciScene = SkeletonUtils.clone(crouchInGltf.scene);
    const soScene = SkeletonUtils.clone(standOutGltf.scene);
    fixMixamoMaterials(sScene);
    fixMixamoMaterials(wScene);
    fixMixamoMaterials(ciScene);
    fixMixamoMaterials(soScene);

    const walkMetrics = measureModel(wScene);
    const sitMetrics = measureModel(sScene);
    const ciMetrics = measureModel(ciScene);
    const soMetrics = measureModel(soScene);

    const targetScale = 2.05 / walkMetrics.height;
    return {
      sitScene: sScene,
      walkScene: wScene,
      crouchInScene: ciScene,
      standOutScene: soScene,
      scale: targetScale,
      walkYOffset: -walkMetrics.minY * targetScale,
      sitYOffset: -sitMetrics.minY * targetScale - 0.08,
      crouchInYOffset: -ciMetrics.minY * targetScale - 0.22,
      standOutYOffset: -soMetrics.minY * targetScale - 0.22,
      sitClips: stripRootMotion(sitGltf.animations || []),
      walkClips: stripRootMotion(walkGltf.animations || []),
      crouchInClips: stripRootMotion(crouchInGltf.animations || []),
      standOutClips: stripRootMotion(standOutGltf.animations || []),
    };
  }, [sitGltf, walkGltf, crouchInGltf, standOutGltf]);

  const sitAnims = useAnimations(sitClips, sitRef);
  const walkAnims = useAnimations(walkClips, walkRef);
  const crouchInAnims = useAnimations(crouchInClips, crouchInRef);
  const standOutAnims = useAnimations(standOutClips, standOutRef);

  useEffect(() => {
    const sitAct = sitAnims.actions && Object.values(sitAnims.actions)[0];
    const walkAct = walkAnims.actions && Object.values(walkAnims.actions)[0];
    const ciAct = crouchInAnims.actions && Object.values(crouchInAnims.actions)[0];
    const soAct = standOutAnims.actions && Object.values(standOutAnims.actions)[0];
    if (sitAct) sitAct.reset().play();
    if (walkAct) walkAct.reset().play();
    // Mainkan animasi jongkok & berdiri HANYA 1 KALI (LoopOnce + clampWhenFinished) agar tidak pernah berulang!
    if (ciAct) {
      ciAct.setLoop(THREE.LoopOnce, 1);
      ciAct.clampWhenFinished = true;
    }
    if (soAct) {
      soAct.setLoop(THREE.LoopOnce, 1);
      soAct.clampWhenFinished = true;
    }
    return () => [sitAct, walkAct, ciAct, soAct].forEach((a) => a && a.stop());
  }, [sitAnims.actions, walkAnims.actions, crouchInAnims.actions, standOutAnims.actions]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!groupRef.current) return;

    const corridorX = aisleX !== null ? aisleX : (position[0] + tentPos[0]) * 0.5;
    // Titik berhenti di LUAR ujung teras/kanopi tenda (2.95m dari pusat tenda) agar 0% menembus teras saat jalan & jongkok!
    const dirToCorridor = Math.sign(corridorX - tentPos[0]) || 1;
    const doorX = tentPos[0] + dirToCorridor * 2.95;
    const doorZ = tentPos[2];

    if (isRainy) {
      if (stageRef.current === 0) stageRef.current = 1;
    } else {
      if (stageRef.current === 4) {
        stageRef.current = 3;
        const soAct = standOutAnims.actions && Object.values(standOutAnims.actions)[0];
        crouchTimerRef.current = soAct ? Math.min(1.0, soAct.getClip().duration) : 0.75;
        if (soAct) soAct.reset().play();
      }
    }

    let mode = 'sit'; // 'sit' | 'walk' | 'crouchIn' | 'standOut' | 'hidden'

    if (stageRef.current === 4 && isRainy) {
      mode = 'hidden';
    } else if (stageRef.current === 3) {
      // Sedang jongkok masuk tenda (isRainy) atau jongkok-berdiri keluar tenda (!isRainy)
      crouchTimerRef.current -= dt;
      mode = isRainy ? 'crouchIn' : 'standOut';
      groupRef.current.rotation.y = Math.atan2(tentPos[0] - doorX, 0) + (isRainy ? 0 : Math.PI);
      if (crouchTimerRef.current <= 0) {
        stageRef.current = isRainy ? 4 : 2;
      }
    } else {
      // Jalur L-shape memutar dekat api unggun lalu masuk koridor tengah (x = -26.0)
      // agar 0% melewati api unggun dan 0% menyenggol teras/kanopi tenda!
      const sideSign = position[0] < corridorX ? -1 : 1;
      const bypassX = aisleX !== null ? corridorX + sideSign * 1.15 : corridorX;
      const bypassZ = aisleX !== null ? Math.max(position[2], 22.8) : position[2];
      const waypoints = [
        [position[0], position[2]], // 0: duduk di batang kayu
        [bypassX, bypassZ],         // 1: memutar di samping api unggun (tidak lewat tengah api)
        [corridorX, doorZ],         // 2: jalan lurus di tengah koridor sampai sejajar tenda sendiri
      ];
      const target =
        stageRef.current === 2 && isRainy
          ? [doorX, doorZ]
          : waypoints[stageRef.current];

      const dx = target[0] - posRef.current.x;
      const dz = target[1] - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 0.25) {
        if (isRainy) {
          if (stageRef.current === 1) stageRef.current = 2;
          else if (stageRef.current === 2) {
            stageRef.current = 3;
            const ciAct = crouchInAnims.actions && Object.values(crouchInAnims.actions)[0];
            crouchTimerRef.current = ciAct ? Math.min(1.0, ciAct.getClip().duration) : 0.75;
            if (ciAct) ciAct.reset().play();
          }
        } else {
          if (stageRef.current === 2) stageRef.current = 1;
          else if (stageRef.current === 1) stageRef.current = 0;
        }
      }

      const atSeat = !isRainy && stageRef.current === 0 && dist <= 0.25;
      if (!atSeat && dist > 0.05) {
        mode = 'walk';
        const prevX = posRef.current.x;
        const prevZ = posRef.current.z;
        const speed = isRainy ? 3.5 : 2.9;
        const step = Math.min(dist, speed * dt);
        posRef.current.x += (dx / dist) * step;
        posRef.current.z += (dz / dist) * step;

        // Hindari menembus teman sesama orang tenda secara halus (sidestep ringan agar tidak saling macet)
        if (mapCollidersRef?.current) {
          for (let i = 0; i < mapCollidersRef.current.length; i++) {
            const c = mapCollidersRef.current[i];
            if (c === dynColliderRef.current || !c.radius || c.tag !== 'npc-camper') continue;
            const ox = posRef.current.x - c.x;
            const oz = posRef.current.z - c.z;
            const od = Math.hypot(ox, oz);
            const minDist = 0.72;
            if (od > 0.001 && od < minDist) {
              const push = (minDist - od) * 0.25;
              posRef.current.x += (ox / od) * push;
              posRef.current.z += (oz / od) * push;
            }
          }
        }

        const mvX = posRef.current.x - prevX;
        const mvZ = posRef.current.z - prevZ;
        if (Math.hypot(mvX, mvZ) > 0.005) {
          groupRef.current.rotation.y = Math.atan2(mvX, mvZ);
        } else {
          groupRef.current.rotation.y = Math.atan2(dx, dz);
        }
      } else {
        mode = 'sit';
        groupRef.current.rotation.y = rotationY;
      }
    }

    const isHidden = mode === 'hidden';
    groupRef.current.visible = !isHidden;
    groupRef.current.position.copy(posRef.current);

    // Update collider dinamis mengikuti posisi gerak orang tenda setiap frame (0 saat di dalam tenda)
    dynColliderRef.current.x = posRef.current.x;
    dynColliderRef.current.z = posRef.current.z;
    dynColliderRef.current.radius = isHidden ? 0 : 0.55;

    if (sitRef.current) sitRef.current.visible = mode === 'sit';
    if (walkRef.current) walkRef.current.visible = mode === 'walk';
    if (crouchInRef.current) crouchInRef.current.visible = mode === 'crouchIn';
    if (standOutRef.current) standOutRef.current.visible = mode === 'standOut';
  });

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]}>
      <group ref={sitRef} position={[0, sitYOffset, 0]} scale={scale}>
        <primitive object={sitScene} />
      </group>
      <group ref={walkRef} position={[0, walkYOffset, 0]} scale={scale} visible={false}>
        <primitive object={walkScene} />
      </group>
      <group ref={crouchInRef} position={[0, crouchInYOffset, 0]} scale={scale} visible={false}>
        <primitive object={crouchInScene} />
      </group>
      <group ref={standOutRef} position={[0, standOutYOffset, 0]} scale={scale} visible={false}>
        <primitive object={standOutScene} />
      </group>
    </group>
  );
}
