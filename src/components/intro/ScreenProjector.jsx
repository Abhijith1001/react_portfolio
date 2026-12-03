'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';

/*
 * Projects regular DOM (rendered by IntroController in the main React tree)
 * onto objects in the 3D scene using CSS 3D transforms. This replaces drei's
 * <Html>, which mounts a second React root that does not survive StrictMode
 * remounts and cannot share context with the rest of the app.
 */

const eps = (v) => (Math.abs(v) < 1e-10 ? 0 : v);

function cssMatrix(matrix, mult, prepend = '') {
  const e = matrix.elements;
  let s = 'matrix3d(';
  for (let i = 0; i < 16; i++) s += eps(mult[i] * e[i]) + (i !== 15 ? ',' : ')');
  return prepend + s;
}

const CAMERA_MULT = [1, -1, 1, 1, 1, -1, 1, 1, 1, -1, 1, 1, 1, -1, 1, 1];
const objectMult = (s) => [s, s, s, 1, -s, -s, -s, -1, s, s, s, 1, 1, 1, 1, 1];

/**
 * Keeps a DOM layer glued to `anchor` (an Object3D). `pxToWorld` is the size
 * of one CSS pixel in world units.
 */
export function DomProjector({ anchor, refs, pxToWorld }) {
  const mult = useMemo(() => objectMult(pxToWorld), [pxToWorld]);
  const last = useRef({ shown: false, perspective: '', size: '', outer: '', inner: '' });

  useFrame(({ camera, size }) => {
    const a = anchor.current;
    const layer = refs.layer.current;
    const outer = refs.outer.current;
    const inner = refs.inner.current;
    if (!a || !layer || !outer || !inner) return;
    const s = last.current;

    camera.updateMatrixWorld();
    a.updateWorldMatrix(true, false);
    const fov = (camera.projectionMatrix.elements[5] * size.height) / 2;
    // Write styles only when they change, so a still camera costs no style work.
    const perspective = `${fov}px`;
    if (perspective !== s.perspective) {
      s.perspective = perspective;
      layer.style.perspective = perspective;
    }
    const sz = `${size.width}x${size.height}`;
    if (sz !== s.size) {
      s.size = sz;
      outer.style.width = `${size.width}px`;
      outer.style.height = `${size.height}px`;
    }
    const outerT = `translateZ(${fov}px)${cssMatrix(camera.matrixWorldInverse, CAMERA_MULT)}translate(${size.width / 2}px,${size.height / 2}px)`;
    if (outerT !== s.outer) {
      s.outer = outerT;
      outer.style.transform = outerT;
    }
    const innerT = cssMatrix(a.matrixWorld, mult, 'translate(-50%,-50%)');
    if (innerT !== s.inner) {
      s.inner = innerT;
      inner.style.transform = innerT;
    }
    if (!s.shown) {
      s.shown = true;
      layer.style.visibility = 'visible';
    }
  });

  return null;
}

/** Positions a small DOM label above a world-space point every frame. */
export function DomLabelProjector({ getTarget, labelRef }) {
  const state = useRef({ key: null, transform: '', opacity: '' });
  const p = useMemo(() => new Vector3(), []);

  useFrame(({ camera, size }) => {
    const el = labelRef?.current;
    if (!el) return;
    const s = state.current;
    const target = getTarget();
    if (!target) {
      if (s.key !== null) {
        s.key = null;
        s.opacity = '0';
        el.style.opacity = '0';
      }
      return;
    }
    p.copy(target.position).project(camera);
    const x = (p.x * 0.5 + 0.5) * size.width;
    const y = (-p.y * 0.5 + 0.5) * size.height;
    const transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%)`;
    // Only touch the DOM when something changed.
    if (transform !== s.transform) {
      s.transform = transform;
      el.style.transform = transform;
    }
    if (s.key !== target.key) {
      s.key = target.key;
      el.textContent = target.text;
    }
    const opacity = p.z < 1 ? '1' : '0';
    if (opacity !== s.opacity) {
      s.opacity = opacity;
      el.style.opacity = opacity;
    }
  });

  return null;
}
