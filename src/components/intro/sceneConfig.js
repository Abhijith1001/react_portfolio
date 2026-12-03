/**
 * Data-hall layout (metres). The hall holds three contained pods; the camera
 * walks down the cold aisle of the centre pod to an operator desk.
 *
 *   x →  … hot aisle | row A ▸ cold aisle ◂ row B | hot aisle …
 *   z →  racks run from +4.5 (entrance) to −4.5, the desk sits beyond −4.9.
 */
export const RACK = { width: 0.6, height: 2.1, depth: 1.2 };
/** Perforated front door, in rack-local space. */
export const DOOR = { width: 0.56, height: 1.98, bottom: 0.06 };
export const AISLE_HALF = 0.9; // cold aisle = three 600 mm floor tiles
export const POD_PITCH = 5.4; // 2 rows + cold aisle + hot aisle
export const POD_COLUMNS = [-1, 0, 1];
export const POD_NAMES = { '-1': 'A', 0: 'B', 1: 'C' };
export const RACKS_PER_ROW = 16;
export const RACK_Z0 = 4.5;
export const POD_END_Z = RACK_Z0 + RACK.width / 2 + 0.06; // door plane at each end (±)
export const CEILING_Y = 3.8;
export const ROOF_Y = RACK.height + 0.06;
export const HALL = { xHalf: POD_PITCH * 1.5, zFront: 12.6, zBack: -9.6 };

export const DESK = { y: 0.74, z: -7.35, width: 2.0, depth: 0.8 };
export const MONITOR = { x: 0, y: 1.17, z: -7.594, width: 1.0, height: 0.5625 };
/** HTML monitor UI design size (px). 1280px ↔ 1.0 m on the screen. */
export const SCREEN_PX = { width: 1280, height: 720 };

/**
 * Render quality. `high` adds bloom and a higher pixel ratio for discrete
 * GPUs; `standard` is tuned for integrated graphics; `low` is the runtime
 * fallback when frames still drop.
 */
export const QUALITY = {
  // lights: 'full' = every fixture casts light (7 dynamic lights);
  //         'lean' = one light that travels with the visitor + the desk spot;
  //         'minimal' = the travelling light only.
  // Dynamic lights are the main per-pixel cost on integrated GPUs.
  // pixelBudget caps the rendered pixel count on big screens (the canvas is
  // upscaled by CSS instead), so a 1080p+ display costs the same as a laptop.
  high: { name: 'high', dpr: [1, 1.25], pixelBudget: 2.6e6, bloom: true, mirror: true, dust: 220, antialias: false, lights: 'full' },
  standard: { name: 'standard', dpr: [1, 1], pixelBudget: 1.5e6, bloom: false, mirror: true, dust: 120, antialias: true, lights: 'lean' },
  low: { name: 'low', dpr: [0.75, 0.75], pixelBudget: 0.8e6, bloom: false, mirror: false, dust: 0, antialias: false, lights: 'minimal' },
};

/** Classify the GPU once from the WebGL renderer string. Unknown → standard. */
export function detectGpuTier() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return 'low';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return 'low';
    if (/nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|intel\(r\) arc|apple m\d|apple gpu/i.test(renderer)) return 'high';
    return 'standard';
  } catch {
    return 'standard';
  }
}

/** Door-face texture variants. */
export const FACE_VARIANTS = ['compute', 'storage', 'network', 'gpu'];

/** Centre-pod racks that hold a portfolio project, in walking order. */
export const PROJECT_SLOTS = [
  { side: -1, k: 2 },
  { side: 1, k: 4 },
  { side: -1, k: 7 },
  { side: 1, k: 9 },
  { side: -1, k: 12 },
  { side: 1, k: 14 },
];

/**
 * Centre-pod racks carrying an "about me" panel, in walking order. They
 * alternate sides and never sit just before a project rack on the same side,
 * so an open panel does not hide a project from the approaching visitor.
 */
export const ABOUT_SLOTS = [
  { side: 1, k: 1 },
  { side: -1, k: 3 },
  { side: 1, k: 5 },
  { side: -1, k: 8 },
  { side: 1, k: 10 },
  { side: -1, k: 13 },
  { side: 1, k: 15 },
];
/** Panel hinge height and how far ahead of a panel the visitor reads it (m). */
export const ABOUT_PANEL = { y: 1.45, readDz: 1.75 };
