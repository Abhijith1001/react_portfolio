'use client';

import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  AISLE_HALF,
  CEILING_Y,
  HALL,
  POD_COLUMNS,
  POD_END_Z,
  POD_NAMES,
  POD_PITCH,
  RACK,
  RACK_Z0,
  RACKS_PER_ROW,
  ROOF_Y,
} from './sceneConfig';
import { createCrahTexture, createExitSign, createFloorTexture, createNocTexture, createPodSign } from './textures';
import { sound } from '@/lib/sound';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const PIPE = new THREE.CylinderGeometry(1, 1, 1, 10);
const POD_LEN = RACKS_PER_ROW * RACK.width; // 9.6 m
const HALL_W = HALL.xHalf * 2;
const HALL_LEN = HALL.zFront - HALL.zBack;
const HALL_CZ = (HALL.zFront + HALL.zBack) / 2;

/** Instanced boxes (or pipes) from a list of { p, s, r? }. One draw call. */
function Instances({ items, material, geometry = UNIT_BOX, meshRef, colors }) {
  const local = useRef(null);
  const ref = meshRef || local;
  useLayoutEffect(() => {
    const mesh = ref.current;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    items.forEach((it, i) => {
      o.position.set(it.p[0], it.p[1], it.p[2]);
      o.rotation.set(...(it.r || [0, 0, 0]));
      o.scale.set(it.s[0], it.s[1], it.s[2]);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      if (colors) mesh.setColorAt(i, c.setRGB(0, 0, 0));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [items, ref, colors]);
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} frustumCulled={false} raycast={() => null} />;
}

/* --------------------------------------------------------------- layout */

function buildLayout() {
  const rowsX = [];
  POD_COLUMNS.forEach((col) => {
    const podX = col * POD_PITCH;
    [-1, 1].forEach((side) => rowsX.push({ x: podX + side * (AISLE_HALF + RACK.depth / 2), side, podX }));
  });
  const rackZ = Array.from({ length: RACKS_PER_ROW }, (_, k) => RACK_Z0 - k * RACK.width);

  const L = {
    roofFrames: [],
    podFixtures: [],
    hallFixtures: [],
    doorFrame: [],
    raceway: [],
    drops: [],
    busway: [],
    taps: [],
    trayRails: [],
    rungs: [],
    bundles: [],
    pipes: [],
    heads: [],
    ribs: [],
  };

  POD_COLUMNS.forEach((col) => {
    const podX = col * POD_PITCH;
    // Containment roof frame: side rails + cross members.
    [-1, 1].forEach((s) => L.roofFrames.push({ p: [podX + s * AISLE_HALF, ROOF_Y, 0], s: [0.06, 0.07, POD_LEN + 0.2] }));
    for (let z = RACK_Z0 + 0.3; z >= -RACK_Z0 - 0.31; z -= 1.2) L.roofFrames.push({ p: [podX, ROOF_Y + 0.01, z], s: [AISLE_HALF * 2, 0.035, 0.05] });
    // Roof-mounted LED fixtures inside the aisle (two lines).
    [-1, 1].forEach((s) => {
      for (let i = 0; i < 8; i++) {
        L.podFixtures.push({ p: [podX + s * 0.42, ROOF_Y - 0.03, RACK_Z0 - 0.3 - i * 1.2 - 0.3 * 0], s: [0.07, 0.022, 1.05], pod: col, z: RACK_Z0 - 0.3 - i * 1.2 });
      }
    });
    // Door posts and headers at both pod ends.
    [-1, 1].forEach((end) => {
      const z = end * POD_END_Z;
      [-1, 1].forEach((s) => L.doorFrame.push({ p: [podX + s * (AISLE_HALF + 0.03), 1.08, z], s: [0.08, 2.16, 0.1] }));
      L.doorFrame.push({ p: [podX, 2.15, z], s: [AISLE_HALF * 2 + 0.16, 0.3, 0.12] });
    });
    // Sprinkler main over the pod.
    L.pipes.push({ p: [podX, 3.52, -1.5], s: [0.045, 21, 0.045], r: [Math.PI / 2, 0, 0] });
    for (let z = 9; z > -9.5; z -= 3) L.heads.push({ p: [podX, 3.43, z], s: [0.025, 0.14, 0.025] });
  });

  // Hot-aisle sprinkler lines and hall light fixtures.
  [-2.7, 2.7].forEach((x) => {
    L.pipes.push({ p: [x, 3.52, -1.5], s: [0.045, 21, 0.045], r: [Math.PI / 2, 0, 0] });
    for (let z = 9; z > -9.5; z -= 3) L.heads.push({ p: [x, 3.43, z], s: [0.025, 0.14, 0.025] });
  });
  [-6.6, -2.7, 0, 2.7, 6.6].forEach((x) => {
    for (let z = 11.2; z > -9.2; z -= 2.2) L.hallFixtures.push({ p: [x, CEILING_Y - 0.04, z], s: [0.12, 0.03, 1.5], z });
  });

  rowsX.forEach(({ x, side }) => {
    // Yellow fibre raceway above each row, with drops into the rack tops.
    L.raceway.push({ p: [x + side * 0.05, 2.82, 0], s: [0.3, 0.1, POD_LEN + 0.6] });
    rackZ.forEach((z, k) => {
      if (k % 2 === 0) L.drops.push({ p: [x + side * 0.05, 2.46, z], s: [0.07, 0.62, 0.07] });
    });
    // Overhead power busway with tap-off boxes.
    L.busway.push({ p: [x + side * 0.38, 2.52, 0], s: [0.12, 0.16, POD_LEN + 0.4] });
    rackZ.forEach((z, k) => {
      if (k % 2 === 1) L.taps.push({ p: [x + side * 0.38, 2.37, z], s: [0.16, 0.18, 0.24] });
    });
    // Ladder cable tray with cable bundles.
    [-1, 1].forEach((s) => L.trayRails.push({ p: [x + s * 0.26, 3.12, 0], s: [0.025, 0.08, POD_LEN + 1.2] }));
    for (let z = RACK_Z0 + 0.6; z > -RACK_Z0 - 0.6; z -= 0.3) L.rungs.push({ p: [x, 3.09, z], s: [0.52, 0.018, 0.03] });
    L.bundles.push({ p: [x - 0.1, 3.15, 0], s: [0.2, 0.07, POD_LEN + 1.2], c: 0 });
    L.bundles.push({ p: [x + 0.12, 3.14, 0], s: [0.16, 0.06, POD_LEN + 1.2], c: 1 });
  });

  // Wall columns.
  [-1, 1].forEach((s) => {
    for (let z = HALL.zFront - 1.5; z > HALL.zBack; z -= 3.6) L.ribs.push({ p: [s * (HALL.xHalf - 0.12), CEILING_Y / 2, z], s: [0.24, CEILING_Y, 0.4] });
  });

  return L;
}

/* ------------------------------------------------------------- glass doors */

function buildDoorFrameGeometry() {
  const parts = [];
  const add = (x, y, z, sx, sy, sz) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    g.translate(x, y, z);
    parts.push(g);
  };
  const w = AISLE_HALF;
  const h = 1.98;
  add(0, h / 2, 0, w, 0.05, 0.04); // centre rail
  add(0, h - 0.025, 0, w, 0.05, 0.04);
  add(0, 0.04, 0, w, 0.08, 0.04);
  add(-w / 2 + 0.025, h / 2, 0, 0.05, h, 0.04);
  add(w / 2 - 0.025, h / 2, 0, 0.05, h, 0.04);
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** One sliding door leaf. Its x offset is driven from the parent. */
function DoorLeaf({ leafRef, side, x, z, frameGeo, glassGeo, frameMat, glassMat, handleMat }) {
  return (
    <group ref={leafRef} position={[x, 0, z]}>
      <mesh geometry={frameGeo} material={frameMat} />
      <mesh geometry={glassGeo} material={glassMat} position={[0, 0.99, 0]} renderOrder={1} />
      <mesh material={handleMat} position={[side < 0 ? AISLE_HALF / 2 - 0.09 : -AISLE_HALF / 2 + 0.09, 1.05, 0.03]} scale={[0.025, 0.42, 0.03]} geometry={UNIT_BOX} />
    </group>
  );
}

/* -------------------------------------------------------------- dust motes */

const dustVertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uPx;
  varying float vA;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * (0.03 + aSeed * 0.05), 2.4) + 0.1;
    p.x += sin(uTime * 0.3 + aSeed * 30.0) * 0.08;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uPx * 0.012 / -mv.z, 1.0, 5.0);
    vA = (0.25 + 0.75 * aSeed) * smoothstep(0.1, 0.6, p.y) * smoothstep(9.0, 2.0, -mv.z);
  }
