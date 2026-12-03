'use client';

import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CARD_SIZE, createAboutCardTexture } from './aboutCardTexture';
import { clamp, smoothstep } from '@/lib/utils';
import { sound } from '@/lib/sound';

/*
 * Holographic "about me" panels mounted on the centre-pod racks. Each panel
 * is hinged at the rack door: it folds out to face the visitor as they
 * approach (with a scan-line reveal), and folds back once they pass.
 */

const OPEN_ANGLE = (66 * Math.PI) / 180;

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uReveal;
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uAccent;
  varying vec2 vUv;
  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float y = 1.0 - vUv.y;                       // 0 at the top edge
    float front = uReveal * 1.12 - 0.04;         // wipe position
    float shown = 1.0 - smoothstep(front - 0.035, front, y);
    float beam = (1.0 - smoothstep(0.0, 0.022, abs(y - front))) * (1.0 - step(0.995, uReveal)) * step(0.02, tex.a);
    float diag = vUv.x * 0.65 + y * 0.35;
    float sweep = fract(uTime * 0.07 + uSeed) * 1.8 - 0.4;
    float sheen = (1.0 - smoothstep(0.0, 0.05, abs(diag - sweep))) * 0.05 * tex.a;
    vec3 col = tex.rgb + uAccent * beam * 0.9 + vec3(sheen);
    float a = (tex.a * shown + beam * 0.55) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, min(a, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));
const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);

function AboutCards({ director, slots, mirror }) {
  const geometry = useMemo(() => new THREE.PlaneGeometry(CARD_SIZE.w, CARD_SIZE.h), []);

  const items = useMemo(
    () =>
      slots.map((s, i) => {
        const { texture, redraw } = createAboutCardTexture(s.card, { label: s.label });
        const material = new THREE.ShaderMaterial({
          vertexShader: vertex,
          fragmentShader: fragment,
          uniforms: {
            uMap: { value: texture },
            uOpacity: { value: 0 },
            uReveal: { value: 0 },
            uTime: { value: 0 },
            uSeed: { value: i * 0.37 },
            uAccent: { value: new THREE.Color(s.card.accent) },
          },
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        });
        return { ...s, texture, redraw, material, v: 0, announced: false };
      }),
    [slots],
  );

  // Fonts may still be loading when the scene mounts: redraw once they are ready.
  useEffect(() => {
    let alive = true;
    document.fonts?.ready?.then(() => {
      if (alive) items.forEach((it) => it.redraw());
    });
    return () => {
      alive = false;
    };
  }, [items]);

  useEffect(
    () => () => {
      items.forEach((it) => {
        it.texture.dispose();
        it.material.dispose();
      });
      geometry.dispose();
    },
    [items, geometry],
  );

  const groups = useRef([]);
  const mirrors = useRef([]);
  const frames = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    // Draw every panel (fully transparent) for the first frames so the shader
    // compiles and the textures upload during loading, not mid-walk.
    const warm = frames.current < 3;
    frames.current += 1;
    const camZ = state.camera.position.z;
    const t = state.clock.elapsedTime;
    const powered = smoothstep(0.55, 1, director.power);
    const hidden = 1 - Math.max(director.inspectBlend, director.zoom);
    // Narrow screens see less of the aisle's sides: fold panels away sooner,
    // before they slide off the edge of the screen.
    const narrow = clamp(1.7 / (state.camera.aspect || 1.7), 1, 1.8);

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const dz = camZ - it.z; // > 0 while the panel is ahead
      const target = smoothstep(4.9 + (narrow - 1), 3.1 + (narrow - 1) * 0.8, dz) * (1 - smoothstep(1.05 * narrow, 0.3 * narrow, dz)) * powered * hidden;
      it.v = damp(it.v, target, target > it.v ? 3.2 : 5, dt);
      if (it.v < 0.0015 && target === 0) it.v = 0;

      if (!it.announced && it.v > 0.12 && target > 0.5) {
        it.announced = true;
        sound?.play('hover');
      } else if (it.announced && it.v < 0.02) it.announced = false;

      const u = it.material.uniforms;
      u.uOpacity.value = smoothstep(0, 0.3, it.v);
      u.uReveal.value = smoothstep(0.08, 0.95, it.v);
      u.uTime.value = t;

      const angle = it.side * OPEN_ANGLE * easeOut(it.v);
      const bob = Math.sin(t * 0.9 + i * 1.7) * 0.006 * it.v;
      const visible = it.v > 0 || warm;
      const g = groups.current[i];
      if (g) {
        g.visible = visible;
        g.rotation.y = angle;
        g.position.y = it.y + bob;
      }
      const m = mirrors.current[i];
      if (m) {
        m.visible = visible;
        m.rotation.y = angle;
        m.position.y = it.y + bob;
      }
    }
  });

  const panel = (it, i, refs, renderOrder) => (
    <group
      key={`${renderOrder}-${it.card.id}`}
      ref={(el) => {
        refs.current[i] = el;
      }}
      position={[it.x, it.y, it.z]}
      visible={false}
    >
      <mesh
        geometry={geometry}
        material={it.material}
        position={[0, 0, -CARD_SIZE.w / 2]}
        rotation={[0, (-it.side * Math.PI) / 2, 0]}
        renderOrder={renderOrder}
        frustumCulled={false}
        raycast={() => null}
      />
    </group>
  );

  return (
    <group>
      {items.map((it, i) => panel(it, i, groups, 5))}
      {mirror ? <group scale={[1, -1, 1]}>{items.map((it, i) => panel(it, i, mirrors, -0.5))}</group> : null}
    </group>
  );
}

export default memo(AboutCards);
