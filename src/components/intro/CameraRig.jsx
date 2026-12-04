'use client';

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MONITOR } from './sceneConfig';
import { CAMERA_FINAL } from './layout';
import { clamp, smoothstep } from '@/lib/utils';

const AUTO_SPEED = 1.15; // m/s auto-walk outside the panel zone
const READ_SPEED = 0.5; // m/s auto-walk past the "about me" panels
const KEY_SPEED = 4.5; // m/s while an arrow key is held

const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));

/**
 * Auto-walk speed at a walk distance: an unhurried reading pace through the
 * stretch of aisle with panels, easing a little more right at each panel.
 */
function autoSpeed(walk, pace) {
  if (!pace?.reads.length) return AUTO_SPEED;
  const zone = smoothstep(pace.first - 2.4, pace.first - 0.8, walk) * (1 - smoothstep(pace.last + 0.6, pace.last + 2.2, walk));
  let near = 1e9;
  for (let i = 0; i < pace.reads.length; i++) near = Math.min(near, Math.abs(walk - pace.reads[i]));
  const dip = 1 - smoothstep(0, 0.75, near);
  return (AUTO_SPEED + (READ_SPEED - AUTO_SPEED) * zone) * (1 - 0.22 * dip * zone);
}

/**
 * First-person camera for the walk. Reads (and advances) the shared
 * `director` state the IntroController writes from user input:
 *   walkTarget / walkInput  – where to walk (scroll, keys, swipe, auto-walk)
 *   paused                  – the visitor paused the intro: no auto-walk, but
 *                             their own scroll, keys and look-around still work
 *   look {x, y}             – pointer look-around (-1…1)
 *   inspect / inspectWalk   – stand in front of a rack and face it
 *   zoom                    – final push into the monitor
 */
export default function CameraRig({ director, path, pace }) {
  const { camera } = useThree();
  const tmp = useMemo(
    () => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), z: new THREE.Vector3(), zl: new THREE.Vector3() }),
    [],
  );

  useFrame((state, delta) => {
    const d = director;
    const dt = Math.min(delta, 1 / 20);
    const L = path.length;
    const now = performance.now();

    // ---- walking -----------------------------------------------------------
    if (d.mode === 'walk') {
      if (d.inspect >= 0) {
        d.walkTarget = d.inspectWalk;
      } else {
        if (d.autoWalk && !d.paused && now > d.autoHoldUntil) {
          d.autoRamp = Math.min(1, d.autoRamp + dt * 0.5);
          // Pace from wherever the visitor is, or the target if they scrolled ahead.
          d.walkTarget += autoSpeed(Math.max(d.walk, d.walkTarget - 0.6), pace) * d.autoRamp * dt;
        } else if (d.paused || now <= d.autoHoldUntil) {
          // Ease back in from a standstill afterwards.
          d.autoRamp = 0;
        }
        d.walkTarget += d.walkInput * KEY_SPEED * dt;
      }
      d.walkTarget = clamp(d.walkTarget, 0, L);
    }
    const before = d.walk;
    d.walk = damp(d.walk, d.walkTarget, d.inspect >= 0 ? 2.2 : 2.8, dt);
    const speed = Math.abs(d.walk - before) / dt;
    if (d.mode === 'walk' && !d.arrived && d.walk >= L - 0.05) {
      d.arrived = true;
      d.onArrive?.();
    }

    const u = clamp(d.walk / L, 0, 1);
    path.pos.getPointAt(u, tmp.p);
    path.look.getPointAt(u, tmp.l);

    const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
    const aspect = camera.aspect || 1.6;
    // On narrow screens step back so the whole monitor fits at the desk.
    const finalDistance = Math.abs(MONITOR.z - CAMERA_FINAL.z);
    const needed = (MONITOR.width * 1.85) / 2 / (tanHalf * aspect);
    const settle = smoothstep(L - 3, L - 0.15, d.walk);
    tmp.p.z += Math.max(0, needed - finalDistance) * settle;

    // ---- inspecting a rack ----------------------------------------------------
    d.inspectBlend = damp(d.inspectBlend, d.inspect >= 0 ? 1 : 0, 3.2, dt);
    const insp = d.inspectBlend;
    tmp.p.x += -d.inspectSide * 0.3 * insp;

    // Head bob while walking, breathing while still.
    d.bob += speed * dt * 5.2;
    const t = state.clock.elapsedTime;
    tmp.p.y += Math.sin(d.bob) * 0.011 * Math.min(1, speed / 2) * (1 - settle) + Math.sin(t * 0.7) * 0.004;

    // ---- look ---------------------------------------------------------------
    const free = (1 - settle * 0.85) * (1 - insp * 0.75);
    const yawTarget = -d.look.x * 0.42 * free + insp * -d.inspectSide * 0.95;
    const pitchTarget = d.look.y * 0.17 * free + insp * -0.16;
    d.yaw = damp(d.yaw, yawTarget, 4, dt);
    d.pitch = damp(d.pitch, pitchTarget, 4, dt);

    // ---- zoom into the monitor -------------------------------------------------
    const zoom = d.zoom;
    if (zoom > 0) {
      const fit = Math.max(MONITOR.height / 2 / tanHalf, MONITOR.width / 2 / (tanHalf * aspect)) * 0.985;
      tmp.z.set(MONITOR.x, MONITOR.y + 0.004, MONITOR.z + fit);
      tmp.zl.set(MONITOR.x, MONITOR.y + 0.004, MONITOR.z);
      tmp.p.lerp(tmp.z, zoom);
      tmp.l.lerp(tmp.zl, zoom);
    }

    camera.position.copy(tmp.p);
    camera.lookAt(tmp.l);
    camera.rotateY(d.yaw * (1 - zoom));
    camera.rotateX(d.pitch * (1 - zoom));
  });

  return null;
}
