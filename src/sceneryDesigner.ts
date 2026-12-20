import * as THREE from 'three';
import { BackstageSceneryData, CutoutShapeId, PaperCutoutDef } from './types';
import { STAGE } from './levels';

export const DESIGNER_CANVAS_W = 540;
export const DESIGNER_CANVAS_H = 330;

export const SCENERY_PALETTE: Array<{ name: string; hex: string }> = [
  { name: 'Midnight Indigo', hex: '#263459' },
  { name: 'Twilight Plum', hex: '#5c2c4f' },
  { name: 'Velvet Crimson', hex: '#8e2434' },
  { name: 'Forest Pine', hex: '#265c44' },
  { name: 'Moonlit Teal', hex: '#2a6c7a' },
  { name: 'Warm Ochre', hex: '#c88c38' },
  { name: 'Antique Gold', hex: '#e6b852' },
  { name: 'Chalk Parchment', hex: '#f4e6c8' },
];

export const CUTOUT_SHAPES: Array<{ id: CutoutShapeId; label: string; icon: string }> = [
  { id: 'tree', label: 'Pine Tree', icon: '🌲' },
  { id: 'star', label: 'Gilded Star', icon: '✦' },
  { id: 'cloud', label: 'Cloud', icon: '☁' },
  { id: 'arch', label: 'Archway', icon: '⛩' },
  { id: 'lantern', label: 'Lantern', icon: '🏮' },
  { id: 'moon', label: 'Crescent', icon: '☾' },
];

export type SceneryPresetId = 'blank' | 'starry_night' | 'enchanted_woods' | 'royal_palace';

export interface SceneryPresetMeta {
  id: SceneryPresetId;
  label: string;
}

export const SCENERY_PRESETS: SceneryPresetMeta[] = [
  { id: 'blank', label: 'Blank Parchment' },
  { id: 'starry_night', label: 'Starry Night' },
  { id: 'enchanted_woods', label: 'Enchanted Woods' },
  { id: 'royal_palace', label: 'Royal Palace' },
];

/**
 * Generates preset painted backdrop + 3D paper cutouts so players can start from
 * rich theatrical themes or paint directly on top.
 */
