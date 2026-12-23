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

// Penjaga Warung Nyak John (diam ramah di belakang konter warung)
export function MixamoWarungKeeper({ position = [10, 9.2, -17.8], rotationY = 0 }) {
  const gltf = useGLTF(assetUrl('/karakter/penjaga-warung.glb'));
  const modelRef = useRef();

  const { scene, scale, yOffset, clips } = useMemo(() => {
    const s = SkeletonUtils.clone(gltf.scene);
    fixMixamoMaterials(s);
    const m = measureModel(s);
    const sc = 2.02 / m.height;
    return {
      scene: s,
      scale: sc,
      yOffset: -m.minY * sc,
      clips: stripRootMotion(gltf.animations || []),
    };
  }, [gltf]);

  const anims = useAnimations(clips, modelRef);

  useEffect(() => {
    const action = anims.actions && Object.values(anims.actions)[0];
    if (action) action.reset().play();
    return () => {
      if (action) action.stop();
    };
  }, [anims.actions]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group ref={modelRef} position={[0, yOffset, 0]} scale={scale}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

// Penjaga Shelter Danau: koordinat dihitung tepat dari rotasi Shelter_Darurat_Danau (-52.5°)!
// Berdiri tepat di DEPAN Mading MAP menghadap mading, saat hujan berjalan sejajar di depan fasad menuju tangga pintu depan lalu masuk lurus.
export function MixamoShelterKeeper({
  idlePos = [15.52, 15.46, -73.78],
  doorPos = [13.72, 15.46, -76.12],
  shelterPos = [16.14, 15.46, -77.98],
  rotationY = 2.22,
  isRainy,
}) {
  const idleGltf = useGLTF(assetUrl('/karakter/Penjaga-warung-berdiri.glb'));
  const walkGltf = useGLTF(assetUrl('/karakter/Penjaga-warung-Walking.glb'));

  const groupRef = useRef();
  const idleRef = useRef();
  const walkRef = useRef();
  const posRef = useRef(new THREE.Vector3(idlePos[0], idlePos[1], idlePos[2]));
  // Waypoints: 0 = tepat di depan mading, 1 = tepat di depan tangga pintu shelter, 2 = masuk ke dalam shelter
  const stageRef = useRef(0);

  const { idleScene, walkScene, scale, idleYOffset, walkYOffset, idleClips, walkClips } = useMemo(() => {
    const iScene = SkeletonUtils.clone(idleGltf.scene);
    const wScene = SkeletonUtils.clone(walkGltf.scene);
    fixMixamoMaterials(iScene);
    fixMixamoMaterials(wScene);

    const iMetrics = measureModel(iScene);
    const wMetrics = measureModel(wScene);
    const sc = 2.05 / wMetrics.height;
    return {
      idleScene: iScene,
      walkScene: wScene,
      scale: sc,
      idleYOffset: -iMetrics.minY * sc,
      walkYOffset: -wMetrics.minY * sc,
      idleClips: stripRootMotion(idleGltf.animations || []),
      walkClips: stripRootMotion(walkGltf.animations || []),
    };
  }, [idleGltf, walkGltf]);

  const idleAnims = useAnimations(idleClips, idleRef);
  const walkAnims = useAnimations(walkClips, walkRef);

  useEffect(() => {
    const iAct = idleAnims.actions && Object.values(idleAnims.actions)[0];
    const wAct = walkAnims.actions && Object.values(walkAnims.actions)[0];
    if (iAct) iAct.reset().play();
    if (wAct) wAct.reset().play();
    return () => {
      if (iAct) iAct.stop();
      if (wAct) wAct.stop();
    };
  }, [idleAnims.actions, walkAnims.actions]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!groupRef.current) return;

    const waypoints = [idlePos, doorPos, shelterPos];

    if (isRainy && stageRef.current < 2) {
      if (stageRef.current === 0) stageRef.current = 1;
    } else if (!isRainy && stageRef.current > 0) {
      if (stageRef.current === 2) stageRef.current = 1;
    }

    const target = waypoints[stageRef.current];
    const dx = target[0] - posRef.current.x;
    const dz = target[2] - posRef.current.z;
    const dist = Math.hypot(dx, dz);

    if (dist <= 0.22) {
      if (isRainy && stageRef.current < 2) stageRef.current += 1;
      else if (!isRainy && stageRef.current > 0) stageRef.current -= 1;
    }

    const atShelterInside = isRainy && stageRef.current === 2 && dist <= 0.95;
    const atIdleMading = !isRainy && stageRef.current === 0 && dist <= 0.22;
    const isWalking = !atShelterInside && !atIdleMading;

    if (isWalking && dist > 0.05) {
      const speed = isRainy ? 3.2 : 2.6;
      const step = Math.min(dist, speed * dt);
      posRef.current.x += (dx / dist) * step;
      posRef.current.z += (dz / dist) * step;
      groupRef.current.rotation.y = Math.atan2(dx, dz);
    } else if (atIdleMading) {
      groupRef.current.rotation.y = rotationY;
    }

    groupRef.current.visible = !atShelterInside;
    groupRef.current.position.copy(posRef.current);

    if (idleRef.current) idleRef.current.visible = !isWalking && !atShelterInside;
    if (walkRef.current) walkRef.current.visible = isWalking && !atShelterInside;
  });

  return (
    <group ref={groupRef} position={idlePos} rotation={[0, rotationY, 0]}>
      <group ref={idleRef} position={[0, idleYOffset, 0]} scale={scale}>
        <primitive object={idleScene} />
      </group>
      <group ref={walkRef} position={[0, walkYOffset, 0]} scale={scale} visible={false}>
        <primitive object={walkScene} />
      </group>
    </group>
  );
}
