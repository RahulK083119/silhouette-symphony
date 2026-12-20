import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  CustomPuppetDef,
  CustomPuppetJointId,
  CustomPuppetMaterial,
  CustomPuppetPart,
  CustomPuppetPartKind,
} from './types';
import type { PuppetMaterials } from './levels';

export interface WorkshopJointDef {
  id: CustomPuppetJointId;
  label: string;
  u: number;
  v: number;
}

export const WORKSHOP_JOINTS: WorkshopJointDef[] = [
  { id: 'hub', label: 'Center Joint', u: 0, v: 0 },
  { id: 'head', label: 'Upper Joint', u: 0, v: 0.38 },
  { id: 'left_wing', label: 'Left Joint', u: -0.34, v: 0.14 },
  { id: 'right_wing', label: 'Right Joint', u: 0.34, v: 0.14 },
  { id: 'tail', label: 'Lower Joint', u: 0, v: -0.36 },
  { id: 'free', label: 'Free Position', u: 0, v: 0 },
];

export interface WorkshopPartCatalogItem {
  kind: CustomPuppetPartKind;
  label: string;
  icon: string;
  defaultJoint: CustomPuppetJointId;
  defaultU: number;
  defaultV: number;
  defaultDz: number;
  defaultSx: number;
  defaultSy: number;
  defaultRotZ: number;
  defaultMat: CustomPuppetMaterial;
}

export const WORKSHOP_PART_CATALOG: WorkshopPartCatalogItem[] = [
  {
    kind: 'torso',
    label: 'Torso',
    icon: '◈',
    defaultJoint: 'hub',
    defaultU: 0,
    defaultV: -0.06,
    defaultDz: 0.04,
    defaultSx: 0.34,
    defaultSy: 0.44,
    defaultRotZ: 0,
    defaultMat: 'wood',
  },
  {
    kind: 'head',
    label: 'Head',
    icon: '●',
    defaultJoint: 'head',
    defaultU: 0,
    defaultV: 0.36,
    defaultDz: -0.06,
    defaultSx: 0.25,
    defaultSy: 0.25,
    defaultRotZ: 0,
    defaultMat: 'darkWood',
  },
  {
    kind: 'wing',
    label: 'Paper Wing',
    icon: '❧',
    defaultJoint: 'left_wing',
    defaultU: -0.44,
    defaultV: 0.18,
    defaultDz: 0.1,
    defaultSx: 0.46,
    defaultSy: 0.56,
    defaultRotZ: 0.32,
    defaultMat: 'paper',
  },
  {
    kind: 'tail',
    label: 'Paper Tail',
    icon: '〰',
    defaultJoint: 'tail',
    defaultU: -0.26,
    defaultV: -0.42,
    defaultDz: -0.1,
    defaultSx: 0.32,
    defaultSy: 0.46,
    defaultRotZ: 0.65,
    defaultMat: 'paper',
  },
  {
    kind: 'horn',
    label: 'Horn / Spike',
    icon: '▲',
    defaultJoint: 'head',
    defaultU: 0.14,
    defaultV: 0.58,
    defaultDz: 0.08,
    defaultSx: 0.13,
    defaultSy: 0.34,
    defaultRotZ: -0.35,
    defaultMat: 'brass',
  },
  {
    kind: 'crescent',
    label: 'Crescent',
    icon: '☾',
    defaultJoint: 'head',
    defaultU: 0,
    defaultV: 0.62,
    defaultDz: -0.08,
    defaultSx: 0.34,
    defaultSy: 0.34,
    defaultRotZ: 0.2,
    defaultMat: 'paper',
  },
  {
    kind: 'limb',
    label: 'Wood Limb',
    icon: '▬',
    defaultJoint: 'tail',
    defaultU: 0.18,
    defaultV: -0.44,
    defaultDz: 0.12,
    defaultSx: 0.1,
    defaultSy: 0.38,
    defaultRotZ: -0.24,
    defaultMat: 'darkWood',
  },
  {
    kind: 'diamond',
    label: 'Facet',
    icon: '◆',
    defaultJoint: 'hub',
    defaultU: 0.34,
    defaultV: 0.04,
    defaultDz: -0.12,
    defaultSx: 0.26,
    defaultSy: 0.38,
    defaultRotZ: 0,
    defaultMat: 'paper',
  },
  {
    kind: 'ring',
    label: 'Brass Hoop',
    icon: '◎',
    defaultJoint: 'hub',
    defaultU: 0,
    defaultV: 0.02,
    defaultDz: 0.14,
    defaultSx: 0.42,
    defaultSy: 0.42,
    defaultRotZ: 0,
    defaultMat: 'brass',
  },
  {
    kind: 'rod',
    label: 'Control Rod',
    icon: '┃',
    defaultJoint: 'left_wing',
    defaultU: -0.32,
    defaultV: -0.18,
    defaultDz: 0.05,
    defaultSx: 0.04,
    defaultSy: 0.62,
    defaultRotZ: 0.25,
    defaultMat: 'brass',
  },
];

