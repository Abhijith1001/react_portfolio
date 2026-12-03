'use client';

import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DOOR, FACE_VARIANTS, RACK, RACK_Z0 } from './sceneConfig';
import { doorPoint } from './layout';
import { LABEL_CELL, createLabelAtlas, createRackFace } from './textures';
import { DomLabelProjector } from './ScreenProjector';
import { hash } from '@/lib/utils';
import { sound } from '@/lib/sound';

/* ------------------------------------------------------------- LED shader */

// kind: 0 steady · 1 disk activity · 2 port link · 3 fault (amber blink) · 4 power (amber on standby)
const KIND = { health: 0, uid: 0, activity: 1, link: 2, amber: 3, power: 4 };

const ledVertex = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec3 aColor;
  attribute vec4 aParams; // kind, seed, delay, size
  uniform float uTime;
  uniform float uPower;
  uniform float uPxScale;
  uniform float uFog;
  varying vec3 vColor;
  varying vec2 vUv;
  varying float vAlpha;

  float h1(float n) { return fract(sin(n) * 43758.5453); }
  // Smooth value noise: eases between random levels instead of switching hard.
  float drift(float x) { float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }

  void main() {
    float kind = aParams.x;
    float seed = aParams.y;
    float delay = aParams.z;
    float on = step(delay, uPower);
    float age = uPower - delay;
    float b = 1.0;
    vec3 color = aColor;
    if (kind > 0.5 && kind < 1.5) {
      // disk activity: a gentle shimmer, roughly once a second
      b = 0.3 + 0.7 * drift(uTime * (0.6 + seed * 1.1) + seed * 977.0);
    } else if (kind > 1.5 && kind < 2.5) {
      // port link: mostly lit, dips now and then
      b = 0.4 + 0.6 * smoothstep(0.1, 0.35, drift(uTime * (0.2 + seed * 0.35) + seed * 311.0));
    } else if (kind > 2.5 && kind < 3.5) {
      // amber fault: slow pulse
      b = 0.3 + 0.7 * (0.5 + 0.5 * sin(uTime * 1.6 + seed * 40.0));
      on = 1.0;
    } else if (kind > 3.5) {
      if (on < 0.5) { color = vec3(1.0, 0.55, 0.1); b = 0.45; on = 1.0; }
    }
    float flash = 1.0 + 2.2 * (1.0 - clamp(age / 0.3, 0.0, 1.0)) * step(0.0, age);
    vec4 mv = modelViewMatrix * vec4(aOffset, 1.0);
    float depth = max(0.05, -mv.z);
    float size = aParams.w;
    float minSize = 2.4 * depth / uPxScale;
    float grow = max(size, minSize);
    vAlpha = on * b * flash * (size / grow) * exp(-uFog * uFog * depth * depth);
    vColor = color;
    vUv = position.xy + 0.5;
    mv.xy += position.xy * grow;
    gl_Position = projectionMatrix * mv;
  }
`;

const ledFragment = /* glsl */ `
  uniform float uDim;
  varying vec3 vColor;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float core = smoothstep(0.34, 0.1, r);
    float halo = exp(-r * r * 6.0) * 0.5;
    float a = (core * 2.4 + halo) * vAlpha * uDim;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vColor * a, 1.0);
  }
`;

/* ------------------------------------------------------------ hover scan */

const scanVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const scanFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float band = fract(uTime * 0.5);
    float d = abs(vUv.y - (1.0 - band));
    float line = smoothstep(0.05, 0.0, d) * 0.8 + smoothstep(0.22, 0.0, d) * 0.2;
    float edge = max(smoothstep(0.025, 0.0, vUv.x), smoothstep(0.975, 1.0, vUv.x));
    edge = max(edge, max(smoothstep(0.01, 0.0, vUv.y), smoothstep(0.99, 1.0, vUv.y)));
    float a = (line + edge * 0.8) * uOpacity;
    gl_FragColor = vec4(uColor * 1.5, a);
  }
`;

const tmpV = new THREE.Vector3();

function RackHoverLabel({ director, racks, labelRef }) {
  const target = useMemo(() => ({ position: new THREE.Vector3(), key: -1, text: '' }), []);
  const getTarget = () => {
    const h = director.zoom > 0 || director.inspect >= 0 ? -1 : director.hoverRack;
    const rack = racks[h];
    if (!rack) return null;
    if (target.key !== h) {
      target.position.set(0, RACK.height / 2 + 0.16, RACK.depth / 2).applyMatrix4(rack.matrix);
      target.key = h;
      target.text = rack.project
        ? `${rack.project.title.toUpperCase()} · CLICK TO INSPECT`
        : `RACK ${rack.label} · 42U · ONLINE`;
    }
    return target;
  };
  return <DomLabelProjector getTarget={getTarget} labelRef={labelRef} />;
}

