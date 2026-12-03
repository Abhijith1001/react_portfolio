'use client';

import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DESK, MONITOR } from './sceneConfig';
import { createCodeScreenTexture, createDeskTexture } from './textures';

const KEY_ROWS = [15, 14, 14, 13, 12];

function Keyboard({ director }) {
  const capsRef = useRef(null);
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }), []);
  const count = KEY_ROWS.reduce((a, b) => a + b, 0) + 1;
  const capGeo = useMemo(() => new THREE.BoxGeometry(0.0235, 0.011, 0.0235), []);
  useEffect(
    () => () => {
      capGeo.dispose();
      glowMat.dispose();
    },
    [capGeo, glowMat],
  );

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    let i = 0;
    const pitch = 0.0275;
    KEY_ROWS.forEach((n, row) => {
      const width = n * pitch;
      for (let k = 0; k < n; k++) {
        o.position.set(-width / 2 + pitch / 2 + k * pitch, 0.016, -0.055 + row * pitch);
        o.scale.set(1, 1, 1);
        o.updateMatrix();
        capsRef.current.setMatrixAt(i++, o.matrix);
      }
    });
    o.position.set(0, 0.016, -0.055 + 5 * pitch);
    o.scale.set(6.2, 1, 1);
    o.updateMatrix();
    capsRef.current.setMatrixAt(i, o.matrix);
    capsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(() => {
    const m = director.monitor;
    glowMat.color.setRGB(0.12 * m, 0.3 * m, 0.9 * m);
  });

  return (
    <group position={[0, DESK.y + 0.02, DESK.z + 0.24]}>
      <mesh>
        <boxGeometry args={[0.44, 0.02, 0.17]} />
        <meshStandardMaterial color="#1b2230" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.0105, 0.012]} rotation-x={-Math.PI / 2} material={glowMat}>
        <planeGeometry args={[0.42, 0.15]} />
      </mesh>
      <instancedMesh ref={capsRef} args={[capGeo, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial color="#0d1118" roughness={0.6} metalness={0.15} />
      </instancedMesh>
    </group>
  );
}

function Monitor({ director, anchor }) {
  const screenMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }), []);
  useEffect(() => () => screenMat.dispose(), [screenMat]);
  useFrame(() => {
    const m = director.monitor;
    screenMat.color.setRGB(0.05 * m, 0.16 * m, 0.42 * m);
  });

  return (
    <group position={[MONITOR.x, MONITOR.y, MONITOR.z - 0.016]}>
      <mesh>
        <boxGeometry args={[MONITOR.width + 0.03, MONITOR.height + 0.034, 0.028]} />
        <meshStandardMaterial color="#0b0f16" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.004, 0.0145]} material={screenMat}>
        <planeGeometry args={[MONITOR.width, MONITOR.height]} />
      </mesh>
      <mesh position={[0, -0.27, -0.035]}>
        <boxGeometry args={[0.06, 0.3, 0.025]} />
        <meshStandardMaterial color="#1c2431" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, -MONITOR.y + DESK.y + 0.026, 0.0]}>
        <boxGeometry args={[0.3, 0.012, 0.19]} />
        <meshStandardMaterial color="#1c2431" metalness={0.85} roughness={0.3} />
      </mesh>
      {/* Anchor for the interactive screen UI (real DOM projected in 3D) */}
      <group ref={anchor} position={[0, 0.004, 0.016]} />
    </group>
  );
}