export const VALID_CUSTOM_PART_KINDS = new Set<CustomPuppetPartKind>(
  WORKSHOP_PART_CATALOG.map((p) => p.kind)
);
export const VALID_CUSTOM_JOINTS = new Set<CustomPuppetJointId>(
  WORKSHOP_JOINTS.map((j) => j.id)
);
export const VALID_CUSTOM_MATERIALS = new Set<CustomPuppetMaterial>([
  'wood',
  'darkWood',
  'paper',
  'brass',
]);

export function createPartFromCatalog(kind: CustomPuppetPartKind): CustomPuppetPart {
  const tpl = WORKSHOP_PART_CATALOG.find((c) => c.kind === kind) ?? WORKSHOP_PART_CATALOG[0];
  return {
    id: `part_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: tpl.kind,
    label: tpl.label,
    joint: tpl.defaultJoint,
    u: tpl.defaultU,
    v: tpl.defaultV,
    dz: tpl.defaultDz,
    sx: tpl.defaultSx,
    sy: tpl.defaultSy,
    rotZ: tpl.defaultRotZ,
    mat: tpl.defaultMat,
  };
}

export interface WorkshopPreset {
  id: string;
  name: string;
  parts: Omit<CustomPuppetPart, 'id'>[];
}

export const WORKSHOP_PRESETS: WorkshopPreset[] = [
  {
    id: 'lunar_moth',
    name: 'Lunar Moth',
    parts: [
      { kind: 'torso', label: 'Moth Body', joint: 'hub', u: 0, v: -0.04, dz: 0.04, sx: 0.18, sy: 0.56, rotZ: 0, mat: 'darkWood' },
      { kind: 'head', label: 'Head', joint: 'head', u: 0, v: 0.34, dz: -0.04, sx: 0.18, sy: 0.18, rotZ: 0, mat: 'wood' },
      { kind: 'wing', label: 'Left Wing', joint: 'left_wing', u: -0.44, v: 0.18, dz: 0.1, sx: 0.54, sy: 0.62, rotZ: 0.36, mat: 'paper' },
      { kind: 'wing', label: 'Right Wing', joint: 'right_wing', u: 0.44, v: 0.18, dz: -0.1, sx: 0.54, sy: 0.62, rotZ: -0.36, mat: 'paper' },
      { kind: 'crescent', label: 'Moon Crest', joint: 'head', u: 0, v: 0.62, dz: 0.08, sx: 0.34, sy: 0.34, rotZ: 0, mat: 'brass' },
      { kind: 'tail', label: 'Left Ribbon', joint: 'tail', u: -0.2, v: -0.44, dz: -0.08, sx: 0.22, sy: 0.42, rotZ: 0.35, mat: 'paper' },
      { kind: 'tail', label: 'Right Ribbon', joint: 'tail', u: 0.2, v: -0.44, dz: 0.08, sx: 0.22, sy: 0.42, rotZ: -0.35, mat: 'paper' },
    ],
  },
  {
    id: 'paper_griffin',
    name: 'Paper Griffin',
    parts: [
      { kind: 'torso', label: 'Body', joint: 'hub', u: -0.04, v: -0.12, dz: 0.04, sx: 0.46, sy: 0.32, rotZ: 0.08, mat: 'wood' },
      { kind: 'head', label: 'Beaked Head', joint: 'head', u: 0.28, v: 0.22, dz: -0.08, sx: 0.24, sy: 0.22, rotZ: 0, mat: 'darkWood' },
      { kind: 'horn', label: 'Beak', joint: 'head', u: 0.48, v: 0.22, dz: 0.1, sx: 0.11, sy: 0.26, rotZ: -1.55, mat: 'brass' },
      { kind: 'wing', label: 'Great Wing', joint: 'left_wing', u: -0.18, v: 0.36, dz: 0.14, sx: 0.52, sy: 0.68, rotZ: 0.48, mat: 'paper' },
      { kind: 'limb', label: 'Front Leg', joint: 'tail', u: 0.24, v: -0.42, dz: 0.12, sx: 0.09, sy: 0.36, rotZ: -0.22, mat: 'darkWood' },
      { kind: 'limb', label: 'Rear Leg', joint: 'tail', u: -0.24, v: -0.42, dz: -0.12, sx: 0.09, sy: 0.36, rotZ: 0.22, mat: 'darkWood' },
      { kind: 'tail', label: 'Lion Tail', joint: 'tail', u: -0.52, v: -0.14, dz: -0.1, sx: 0.24, sy: 0.46, rotZ: 1.05, mat: 'paper' },
    ],
  },
  {
    id: 'clockwork_jester',
    name: 'Clockwork Sprite',
    parts: [
      { kind: 'diamond', label: 'Tunic', joint: 'hub', u: 0, v: -0.1, dz: 0.04, sx: 0.36, sy: 0.52, rotZ: 0, mat: 'paper' },
      { kind: 'head', label: 'Head', joint: 'head', u: 0, v: 0.32, dz: -0.05, sx: 0.24, sy: 0.24, rotZ: 0, mat: 'wood' },
      { kind: 'horn', label: 'Left Cap', joint: 'head', u: -0.22, v: 0.54, dz: 0.1, sx: 0.13, sy: 0.34, rotZ: 0.62, mat: 'darkWood' },
      { kind: 'horn', label: 'Right Cap', joint: 'head', u: 0.22, v: 0.54, dz: -0.1, sx: 0.13, sy: 0.34, rotZ: -0.62, mat: 'darkWood' },
      { kind: 'ring', label: 'Clock Halo', joint: 'hub', u: 0, v: 0.08, dz: -0.14, sx: 0.64, sy: 0.64, rotZ: 0, mat: 'brass' },
      { kind: 'limb', label: 'Left Arm', joint: 'left_wing', u: -0.38, v: 0.06, dz: 0.1, sx: 0.085, sy: 0.36, rotZ: 1.08, mat: 'wood' },
      { kind: 'limb', label: 'Right Arm', joint: 'right_wing', u: 0.38, v: 0.06, dz: -0.1, sx: 0.085, sy: 0.36, rotZ: -1.08, mat: 'wood' },
    ],
  },
  {
    id: 'paper_phoenix',
    name: 'Paper Phoenix',
    parts: [
      { kind: 'torso', label: 'Plumed Body', joint: 'hub', u: 0, v: -0.06, dz: 0.04, sx: 0.24, sy: 0.42, rotZ: 0, mat: 'wood' },
      { kind: 'head', label: 'Crested Head', joint: 'head', u: 0.02, v: 0.34, dz: -0.06, sx: 0.19, sy: 0.19, rotZ: 0, mat: 'darkWood' },
      { kind: 'horn', label: 'Crown Plume', joint: 'head', u: -0.08, v: 0.56, dz: 0.08, sx: 0.12, sy: 0.32, rotZ: 0.38, mat: 'brass' },
      { kind: 'wing', label: 'Left Flame Wing', joint: 'left_wing', u: -0.46, v: 0.24, dz: 0.12, sx: 0.56, sy: 0.68, rotZ: 0.46, mat: 'paper' },
      { kind: 'wing', label: 'Right Flame Wing', joint: 'right_wing', u: 0.46, v: 0.24, dz: -0.12, sx: 0.56, sy: 0.68, rotZ: -0.46, mat: 'paper' },
      { kind: 'tail', label: 'Center Tail', joint: 'tail', u: 0, v: -0.48, dz: -0.08, sx: 0.26, sy: 0.52, rotZ: 0, mat: 'paper' },
      { kind: 'crescent', label: 'Solar Halo', joint: 'hub', u: 0, v: 0.14, dz: -0.16, sx: 0.54, sy: 0.54, rotZ: 0, mat: 'brass' },
    ],
  },
];

export function createDefaultCustomPuppets(): CustomPuppetDef[] {
  const preset = WORKSHOP_PRESETS[0];
  return [
    {
      id: 'custom_lunar_moth_seed',
      name: preset.name,
      createdIso: '2026-12-01',
      parts: preset.parts.map((p, idx) => ({ ...p, id: `seed_part_${idx}` })),
    },
  ];
}

export function createDraftFromWorkshopPreset(preset: WorkshopPreset): CustomPuppetDef {
  return {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: preset.name,
    createdIso: new Date().toISOString().slice(0, 10),
    parts: preset.parts.map((p, idx) => ({
      ...p,
      id: `part_${Date.now()}_${idx}`,
    })),
  };
}

// --- Shared 3D Geometry Cache for Custom Puppet Parts ---
const customGeomCache = new Map<CustomPuppetPartKind, THREE.BufferGeometry>();

function buildExtrudedShapeGeometry(shape: THREE.Shape, depth = 0.045): THREE.BufferGeometry {
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geom.center();
  return geom;
}

function createWingGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.45, -0.18);
  s.bezierCurveTo(0.32, 0.35, -0.08, 0.52, -0.48, 0.42);
  s.bezierCurveTo(-0.44, 0.12, -0.3, -0.05, -0.42, -0.22);
  s.bezierCurveTo(-0.18, -0.48, 0.18, -0.42, 0.45, -0.18);
  return buildExtrudedShapeGeometry(s, 0.036);
}

function createTailGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.48);
  s.bezierCurveTo(0.32, 0.18, 0.36, -0.18, 0.04, -0.48);
  s.bezierCurveTo(-0.08, -0.2, -0.34, -0.14, -0.24, 0.16);
  s.bezierCurveTo(-0.16, 0.34, -0.08, 0.44, 0, 0.48);
  return buildExtrudedShapeGeometry(s, 0.034);
}

function createCrescentGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const outerR = 0.5;
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI * 0.78 + (i / steps) * Math.PI * 1.56;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = -Math.PI * 0.62 + (i / steps) * Math.PI * 1.24;
    const x = Math.cos(a) * 0.36 + 0.18;
    const y = Math.sin(a) * 0.36;
    s.lineTo(x, y);
  }
  s.closePath();
  return buildExtrudedShapeGeometry(s, 0.036);
}

function createDiamondGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.5);
  s.lineTo(0.46, 0);
  s.lineTo(0, -0.5);
  s.lineTo(-0.46, 0);
  s.closePath();
  return buildExtrudedShapeGeometry(s, 0.036);
}

export function getCustomPartGeometry(kind: CustomPuppetPartKind): THREE.BufferGeometry {
  let g = customGeomCache.get(kind);
  if (g) return g;
  switch (kind) {
    case 'head':
      g = new THREE.SphereGeometry(0.5, 32, 24);
      break;
    case 'torso':
      g = new RoundedBoxGeometry(1, 1, 0.55, 3, 0.14);
      break;
    case 'wing':
      g = createWingGeometry();
      break;
    case 'tail':
      g = createTailGeometry();
      break;
    case 'horn':
      g = new THREE.ConeGeometry(0.45, 1, 24);
      break;
    case 'crescent':
      g = createCrescentGeometry();
      break;
    case 'limb':
      g = new THREE.CapsuleGeometry(0.42, 0.9, 12, 20);
      break;
    case 'diamond':
      g = createDiamondGeometry();
      break;
    case 'ring':
      g = new THREE.TorusGeometry(0.42, 0.11, 16, 36);
      break;
    case 'rod':
      g = new THREE.CylinderGeometry(0.45, 0.45, 1, 16);
      break;
  }
  customGeomCache.set(kind, g);
  return g;
}

const jointSphereGeom = new THREE.SphereGeometry(0.048, 18, 14);
const rodCylGeom = new THREE.CylinderGeometry(0.011, 0.011, 1, 12);
const upVec = new THREE.Vector3(0, 1, 0);

let sharedPaperMat: THREE.MeshPhysicalMaterial | null = null;
function getPaperMaterial(): THREE.MeshPhysicalMaterial {
  if (!sharedPaperMat) {
    sharedPaperMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b2416,
      roughness: 0.86,
      metalness: 0.02,
      clearcoat: 0.08,
      side: THREE.DoubleSide,
    });
  }
  return sharedPaperMat;
}

export interface BuiltCustomPartsResult {
  group: THREE.Group;
  maxY: number;
  hatX: number;
}

/**
 * Builds the articulated 3D wooden joints, brass control rods, and wood/paper cutout
 * limbs for a CustomPuppetDef. Works both on the live main theatre stage and inside
 * the Puppet Workshop's miniature 3D shadow preview.
 */
export function buildCustomPuppetPartsGroup(
  parts: CustomPuppetPart[],
  materials: PuppetMaterials,
  options?: {
    selectedPartId?: string | null;
    scaleFactor?: number;
    puppetId?: string;
    paperMaterial?: THREE.Material;
  }
): BuiltCustomPartsResult {
  const group = new THREE.Group();
  const scaleFactor = options?.scaleFactor ?? 1.0;
  const selectedId = options?.selectedPartId ?? null;
  const paperMat = options?.paperMaterial ?? getPaperMaterial();

  // Track which anchor joints are actively used so we draw sculpted wooden/brass joint pins
  const usedJoints = new Set<CustomPuppetJointId>(['hub']);
  for (const part of parts) {
    if (part.joint !== 'free') {
      usedJoints.add(part.joint);
    }
  }

  // Draw active articulated joints & connect them to the center hub with slender wooden/brass rods
  const jointPositions = new Map<CustomPuppetJointId, THREE.Vector3>();
  for (const jDef of WORKSHOP_JOINTS) {
    if (!usedJoints.has(jDef.id)) continue;
    const pos = new THREE.Vector3(jDef.u * scaleFactor, jDef.v * scaleFactor, 0);
    jointPositions.set(jDef.id, pos);

    const jointPin = new THREE.Mesh(
      jointSphereGeom,
      jDef.id === 'hub' ? materials.brass : materials.wood
    );
    jointPin.position.copy(pos);
    jointPin.scale.setScalar((jDef.id === 'hub' ? 1.25 : 0.88) * scaleFactor);
    jointPin.castShadow = true;
    jointPin.receiveShadow = true;
    group.add(jointPin);

    if (jDef.id !== 'hub') {
      const dist = pos.length();
      if (dist > 0.05) {
        const dir = pos.clone().normalize();
        const rod = new THREE.Mesh(rodCylGeom, materials.brass);
        rod.position.copy(pos).multiplyScalar(0.5);
        rod.scale.set(scaleFactor, dist, scaleFactor);
        rod.quaternion.setFromUnitVectors(upVec, dir);
        rod.castShadow = false;
        group.add(rod);
      }
    }
  }

  let maxY = 0.25 * scaleFactor;
  let hatX = 0;

  for (const part of parts) {
    const px = part.u * scaleFactor;
    const py = part.v * scaleFactor;
    const pz = part.dz * scaleFactor;
    const sx = part.sx * scaleFactor;
    const sy = part.sy * scaleFactor;
    const sz =
      part.kind === 'wing' || part.kind === 'tail' || part.kind === 'crescent' || part.kind === 'diamond'
        ? Math.max(0.06, Math.min(sx, sy) * 0.45)
        : Math.max(0.05, Math.min(sx, sy));

    const isSelected = selectedId !== null && part.id === selectedId;
    const mat = isSelected
      ? materials.highlightBrass
      : part.mat === 'brass'
      ? materials.brass
      : part.mat === 'darkWood'
      ? materials.darkWood
      : part.mat === 'paper'
      ? paperMat
      : materials.wood;

    const mesh = new THREE.Mesh(getCustomPartGeometry(part.kind), mat);
    mesh.position.set(px, py, pz);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.set(0, 0, part.rotZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (options?.puppetId) {
      mesh.userData.puppetId = options.puppetId;
    }
    mesh.userData.customPartId = part.id;
    group.add(mesh);

    if (py + sy * 0.45 > maxY) {
      maxY = py + sy * 0.45;
      hatX = THREE.MathUtils.clamp(px, -0.35 * scaleFactor, 0.35 * scaleFactor);
    }

    // Connect part to its anchor joint with a slender brass articulation rod
    const anchor = jointPositions.get(part.joint) ?? new THREE.Vector3(0, 0, 0);
    const delta = new THREE.Vector3(px - anchor.x, py - anchor.y, pz - anchor.z);
    const dist = delta.length();
    if (dist > 0.08 * scaleFactor) {
      const dir = delta.clone().normalize();
      const rod = new THREE.Mesh(rodCylGeom, materials.brass);
      rod.position.copy(anchor).addScaledVector(delta, 0.5);
      rod.scale.set(0.85 * scaleFactor, dist, 0.85 * scaleFactor);
      rod.quaternion.setFromUnitVectors(upVec, dir);
      rod.castShadow = false;
      group.add(rod);
    }
  }

  return { group, maxY, hatX };
}

/**
 * Interactive 2D silhouette approximation for a custom puppet (used in Lobby 2D Screening canvas).
 */
export function drawCustomPuppet2DSilhouette(
  ctx: CanvasRenderingContext2D,
  puppet: CustomPuppetDef,
  rotY: number
): void {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const scalePx = 115;

  for (const part of puppet.parts) {
    const projX = (part.u * cosY + part.dz * sinY) * scalePx;
    const projY = -part.v * scalePx;
    const w = Math.max(4, Math.abs(part.sx * (0.35 + 0.65 * Math.abs(cosY))) * scalePx);
    const h = Math.max(4, part.sy * scalePx);

    ctx.save();
    ctx.translate(projX, projY);
    ctx.rotate(-part.rotZ);
    ctx.beginPath();
    if (part.kind === 'head' || part.kind === 'ring') {
      ctx.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    } else if (part.kind === 'horn') {
      ctx.moveTo(0, -h * 0.5);
      ctx.lineTo(w * 0.5, h * 0.5);
      ctx.lineTo(-w * 0.5, h * 0.5);
      ctx.closePath();
    } else if (part.kind === 'diamond') {
      ctx.moveTo(0, -h * 0.5);
      ctx.lineTo(w * 0.5, 0);
      ctx.lineTo(0, h * 0.5);
      ctx.lineTo(-w * 0.5, 0);
      ctx.closePath();
    } else {
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, Math.min(w, h) * 0.32);
    }
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Self-contained live 3D Miniature Shadow Stage renderer for the Puppet Workshop modal.
 * Shows the 3D wooden/paper puppet casting a live real-time shadow onto a warm paper screen
 * as the player rotates it or edits limbs & joints.
 */
export class PuppetWorkshopPreview {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private spotLight: THREE.SpotLight;
  private spotTarget: THREE.Object3D;
  private puppetRoot: THREE.Group;
  private materials: PuppetMaterials;
  private paperMat: THREE.MeshPhysicalMaterial;

  private rotY = 0.25;
  private lightY = 0.55;
  private autoSpin = false;
  private rafId: number | null = null;
  private lastTs = 0;
  private dragging = false;
  private lastPtr = { x: 0, y: 0 };
  private onRotateCallback?: (rotDeg: number) => void;

  constructor(canvas: HTMLCanvasElement, onRotate?: (rotDeg: number) => void) {
    this.canvas = canvas;
    this.onRotateCallback = onRotate;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b0e0a);

    this.camera = new THREE.PerspectiveCamera(36, 16 / 10, 0.1, 20);
    this.camera.position.set(0, 0.08, 3.65);
    this.camera.lookAt(0, 0.04, -1.0);

    // Warm workshop fill + shadow-casting miniature theatrical spotlight
    const hemi = new THREE.HemisphereLight(0xffe4ba, 0x26100a, 0.65);
    this.scene.add(hemi);

    const rimLight = new THREE.PointLight(0xffb95c, 2.2, 6, 1.8);
    rimLight.position.set(1.5, 1.4, 1.5);
    this.scene.add(rimLight);

    this.spotLight = new THREE.SpotLight(0xffe8ba, 26, 12, Math.PI * 0.28, 0.58, 1.4);
    this.spotLight.position.set(0, this.lightY, 2.45);
    this.spotLight.castShadow = true;
    this.spotLight.shadow.mapSize.set(1024, 1024);
    this.spotLight.shadow.camera.near = 0.8;
    this.spotLight.shadow.camera.far = 6.5;
    this.spotLight.shadow.bias = -0.0004;
    this.spotLight.shadow.radius = 2.6;

    this.spotTarget = new THREE.Object3D();
    this.spotTarget.position.set(0, 0.04, -1.35);
    this.scene.add(this.spotTarget);
    this.spotLight.target = this.spotTarget;
    this.scene.add(this.spotLight);

    // Miniature warm parchment backdrop screen
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0xf1dab0,
      roughness: 0.92,
      metalness: 0.0,
    });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.45), screenMat);
    screenMesh.position.set(0, 0.04, -1.35);
    screenMesh.receiveShadow = true;
    this.scene.add(screenMesh);

    // Miniature carved wood frame around the workshop screen
    const frameWoodMat = new THREE.MeshStandardMaterial({
      color: 0x4b2415,
      roughness: 0.58,
      metalness: 0.08,
    });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.16, 0.12), frameWoodMat);
    topBar.position.set(0, 1.28, -1.3);
    this.scene.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.16, 0.12), frameWoodMat);
    botBar.position.set(0, -1.2, -1.3);
    this.scene.add(botBar);

    // Workshop workbench floor
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.14, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x351a10, roughness: 0.72 })
    );
    bench.position.set(0, -1.25, -0.3);
    bench.receiveShadow = true;
    this.scene.add(bench);

    // Shared materials for the workshop puppet
    this.materials = {
      wood: new THREE.MeshPhysicalMaterial({
        color: 0x7c4826,
        roughness: 0.48,
        metalness: 0.05,
        clearcoat: 0.35,
      }),
      darkWood: new THREE.MeshPhysicalMaterial({
        color: 0x3a1e11,
        roughness: 0.44,
        metalness: 0.08,
        clearcoat: 0.42,
      }),
      brass: new THREE.MeshPhysicalMaterial({
        color: 0xe6b852,
        roughness: 0.28,
        metalness: 0.92,
        clearcoat: 0.4,
      }),
      highlightBrass: new THREE.MeshPhysicalMaterial({
        color: 0xffea9c,
        emissive: 0xffb838,
        emissiveIntensity: 0.85,
        roughness: 0.22,
        metalness: 0.75,
      }),
    };
    this.paperMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b2416,
      roughness: 0.84,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    this.puppetRoot = new THREE.Group();
    this.puppetRoot.position.set(0, 0.02, -0.05);
    this.scene.add(this.puppetRoot);

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.stop();
    });

    this.bindPointer();
    this.resize();
  }

  private bindPointer(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.autoSpin = false;
      this.lastPtr = { x: e.clientX, y: e.clientY };
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPtr.x;
      const dy = e.clientY - this.lastPtr.y;
      this.lastPtr = { x: e.clientX, y: e.clientY };
      this.rotY += dx * 0.012;
      this.lightY = THREE.MathUtils.clamp(this.lightY - dy * 0.008, -0.65, 1.45);
      this.spotLight.position.y = this.lightY;
      this.puppetRoot.rotation.y = this.rotY;
      if (this.onRotateCallback) {
        const deg = (((Math.round((this.rotY * 180) / Math.PI) % 360) + 360) % 360);
        this.onRotateCallback(deg);
      }
      this.renderOnce();
    });
    const endDrag = (e: PointerEvent) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  public setPuppet(parts: CustomPuppetPart[], selectedPartId: string | null): void {
    while (this.puppetRoot.children.length > 0) {
      this.puppetRoot.remove(this.puppetRoot.children[0]);
    }
    const built = buildCustomPuppetPartsGroup(parts, this.materials, {
      selectedPartId,
      scaleFactor: 0.92,
      paperMaterial: this.paperMat,
    });
    this.puppetRoot.add(built.group);

    // Subtle suspension wire above the puppet
    const wire = new THREE.Mesh(rodCylGeom, this.materials.brass);
    wire.position.set(0, 1.1, 0);
    wire.scale.set(0.65, 2.2, 0.65);
    wire.castShadow = false;
    this.puppetRoot.add(wire);

    this.puppetRoot.rotation.y = this.rotY;
    this.renderOnce();
  }

  public setRotationDegrees(deg: number): void {
    this.rotY = (deg * Math.PI) / 180;
    this.puppetRoot.rotation.y = this.rotY;
    this.renderOnce();
  }

  public setAutoSpin(enabled: boolean): void {
    this.autoSpin = enabled;
  }

  public isAutoSpin(): boolean {
    return this.autoSpin;
  }

  public resize(): void {
    const w = Math.max(220, this.canvas.clientWidth || 420);
    const h = Math.max(160, this.canvas.clientHeight || 260);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.renderOnce();
  }

  public start(): void {
    this.resize();
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      if (this.autoSpin && !this.dragging) {
        this.rotY += dt * 0.95;
        this.puppetRoot.rotation.y = this.rotY;
        if (this.onRotateCallback) {
          const deg = (((Math.round((this.rotY * 180) / Math.PI) % 360) + 360) % 360);
          this.onRotateCallback(deg);
        }
      }
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public renderOnce(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
