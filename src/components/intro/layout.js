import * as THREE from 'three';
import { projects } from '@/data/projects';
import { hash } from '@/lib/utils';
import { buildAboutCards } from './aboutCards';
import {
  ABOUT_PANEL,
  ABOUT_SLOTS,
  AISLE_HALF,
  DOOR,
  MONITOR,
  POD_COLUMNS,
  POD_PITCH,
  PROJECT_SLOTS,
  RACK,
  RACK_Z0,
  RACKS_PER_ROW,
} from './sceneConfig';

/*
 * three.js-dependent layout helpers, kept out of sceneConfig so the intro
 * controller (also used by the 2D phone intro) does not pull in three.js.
 */

/* ------------------------------------------------------------------ racks */

/**
 * Every rack in the hall. Rows face each other across each pod's cold aisle:
 * side −1 (row A, left) faces +x, side +1 (row B, right) faces −x.
 */
export function buildRacks() {
  const racks = [];
  const featured = projects.slice(0, PROJECT_SLOTS.length);
  POD_COLUMNS.forEach((col) => {
    const podX = col * POD_PITCH;
    [-1, 1].forEach((side) => {
      for (let k = 0; k < RACKS_PER_ROW; k++) {
        const index = racks.length;
        const slot = col === 0 ? PROJECT_SLOTS.findIndex((s) => s.side === side && s.k === k) : -1;
        const project = slot >= 0 ? featured[slot] || null : null;
        const r = hash(index * 7.31 + col * 3.1 + side);
        let variant = r < 0.42 ? 'compute' : r < 0.68 ? 'storage' : r < 0.86 ? 'gpu' : 'network';
        if (k % 5 === 0) variant = 'network';
        if (project) variant = 'compute';
        const o = new THREE.Object3D();
        o.position.set(podX + side * (AISLE_HALF + RACK.depth / 2), RACK.height / 2, RACK_Z0 - k * RACK.width);
        o.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        o.updateMatrix();
        racks.push({
          index,
          pod: col,
          side,
          k,
          x: o.position.x,
          z: o.position.z,
          matrix: o.matrix.clone(),
          variant,
          label: `${side < 0 ? 'A' : 'B'}${String(k + 1).padStart(2, '0')}`,
          project,
        });
      }
    });
  });
  return racks;
}

/**
 * "About me" panels: where each one is hinged (the entrance-side edge of its
 * rack door) and the walk distance at which the visitor reads it.
 */
export function buildAboutSlots(racks, path) {
  const cards = buildAboutCards();
  return ABOUT_SLOTS.slice(0, cards.length)
    .map((slot, i) => {
      const rack = racks.find((r) => r.pod === 0 && r.side === slot.side && r.k === slot.k);
      if (!rack) return null;
      const z = rack.z + RACK.width / 2 - 0.03;
      return {
        card: cards[i],
        side: slot.side,
        x: slot.side * (AISLE_HALF - 0.03),
        y: ABOUT_PANEL.y,
        z,
        label: rack.label,
        read: path.distanceAtZ(z + ABOUT_PANEL.readDz),
      };
    })
    .filter(Boolean);
}

/** Rack-local point on the door face: u → right, v ↓ (texture space). */
export function doorPoint(u, v, out = new THREE.Vector3(), offset = 0.012) {
  return out.set((u - 0.5) * DOOR.width, DOOR.bottom + (1 - v) * DOOR.height - RACK.height / 2, RACK.depth / 2 + offset);
}

/* ------------------------------------------------------------ camera path */

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const CAMERA_FINAL = v3(0, 1.25, MONITOR.z + 1.37);

export function buildCameraPath() {
  const pos = new THREE.CatmullRomCurve3(
    [v3(0, 1.68, 10.4), v3(0, 1.66, 7.2), v3(0, 1.62, 3.2), v3(0, 1.6, -1.2), v3(0, 1.55, -4.4), v3(0, 1.36, -5.7), CAMERA_FINAL.clone()],
    false,
    'centripetal',
  );
  const look = new THREE.CatmullRomCurve3(
    [v3(0, 1.48, 0), v3(0, 1.5, -2), v3(0, 1.5, -5), v3(0, 1.42, -8), v3(0, 1.26, -8.2), v3(0, 1.19, MONITOR.z), v3(0, MONITOR.y, MONITOR.z)],
    false,
    'centripetal',
  );
  const length = pos.getLength();
  // Lookup table z → distance along the path (the path runs monotonically in z).
  const samples = 240;
  const table = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= samples; i++) {
    pos.getPointAt(i / samples, p);
    table.push({ z: p.z, d: (i / samples) * length });
  }
  const distanceAtZ = (z) => {
    if (z >= table[0].z) return 0;
    for (let i = 1; i < table.length; i++) {
      if (table[i].z <= z) {
        const a = table[i - 1];
        const b = table[i];
        return a.d + ((a.z - z) / (a.z - b.z || 1)) * (b.d - a.d);
      }
    }
    return length;
  };
  return { pos, look, length, distanceAtZ };
}