function SideMonitor({ director }) {
  const texture = useMemo(() => createCodeScreenTexture(), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: texture, color: '#000000', toneMapped: false }), [texture]);
  useEffect(
    () => () => {
      texture.dispose();
      mat.dispose();
    },
    [texture, mat],
  );
  useFrame(() => {
    mat.color.setScalar(0.25 + 0.7 * Math.max(director.monitor, director.power * 0.6));
  });
  const w = 0.82;
  const h = w * 0.5625;
  return (
    <group position={[0.98, 1.13, DESK.z - 0.1]} rotation-y={-0.5}>
      <mesh>
        <boxGeometry args={[w + 0.026, h + 0.03, 0.026]} />
        <meshStandardMaterial color="#0b0f16" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.003, 0.0135]} material={mat}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[0, -0.24, -0.03]}>
        <boxGeometry args={[0.05, 0.26, 0.022]} />
        <meshStandardMaterial color="#1c2431" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, -1.13 + DESK.y + 0.026, 0.0]}>
        <boxGeometry args={[0.24, 0.012, 0.16]} />
        <meshStandardMaterial color="#1c2431" metalness={0.85} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Operator desk at the end of the aisle; its main monitor hosts the DOM login UI. */
function Workstation({ director, monitorAnchor, lights = 'full' }) {
  const deskTexture = useMemo(() => createDeskTexture(), []);
  useEffect(() => () => deskTexture.dispose(), [deskTexture]);
  const glowRef = useRef(null);
  const spotRef = useRef(null);
  const stripMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }), []);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, DESK.y, DESK.z);
    return o;
  }, []);
  useEffect(() => () => stripMat.dispose(), [stripMat]);

  useFrame(() => {
    const m = director.monitor;
    if (glowRef.current) glowRef.current.intensity = 2.4 * m;
    // Without the monitor-glow light (lean tiers) the desk lamp carries the scene.
    if (spotRef.current) spotRef.current.intensity = 3 + (lights === 'full' ? 14 : 18 + 6 * m) * Math.min(1, director.power);
    stripMat.color.setRGB(0.25 * m * 2, 0.55 * m * 2, 1.0 * m * 2);
  });

  return (
    <group>
      <mesh position={[0, DESK.y, DESK.z]}>
        <boxGeometry args={[DESK.width, 0.04, DESK.depth]} />
        <meshStandardMaterial map={deskTexture} color="#8d8478" roughness={0.42} metalness={0.15} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (DESK.width / 2 - 0.06), DESK.y / 2, DESK.z]}>
          <boxGeometry args={[0.05, DESK.y - 0.02, DESK.depth - 0.1]} />
          <meshStandardMaterial color="#141a24" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, DESK.y - 0.026, DESK.z + DESK.depth / 2 - 0.04]} material={stripMat}>
        <boxGeometry args={[DESK.width - 0.2, 0.006, 0.008]} />
      </mesh>

      <Monitor director={director} anchor={monitorAnchor} />
      <SideMonitor director={director} />
      <Keyboard director={director} />

      <mesh position={[0.4, DESK.y + 0.022, DESK.z + 0.24]}>
        <boxGeometry args={[0.26, 0.003, 0.22]} />
        <meshStandardMaterial color="#0c1017" roughness={0.95} />
      </mesh>
      <mesh position={[0.4, DESK.y + 0.034, DESK.z + 0.25]} scale={[0.032, 0.017, 0.055]}>
        <sphereGeometry args={[1, 20, 12]} />
        <meshStandardMaterial color="#1a2130" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[-0.68, DESK.y + 0.07, DESK.z + 0.12]}>
        <cylinderGeometry args={[0.04, 0.036, 0.1, 20]} />
        <meshStandardMaterial color="#d9dee7" roughness={0.35} metalness={0.05} />
      </mesh>
      {/* Soft contact shade under the desk items */}
      <mesh position={[0, DESK.y + 0.0205, DESK.z]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[DESK.width * 0.8, DESK.depth * 0.6]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      {lights !== 'minimal' ? (
        <spotLight
          ref={spotRef}
          position={[0, 3.0, DESK.z + 0.8]}
          target={target}
          angle={0.62}
          penumbra={0.8}
          distance={6}
          decay={1.4}
          intensity={0}
          color="#e3ecff"
        />
      ) : null}
      <primitive object={target} />
      {lights === 'full' ? (
        <pointLight ref={glowRef} position={[0, MONITOR.y, MONITOR.z + 0.45]} color="#5b9bff" intensity={0} distance={2.6} decay={2} />
      ) : null}
    </group>
  );
}

export default memo(Workstation);