export function applyPresetToCanvas(
  ctx: CanvasRenderingContext2D,
  presetId: SceneryPresetId
): PaperCutoutDef[] {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (presetId === 'blank') {
    return [];
  }

  if (presetId === 'starry_night') {
    // Deep indigo twilight border vignette keeping center warm & bright for shadows
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.52, w * 0.14, w * 0.5, h * 0.5, w * 0.62);
    grad.addColorStop(0, 'rgba(38, 52, 89, 0.0)');
    grad.addColorStop(0.55, 'rgba(38, 52, 89, 0.34)');
    grad.addColorStop(1, 'rgba(20, 28, 58, 0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle painted starry speckles around upper corners
    ctx.fillStyle = 'rgba(255, 232, 168, 0.85)';
    const stars = [
      [0.08, 0.14, 2.2], [0.15, 0.22, 1.6], [0.22, 0.10, 2.0], [0.82, 0.12, 2.3],
      [0.88, 0.20, 1.8], [0.93, 0.14, 1.5], [0.12, 0.34, 1.5], [0.89, 0.36, 1.6],
      [0.34, 0.08, 1.5], [0.68, 0.09, 1.7],
    ];
    for (const [ux, uy, r] of stars) {
      ctx.beginPath();
      ctx.arc(ux * w, uy * h, r, 0, Math.PI * 2);
      ctx.fill();
    }

    return [
      { id: 'preset_moon', shape: 'moon', u: 0.13, v: 0.2, scale: 1.15, color: '#e6b852' },
      { id: 'preset_star1', shape: 'star', u: 0.86, v: 0.18, scale: 1.0, color: '#f4e6c8' },
      { id: 'preset_star2', shape: 'star', u: 0.23, v: 0.15, scale: 0.72, color: '#e6b852' },
      { id: 'preset_cloud1', shape: 'cloud', u: 0.14, v: 0.82, scale: 1.25, color: '#263459' },
      { id: 'preset_cloud2', shape: 'cloud', u: 0.87, v: 0.8, scale: 1.2, color: '#263459' },
    ];
  }

  if (presetId === 'enchanted_woods') {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.16, w * 0.5, h * 0.5, w * 0.62);
    grad.addColorStop(0, 'rgba(38, 92, 68, 0.0)');
    grad.addColorStop(0.58, 'rgba(38, 92, 68, 0.3)');
    grad.addColorStop(1, 'rgba(20, 52, 38, 0.82)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Painted mossy horizon edge
    ctx.fillStyle = 'rgba(26, 66, 46, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.quadraticCurveTo(w * 0.2, h * 0.82, w * 0.45, h * 0.94);
    ctx.quadraticCurveTo(w * 0.75, h * 0.8, w, h * 0.88);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    return [
      { id: 'preset_tree1', shape: 'tree', u: 0.09, v: 0.72, scale: 1.35, color: '#265c44' },
      { id: 'preset_tree2', shape: 'tree', u: 0.18, v: 0.79, scale: 1.0, color: '#1d4734' },
      { id: 'preset_tree3', shape: 'tree', u: 0.91, v: 0.72, scale: 1.35, color: '#265c44' },
      { id: 'preset_tree4', shape: 'tree', u: 0.82, v: 0.79, scale: 1.0, color: '#1d4734' },
      { id: 'preset_lantern1', shape: 'lantern', u: 0.14, v: 0.24, scale: 0.95, color: '#e6b852' },
      { id: 'preset_lantern2', shape: 'lantern', u: 0.86, v: 0.24, scale: 0.95, color: '#e6b852' },
    ];
  }

  // royal_palace
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.52, w * 0.16, w * 0.5, h * 0.5, w * 0.62);
  grad.addColorStop(0, 'rgba(142, 36, 52, 0.0)');
  grad.addColorStop(0.55, 'rgba(142, 36, 52, 0.3)');
  grad.addColorStop(1, 'rgba(72, 16, 26, 0.84)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Gilded border filigree line
  ctx.strokeStyle = 'rgba(230, 184, 82, 0.75)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  return [
    { id: 'preset_arch1', shape: 'arch', u: 0.1, v: 0.56, scale: 1.3, color: '#8e2434' },
    { id: 'preset_arch2', shape: 'arch', u: 0.9, v: 0.56, scale: 1.3, color: '#8e2434' },
    { id: 'preset_lanternL', shape: 'lantern', u: 0.16, v: 0.22, scale: 1.05, color: '#e6b852' },
    { id: 'preset_lanternR', shape: 'lantern', u: 0.84, v: 0.22, scale: 1.05, color: '#e6b852' },
    { id: 'preset_starTop', shape: 'star', u: 0.5, v: 0.1, scale: 0.85, color: '#e6b852' },
  ];
}

/**
 * Builds a 2D THREE.Shape for a paper cutout stamp or freehand polygon.
 * Units are centered around (0, 0) with approximate radius ~0.35 world units before scale.
 */