`;
const dustFragment = /* glsl */ `
  uniform float uOpacity;
  varying float vA;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.0, r) * vA * uOpacity;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.72, 0.82, 1.0), a);
  }
`;

function Dust({ count, director }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 1.6;
      pos[i * 3 + 1] = Math.random() * 2.4;
      pos[i * 3 + 2] = 7 - Math.random() * 15;
      seed[i] = Math.random();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: dustVertex,
        fragmentShader: dustFragment,
        uniforms: { uTime: { value: 0 }, uPx: { value: 800 }, uOpacity: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uPx.value = state.size.height;
    mat.uniforms.uOpacity.value = 0.12 + 0.3 * director.power;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={2} />;
}

/* -------------------------------------------------------------------- room */

function Room({ director, quality }) {
  const L = useMemo(buildLayout, []);

  const tex = useMemo(
    () => ({
      floor: createFloorTexture(),
      noc: createNocTexture(),
      exit: createExitSign(),
      crah: createCrahTexture(),
      signs: POD_COLUMNS.map((c) => createPodSign(POD_NAMES[c], c === 0)),
    }),
    [],
  );
  useLayoutEffect(() => {
    tex.floor.wrapS = tex.floor.wrapT = THREE.RepeatWrapping;
    tex.floor.repeat.set(HALL_W / POD_PITCH, HALL_LEN / 0.6);
    tex.floor.needsUpdate = true;
  }, [tex]);

  const mat = useMemo(() => {
    const lambert = (color) => new THREE.MeshLambertMaterial({ color });
    return {
      floor: new THREE.MeshStandardMaterial({
        map: tex.floor,
        color: '#c4ccd6',
        roughness: 0.36,
        metalness: 0.18,
        transparent: quality.mirror,
        opacity: quality.mirror ? 0.84 : 1,
      }),
      ceiling: lambert('#0a0d12'),
      wall: lambert('#0e1219'),
      rib: lambert('#151a22'),
      frame: new THREE.MeshStandardMaterial({ color: '#1b2029', metalness: 0.7, roughness: 0.4 }),
      roofGlass: new THREE.MeshBasicMaterial({ color: '#9db4d6', transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide }),
      doorGlass: new THREE.MeshStandardMaterial({ color: '#a9c6ea', transparent: true, opacity: 0.13, roughness: 0.08, metalness: 0.3, depthWrite: false }),
      handle: new THREE.MeshStandardMaterial({ color: '#a2abb6', metalness: 0.9, roughness: 0.25 }),
      fixture: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
      raceway: lambert('#d9a40f'),
      busway: lambert('#59616d'),
      tap: lambert('#3a414c'),
      tray: new THREE.MeshStandardMaterial({ color: '#3b424d', metalness: 0.75, roughness: 0.45 }),
      bundleBlue: lambert('#1d3f8f'),
      bundleDark: lambert('#15181d'),
      pipe: lambert('#a5262b'),
      head: lambert('#b9a36a'),
      crah: lambert('#a9b1bb'),
      crahFace: new THREE.MeshLambertMaterial({ map: tex.crah }),
      noc: new THREE.MeshBasicMaterial({ map: tex.noc, toneMapped: false, color: new THREE.Color(0.2, 0.2, 0.2) }),
      exit: new THREE.MeshBasicMaterial({ map: tex.exit, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) }),
      signs: tex.signs.map((t) => new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: new THREE.Color(0.5, 0.5, 0.5) })),
      statusEntry: new THREE.MeshBasicMaterial({ color: '#ff2d2d', toneMapped: false }),
      statusOk: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.6, 0.6), toneMapped: false }),
      backDoor: lambert('#1a2029'),
    };
  }, [tex, quality.mirror]);

  const doorGeo = useMemo(
    () => ({ frame: buildDoorFrameGeometry(), glass: new THREE.BoxGeometry(AISLE_HALF - 0.06, 1.9, 0.012) }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(mat).flat().forEach((m) => m.dispose());
      Object.values(tex).flat().forEach((t) => t.dispose());
      doorGeo.frame.dispose();
      doorGeo.glass.dispose();
    },
    [mat, tex, doorGeo],
  );

  // Fixture refs for the power-on sequence.
  const podFixRef = useRef(null);
  const podFixMirrorRef = useRef(null);
  const hallFixRef = useRef(null);
  const pointLights = useRef([]);
  const walker = useRef(null);
  const hemi = useRef(null);
  const ambient = useRef(null);

  // Centre-pod doors: [entrance-left, entrance-right, far-left, far-right]
  const leaves = useRef([]);
  const doors = useRef({ entrance: 0, far: 0, entranceTarget: 0, farTarget: 0 });

  useLayoutEffect(() => {
    if (podFixMirrorRef.current && podFixRef.current) {
      podFixMirrorRef.current.instanceMatrix = podFixRef.current.instanceMatrix;
    }
  }, [quality.mirror]);

  const fixtureState = useRef({ last: -1 });
  const color = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const p = director.power;
    const t = state.clock.elapsedTime;

    // Fixtures flicker on front-to-back while the room powers up.
    if (Math.abs(p - fixtureState.current.last) > 0.0005 || p < 1) {
      fixtureState.current.last = p;
      const flick = (delay, k = 1) => {
        if (p <= delay) return 0;
        const age = (p - delay) * 4;
        const on = age < 0.5 ? (Math.sin(age * 70 + delay * 40) > 0.1 ? 1 : 0.15) : 1;
        return on * k;
      };
      const pod = podFixRef.current;
      L.podFixtures.forEach((f, i) => {
        const delay = 0.05 + ((RACK_Z0 - f.z) / (2 * RACK_Z0)) * 0.45 + Math.abs(f.pod) * 0.12;
        color.setRGB(2.4, 2.55, 2.8).multiplyScalar(flick(delay));
        pod.setColorAt(i, color);
      });
      if (pod.instanceColor) {
        pod.instanceColor.needsUpdate = true;
        if (podFixMirrorRef.current) podFixMirrorRef.current.instanceColor = pod.instanceColor;
      }
      const hall = hallFixRef.current;
      L.hallFixtures.forEach((f, i) => {
        const delay = 0.02 + ((HALL.zFront - f.z) / HALL_LEN) * 0.5;
        color.setRGB(1.6, 1.75, 2.0).multiplyScalar(flick(delay));
        hall.setColorAt(i, color);
      });
      if (hall.instanceColor) hall.instanceColor.needsUpdate = true;

      const lit = Math.min(1, p);
      pointLights.current.forEach((l, i) => {
        if (l) l.intensity = l.userData.base * flick(0.08 + i * 0.12, lit);
      });
      if (walker.current) walker.current.intensity = 6 * flick(0.08, lit);
      if (hemi.current) hemi.current.intensity = 0.14 + 0.5 * lit;
      if (ambient.current) ambient.current.intensity = 0.05 + 0.1 * lit;
      mat.noc.color.setScalar(0.18 + 0.92 * lit);
      mat.signs.forEach((m, i) => m.color.setScalar(i === 1 ? 0.35 + 0.9 * lit : 0.3 + 0.5 * lit));
    }

    // Lean lighting: the nearest overhead fixtures travel with the visitor.
    if (walker.current) {
      const c = state.camera.position;
      walker.current.position.set(c.x * 0.6, 2.05, c.z - 1.6);
    }

    // Status lamp over the entrance: red on standby, green once powered.
    if (p > 0.5) mat.statusEntry.color.setRGB(0.2, 1.6, 0.6);
    else mat.statusEntry.color.setRGB(1.8 * (0.6 + 0.4 * Math.sin(t * 4)), 0.12, 0.12);

    // Sliding doors open as the visitor approaches (once the hall has power).
    const d = doors.current;
    const camZ = state.camera.position.z;
    const powered = p > 0.6;
    const wantEntrance = powered && camZ < POD_END_Z + 3.6 ? 1 : d.entranceTarget;
    const wantFar = powered && camZ < -POD_END_Z + 3.2 ? 1 : d.farTarget;
    if (wantEntrance && !d.entranceTarget) sound?.play('doors');
    if (wantFar && !d.farTarget) sound?.play('doors');
    d.entranceTarget = wantEntrance;
    d.farTarget = wantFar;
    const k = Math.min(1, delta * 2.6);
    d.entrance += (d.entranceTarget - d.entrance) * k;
    d.far += (d.farTarget - d.far) * k;
    const slide = AISLE_HALF - 0.04;
    leaves.current.forEach((leaf, i) => {
      if (!leaf) return;
      const s = i % 2 === 0 ? -1 : 1;
      const open = i < 2 ? d.entrance : d.far;
      leaf.position.x = s * (AISLE_HALF / 2 + open * slide);
    });
  });

  const podX = (col) => col * POD_PITCH;

  return (
    <group>
      {/* Raised floor, ceiling, walls */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, HALL_CZ]} material={mat.floor} renderOrder={0}>
        <planeGeometry args={[HALL_W, HALL_LEN]} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, CEILING_Y, HALL_CZ]} material={mat.ceiling}>
        <planeGeometry args={[HALL_W, HALL_LEN]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * HALL.xHalf, CEILING_Y / 2, HALL_CZ]} rotation-y={-s * (Math.PI / 2)} material={mat.wall}>
          <planeGeometry args={[HALL_LEN, CEILING_Y]} />
        </mesh>
      ))}
      <mesh position={[0, CEILING_Y / 2, HALL.zBack]} material={mat.wall}>
        <planeGeometry args={[HALL_W, CEILING_Y]} />
      </mesh>
      <mesh position={[0, CEILING_Y / 2, HALL.zFront]} rotation-y={Math.PI} material={mat.wall}>
        <planeGeometry args={[HALL_W, CEILING_Y]} />
      </mesh>
      <Instances items={L.ribs} material={mat.rib} />

      {/* Containment */}
      {POD_COLUMNS.map((col) => (
        <mesh key={`roof${col}`} rotation-x={Math.PI / 2} position={[podX(col), ROOF_Y + 0.02, 0]} material={mat.roofGlass} renderOrder={1}>
          <planeGeometry args={[AISLE_HALF * 2, POD_LEN + 0.2]} />
        </mesh>
      ))}
      <Instances items={L.roofFrames} material={mat.frame} />
      <Instances items={L.doorFrame} material={mat.frame} />
      <Instances items={L.podFixtures} material={mat.fixture} meshRef={podFixRef} colors />
      {POD_COLUMNS.map((col, i) => (
        <mesh key={`sign${col}`} position={[podX(col), 2.15, POD_END_Z + 0.065]} material={mat.signs[i]}>
          <planeGeometry args={[AISLE_HALF * 2 + 0.1, 0.19]} />
        </mesh>
      ))}
      {POD_COLUMNS.map((col) => (
        <mesh
          key={`status${col}`}
          position={[podX(col) + AISLE_HALF + 0.03, 2.38, POD_END_Z]}
          material={col === 0 ? mat.statusEntry : mat.statusOk}
          scale={[0.07, 0.07, 0.07]}
          geometry={UNIT_BOX}
        />
      ))}

      {/* Sliding doors: animated on the centre pod, closed on the others */}
      {[POD_END_Z, -POD_END_Z].map((z, e) =>
        [-1, 1].map((s, j) => (
          <DoorLeaf
            key={`c${e}${j}`}
            leafRef={(el) => {
              leaves.current[e * 2 + j] = el;
            }}
            side={s}
            x={s * (AISLE_HALF / 2)}
            z={z}
            frameGeo={doorGeo.frame}
            glassGeo={doorGeo.glass}
            frameMat={mat.frame}
            glassMat={mat.doorGlass}
            handleMat={mat.handle}
          />
        )),
      )}
      {POD_COLUMNS.filter((c) => c !== 0).map((col) =>
        [POD_END_Z, -POD_END_Z].map((z) =>
          [-1, 1].map((s) => (
            <DoorLeaf
              key={`s${col}${z}${s}`}
              side={s}
              x={podX(col) + s * (AISLE_HALF / 2)}
              z={z}
              frameGeo={doorGeo.frame}
              glassGeo={doorGeo.glass}
              frameMat={mat.frame}
              glassMat={mat.doorGlass}
              handleMat={mat.handle}
            />
          )),
        ),
      )}

      {/* Overhead infrastructure */}
      <Instances items={L.raceway} material={mat.raceway} />
      <Instances items={L.drops} material={mat.raceway} />
      <Instances items={L.busway} material={mat.busway} />
      <Instances items={L.taps} material={mat.tap} />
      <Instances items={L.trayRails} material={mat.tray} />
      <Instances items={L.rungs} material={mat.tray} />
      <Instances items={L.bundles.filter((b) => b.c === 0)} material={mat.bundleBlue} />
      <Instances items={L.bundles.filter((b) => b.c === 1)} material={mat.bundleDark} />
      <Instances items={L.pipes} material={mat.pipe} geometry={PIPE} />
      <Instances items={L.heads} material={mat.head} geometry={PIPE} />
      <Instances items={L.hallFixtures} material={mat.fixture} meshRef={hallFixRef} colors />

      {/* Air handlers along the side walls of the entrance zone */}
      {[-1, 1].map((s) =>
        [7.4, 10.2].map((z) => (
          <group key={`crah${s}${z}`} position={[s * (HALL.xHalf - 0.48), 1.1, z]}>
            <mesh material={mat.crah} scale={[0.9, 2.2, 2.4]} geometry={UNIT_BOX} />
            <mesh material={mat.crahFace} position={[-s * 0.452, 0, 0]} rotation-y={-s * (Math.PI / 2)}>
              <planeGeometry args={[2.3, 2.1]} />
            </mesh>
          </group>
        )),
      )}

      {/* Operations wall, exit door and sign */}
      <mesh position={[0, 2.62, HALL.zBack + 0.06]} material={mat.frame} scale={[3.7, 1.66, 0.08]} geometry={UNIT_BOX} />
      <mesh position={[0, 2.62, HALL.zBack + 0.105]} material={mat.noc}>
        <planeGeometry args={[3.56, 1.56]} />
      </mesh>
      <mesh position={[4.2, 1.1, HALL.zBack + 0.03]} material={mat.backDoor} scale={[1.7, 2.2, 0.05]} geometry={UNIT_BOX} />
      <mesh position={[4.2, 2.48, HALL.zBack + 0.06]} material={mat.exit}>
        <planeGeometry args={[0.5, 0.19]} />
      </mesh>

      {quality.mirror ? (
        <group scale={[1, -1, 1]}>
          <instancedMesh ref={podFixMirrorRef} args={[UNIT_BOX, mat.fixture, L.podFixtures.length]} frustumCulled={false} raycast={() => null} />
        </group>
      ) : null}

      {quality.dust ? <Dust count={quality.dust} director={director} /> : null}

      {/* Lighting */}
      <hemisphereLight ref={hemi} args={['#a9c1e8', '#0a0d12', 0.14]} />
      <ambientLight ref={ambient} color="#7f9ccc" intensity={0.05} />
      {quality.lights === 'full' ? (
        [
          [0, 1.95, 3.2, 4.5, 5.5],
          [0, 1.95, 0, 4.5, 5.5],
          [0, 1.95, -3.2, 4.5, 5.5],
          [0, 3.3, 8.2, 10, 13],
          [0, 3.3, -7.4, 6, 9],
        ].map(([x, y, z, base, distance], i) => (
          <pointLight
            key={i}
            ref={(el) => {
              if (el) el.userData.base = base;
              pointLights.current[i] = el;
            }}
            position={[x, y, z]}
            color="#e3ecff"
            intensity={0}
            distance={distance}
            decay={2}
          />
        ))
      ) : (
        <pointLight ref={walker} position={[0, 2.05, 8.8]} color="#e3ecff" intensity={0} distance={7.5} decay={2} />
      )}
    </group>
  );
}

export default memo(Room);