function ServerRacks({ director, racks, quality, labelRef, onInspect }) {
  const featured = useMemo(() => racks.filter((r) => r.project), [racks]);
  const centre = useMemo(() => racks.filter((r) => r.pod === 0), [racks]);

  const faces = useMemo(() => FACE_VARIANTS.map((v, i) => createRackFace(v, i + 1)), []);

  /* Geometry ------------------------------------------------------------ */
  const geo = useMemo(() => {
    const local = new THREE.Matrix4();
    // Door faces, merged per variant; every other rack is flipped for variety.
    const faceGroups = FACE_VARIANTS.map((variant) => {
      const parts = racks
        .filter((r) => r.variant === variant)
        .map((r) => {
          const g = new THREE.PlaneGeometry(DOOR.width, DOOR.height);
          if (hash(r.index * 1.7) > 0.5) {
            const uv = g.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
          }
          local.makeTranslation(0, DOOR.bottom + DOOR.height / 2 - RACK.height / 2, RACK.depth / 2 + 0.004);
          g.applyMatrix4(local).applyMatrix4(r.matrix);
          return g;
        });
      const merged = parts.length ? mergeGeometries(parts) : null;
      parts.forEach((p) => p.dispose());
      return merged;
    });

    // Asset labels on the centre pod (lit project plates on featured racks).
    const entries = centre.map((r) =>
      r.project ? { text: r.project.title.toUpperCase(), project: true, accent: r.project.accent || '#60A5FA' } : { text: r.label },
    );
    const rows = Math.ceil(entries.length / LABEL_CELL.cols);
    const labelParts = centre.map((r, i) => {
      const w = r.project ? 0.4 : 0.2;
      const g = new THREE.PlaneGeometry(w, w / 4);
      const col = i % LABEL_CELL.cols;
      const row = Math.floor(i / LABEL_CELL.cols);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) {
        uv.setXY(k, (col + uv.getX(k)) / LABEL_CELL.cols, 1 - (row + 1 - uv.getY(k)) / rows);
      }
      local.makeTranslation(0, DOOR.bottom + DOOR.height - RACK.height / 2 - 0.08, RACK.depth / 2 + 0.009);
      g.applyMatrix4(local).applyMatrix4(r.matrix);
      return g;
    });
    const labels = mergeGeometries(labelParts);
    labelParts.forEach((p) => p.dispose());

    // LEDs: one instanced quad per light.
    const offsets = [];
    const colors = [];
    const params = [];
    const c = new THREE.Color();
    racks.forEach((r) => {
      const face = faces[FACE_VARIANTS.indexOf(r.variant)];
      const flip = hash(r.index * 1.7) > 0.5;
      const along = (RACK_Z0 - r.z) / (2 * RACK_Z0); // 0 at the entrance
      const base = r.pod === 0 ? 0.04 + along * 0.62 : 0.3 + along * 0.6 + Math.abs(r.pod) * 0.05;
      face.leds.forEach((l) => {
        doorPoint(flip ? 1 - l.u : l.u, l.v, tmpV).applyMatrix4(r.matrix);
        offsets.push(tmpV.x, tmpV.y, tmpV.z);
        c.set(l.color);
        colors.push(c.r, c.g, c.b);
        const kind = KIND[l.kind] ?? 0;
        params.push(kind, l.seed, base + l.v * 0.12 + l.seed * 0.05, kind === 1 || kind === 2 ? 0.018 : 0.024);
      });
    });
    const quad = new THREE.PlaneGeometry(1, 1);
    const leds = new THREE.InstancedBufferGeometry();
    leds.index = quad.index;
    leds.setAttribute('position', quad.attributes.position);
    leds.setAttribute('aOffset', new THREE.InstancedBufferAttribute(new Float32Array(offsets), 3));
    leds.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(colors), 3));
    leds.setAttribute('aParams', new THREE.InstancedBufferAttribute(new Float32Array(params), 4));
    leds.instanceCount = offsets.length / 3;
    leds.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 30);

    return {
      faceGroups,
      labels,
      leds,
      body: new THREE.BoxGeometry(RACK.width, RACK.height, RACK.depth),
      handle: new THREE.BoxGeometry(0.018, 0.24, 0.026),
      bar: new THREE.BoxGeometry(0.012, DOOR.height - 0.12, 0.008),
      scan: new THREE.PlaneGeometry(DOOR.width + 0.02, DOOR.height + 0.02),
    };
  }, [racks, centre, faces]);

  const labelTexture = useMemo(
    () =>
      createLabelAtlas(
        centre.map((r) =>
          r.project ? { text: r.project.title.toUpperCase(), project: true, accent: r.project.accent || '#60A5FA' } : { text: r.label },
        ),
      ),
    [centre],
  );

  /* Materials ----------------------------------------------------------- */
  const mat = useMemo(() => {
    const ledUniforms = {
      uTime: { value: 0 },
      uPower: { value: 0 },
      uPxScale: { value: 900 },
      uFog: { value: 0.045 },
    };
    const led = (dim) =>
      new THREE.ShaderMaterial({
        vertexShader: ledVertex,
        fragmentShader: ledFragment,
        uniforms: { ...ledUniforms, uDim: { value: dim } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
    return {
      ledUniforms,
      led: led(1),
      ledMirror: led(0.32),
      body: new THREE.MeshStandardMaterial({ color: '#0c0f14', metalness: 0.7, roughness: 0.42 }),
      // The floor reflection is seen through an 84%-opaque floor, so unlit
      // materials look the same there and skip all per-pixel lighting.
      bodyMirror: new THREE.MeshBasicMaterial({ color: '#101318' }),
      facesMirror: faces.map((f) => new THREE.MeshBasicMaterial({ map: f.texture, color: new THREE.Color(0.1, 0.1, 0.1) })),
      faces: faces.map(
        (f) =>
          new THREE.MeshStandardMaterial({
            map: f.texture,
            emissiveMap: f.texture,
            emissive: new THREE.Color('#c9dcff'),
            emissiveIntensity: 0.05,
            metalness: 0.4,
            roughness: 0.55,
          }),
      ),
      handle: new THREE.MeshStandardMaterial({ color: '#8a939f', metalness: 0.9, roughness: 0.28 }),
      label: new THREE.MeshBasicMaterial({ map: labelTexture, toneMapped: false, color: new THREE.Color(0.3, 0.3, 0.3) }),
      bar: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
      scan: new THREE.ShaderMaterial({
        vertexShader: scanVertex,
        fragmentShader: scanFragment,
        uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color('#22D3EE') } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    };
  }, [faces, labelTexture]);

  useEffect(
    () => () => {
      geo.faceGroups.forEach((g) => g?.dispose());
      ['labels', 'leds', 'body', 'handle', 'bar', 'scan'].forEach((k) => geo[k].dispose());
      faces.forEach((f) => f.texture.dispose());
      labelTexture.dispose();
      [mat.led, mat.ledMirror, mat.body, mat.bodyMirror, mat.handle, mat.label, mat.bar, mat.scan, ...mat.faces, ...mat.facesMirror].forEach((m) =>
        m.dispose(),
      );
    },
    [geo, mat, faces, labelTexture],
  );

  /* Instances ------------------------------------------------------------ */
  const bodyRef = useRef(null);
  const bodyMirrorRef = useRef(null);
  const handleRef = useRef(null);
  const barRef = useRef(null);
  const barMirrorRef = useRef(null);
  const scanRef = useRef(null);
  const scan = useRef({ rack: -1, opacity: 0 });

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const handles = handleRef.current;
    const m = new THREE.Matrix4();
    const handleLocal = new THREE.Matrix4().makeTranslation(DOOR.width / 2 - 0.045, 0.05, RACK.depth / 2 + 0.02);
    racks.forEach((r, i) => {
      body.setMatrixAt(i, r.matrix);
      handles.setMatrixAt(i, m.multiplyMatrices(r.matrix, handleLocal));
    });
    body.instanceMatrix.needsUpdate = true;
    handles.instanceMatrix.needsUpdate = true;
    if (bodyMirrorRef.current) bodyMirrorRef.current.instanceMatrix = body.instanceMatrix;

    const bars = barRef.current;
    if (!bars) return;
    const barLocal = new THREE.Matrix4().makeTranslation(-DOOR.width / 2 + 0.03, DOOR.bottom + DOOR.height / 2 - RACK.height / 2, RACK.depth / 2 + 0.012);
    const c = new THREE.Color();
    featured.forEach((r, i) => {
      bars.setMatrixAt(i, m.multiplyMatrices(r.matrix, barLocal));
      bars.setColorAt(i, c.set(r.project.accent || '#60A5FA'));
    });
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    if (barMirrorRef.current) {
      barMirrorRef.current.instanceMatrix = bars.instanceMatrix;
      barMirrorRef.current.instanceColor = bars.instanceColor;
    }
  }, [racks, featured, quality.mirror]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const power = director.power;

    const u = mat.ledUniforms;
    u.uTime.value = t;
    u.uPower.value = director.leds;
    u.uPxScale.value = state.size.height / (2 * Math.tan((state.camera.fov * Math.PI) / 360));

    const glow = 0.03 + 0.2 * power;
    for (let i = 0; i < mat.faces.length; i++) {
      mat.faces[i].emissiveIntensity = glow;
      mat.facesMirror[i].color.setScalar(0.08 + 0.42 * power);
    }
    mat.label.color.setScalar(0.22 + 0.85 * power);
    const pulse = (0.35 + 0.65 * power) * (1.3 + 0.5 * Math.sin(t * 2.4));
    mat.bar.color.setScalar(pulse);

    // Hover scan
    const s = scan.current;
    const mesh = scanRef.current;
    const hover = director.zoom > 0 || director.inspect >= 0 ? -1 : director.hoverRack;
    if (hover >= 0 && hover !== s.rack) {
      s.rack = hover;
      mesh.matrix.copy(racks[hover].matrix).multiply(new THREE.Matrix4().makeTranslation(0, DOOR.bottom + DOOR.height / 2 - RACK.height / 2, RACK.depth / 2 + 0.016));
      mesh.matrixWorldNeedsUpdate = true;
      mat.scan.uniforms.uColor.value.set(racks[hover].project?.accent || '#22D3EE');
      sound?.play('hover');
    }
    s.opacity += ((hover >= 0 ? 1 : 0) - s.opacity) * Math.min(1, delta * 10);
    mat.scan.uniforms.uOpacity.value = s.opacity;
    mat.scan.uniforms.uTime.value = t;
    mesh.visible = s.opacity > 0.01;
  });

  /* Pointer ------------------------------------------------------------- */
  const setCursor = (v) => {
    document.body.style.cursor = v;
  };
  const onMove = (e) => {
    e.stopPropagation();
    const rack = racks[e.instanceId];
    if (!director.interactive || !rack || rack.pod !== 0) {
      if (director.hoverRack !== -1) {
        director.hoverRack = -1;
        setCursor('');
      }
      return;
    }
    if (director.hoverRack !== rack.index) {
      director.hoverRack = rack.index;
      setCursor(rack.project ? 'pointer' : '');
    }
  };
  const onOut = () => {
    director.hoverRack = -1;
    setCursor('');
  };
  const onClick = (e) => {
    e.stopPropagation();
    const rack = racks[e.instanceId];
    if (director.interactive && rack?.project) onInspect?.(rack.index);
  };
  useEffect(() => () => setCursor(''), []);

  const faceMeshes = (mirror) =>
    geo.faceGroups.map((g, i) =>
      g ? <mesh key={`${mirror ? 'm' : 'f'}${i}`} geometry={g} material={mirror ? mat.facesMirror[i] : mat.faces[i]} raycast={mirror ? () => null : undefined} /> : null,
    );

  return (
    <group>
      <instancedMesh
        ref={bodyRef}
        args={[geo.body, mat.body, racks.length]}
        frustumCulled={false}
        onPointerMove={onMove}
        onPointerOut={onOut}
        onClick={onClick}
      />
      {faceMeshes(false)}
      <instancedMesh ref={handleRef} args={[geo.handle, mat.handle, racks.length]} frustumCulled={false} />
      {featured.length ? <instancedMesh ref={barRef} args={[geo.bar, mat.bar, featured.length]} frustumCulled={false} /> : null}
      <mesh geometry={geo.labels} material={mat.label} />
      <mesh geometry={geo.leds} material={mat.led} frustumCulled={false} renderOrder={3} />
      <mesh ref={scanRef} geometry={geo.scan} material={mat.scan} matrixAutoUpdate={false} visible={false} renderOrder={4} />

      {quality.mirror ? (
        // Glossy raised floor: the room mirrored below a translucent floor plane.
        <group scale={[1, -1, 1]}>
          <instancedMesh ref={bodyMirrorRef} args={[geo.body, mat.bodyMirror, racks.length]} frustumCulled={false} raycast={() => null} />
          {faceMeshes(true)}
          {featured.length ? (
            <instancedMesh ref={barMirrorRef} args={[geo.bar, mat.bar, featured.length]} frustumCulled={false} raycast={() => null} />
          ) : null}
          <mesh geometry={geo.leds} material={mat.ledMirror} frustumCulled={false} renderOrder={-1} />
        </group>
      ) : null}

      <RackHoverLabel director={director} racks={racks} labelRef={labelRef} />
    </group>
  );
}

export default memo(ServerRacks);