export function buildCutoutShape(cutout: PaperCutoutDef): THREE.Shape {
  const s = new THREE.Shape();

  switch (cutout.shape) {
    case 'tree': {
      // Layered pine tree silhouette
      s.moveTo(0, 0.42);
      s.lineTo(0.16, 0.16);
      s.lineTo(0.08, 0.16);
      s.lineTo(0.24, -0.06);
      s.lineTo(0.12, -0.06);
      s.lineTo(0.30, -0.28);
      s.lineTo(0.07, -0.28);
      s.lineTo(0.07, -0.42);
      s.lineTo(-0.07, -0.42);
      s.lineTo(-0.07, -0.28);
      s.lineTo(-0.30, -0.28);
      s.lineTo(-0.12, -0.06);
      s.lineTo(-0.24, -0.06);
      s.lineTo(-0.08, 0.16);
      s.lineTo(-0.16, 0.16);
      s.closePath();
      break;
    }

    case 'star': {
      const spikes = 5;
      const outerR = 0.28;
      const innerR = 0.12;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const ang = (i * Math.PI) / spikes + Math.PI / 2;
        const x = Math.cos(ang) * r;
        const y = Math.sin(ang) * r;
        if (i === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      }
      s.closePath();
      break;
    }

    case 'cloud': {
      s.moveTo(-0.34, -0.14);
      s.lineTo(0.34, -0.14);
      s.absarc(0.24, -0.02, 0.14, -Math.PI * 0.35, Math.PI * 0.55, false);
      s.absarc(0.05, 0.08, 0.18, 0, Math.PI * 0.85, false);
      s.absarc(-0.18, 0.02, 0.15, Math.PI * 0.2, Math.PI * 1.1, false);
      s.closePath();
      break;
    }

    case 'arch': {
      // Gothic theatrical column/arch wing cutout
      s.moveTo(-0.24, -0.44);
      s.lineTo(0.24, -0.44);
      s.lineTo(0.24, 0.18);
      s.quadraticCurveTo(0.24, 0.44, 0, 0.48);
      s.quadraticCurveTo(-0.24, 0.44, -0.24, 0.18);
      s.closePath();
      // Cut inner window arch hole
      const hole = new THREE.Path();
      hole.moveTo(-0.11, -0.32);
      hole.lineTo(0.11, -0.32);
      hole.lineTo(0.11, 0.12);
      hole.quadraticCurveTo(0.11, 0.28, 0, 0.31);
      hole.quadraticCurveTo(-0.11, 0.28, -0.11, 0.12);
      hole.closePath();
      s.holes.push(hole);
      break;
    }

    case 'lantern': {
      s.moveTo(-0.07, 0.34);
      s.lineTo(0.07, 0.34);
      s.lineTo(0.09, 0.24);
      s.quadraticCurveTo(0.22, 0.1, 0.19, -0.08);
      s.quadraticCurveTo(0.14, -0.22, 0.07, -0.25);
      s.lineTo(0.04, -0.36);
      s.lineTo(-0.04, -0.36);
      s.lineTo(-0.07, -0.25);
      s.quadraticCurveTo(-0.14, -0.22, -0.19, -0.08);
      s.quadraticCurveTo(-0.22, 0.1, -0.09, 0.24);
      s.closePath();
      break;
    }

    case 'moon': {
      // Crescent moon
      const outerPts = 22;
      for (let i = 0; i <= outerPts; i++) {
        const a = -Math.PI * 0.65 + (i / outerPts) * Math.PI * 1.3;
        const x = Math.cos(a) * 0.28;
        const y = Math.sin(a) * 0.28;
        if (i === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      }
      for (let i = outerPts; i >= 0; i--) {
        const a = -Math.PI * 0.52 + (i / outerPts) * Math.PI * 1.04;
        const x = 0.11 + Math.cos(a) * 0.21;
        const y = Math.sin(a) * 0.21;
        s.lineTo(x, y);
      }
      s.closePath();
      break;
    }

    case 'freehand': {
      const pts = cutout.points;
      if (pts && pts.length >= 3) {
        pts.forEach(([px, py], idx) => {
          const wx = px * STAGE.WALL_WIDTH;
          const wy = -py * STAGE.WALL_HEIGHT;
          if (idx === 0) s.moveTo(wx, wy);
          else s.lineTo(wx, wy);
        });
        s.closePath();
      } else {
        s.absarc(0, 0, 0.2, 0, Math.PI * 2, false);
      }
      break;
    }
  }

  return s;
}

/**
 * Checks whether a normalized (u, v) point is inside the central shadow-matching
 * safe zone (oval centered at 0.5, 0.5). Used to keep cutouts subtle/translucent
 * if placed right over the shadow area so gameplay remains 100% fair.
 */
export function getCenterZoneFactor(u: number, v: number): number {
  const dx = (u - 0.5) / 0.26;
  const dy = (v - 0.5) / 0.34;
  const dist = Math.hypot(dx, dy);
  // 0 inside center, 1 outside
  return THREE.MathUtils.clamp((dist - 0.82) / 0.32, 0, 1);
}

/**
 * Builds a 3D layered paper cutout prop for the theatre stage.
 * Always sets castShadow = false so custom scenery never interferes with shadow-matching.
 */
export function build3DPaperCutoutMesh(
  cutout: PaperCutoutDef,
  depthIndex: number
): THREE.Group {
  const group = new THREE.Group();
  const shape = buildCutoutShape(cutout);

  const extrudeGeom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  extrudeGeom.center();

  const edgeFactor = getCenterZoneFactor(cutout.u, cutout.v);
  const opacity = THREE.MathUtils.lerp(0.28, 0.96, edgeFactor);

  const paperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cutout.color),
    roughness: 0.82,
    metalness: cutout.color.toLowerCase() === '#e6b852' ? 0.35 : 0.04,
    transparent: opacity < 0.95,
    opacity,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(extrudeGeom, paperMat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Subtle gilded paper rim accent for lanterns & stars
  if (cutout.shape === 'lantern' || cutout.shape === 'star' || cutout.shape === 'moon') {
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cutout.color).lerp(new THREE.Color(0xfff0b8), 0.55),
      transparent: true,
      opacity: 0.22 * opacity,
      depthWrite: false,
    });
    const glowPlane = new THREE.Mesh(new THREE.CircleGeometry(0.28, 18), glowMat);
    glowPlane.position.z = -0.012;
    group.add(glowPlane);
  }

  // Convert normalized [0..1] canvas coords to stage backdrop world coords
  const wx = (cutout.u - 0.5) * STAGE.WALL_WIDTH;
  const wy = STAGE.WALL_CENTER_Y + (0.5 - cutout.v) * STAGE.WALL_HEIGHT;
  // Wing/perimeter cutouts pop further forward for richer 3D theatre parallax
  const wingPop = Math.abs(cutout.u - 0.5) > 0.3 ? 0.16 : 0.04;
  const wz = STAGE.WALL_Z + 0.055 + wingPop + (depthIndex % 4) * 0.025;

  group.position.set(wx, wy, wz);
  const s = cutout.shape === 'freehand' ? 1.0 : cutout.scale;
  group.scale.set(s, s, 1);

  return group;
}

/**
 * Draws a 2D preview of a paper cutout onto the Backstage Designer overlay canvas.
 */
export function drawCutoutPreview2D(
  ctx: CanvasRenderingContext2D,
  cutout: PaperCutoutDef
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const cx = cutout.u * w;
  const cy = cutout.v * h;
  const pxPerWorldX = w / STAGE.WALL_WIDTH;
  const pxPerWorldY = h / STAGE.WALL_HEIGHT;
  const shape = buildCutoutShape(cutout);
  const pts = shape.getPoints(18);
  if (pts.length < 3) return;

  const s = cutout.shape === 'freehand' ? 1.0 : cutout.scale;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const x = p.x * s * pxPerWorldX;
    const y = -p.y * s * pxPerWorldY;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();

  const edgeFactor = getCenterZoneFactor(cutout.u, cutout.v);
  ctx.globalAlpha = THREE.MathUtils.lerp(0.45, 0.94, edgeFactor);
  ctx.fillStyle = cutout.color;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255, 232, 168, 0.85)';
  ctx.stroke();
  ctx.restore();
}

export function createEmptyScenery(): BackstageSceneryData {
  return {
    backdropDataUrl: null,
    cutouts: [],
    presetId: 'blank',
  };
}
