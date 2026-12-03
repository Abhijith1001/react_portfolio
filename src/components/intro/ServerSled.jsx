'use client';

import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RACK } from './sceneConfig';
import { createBezelTexture, createServerTopTexture, drawServerBezel } from './textures';

const SLED = { width: 0.48, height: 0.088, depth: 0.75, y: 1.24 };

/**
 * A 2U server that slides out of the inspected project rack, lid off, with
 * the project's name on its bezel. `director.sled` (0 → 1) drives the slide.
 */
function ServerSled({ director, racks }) {
  const group = useRef(null);
  const slider = useRef(null);
  const current = useRef(-1);

  const tex = useMemo(() => ({ top: createServerTopTexture(), bezel: createBezelTexture() }), []);
  const mat = useMemo(
    () => ({
      chassis: new THREE.MeshStandardMaterial({ color: '#2b3139', metalness: 0.8, roughness: 0.35 }),
      top: new THREE.MeshStandardMaterial({
        map: tex.top,
        emissiveMap: tex.top,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.18,
        metalness: 0.3,
        roughness: 0.6,
      }),
      bezel: new THREE.MeshBasicMaterial({ map: tex.bezel.texture, toneMapped: false }),
      rail: new THREE.MeshStandardMaterial({ color: '#9aa3ae', metalness: 0.9, roughness: 0.25 }),
    }),
    [tex],
  );
  const geo = useMemo(
    () => ({
      chassis: new THREE.BoxGeometry(SLED.width, SLED.height, SLED.depth),
      top: new THREE.PlaneGeometry(SLED.width - 0.01, SLED.depth - 0.01),
      bezel: new THREE.PlaneGeometry(SLED.width, SLED.height),
      rail: new THREE.BoxGeometry(0.01, 0.028, SLED.depth),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mat).forEach((m) => m.dispose());
      tex.top.dispose();
      tex.bezel.texture.dispose();
    },
    [geo, mat, tex],
  );

  useFrame(() => {
    const g = group.current;
    const rack = racks[director.sledRack];
    const out = director.sled;
    g.visible = Boolean(rack) && out > 0.001;
    if (!g.visible) return;
    if (current.current !== rack.index) {
      current.current = rack.index;
      g.matrix.copy(rack.matrix);
      g.matrixWorldNeedsUpdate = true;
      drawServerBezel(tex.bezel.canvas, rack.project?.title?.toUpperCase() || rack.label, rack.project?.accent || '#60A5FA');
      tex.bezel.texture.needsUpdate = true;
    }
    const closedZ = RACK.depth / 2 - SLED.depth / 2 - 0.02;
    const openZ = RACK.depth / 2 + SLED.depth / 2 - 0.14;
    slider.current.position.z = THREE.MathUtils.lerp(closedZ, openZ, out);
  });

  return (
    <group ref={group} matrixAutoUpdate={false} visible={false}>
      <group ref={slider} position={[0, SLED.y - RACK.height / 2, 0]}>
        <mesh geometry={geo.chassis} material={mat.chassis} />
        <mesh geometry={geo.top} material={mat.top} rotation={[-Math.PI / 2, 0, Math.PI]} position={[0, SLED.height / 2 + 0.001, 0]} />
        <mesh geometry={geo.bezel} material={mat.bezel} position={[0, 0, SLED.depth / 2 + 0.001]} />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={geo.rail} material={mat.rail} position={[s * (SLED.width / 2 + 0.008), 0, -0.05]} />
        ))}
      </group>
    </group>
  );
}

export default memo(ServerSled);
