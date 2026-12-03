'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import ServerRacks from './ServerRacks';
import ServerSled from './ServerSled';
import Room from './Room';
import Workstation from './Workstation';
import CameraRig from './CameraRig';
import AboutCards from './AboutCards';
import SceneEffects from './SceneEffects';
import { DomProjector } from './ScreenProjector';
import { MONITOR, QUALITY, SCREEN_PX } from './sceneConfig';
import { buildAboutSlots, buildCameraPath, buildRacks } from './layout';

/** Reports readiness after the first frames (shaders compiled, textures uploaded). */
function ReadySignal({ onReady }) {
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    frames.current += 1;
    if (frames.current >= 3) {
      done.current = true;
      onReady?.();
    }
  });
  return null;
}

/** Releases GPU memory when the intro unmounts. */
function Cleanup() {
  const gl = useThree((s) => s.gl);
  useEffect(
    () => () => {
      gl.renderLists?.dispose();
    },
    [gl],
  );
  return null;
}

const DOWNGRADE = { high: 'standard', standard: 'low', low: 'low' };

/** Device pixel ratio for a quality level, capped by its pixel budget. */
function pickDpr(quality) {
  if (!quality.pixelBudget || typeof window === 'undefined') return quality.dpr;
  const area = Math.max(1, window.innerWidth * window.innerHeight);
  const cap = Math.sqrt(quality.pixelBudget / area);
  return Math.max(0.6, Math.min(quality.dpr[1], window.devicePixelRatio || 1, cap));
}

function useBudgetedDpr(quality) {
  const [dpr, setDpr] = useState(() => pickDpr(quality));
  useEffect(() => {
    setDpr(pickDpr(quality));
    let id = 0;
    const onResize = () => {
      clearTimeout(id);
      id = setTimeout(() => setDpr(pickDpr(quality)), 200);
    };
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', onResize);
    };
  }, [quality]);
  return dpr;
}

/**
 * The data hall. Loaded lazily (next/dynamic, no SSR) and unmounted entirely
 * once the visitor reaches the desktop. Quality starts from the detected GPU
 * class and steps down automatically if the frame rate drops.
 */
export default function ServerRoomScene({ director, gpuTier, paused, overlay, onReady, onInspect, onLayout }) {
  const [level, setLevel] = useState(gpuTier);
  const [armed, setArmed] = useState(false);
  const quality = QUALITY[level];
  const dpr = useBudgetedDpr(quality);
  const antialias = useMemo(() => QUALITY[gpuTier].antialias, [gpuTier]);
  const monitorAnchor = useRef(null);
  const racks = useMemo(buildRacks, []);
  const path = useMemo(buildCameraPath, []);
  const about = useMemo(() => buildAboutSlots(racks, path), [racks, path]);
  const pace = useMemo(() => {
    const reads = about.map((a) => a.read);
    return { reads, first: Math.min(...reads), last: Math.max(...reads) };
  }, [about]);

  // Share the layout with the controller (HUD markers, inspect positions).
  useEffect(() => {
    onLayout?.({ racks, path, about });
  }, [racks, path, about, onLayout]);

  // Start watching the frame rate only after shaders and textures have settled.
  const handleReady = useMemo(
    () => () => {
      onReady?.();
      setTimeout(() => setArmed(true), 1500);
    },
    [onReady],
  );

  return (
    <Canvas
      className="!absolute inset-0"
      dpr={dpr}
      frameloop={paused ? 'never' : 'always'}
      gl={{ antialias, powerPreference: 'high-performance', stencil: false, alpha: false }}
      camera={{ fov: 50, near: 0.05, far: 40, position: [0, 1.68, 10.4] }}
      onPointerMissed={() => {
        director.hoverRack = -1;
      }}
    >
      <color attach="background" args={['#04060a']} />
      <fogExp2 attach="fog" args={['#04060a', 0.045]} />

      <Environment resolution={64} frames={1} environmentIntensity={0.55}>
        <Lightformer form="rect" intensity={3} color="#dbe8ff" position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[0.6, 24, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#3B82F6" position={[-4, 1.5, 0]} rotation-y={Math.PI / 2} scale={[24, 0.4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#22D3EE" position={[4, 1.5, 0]} rotation-y={-Math.PI / 2} scale={[24, 0.4, 1]} />
      </Environment>

      <Suspense fallback={null}>
        <Room director={director} quality={quality} />
        <ServerRacks director={director} racks={racks} quality={quality} labelRef={overlay.label} onInspect={onInspect} />
        <ServerSled director={director} racks={racks} />
        <Workstation director={director} monitorAnchor={monitorAnchor} lights={quality.lights} />
        <AboutCards director={director} slots={about} mirror={quality.mirror} />
      </Suspense>

      <CameraRig director={director} path={path} pace={pace} />
      <DomProjector anchor={monitorAnchor} refs={overlay} pxToWorld={MONITOR.width / SCREEN_PX.width} />
      {quality.bloom ? <SceneEffects /> : null}

      {/* Step quality down as soon as the frame rate is visibly below the display's. */}
      {armed && !paused ? (
        <PerformanceMonitor flipflops={3} bounds={(refresh) => (refresh > 90 ? [62, 90] : [48, 60])} onDecline={() => setLevel((l) => DOWNGRADE[l])} />
      ) : null}
      <ReadySignal onReady={handleReady} />
      <Cleanup />
    </Canvas>
  );
}
