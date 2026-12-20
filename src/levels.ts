import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  ChapterMeta,
  CustomPuppetDef,
  LevelConfig,
  PuppetAssemblyDef,
  PuppetPartDef,
  StoryPuppetConfig,
  StoryPuppetShapeId,
  WingFlapConfig,
} from './types';
import { buildCustomPuppetPartsGroup } from './puppetWorkshop';

export const STAGE = {
  WALL_Z: -2.6,
  WALL_CENTER_Y: 1.35,
  WALL_WIDTH: 5.4,
  WALL_HEIGHT: 3.3,
  LIGHT_Z: 2.75,
  LIGHT_Y_MIN: -0.1,
  LIGHT_Y_MAX: 2.65,
  PUPPET_Z: -0.25,
};

export const CHAPTERS: ChapterMeta[] = [
  {
    index: 0,
    roman: 'CHAPTER I',
    name: 'Woodland Fables',
    subtitle: 'Single-puppet shadows & warm spotlight mastery',
    startLevel: 0,
    endLevel: 9,
  },
  {
    index: 1,
    roman: 'CHAPTER II',
    name: 'Royal Menagerie',
    subtitle: 'Dual-puppet ensembles & gentle clockwork motion',
    startLevel: 10,
    endLevel: 24,
  },
  {
    index: 2,
    roman: 'CHAPTER III',
    name: 'Clockwork & Stars',
    subtitle: 'Precision multi-object alignments & swinging pendulums',
    startLevel: 25,
    endLevel: 37,
  },
  {
    index: 3,
    roman: 'CHAPTER IV',
    name: 'Myth & Legend',
    subtitle: 'Three-puppet masterpieces & rhythmic moving parts',
    startLevel: 38,
    endLevel: 50,
  },
  {
    index: 4,
    roman: 'CHAPTER V',
    name: 'Grand Finale',
    subtitle: 'The Sovereign Dragon with Flapping Wings',
    startLevel: 51,
    endLevel: 51,
  },
];

// Reusable sculptural part kits for cohesive, recognizable 3D shadow silhouettes
const PARTS_RABBIT: PuppetPartDef[] = [
  { kind: 'sphere', u: -0.16, v: -0.24, dz: 0.08, scale: [0.34, 0.31, 0.3], mat: 'wood' },
  { kind: 'sphere', u: -0.34, v: -0.32, dz: -0.18, scale: [0.24, 0.22, 0.22], mat: 'darkWood' },
  { kind: 'sphere', u: -0.57, v: -0.34, dz: 0.26, scale: [0.13, 0.13, 0.13], mat: 'wood' },
  { kind: 'sphere', u: 0.08, v: -0.18, dz: -0.12, scale: [0.23, 0.25, 0.22], mat: 'wood' },
  { kind: 'capsule', u: 0.26, v: -0.45, dz: 0.2, scale: [0.09, 0.16, 0.09], rot: [0, 0, -1.15], mat: 'darkWood' },
  { kind: 'capsule', u: 0.04, v: -0.49, dz: -0.22, scale: [0.09, 0.18, 0.09], rot: [0, 0, -1.45], mat: 'darkWood' },
  { kind: 'sphere', u: 0.18, v: 0.14, dz: 0.15, scale: [0.23, 0.21, 0.21], mat: 'wood' },
  { kind: 'sphere', u: 0.38, v: 0.11, dz: -0.16, scale: [0.11, 0.09, 0.1], mat: 'darkWood' },
  { kind: 'capsule', u: 0.02, v: 0.56, dz: -0.26, scale: [0.085, 0.42, 0.085], rot: [0, 0, 0.26], mat: 'wood' },
  { kind: 'capsule', u: 0.22, v: 0.59, dz: 0.28, scale: [0.08, 0.44, 0.08], rot: [0, 0, -0.06], mat: 'darkWood' },
];

const PARTS_CASTLE: PuppetPartDef[] = [
  { kind: 'box', u: 0.0, v: -0.34, dz: 0.05, scale: [1.18, 0.44, 0.24], mat: 'darkWood' },
  { kind: 'box', u: -0.52, v: -0.02, dz: -0.22, scale: [0.26, 0.86, 0.24], mat: 'wood' },
  { kind: 'cone', u: -0.52, v: 0.55, dz: 0.24, scale: [0.34, 0.34, 0.34], mat: 'darkWood' },
  { kind: 'box', u: 0.52, v: -0.02, dz: 0.22, scale: [0.26, 0.86, 0.24], mat: 'wood' },
  { kind: 'cone', u: 0.52, v: 0.55, dz: -0.24, scale: [0.34, 0.34, 0.34], mat: 'darkWood' },
  { kind: 'box', u: 0.0, v: 0.14, dz: -0.14, scale: [0.36, 0.82, 0.26], mat: 'wood' },
  { kind: 'cone', u: 0.0, v: 0.75, dz: 0.18, scale: [0.44, 0.48, 0.44], mat: 'darkWood' },
  { kind: 'box', u: -0.28, v: -0.06, dz: 0.28, scale: [0.11, 0.14, 0.12], mat: 'brass' },
  { kind: 'box', u: 0.28, v: -0.06, dz: -0.28, scale: [0.11, 0.14, 0.12], mat: 'brass' },
  { kind: 'cylinder', u: 0.0, v: 1.04, dz: -0.08, scale: [0.025, 0.22, 0.025], mat: 'brass' },
  { kind: 'box', u: 0.09, v: 1.09, dz: -0.08, scale: [0.18, 0.08, 0.04], mat: 'brass' },
];

const PARTS_FOX: PuppetPartDef[] = [
  { kind: 'sphere', u: -0.08, v: -0.24, dz: 0.1, scale: [0.32, 0.38, 0.28], mat: 'wood' },
  { kind: 'sphere', u: 0.08, v: 0.16, dz: -0.14, scale: [0.24, 0.22, 0.22], mat: 'wood' },
  { kind: 'cone', u: 0.32, v: 0.12, dz: 0.18, scale: [0.14, 0.26, 0.14], rot: [0, 0, -1.52], mat: 'darkWood' },
  { kind: 'cone', u: -0.02, v: 0.42, dz: -0.22, scale: [0.12, 0.26, 0.12], rot: [0, 0, 0.24], mat: 'darkWood' },
  { kind: 'cone', u: 0.16, v: 0.42, dz: 0.22, scale: [0.11, 0.24, 0.11], rot: [0, 0, -0.16], mat: 'wood' },
  { kind: 'capsule', u: -0.44, v: -0.22, dz: -0.2, scale: [0.17, 0.46, 0.16], rot: [0, 0, 0.72], mat: 'darkWood' },
  { kind: 'cone', u: -0.62, v: 0.08, dz: 0.22, scale: [0.18, 0.26, 0.14], rot: [0, 0, 0.32], mat: 'brass' },
  { kind: 'capsule', u: 0.14, v: -0.48, dz: 0.16, scale: [0.08, 0.22, 0.08], mat: 'darkWood' },
];

const PARTS_SWAN: PuppetPartDef[] = [
  { kind: 'sphere', u: -0.12, v: -0.28, dz: 0.08, scale: [0.58, 0.28, 0.3], mat: 'wood' },
  { kind: 'cone', u: -0.52, v: -0.18, dz: -0.18, scale: [0.22, 0.38, 0.16], rot: [0, 0, 1.05], mat: 'darkWood' },
  { kind: 'cone', u: -0.18, v: -0.04, dz: 0.22, scale: [0.38, 0.34, 0.16], rot: [0, 0, 0.42], mat: 'wood' },
  { kind: 'capsule', u: 0.24, v: 0.06, dz: -0.16, scale: [0.09, 0.44, 0.09], rot: [0, 0, -0.18], mat: 'wood' },
  { kind: 'capsule', u: 0.28, v: 0.42, dz: 0.18, scale: [0.085, 0.28, 0.085], rot: [0, 0, 0.48], mat: 'wood' },
  { kind: 'sphere', u: 0.36, v: 0.52, dz: -0.14, scale: [0.17, 0.15, 0.15], mat: 'darkWood' },
  { kind: 'cone', u: 0.51, v: 0.48, dz: 0.2, scale: [0.07, 0.18, 0.07], rot: [0, 0, -1.75], mat: 'brass' },
];

const PARTS_STAG: PuppetPartDef[] = [
  { kind: 'capsule', u: -0.04, v: -0.16, dz: 0.08, scale: [0.24, 0.52, 0.24], rot: [0, 0, Math.PI / 2], mat: 'wood' },
  { kind: 'capsule', u: -0.26, v: -0.52, dz: -0.16, scale: [0.075, 0.44, 0.075], rot: [0, 0, 0.1], mat: 'darkWood' },
  { kind: 'capsule', u: 0.22, v: -0.52, dz: 0.18, scale: [0.075, 0.44, 0.075], rot: [0, 0, -0.14], mat: 'darkWood' },
  { kind: 'capsule', u: 0.26, v: 0.12, dz: -0.14, scale: [0.13, 0.36, 0.13], rot: [0, 0, -0.22], mat: 'wood' },
  { kind: 'sphere', u: 0.38, v: 0.34, dz: 0.14, scale: [0.22, 0.16, 0.16], mat: 'darkWood' },
  { kind: 'capsule', u: 0.28, v: 0.62, dz: -0.22, scale: [0.045, 0.42, 0.045], rot: [0, 0, 0.36], mat: 'brass' },
  { kind: 'capsule', u: 0.14, v: 0.72, dz: 0.22, scale: [0.04, 0.24, 0.04], rot: [0, 0, 0.92], mat: 'brass' },
  { kind: 'capsule', u: 0.42, v: 0.66, dz: 0.2, scale: [0.04, 0.36, 0.04], rot: [0, 0, -0.28], mat: 'brass' },
];

const PARTS_WISHING_WELL: PuppetPartDef[] = [
  { kind: 'box', u: 0.0, v: -0.42, dz: 0.06, scale: [0.78, 0.42, 0.36], mat: 'darkWood' },
  { kind: 'box', u: -0.32, v: 0.04, dz: -0.18, scale: [0.09, 0.56, 0.09], mat: 'wood' },
  { kind: 'box', u: 0.32, v: 0.04, dz: 0.18, scale: [0.09, 0.56, 0.09], mat: 'wood' },
  { kind: 'cone', u: 0.0, v: 0.52, dz: -0.14, scale: [1.05, 0.46, 0.68], mat: 'darkWood' },
  { kind: 'cylinder', u: 0.0, v: 0.12, dz: 0.22, scale: [0.05, 0.66, 0.05], rot: [0, 0, Math.PI / 2], mat: 'brass' },
  { kind: 'cylinder', u: 0.0, v: -0.08, dz: -0.22, scale: [0.16, 0.18, 0.16], mat: 'brass' },
];

const PARTS_RAVEN: PuppetPartDef[] = [
  { kind: 'sphere', u: -0.06, v: -0.06, dz: 0.1, scale: [0.36, 0.28, 0.26], rot: [0, 0, 0.42], mat: 'darkWood' },
  { kind: 'sphere', u: 0.2, v: 0.24, dz: -0.16, scale: [0.22, 0.2, 0.2], mat: 'darkWood' },
  { kind: 'cone', u: 0.44, v: 0.22, dz: 0.2, scale: [0.1, 0.26, 0.1], rot: [0, 0, -1.65], mat: 'brass' },
  { kind: 'cone', u: -0.44, v: -0.34, dz: -0.22, scale: [0.24, 0.48, 0.14], rot: [0, 0, 2.2], mat: 'wood' },
  { kind: 'capsule', u: -0.04, v: -0.36, dz: 0.18, scale: [0.055, 0.28, 0.055], mat: 'brass' },
  { kind: 'cylinder', u: 0.0, v: -0.52, dz: -0.12, scale: [0.07, 1.24, 0.07], rot: [0, 0, 1.48], mat: 'wood' },
];

const PARTS_MUSHROOM: PuppetPartDef[] = [
  { kind: 'cylinder', u: 0.0, v: -0.28, dz: 0.08, scale: [0.46, 0.56, 0.42], mat: 'wood' },
  { kind: 'sphere', u: 0.0, v: 0.14, dz: -0.14, scale: [1.08, 0.54, 0.72], mat: 'darkWood' },
  { kind: 'box', u: 0.34, v: 0.42, dz: 0.2, scale: [0.14, 0.28, 0.14], mat: 'wood' },
  { kind: 'sphere', u: 0.36, v: 0.64, dz: -0.2, scale: [0.12, 0.12, 0.12], mat: 'brass' },
  { kind: 'sphere', u: 0.44, v: 0.78, dz: 0.18, scale: [0.09, 0.09, 0.09], mat: 'brass' },
  { kind: 'cone', u: -0.44, v: -0.42, dz: -0.18, scale: [0.24, 0.32, 0.22], mat: 'darkWood' },
];

const PARTS_TEAPOT: PuppetPartDef[] = [
  { kind: 'sphere', u: 0.0, v: -0.14, dz: 0.1, scale: [0.64, 0.54, 0.52], mat: 'wood' },
  { kind: 'sphere', u: 0.0, v: 0.22, dz: -0.16, scale: [0.16, 0.14, 0.16], mat: 'brass' },
  { kind: 'torus', u: -0.42, v: -0.12, dz: 0.2, scale: [0.36, 0.44, 0.22], mat: 'darkWood' },
  { kind: 'capsule', u: 0.46, v: -0.02, dz: -0.2, scale: [0.1, 0.46, 0.1], rot: [0, 0, -0.78], mat: 'brass' },
  { kind: 'sphere', u: 0.62, v: 0.32, dz: 0.18, scale: [0.13, 0.13, 0.13], mat: 'wood' },
  { kind: 'sphere', u: 0.54, v: 0.52, dz: -0.18, scale: [0.1, 0.1, 0.1], mat: 'wood' },
];

const PARTS_WINDMILL_BASE: PuppetPartDef[] = [
  { kind: 'cylinder', u: 0.0, v: -0.22, dz: 0.08, scale: [0.56, 0.86, 0.44], mat: 'wood' },
  { kind: 'cone', u: 0.0, v: 0.38, dz: -0.16, scale: [0.64, 0.38, 0.52], mat: 'darkWood' },
  { kind: 'box', u: -0.44, v: -0.46, dz: 0.2, scale: [0.34, 0.32, 0.26], mat: 'darkWood' },
];

const PARTS_BIRD_BODY: PuppetPartDef[] = [
  { kind: 'sphere', u: -0.06, v: -0.10, dz: 0.12, scale: [0.36, 0.28, 0.28], rot: [0, 0, 0.42], mat: 'wood' },
  { kind: 'sphere', u: -0.22, v: -0.22, dz: -0.14, scale: [0.25, 0.22, 0.22], mat: 'darkWood' },
  { kind: 'capsule', u: 0.14, v: 0.14, dz: -0.12, scale: [0.12, 0.26, 0.12], rot: [0, 0, -0.24], mat: 'wood' },
  { kind: 'sphere', u: 0.24, v: 0.34, dz: 0.16, scale: [0.22, 0.20, 0.20], mat: 'wood' },
  { kind: 'cone', u: 0.43, v: 0.38, dz: -0.15, scale: [0.09, 0.24, 0.09], rot: [0, 0, -1.32], mat: 'brass' },
  { kind: 'cone', u: 0.41, v: 0.29, dz: 0.18, scale: [0.065, 0.18, 0.065], rot: [0, 0, -1.78], mat: 'brass' },
  { kind: 'capsule', u: 0.08, v: 0.52, dz: -0.22, scale: [0.065, 0.26, 0.065], rot: [0, 0, 0.85], mat: 'darkWood' },
  { kind: 'cone', u: -0.02, v: 0.60, dz: 0.22, scale: [0.11, 0.22, 0.09], rot: [0, 0, 1.15], mat: 'brass' },
  { kind: 'capsule', u: -0.04, v: -0.46, dz: 0.16, scale: [0.055, 0.32, 0.055], rot: [0, 0, 0.14], mat: 'darkWood' },
  { kind: 'capsule', u: 0.16, v: -0.40, dz: -0.20, scale: [0.055, 0.28, 0.055], rot: [0, 0, -0.78], mat: 'darkWood' },
];

const PARTS_BIRD_WINGS: PuppetPartDef[] = [
  { kind: 'cone', u: 0.04, v: 0.36, dz: 0.22, scale: [0.46, 0.62, 0.16], rot: [0, 0, 0.48], mat: 'wood' },
  { kind: 'capsule', u: -0.18, v: 0.62, dz: -0.22, scale: [0.10, 0.38, 0.10], rot: [0, 0, 0.82], mat: 'darkWood' },
  { kind: 'capsule', u: 0.02, v: 0.66, dz: 0.18, scale: [0.09, 0.34, 0.09], rot: [0, 0, 0.42], mat: 'brass' },
  { kind: 'cone', u: 0.34, v: 0.30, dz: -0.20, scale: [0.36, 0.50, 0.14], rot: [0, 0, -0.38], mat: 'darkWood' },
  { kind: 'capsule', u: -0.34, v: -0.30, dz: 0.20, scale: [0.11, 0.46, 0.10], rot: [0, 0, 0.96], mat: 'wood' },
  { kind: 'cone', u: -0.58, v: -0.46, dz: -0.18, scale: [0.24, 0.42, 0.12], rot: [0, 0, 2.25], mat: 'darkWood' },
];

const PARTS_DRAGON_FRONT: PuppetPartDef[] = [
  { kind: 'capsule', u: 0.22, v: 0.06, dz: -0.15, scale: [0.13, 0.36, 0.13], rot: [0, 0, -0.35], mat: 'wood' },
  { kind: 'box', u: 0.44, v: 0.32, dz: 0.18, scale: [0.34, 0.16, 0.16], rot: [0, 0, -0.15], mat: 'darkWood' },
  { kind: 'cone', u: 0.28, v: 0.46, dz: -0.2, scale: [0.1, 0.24, 0.1], rot: [0, 0, 0.45], mat: 'brass' },
  { kind: 'cone', u: -0.08, v: 0.38, dz: 0.24, scale: [0.46, 0.56, 0.16], rot: [0, 0, 0.55], mat: 'wood' },
  { kind: 'sphere', u: 0.04, v: -0.18, dz: -0.1, scale: [0.25, 0.22, 0.22], mat: 'darkWood' },
];

const PARTS_DRAGON_BACK: PuppetPartDef[] = [
  { kind: 'sphere', u: 0.06, v: -0.06, dz: 0.14, scale: [0.28, 0.22, 0.22], mat: 'wood' },
  { kind: 'cone', u: 0.02, v: 0.42, dz: -0.22, scale: [0.42, 0.52, 0.15], rot: [0, 0, 0.92], mat: 'darkWood' },
  { kind: 'capsule', u: -0.28, v: -0.18, dz: 0.2, scale: [0.11, 0.36, 0.11], rot: [0, 0, 1.22], mat: 'wood' },
  { kind: 'capsule', u: -0.58, v: -0.06, dz: -0.18, scale: [0.08, 0.34, 0.08], rot: [0, 0, -0.78], mat: 'darkWood' },
  { kind: 'cone', u: -0.74, v: 0.14, dz: 0.16, scale: [0.16, 0.22, 0.1], rot: [0, 0, 0.5], mat: 'brass' },
];

const PARTS_OWL_BODY: PuppetPartDef[] = [
  { kind: 'sphere', u: 0.0, v: -0.16, dz: 0.1, scale: [0.34, 0.42, 0.3], mat: 'wood' },
  { kind: 'sphere', u: 0.0, v: 0.32, dz: -0.16, scale: [0.26, 0.24, 0.24], mat: 'darkWood' },
  { kind: 'cone', u: -0.18, v: 0.54, dz: 0.2, scale: [0.13, 0.22, 0.13], rot: [0, 0, 0.35], mat: 'wood' },
  { kind: 'cone', u: 0.18, v: 0.54, dz: -0.22, scale: [0.13, 0.22, 0.13], rot: [0, 0, -0.35], mat: 'wood' },
  { kind: 'cylinder', u: 0.0, v: -0.58, dz: 0.18, scale: [0.06, 1.2, 0.06], rot: [0, 0, Math.PI / 2], mat: 'brass' },
  { kind: 'cone', u: 0.0, v: -0.72, dz: -0.14, scale: [0.24, 0.28, 0.16], rot: [0, 0, Math.PI], mat: 'darkWood' },
];

const PARTS_GALLEON_HULL: PuppetPartDef[] = [
  { kind: 'box', u: 0.0, v: -0.22, dz: 0.12, scale: [1.15, 0.3, 0.24], mat: 'darkWood' },
  { kind: 'box', u: -0.48, v: 0.0, dz: -0.18, scale: [0.34, 0.36, 0.22], mat: 'wood' },
  { kind: 'cylinder', u: 0.68, v: -0.04, dz: 0.22, scale: [0.045, 0.56, 0.045], rot: [0, 0, -1.12], mat: 'brass' },
];

const PARTS_GALLEON_SAILS: PuppetPartDef[] = [
  { kind: 'cylinder', u: 0.0, v: 0.16, dz: -0.12, scale: [0.045, 1.05, 0.045], mat: 'brass' },
  { kind: 'box', u: 0.04, v: -0.02, dz: 0.2, scale: [0.68, 0.36, 0.14], mat: 'wood' },
  { kind: 'box', u: 0.02, v: 0.36, dz: -0.18, scale: [0.48, 0.28, 0.14], mat: 'wood' },
  { kind: 'cone', u: 0.48, v: 0.02, dz: 0.16, scale: [0.34, 0.46, 0.14], rot: [0, 0, -0.28], mat: 'darkWood' },
];

const PARTS_PEACOCK_BODY: PuppetPartDef[] = [
  { kind: 'sphere', u: 0.14, v: -0.22, dz: 0.1, scale: [0.32, 0.28, 0.26], mat: 'wood' },
  { kind: 'capsule', u: 0.3, v: 0.08, dz: -0.16, scale: [0.09, 0.38, 0.09], rot: [0, 0, -0.18], mat: 'wood' },
  { kind: 'sphere', u: 0.36, v: 0.32, dz: 0.16, scale: [0.17, 0.16, 0.16], mat: 'darkWood' },
  { kind: 'cone', u: 0.5, v: 0.3, dz: -0.16, scale: [0.07, 0.16, 0.07], rot: [0, 0, -1.55], mat: 'brass' },
  { kind: 'capsule', u: 0.12, v: -0.52, dz: 0.18, scale: [0.055, 0.32, 0.055], mat: 'brass' },
];

const PARTS_PEACOCK_FAN: PuppetPartDef[] = [
  { kind: 'cone', u: -0.18, v: 0.04, dz: 0.18, scale: [0.22, 0.72, 0.12], rot: [0, 0, 0.42], mat: 'wood' },
  { kind: 'cone', u: -0.34, v: -0.02, dz: -0.2, scale: [0.22, 0.74, 0.12], rot: [0, 0, 0.88], mat: 'darkWood' },
  { kind: 'cone', u: -0.44, v: -0.16, dz: 0.22, scale: [0.22, 0.68, 0.12], rot: [0, 0, 1.32], mat: 'wood' },
  { kind: 'sphere', u: -0.36, v: 0.44, dz: -0.16, scale: [0.13, 0.13, 0.12], mat: 'brass' },
  { kind: 'sphere', u: -0.62, v: 0.24, dz: 0.16, scale: [0.13, 0.13, 0.12], mat: 'brass' },
];

const PARTS_STEED: PuppetPartDef[] = [
  { kind: 'capsule', u: 0.0, v: -0.06, dz: 0.08, scale: [0.24, 0.48, 0.24], rot: [0, 0, 1.32], mat: 'wood' },
  { kind: 'capsule', u: 0.28, v: 0.2, dz: -0.16, scale: [0.14, 0.34, 0.14], rot: [0, 0, -0.45], mat: 'darkWood' },
  { kind: 'box', u: 0.46, v: 0.34, dz: 0.18, scale: [0.24, 0.14, 0.14], rot: [0, 0, -0.35], mat: 'wood' },
  { kind: 'capsule', u: -0.22, v: -0.44, dz: -0.18, scale: [0.08, 0.42, 0.08], rot: [0, 0, 0.25], mat: 'darkWood' },
  { kind: 'capsule', u: 0.22, v: -0.36, dz: 0.18, scale: [0.08, 0.38, 0.08], rot: [0, 0, -0.58], mat: 'darkWood' },
  { kind: 'cone', u: -0.42, v: -0.16, dz: 0.2, scale: [0.16, 0.38, 0.12], rot: [0, 0, 2.35], mat: 'brass' },
];

const PARTS_CARRIAGE: PuppetPartDef[] = [
  { kind: 'sphere', u: 0.0, v: 0.02, dz: 0.1, scale: [0.62, 0.52, 0.44], mat: 'darkWood' },
  { kind: 'torus', u: -0.22, v: -0.38, dz: -0.2, scale: [0.34, 0.34, 0.14], mat: 'brass' },
  { kind: 'torus', u: 0.22, v: -0.38, dz: 0.2, scale: [0.28, 0.28, 0.14], mat: 'brass' },
  { kind: 'cone', u: 0.0, v: 0.4, dz: -0.14, scale: [0.26, 0.22, 0.26], mat: 'brass' },
];

const PARTS_WHALE_FRONT: PuppetPartDef[] = [
  { kind: 'sphere', u: 0.16, v: 0.02, dz: 0.1, scale: [0.68, 0.44, 0.42], mat: 'wood' },
  { kind: 'cone', u: 0.24, v: 0.44, dz: -0.18, scale: [0.12, 0.36, 0.12], mat: 'brass' },
  { kind: 'sphere', u: 0.14, v: 0.64, dz: 0.2, scale: [0.14, 0.12, 0.12], mat: 'brass' },
  { kind: 'sphere', u: 0.34, v: 0.64, dz: -0.2, scale: [0.14, 0.12, 0.12], mat: 'brass' },
  { kind: 'cone', u: 0.04, v: -0.28, dz: 0.18, scale: [0.22, 0.34, 0.12], rot: [0, 0, 2.45], mat: 'darkWood' },
];

const PARTS_WHALE_TAIL: PuppetPartDef[] = [
  { kind: 'capsule', u: -0.18, v: -0.02, dz: -0.12, scale: [0.2, 0.48, 0.2], rot: [0, 0, 1.3], mat: 'darkWood' },
  { kind: 'cone', u: -0.56, v: 0.18, dz: 0.2, scale: [0.24, 0.44, 0.14], rot: [0, 0, 0.45], mat: 'wood' },
  { kind: 'cone', u: -0.58, v: -0.18, dz: -0.2, scale: [0.24, 0.44, 0.14], rot: [0, 0, 2.65], mat: 'wood' },
];

const PARTS_HARP_FRAME: PuppetPartDef[] = [
  { kind: 'capsule', u: -0.32, v: 0.0, dz: 0.12, scale: [0.12, 0.92, 0.12], mat: 'wood' },
  { kind: 'capsule', u: 0.14, v: 0.44, dz: -0.16, scale: [0.11, 0.64, 0.11], rot: [0, 0, 1.25], mat: 'brass' },
  { kind: 'capsule', u: 0.26, v: -0.06, dz: 0.18, scale: [0.14, 0.88, 0.14], rot: [0, 0, -0.32], mat: 'darkWood' },
  { kind: 'box', u: 0.0, v: -0.52, dz: -0.12, scale: [0.76, 0.14, 0.22], mat: 'darkWood' },
];

const PARTS_AIRSHIP_HULL: PuppetPartDef[] = [
  { kind: 'sphere', u: 0.0, v: 0.24, dz: 0.08, scale: [1.18, 0.48, 0.46], mat: 'wood' },
  { kind: 'cone', u: -0.62, v: 0.36, dz: -0.2, scale: [0.24, 0.34, 0.12], rot: [0, 0, 0.55], mat: 'darkWood' },
  { kind: 'cone', u: -0.62, v: 0.12, dz: 0.2, scale: [0.24, 0.34, 0.12], rot: [0, 0, 2.55], mat: 'darkWood' },
];

const PARTS_AIRSHIP_GONDOLA: PuppetPartDef[] = [
  { kind: 'box', u: 0.0, v: -0.28, dz: 0.14, scale: [0.56, 0.22, 0.24], mat: 'darkWood' },
  { kind: 'cylinder', u: -0.18, v: -0.06, dz: -0.18, scale: [0.035, 0.36, 0.035], mat: 'brass' },
  { kind: 'cylinder', u: 0.18, v: -0.06, dz: 0.18, scale: [0.035, 0.36, 0.035], mat: 'brass' },
  { kind: 'torus', u: -0.38, v: -0.28, dz: -0.16, scale: [0.18, 0.18, 0.1], mat: 'brass' },
];

const PARTS_MOTH_WING_L: PuppetPartDef[] = [
  { kind: 'sphere', u: -0.38, v: 0.2, dz: 0.16, scale: [0.58, 0.42, 0.14], rot: [0, 0, 0.35], mat: 'wood', wingSide: 'left' },
  { kind: 'sphere', u: -0.32, v: -0.18, dz: -0.18, scale: [0.42, 0.34, 0.14], rot: [0, 0, -0.25], mat: 'darkWood', wingSide: 'left' },
];

const PARTS_MOTH_WING_R: PuppetPartDef[] = [
  { kind: 'sphere', u: 0.38, v: 0.2, dz: -0.16, scale: [0.58, 0.42, 0.14], rot: [0, 0, -0.35], mat: 'wood', wingSide: 'right' },
  { kind: 'sphere', u: 0.32, v: -0.18, dz: 0.18, scale: [0.42, 0.34, 0.14], rot: [0, 0, 0.25], mat: 'darkWood', wingSide: 'right' },
];

const PARTS_MOTH_BODY: PuppetPartDef[] = [
  { kind: 'capsule', u: 0.0, v: 0.0, dz: 0.08, scale: [0.16, 0.62, 0.16], mat: 'darkWood' },
  { kind: 'capsule', u: -0.12, v: 0.44, dz: -0.18, scale: [0.04, 0.26, 0.04], rot: [0, 0, 0.48], mat: 'brass' },
  { kind: 'capsule', u: 0.12, v: 0.44, dz: 0.18, scale: [0.04, 0.26, 0.04], rot: [0, 0, -0.48], mat: 'brass' },
];

const PARTS_CROWN_MAIN: PuppetPartDef[] = [
  { kind: 'box', u: 0.0, v: -0.28, dz: 0.08, scale: [0.96, 0.26, 0.26], mat: 'darkWood' },
  { kind: 'cone', u: -0.38, v: 0.08, dz: -0.18, scale: [0.24, 0.56, 0.2], rot: [0, 0, 0.18], mat: 'wood' },
  { kind: 'cone', u: 0.0, v: 0.18, dz: 0.18, scale: [0.28, 0.68, 0.22], mat: 'brass' },
  { kind: 'cone', u: 0.38, v: 0.08, dz: -0.18, scale: [0.24, 0.56, 0.2], rot: [0, 0, -0.18], mat: 'wood' },
  { kind: 'sphere', u: 0.0, v: 0.56, dz: 0.14, scale: [0.14, 0.14, 0.14], mat: 'brass' },
];

const PARTS_TOWER_LEFT: PuppetPartDef[] = [
  { kind: 'box', u: -0.04, v: -0.08, dz: 0.1, scale: [0.34, 0.88, 0.28], mat: 'wood' },
  { kind: 'cone', u: -0.04, v: 0.56, dz: -0.18, scale: [0.44, 0.46, 0.36], mat: 'darkWood' },
  { kind: 'sphere', u: -0.04, v: 0.84, dz: 0.16, scale: [0.1, 0.1, 0.1], mat: 'brass' },
];

const PARTS_TOWER_RIGHT: PuppetPartDef[] = [
  { kind: 'box', u: 0.04, v: -0.16, dz: -0.12, scale: [0.38, 0.72, 0.28], mat: 'darkWood' },
  { kind: 'sphere', u: 0.04, v: 0.32, dz: 0.18, scale: [0.42, 0.38, 0.36], mat: 'wood' },
  { kind: 'cylinder', u: 0.04, v: 0.6, dz: -0.14, scale: [0.04, 0.28, 0.04], mat: 'brass' },
];

const PARTS_SERPENT_HEAD: PuppetPartDef[] = [
  { kind: 'capsule', u: 0.08, v: 0.02, dz: 0.1, scale: [0.16, 0.44, 0.16], rot: [0, 0, -0.35], mat: 'wood' },
  { kind: 'box', u: 0.32, v: 0.28, dz: -0.16, scale: [0.36, 0.18, 0.18], rot: [0, 0, -0.12], mat: 'darkWood' },
  { kind: 'cone', u: 0.12, v: 0.44, dz: 0.2, scale: [0.11, 0.26, 0.11], rot: [0, 0, 0.55], mat: 'brass' },
];

const PARTS_SERPENT_MID: PuppetPartDef[] = [
  { kind: 'torus', u: 0.0, v: -0.04, dz: 0.08, scale: [0.58, 0.58, 0.26], mat: 'wood' },
  { kind: 'cone', u: 0.0, v: 0.36, dz: -0.18, scale: [0.14, 0.26, 0.12], mat: 'brass' },
];

const PARTS_SERPENT_TAIL: PuppetPartDef[] = [
  { kind: 'capsule', u: -0.06, v: -0.16, dz: -0.14, scale: [0.14, 0.46, 0.14], rot: [0, 0, 0.95], mat: 'darkWood' },
  { kind: 'cone', u: -0.36, v: 0.12, dz: 0.18, scale: [0.22, 0.36, 0.12], rot: [0, 0, 0.4], mat: 'brass' },
];

const PARTS_TITAN_BODY: PuppetPartDef[] = [
  { kind: 'box', u: 0.0, v: -0.06, dz: 0.08, scale: [0.56, 0.64, 0.32], mat: 'darkWood' },
  { kind: 'sphere', u: 0.0, v: 0.44, dz: -0.16, scale: [0.26, 0.26, 0.24], mat: 'wood' },
  { kind: 'cone', u: 0.0, v: 0.68, dz: 0.18, scale: [0.22, 0.26, 0.18], mat: 'brass' },
];

const PARTS_WING_LEFT_HERO: PuppetPartDef[] = [
  { kind: 'capsule', u: -0.24, v: 0.22, dz: 0.12, scale: [0.11, 0.52, 0.1], rot: [0, 0, 0.85], mat: 'darkWood', wingSide: 'left' },
  { kind: 'cone', u: -0.52, v: 0.44, dz: -0.14, scale: [0.46, 0.64, 0.14], rot: [0, 0, 1.02], mat: 'wood', wingSide: 'left' },
  { kind: 'cone', u: -0.36, v: 0.06, dz: 0.16, scale: [0.32, 0.44, 0.12], rot: [0, 0, 1.48], mat: 'darkWood', wingSide: 'left' },
];

const PARTS_WING_RIGHT_HERO: PuppetPartDef[] = [
  { kind: 'capsule', u: 0.24, v: 0.22, dz: -0.12, scale: [0.11, 0.52, 0.1], rot: [0, 0, -0.85], mat: 'darkWood', wingSide: 'right' },
  { kind: 'cone', u: 0.52, v: 0.44, dz: 0.14, scale: [0.46, 0.64, 0.14], rot: [0, 0, -1.02], mat: 'wood', wingSide: 'right' },
  { kind: 'cone', u: 0.36, v: 0.06, dz: -0.16, scale: [0.32, 0.44, 0.12], rot: [0, 0, -1.48], mat: 'darkWood', wingSide: 'right' },
];

// GRAND FINALE (LEVEL 52): THE SOVEREIGN DRAGON (3 Rotating Puppets + Animated Flapping Wings!)
const FINALE_DRAGON_HEAD: PuppetPartDef[] = [
  // Sweeping S-curved dragon neck
  { kind: 'capsule', u: -0.06, v: -0.18, dz: 0.10, scale: [0.17, 0.40, 0.16], rot: [0, 0, -0.42], mat: 'wood' },
  { kind: 'capsule', u: 0.14, v: 0.14, dz: -0.14, scale: [0.15, 0.36, 0.15], rot: [0, 0, -0.22], mat: 'darkWood' },
  // Fierce sculpted dragon skull & upper snout
  { kind: 'box', u: 0.38, v: 0.36, dz: 0.16, scale: [0.38, 0.16, 0.18], rot: [0, 0, -0.12], mat: 'darkWood' },
  // Lower roaring jaw
  { kind: 'box', u: 0.36, v: 0.21, dz: -0.14, scale: [0.28, 0.08, 0.14], rot: [0, 0, -0.44], mat: 'wood' },
  // Twin swept-back crown horns
  { kind: 'cone', u: 0.18, v: 0.54, dz: -0.18, scale: [0.10, 0.32, 0.10], rot: [0, 0, 0.58], mat: 'brass' },
  { kind: 'cone', u: 0.06, v: 0.48, dz: 0.20, scale: [0.08, 0.26, 0.08], rot: [0, 0, 0.85], mat: 'brass' },
  // Neck dorsal frill spikes
  { kind: 'cone', u: -0.02, v: 0.22, dz: 0.16, scale: [0.09, 0.18, 0.08], rot: [0, 0, 0.95], mat: 'brass' },
  // Roaring flame breath plume
  { kind: 'cone', u: 0.68, v: 0.28, dz: 0.12, scale: [0.16, 0.32, 0.12], rot: [0, 0, -1.62], mat: 'brass' },
];

const FINALE_DRAGON_TORSO: PuppetPartDef[] = [
  // Broad muscular chest & arched spine
  { kind: 'sphere', u: 0.22, v: -0.12, dz: 0.12, scale: [0.38, 0.32, 0.30], mat: 'wood' },
  { kind: 'capsule', u: -0.08, v: -0.18, dz: -0.12, scale: [0.22, 0.44, 0.22], rot: [0, 0, 1.38], mat: 'darkWood' },
  // Clawed foreleg & hindleg
  { kind: 'capsule', u: 0.34, v: -0.44, dz: -0.16, scale: [0.09, 0.30, 0.09], rot: [0, 0, -0.42], mat: 'darkWood' },
  { kind: 'capsule', u: -0.22, v: -0.46, dz: 0.18, scale: [0.10, 0.32, 0.10], rot: [0, 0, 0.35], mat: 'wood' },
  // Sweeping sinuous dragon tail
  { kind: 'capsule', u: -0.44, v: -0.26, dz: 0.16, scale: [0.12, 0.44, 0.12], rot: [0, 0, 1.18], mat: 'wood' },
  { kind: 'capsule', u: -0.74, v: -0.06, dz: -0.16, scale: [0.09, 0.38, 0.09], rot: [0, 0, -0.68], mat: 'darkWood' },
  // Barbed royal tail spade
  { kind: 'cone', u: -0.92, v: 0.16, dz: 0.14, scale: [0.22, 0.30, 0.12], rot: [0, 0, 0.48], mat: 'brass' },
];

const FINALE_DRAGON_WINGS: PuppetPartDef[] = [
  // Left articulated flapping wing (sweeping high & back-left)
  { kind: 'capsule', u: -0.26, v: 0.24, dz: 0.14, scale: [0.10, 0.56, 0.10], rot: [0, 0, 0.72], mat: 'darkWood', wingSide: 'left' },
  { kind: 'cone', u: -0.56, v: 0.48, dz: -0.14, scale: [0.54, 0.72, 0.14], rot: [0, 0, 0.92], mat: 'wood', wingSide: 'left' },
  { kind: 'cone', u: -0.34, v: 0.16, dz: 0.18, scale: [0.36, 0.48, 0.12], rot: [0, 0, 1.38], mat: 'darkWood', wingSide: 'left' },
  { kind: 'cone', u: -0.76, v: 0.72, dz: 0.12, scale: [0.14, 0.32, 0.09], rot: [0, 0, 0.65], mat: 'brass', wingSide: 'left' },
  // Right articulated flapping wing (sweeping high & forward-right)
  { kind: 'capsule', u: 0.26, v: 0.24, dz: -0.14, scale: [0.10, 0.56, 0.10], rot: [0, 0, -0.72], mat: 'darkWood', wingSide: 'right' },
  { kind: 'cone', u: 0.56, v: 0.48, dz: 0.14, scale: [0.54, 0.72, 0.14], rot: [0, 0, -0.92], mat: 'wood', wingSide: 'right' },
  { kind: 'cone', u: 0.34, v: 0.16, dz: -0.18, scale: [0.36, 0.48, 0.12], rot: [0, 0, -1.38], mat: 'darkWood', wingSide: 'right' },
  { kind: 'cone', u: 0.76, v: 0.72, dz: -0.12, scale: [0.14, 0.32, 0.09], rot: [0, 0, -0.65], mat: 'brass', wingSide: 'right' },
];

function mirrorPartsU(parts: PuppetPartDef[], flip = true): PuppetPartDef[] {
  if (!flip) return parts.map((p) => ({ ...p, scale: [...p.scale], rot: p.rot ? [...p.rot] : undefined }));
  return parts.map((p) => ({
    ...p,
    u: -p.u,
    scale: [...p.scale] as [number, number, number],
    rot: p.rot ? [p.rot[0], p.rot[1], -p.rot[2]] : undefined,
  }));
}

function scaleParts(parts: PuppetPartDef[], factor: number, offsetV = 0): PuppetPartDef[] {
  return parts.map((p) => ({
    ...p,
    u: p.u * factor,
    v: p.v * factor + offsetV,
    scale: [p.scale[0] * factor, p.scale[1] * factor, p.scale[2] * factor],
    rot: p.rot ? [...p.rot] : undefined,
  }));
}

function toRoman(num: number): string {
  const vals: Array<[number, string]> = [
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = num;
  let out = '';
  for (const [v, s] of vals) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
}

function makePendulum(periodSec: number, amplitude: number, style: 'wings' | 'pennant' | 'crescent' | 'blades', pivotY = 1.28) {
  const partsByStyle: Record<typeof style, PuppetPartDef[]> = {
    wings: [
      { kind: 'capsule', u: -0.46, v: 0.02, dz: 0.05, scale: [0.15, 0.48, 0.12], rot: [0, 0, 0.85], mat: 'brass' },
      { kind: 'capsule', u: 0.46, v: 0.02, dz: -0.05, scale: [0.15, 0.48, 0.12], rot: [0, 0, -0.85], mat: 'brass' },
    ],
    pennant: [
      { kind: 'cone', u: 0.0, v: 0.72, dz: 0.0, scale: [0.22, 0.28, 0.12], rot: [0, 0, -Math.PI / 2], mat: 'brass' },
    ],
    crescent: [
      { kind: 'torus', u: 0.0, v: 0.64, dz: 0.0, scale: [0.34, 0.34, 0.14], mat: 'brass' },
    ],
    blades: [
      { kind: 'box', u: 0.0, v: 0.0, dz: 0.04, scale: [0.96, 0.1, 0.06], mat: 'brass' },
      { kind: 'box', u: 0.0, v: 0.0, dz: -0.04, scale: [0.1, 0.96, 0.06], mat: 'brass' },
    ],
  };
  return {
    pivot: [0, pivotY, STAGE.PUPPET_Z - 0.14] as [number, number, number],
    axis: 'z' as const,
    periodSec,
    amplitude,
    parts: partsByStyle[style],
  };
}

interface LevelBlueprint {
  id: string;
  chapterIndex: number;
  title: string;
  subtitle: string;
  targetLightY: number;
  startLightY: number;
  puppets: PuppetAssemblyDef[];
  movingPiece?: LevelConfig['movingPiece'];
  isGrandFinale?: boolean;
}

const BLUEPRINTS: LevelBlueprint[] = [
  // =========================================================================
  // CHAPTER I: WOODLAND FABLES (Levels 1-10) — 1 Puppet, gentle difficulty
  // =========================================================================
  {
    id: 'rabbit', chapterIndex: 0, title: 'The Moon Rabbit',
    subtitle: 'A gentle woodland tale cast in warm amber.',
    targetLightY: 1.35, startLightY: 0.55,
    puppets: [{ id: 'rabbit_main', label: 'Rabbit', pivot: [0, 1.25, STAGE.PUPPET_Z], targetRotY: 0.28, startRotY: -1.35, parts: PARTS_RABBIT }],
  },
  {
    id: 'castle', chapterIndex: 0, title: 'The Storybook Castle',
    subtitle: 'Towers, spires, and keeps carved from shadow.',
    targetLightY: 1.52, startLightY: 2.25,
    puppets: [{ id: 'castle_main', label: 'Castle', pivot: [0, 1.25, STAGE.PUPPET_Z], targetRotY: -0.35, startRotY: 1.48, parts: PARTS_CASTLE }],
  },
  {
    id: 'fox', chapterIndex: 0, title: 'The Woodland Fox',
    subtitle: 'Alert ears and a curled brush in the lantern glow.',
    targetLightY: 1.26, startLightY: 0.42,
    puppets: [{ id: 'fox_main', label: 'Fox', pivot: [0, 1.24, STAGE.PUPPET_Z], targetRotY: 0.42, startRotY: -1.55, parts: PARTS_FOX }],
  },
  {
    id: 'swan', chapterIndex: 0, title: 'The Crescent Swan',
    subtitle: 'Graceful neck arching over still theatre waters.',
    targetLightY: 1.44, startLightY: 2.30,
    puppets: [{ id: 'swan_main', label: 'Swan', pivot: [0, 1.22, STAGE.PUPPET_Z], targetRotY: -0.22, startRotY: 1.62, parts: PARTS_SWAN }],
  },
  {
    id: 'stag', chapterIndex: 0, title: 'The Antlered Stag',
    subtitle: 'Brass antlers rise high against the parchment sky.',
    targetLightY: 1.32, startLightY: 0.35,
    puppets: [{ id: 'stag_main', label: 'Stag', pivot: [0, 1.25, STAGE.PUPPET_Z], targetRotY: 0.52, startRotY: -1.72, parts: PARTS_STAG }],
  },
  {
    id: 'well', chapterIndex: 0, title: 'The Wishing Well',
    subtitle: 'A quiet courtyard well crowned with cedar shingles.',
    targetLightY: 1.58, startLightY: 0.62,
    puppets: [{ id: 'well_main', label: 'Well', pivot: [0, 1.24, STAGE.PUPPET_Z], targetRotY: -0.48, startRotY: 1.68, parts: PARTS_WISHING_WELL }],
  },
  {
    id: 'raven', chapterIndex: 0, title: 'The Perched Raven',
    subtitle: 'A midnight messenger poised upon a pine bough.',
    targetLightY: 1.22, startLightY: 2.28,
    puppets: [{ id: 'raven_main', label: 'Raven', pivot: [0, 1.26, STAGE.PUPPET_Z], targetRotY: 0.62, startRotY: -1.48, parts: PARTS_RAVEN }],
  },
  {
    id: 'mushroom', chapterIndex: 0, title: 'The Toadstool Cottage',
    subtitle: 'Warm hearth-smoke curling from a mossy roof.',
    targetLightY: 1.48, startLightY: 0.38,
    puppets: [{ id: 'mushroom_main', label: 'Cottage', pivot: [0, 1.24, STAGE.PUPPET_Z], targetRotY: -0.58, startRotY: 1.82, parts: PARTS_MUSHROOM }],
  },
  {
    id: 'teapot', chapterIndex: 0, title: 'The Parlour Teapot',
    subtitle: 'Porcelain steam drifting through the golden beam.',
    targetLightY: 1.30, startLightY: 2.38,
    puppets: [{ id: 'teapot_main', label: 'Teapot', pivot: [0, 1.26, STAGE.PUPPET_Z], targetRotY: 0.74, startRotY: -1.65, parts: PARTS_TEAPOT }],
  },
  {
    id: 'windmill', chapterIndex: 0, title: 'The Meadow Windmill',
    subtitle: 'First clockwork test: align as the gentle sails turn.',
    targetLightY: 1.42, startLightY: 0.48,
    puppets: [{ id: 'windmill_main', label: 'Mill', pivot: [0, 1.22, STAGE.PUPPET_Z], targetRotY: -0.34, startRotY: 1.75, parts: PARTS_WINDMILL_BASE }],
    movingPiece: makePendulum(8.5, 0.32, 'blades', 1.34),
  },

  // =========================================================================
  // CHAPTER II: ROYAL MENAGERIE (Levels 11-25) — 2 Puppets + gentle motion
  // =========================================================================
  {
    id: 'dancing_bird', chapterIndex: 1, title: 'The Dancing Bird',
    subtitle: 'Align two rotating sculptures to unite a songbird.',
    targetLightY: 1.32, startLightY: 0.58,
    puppets: [
      { id: 'bird_body', label: 'Body & Crest', pivot: [0.16, 1.24, STAGE.PUPPET_Z + 0.07], targetRotY: 0.28, startRotY: -1.48, parts: PARTS_BIRD_BODY },
      { id: 'bird_wings', label: 'Wings & Tail', pivot: [-0.26, 1.28, STAGE.PUPPET_Z - 0.10], targetRotY: -0.24, startRotY: 1.65, parts: PARTS_BIRD_WINGS },
    ],
  },
  {
    id: 'sky_dragon', chapterIndex: 1, title: 'The Sky Dragon',
    subtitle: 'Two sculptures unite to forge a soaring wyrm.',
    targetLightY: 1.28, startLightY: 2.15,
    puppets: [
      { id: 'dragon_front', label: 'Head & Wing', pivot: [0.22, 1.32, STAGE.PUPPET_Z + 0.06], targetRotY: 0.22, startRotY: -1.6, parts: PARTS_DRAGON_FRONT },
      { id: 'dragon_back', label: 'Body & Tail', pivot: [-0.34, 1.18, STAGE.PUPPET_Z - 0.1], targetRotY: -0.18, startRotY: 1.85, parts: PARTS_DRAGON_BACK },
    ],
  },
  {
    id: 'clockwork_owl', chapterIndex: 1, title: 'The Clockwork Owl',
    subtitle: 'Time your alignment with the swinging brass wings.',
    targetLightY: 1.40, startLightY: 0.52,
    puppets: [
      { id: 'owl_body', label: 'Owl Puppet', pivot: [0, 1.24, STAGE.PUPPET_Z], targetRotY: 0.42, startRotY: -1.4, parts: PARTS_OWL_BODY },
    ],
    movingPiece: makePendulum(7.0, 0.46, 'wings', 1.24),
  },
  {
    id: 'royal_peacock', chapterIndex: 1, title: 'The Royal Peacock',
    subtitle: 'Pair the proud bird with its gilded tail fan.',
    targetLightY: 1.36, startLightY: 2.24,
    puppets: [
      { id: 'peacock_body', label: 'Peacock', pivot: [0.2, 1.24, STAGE.PUPPET_Z + 0.06], targetRotY: 0.34, startRotY: -1.52, parts: PARTS_PEACOCK_BODY },
      { id: 'peacock_fan', label: 'Plumage', pivot: [-0.24, 1.26, STAGE.PUPPET_Z - 0.08], targetRotY: -0.32, startRotY: 1.58, parts: PARTS_PEACOCK_FAN },
    ],
  },
  {
    id: 'carriage_steed', chapterIndex: 1, title: 'Carriage & Steed',
    subtitle: 'Hitch the royal stallion to the midnight coach.',
    targetLightY: 1.30, startLightY: 0.44,
    puppets: [
      { id: 'steed', label: 'Steed', pivot: [0.42, 1.22, STAGE.PUPPET_Z + 0.06], targetRotY: -0.26, startRotY: 1.52, parts: scaleParts(PARTS_STEED, 0.85) },
      { id: 'carriage', label: 'Coach', pivot: [-0.36, 1.20, STAGE.PUPPET_Z - 0.08], targetRotY: 0.38, startRotY: -1.62, parts: scaleParts(PARTS_CARRIAGE, 0.88) },
    ],
  },
  {
    id: 'twin_swans', chapterIndex: 1, title: 'The Twin Swans',
    subtitle: 'Mirror two graceful swans in moonlit symmetry.',
    targetLightY: 1.46, startLightY: 0.56,
    puppets: [
      { id: 'swan_l', label: 'Left Swan', pivot: [-0.36, 1.22, STAGE.PUPPET_Z + 0.06], targetRotY: 0.25, startRotY: -1.7, parts: scaleParts(PARTS_SWAN, 0.84) },
      { id: 'swan_r', label: 'Right Swan', pivot: [0.36, 1.22, STAGE.PUPPET_Z - 0.08], targetRotY: -0.25, startRotY: 1.7, parts: mirrorPartsU(scaleParts(PARTS_SWAN, 0.84)) },
    ],
  },
  {
    id: 'fox_and_rabbit', chapterIndex: 1, title: 'Woodland Duet',
    subtitle: 'Fox and rabbit share a storybook clearing.',
    targetLightY: 1.38, startLightY: 2.30,
    puppets: [
      { id: 'duet_fox', label: 'Fox', pivot: [-0.38, 1.22, STAGE.PUPPET_Z + 0.05], targetRotY: -0.3, startRotY: 1.44, parts: scaleParts(PARTS_FOX, 0.82) },
      { id: 'duet_rabbit', label: 'Rabbit', pivot: [0.38, 1.22, STAGE.PUPPET_Z - 0.08], targetRotY: 0.44, startRotY: -1.56, parts: mirrorPartsU(scaleParts(PARTS_RABBIT, 0.82)) },
    ],
  },
  {
    id: 'velvet_moth', chapterIndex: 1, title: 'The Velvet Moth',
    subtitle: 'Unfurl scalloped nocturnal wings around the body.',
    targetLightY: 1.34, startLightY: 0.46,
    puppets: [
      { id: 'moth_body', label: 'Moth Body', pivot: [0, 1.26, STAGE.PUPPET_Z + 0.06], targetRotY: 0.18, startRotY: -1.42, parts: PARTS_MOTH_BODY },
      { id: 'moth_wings', label: 'Wings', pivot: [0, 1.26, STAGE.PUPPET_Z - 0.08], targetRotY: -0.36, startRotY: 1.68, parts: [...PARTS_MOTH_WING_L, ...PARTS_MOTH_WING_R] },
    ],
  },
  {
    id: 'celestial_whale', chapterIndex: 1, title: 'The Starlit Whale',
    subtitle: 'Align the leaping leviathan and its sweeping fluke.',
    targetLightY: 1.26, startLightY: 2.18,
    puppets: [
      { id: 'whale_f', label: 'Head & Spout', pivot: [0.24, 1.24, STAGE.PUPPET_Z + 0.06], targetRotY: 0.32, startRotY: -1.58, parts: PARTS_WHALE_FRONT },
      { id: 'whale_b', label: 'Fluke Tail', pivot: [-0.32, 1.20, STAGE.PUPPET_Z - 0.08], targetRotY: -0.28, startRotY: 1.66, parts: PARTS_WHALE_TAIL },
    ],
  },
  {
    id: 'sky_dirigible', chapterIndex: 1, title: 'The Brass Dirigible',
    subtitle: 'Suspend the gondola beneath the silk airship hull.',
    targetLightY: 1.50, startLightY: 0.58,
    puppets: [
      { id: 'dir_hull', label: 'Envelope', pivot: [0, 1.34, STAGE.PUPPET_Z + 0.05], targetRotY: -0.4, startRotY: 1.6, parts: PARTS_AIRSHIP_HULL },
      { id: 'dir_gon', label: 'Gondola', pivot: [0, 1.18, STAGE.PUPPET_Z - 0.08], targetRotY: 0.36, startRotY: -1.55, parts: PARTS_AIRSHIP_GONDOLA },
    ],
  },
  {
    id: 'phoenix_rising', chapterIndex: 1, title: 'Phoenix Rising',
    subtitle: 'Unite crest and wings beneath the swinging solar ring.',
    targetLightY: 1.32, startLightY: 2.28,
    puppets: [
      { id: 'phx_body', label: 'Phoenix', pivot: [0.14, 1.22, STAGE.PUPPET_Z + 0.06], targetRotY: 0.24, startRotY: -1.64, parts: PARTS_BIRD_BODY },
      { id: 'phx_wing', label: 'Flame Wings', pivot: [-0.22, 1.28, STAGE.PUPPET_Z - 0.08], targetRotY: -0.34, startRotY: 1.72, parts: PARTS_BIRD_WINGS },
    ],
    movingPiece: makePendulum(7.6, 0.36, 'crescent', 1.36),
  },
  {
    id: 'unicorn_glade', chapterIndex: 1, title: 'The Unicorn Glade',
    subtitle: 'Bring the rearing steed before the toadstool grove.',
    targetLightY: 1.40, startLightY: 0.42,
    puppets: [
      { id: 'uni_steed', label: 'Unicorn', pivot: [0.34, 1.24, STAGE.PUPPET_Z + 0.06], targetRotY: -0.44, startRotY: 1.45, parts: scaleParts(PARTS_STAG, 0.86) },
      { id: 'uni_grove', label: 'Grove', pivot: [-0.42, 1.20, STAGE.PUPPET_Z - 0.08], targetRotY: 0.32, startRotY: -1.68, parts: scaleParts(PARTS_MUSHROOM, 0.78) },
    ],
  },
  {
    id: 'citadel_towers', chapterIndex: 1, title: 'Twin Citadel',
    subtitle: 'Align east and west keeps along the moonlit ridge.',
    targetLightY: 1.54, startLightY: 2.34,
    puppets: [
      { id: 'cit_l', label: 'West Spire', pivot: [-0.36, 1.24, STAGE.PUPPET_Z + 0.06], targetRotY: 0.48, startRotY: -1.5, parts: PARTS_TOWER_LEFT },
      { id: 'cit_r', label: 'East Dome', pivot: [0.36, 1.24, STAGE.PUPPET_Z - 0.08], targetRotY: -0.42, startRotY: 1.62, parts: PARTS_TOWER_RIGHT },
    ],
  },
  {
    id: 'royal_griffin', chapterIndex: 1, title: 'The Heraldic Griffin',
    subtitle: 'Eagle crest and lion haunch locked in golden balance.',
    targetLightY: 1.28, startLightY: 0.36,
    puppets: [
      { id: 'grf_f', label: 'Eagle Front', pivot: [0.24, 1.28, STAGE.PUPPET_Z + 0.06], targetRotY: -0.32, startRotY: 1.72, parts: PARTS_DRAGON_FRONT },
      { id: 'grf_b', label: 'Lion Haunch', pivot: [-0.32, 1.20, STAGE.PUPPET_Z - 0.08], targetRotY: 0.38, startRotY: -1.64, parts: scaleParts(PARTS_STEED, 0.82) },
    ],
    movingPiece: makePendulum(7.4, 0.38, 'pennant', 1.38),
  },
  {
    id: 'grand_galleon', chapterIndex: 1, title: 'The Grand Galleon',
    subtitle: 'Align hull and billowing sails as the pennant sways.',
    targetLightY: 1.32, startLightY: 2.25,
    puppets: [
      { id: 'galleon_hull', label: 'Ship Hull', pivot: [0, 1.05, STAGE.PUPPET_Z + 0.05], targetRotY: -0.26, startRotY: 1.48, parts: PARTS_GALLEON_HULL },
      { id: 'galleon_sails', label: 'Masts & Sails', pivot: [0, 1.42, STAGE.PUPPET_Z - 0.08], targetRotY: 0.34, startRotY: -1.55, parts: PARTS_GALLEON_SAILS },
    ],
    movingPiece: makePendulum(7.8, 0.36, 'pennant', 1.42),
  },

  // =========================================================================
  // CHAPTER III: CLOCKWORK & STARS (Levels 26-38) — 2-3 Puppets + Clockwork
  // =========================================================================
  {
    id: 'astral_orrery', chapterIndex: 2, title: 'The Astral Orrery',
    subtitle: 'Brass rings orbit above the velvet stage.',
    targetLightY: 1.42, startLightY: 0.35,
    puppets: [
      { id: 'orr_base', label: 'Crown Frame', pivot: [0, 1.20, STAGE.PUPPET_Z + 0.06], targetRotY: 0.54, startRotY: -1.62, parts: PARTS_CROWN_MAIN },
      { id: 'orr_harp', label: 'Star Arc', pivot: [0, 1.30, STAGE.PUPPET_Z - 0.08], targetRotY: -0.46, startRotY: 1.74, parts: scaleParts(PARTS_HARP_FRAME, 0.85) },
    ],
    movingPiece: makePendulum(6.4, 0.44, 'crescent', 1.32),
  },
  {
    id: 'brass_automaton', chapterIndex: 2, title: 'The Brass Automaton',
    subtitle: 'Synchronize the clockwork sentinel with its swinging gears.',
    targetLightY: 1.36, startLightY: 2.38,
    puppets: [
      { id: 'auto_body', label: 'Sentinel', pivot: [0, 1.24, STAGE.PUPPET_Z + 0.06], targetRotY: -0.52, startRotY: 1.56, parts: PARTS_TITAN_BODY },
      { id: 'auto_wings', label: 'Gear Wings', pivot: [0, 1.26, STAGE.PUPPET_Z - 0.08], targetRotY: 0.44, startRotY: -1.78, parts: [...PARTS_WING_LEFT_HERO, ...PARTS_WING_RIGHT_HERO] },
    ],
    movingPiece: makePendulum(6.2, 0.48, 'blades', 1.28),
  },
  {
    id: 'starlight_harp', chapterIndex: 2, title: 'The Starlight Harp',
    subtitle: 'Align the gilded harp and songbird in celestial tempo.',
    targetLightY: 1.48, startLightY: 0.48,
    puppets: [
      { id: 'harp_m', label: 'Harp', pivot: [-0.26, 1.24, STAGE.PUPPET_Z + 0.06], targetRotY: 0.38, startRotY: -1.72, parts: scaleParts(PARTS_HARP_FRAME, 0.88) },
      { id: 'harp_b', label: 'Songbird', pivot: [0.32, 1.28, STAGE.PUPPET_Z - 0.08], targetRotY: -0.42, startRotY: 1.64, parts: scaleParts(PARTS_RAVEN, 0.82) },
    ],
    movingPiece: makePendulum(6.0, 0.42, 'crescent', 1.38),
  },
  {
    id: 'pendulum_stag', chapterIndex: 2, title: 'The Pendulum Stag',
    subtitle: 'Crown the woodland monarch between ticking brass arcs.',
    targetLightY: 1.24, startLightY: 2.32,
    puppets: [
      { id: 'pstag_body', label: 'Stag', pivot: [0.12, 1.22, STAGE.PUPPET_Z + 0.06], targetRotY: -0.36, startRotY: 1.82, parts: PARTS_STAG },
      { id: 'pstag_well', label: 'Shrine', pivot: [-0.42, 1.20, STAGE.PUPPET_Z - 0.08], targetRotY: 0.52, startRotY: -1.54, parts: scaleParts(PARTS_TOWER_LEFT, 0.78) },
    ],
    movingPiece: makePendulum(5.8, 0.50, 'wings', 1.30),
  },
  {
    id: 'celestial_galleon', chapterIndex: 2, title: 'The Star Galleon',
    subtitle: 'Navigate hull and rigging through a brisk stellar tide.',
    targetLightY: 1.38, startLightY: 0.40,
    puppets: [
      { id: 'cg_hull', label: 'Hull', pivot: [0, 1.08, STAGE.PUPPET_Z + 0.06], targetRotY: 0.46, startRotY: -1.68, parts: PARTS_GALLEON_HULL },
      { id: 'cg_sails', label: 'Sails', pivot: [0, 1.42, STAGE.PUPPET_Z - 0.08], targetRotY: -0.52, startRotY: 1.72, parts: PARTS_GALLEON_SAILS },
    ],
    movingPiece: makePendulum(5.6, 0.48, 'pennant', 1.44),
  },
  {
    id: 'lunar_whale', chapterIndex: 2, title: 'The Lunar Leviathan',
    subtitle: 'Two deep-sea sculptures beneath a swinging crescent moon.',
    targetLightY: 1.30, startLightY: 2.36,
    puppets: [
      { id: 'lw_f', label: 'Head', pivot: [0.24, 1.24, STAGE.PUPPET_Z + 0.06], targetRotY: -0.48, startRotY: 1.66, parts: PARTS_WHALE_FRONT },
      { id: 'lw_b', label: 'Tail', pivot: [-0.34, 1.20, STAGE.PUPPET_Z - 0.08], targetRotY: 0.42, startRotY: -1.74, parts: PARTS_WHALE_TAIL },
    ],
    movingPiece: makePendulum(5.5, 0.50, 'crescent', 1.36),
  },
  // --- FIRST 3-PUPPET ACTS BEGIN AT LEVEL 32 ---
  {
    id: 'mech_butterfly', chapterIndex: 2, title: 'Mechanical Butterfly',
    subtitle: 'Three rotating puppets: align body and twin clockwork wings!',
    targetLightY: 1.36, startLightY: 0.52,
    puppets: [
      { id: 'bf_body', label: 'Body', pivot: [0, 1.26, STAGE.PUPPET_Z + 0.08], targetRotY: 0.22, startRotY: -1.45, parts: PARTS_MOTH_BODY },
      { id: 'bf_wl', label: 'Left Wing', pivot: [-0.14, 1.26, STAGE.PUPPET_Z], targetRotY: -0.34, startRotY: 1.58, parts: PARTS_MOTH_WING_L },
      { id: 'bf_wr', label: 'Right Wing', pivot: [0.14, 1.26, STAGE.PUPPET_Z - 0.10], targetRotY: 0.36, startRotY: -1.62, parts: PARTS_MOTH_WING_R },
    ],
  },
  {
    id: 'alchemist_tower', chapterIndex: 2, title: "The Alchemist's Keep",
    subtitle: 'Unite three architectural silhouettes into one grand fortress.',
    targetLightY: 1.50, startLightY: 2.30,
    puppets: [
      { id: 'alc_l', label: 'West Tower', pivot: [-0.46, 1.24, STAGE.PUPPET_Z + 0.08], targetRotY: 0.38, startRotY: -1.56, parts: scaleParts(PARTS_TOWER_LEFT, 0.88) },
      { id: 'alc_c', label: 'Central Keep', pivot: [0, 1.20, STAGE.PUPPET_Z], targetRotY: -0.26, startRotY: 1.62, parts: scaleParts(PARTS_WISHING_WELL, 0.85) },
      { id: 'alc_r', label: 'Observatory', pivot: [0.46, 1.24, STAGE.PUPPET_Z - 0.10], targetRotY: 0.44, startRotY: -1.7, parts: scaleParts(PARTS_TOWER_RIGHT, 0.88) },
    ],
  },
  {
    id: 'lunar_chariot', chapterIndex: 2, title: 'The Lunar Chariot',
    subtitle: 'Align carriage, stallion, and crescent crest in harmony.',
    targetLightY: 1.32, startLightY: 0.40,
    puppets: [
      { id: 'lc_coach', label: 'Chariot', pivot: [-0.42, 1.20, STAGE.PUPPET_Z + 0.08], targetRotY: -0.32, startRotY: 1.55, parts: scaleParts(PARTS_CARRIAGE, 0.82) },
      { id: 'lc_steed', label: 'Steed', pivot: [0.36, 1.22, STAGE.PUPPET_Z], targetRotY: 0.42, startRotY: -1.62, parts: scaleParts(PARTS_STEED, 0.82) },
      { id: 'lc_crest', label: 'Crown', pivot: [0, 1.48, STAGE.PUPPET_Z - 0.10], targetRotY: -0.48, startRotY: 1.72, parts: scaleParts(PARTS_CROWN_MAIN, 0.62) },
    ],
  },
  {
    id: 'eclipse_serpent', chapterIndex: 2, title: 'The Eclipse Serpent',
    subtitle: 'Weave head, coils, and barbed tail across three rods.',
    targetLightY: 1.28, startLightY: 2.28,
    puppets: [
      { id: 'es_head', label: 'Head', pivot: [0.42, 1.28, STAGE.PUPPET_Z + 0.08], targetRotY: 0.34, startRotY: -1.64, parts: PARTS_SERPENT_HEAD },
      { id: 'es_mid', label: 'Coils', pivot: [0.0, 1.22, STAGE.PUPPET_Z], targetRotY: -0.38, startRotY: 1.68, parts: PARTS_SERPENT_MID },
      { id: 'es_tail', label: 'Tail', pivot: [-0.44, 1.22, STAGE.PUPPET_Z - 0.10], targetRotY: 0.46, startRotY: -1.58, parts: PARTS_SERPENT_TAIL },
    ],
  },
  {
    id: 'clocktower_bell', chapterIndex: 2, title: 'The Clocktower Bell',
    subtitle: 'Three towers framing a swinging brass pendulum.',
    targetLightY: 1.46, startLightY: 0.44,
    puppets: [
      { id: 'cb_l', label: 'Left Belfry', pivot: [-0.46, 1.24, STAGE.PUPPET_Z + 0.08], targetRotY: -0.36, startRotY: 1.62, parts: scaleParts(PARTS_TOWER_LEFT, 0.86) },
      { id: 'cb_c', label: 'Bell Arch', pivot: [0, 1.24, STAGE.PUPPET_Z], targetRotY: 0.42, startRotY: -1.58, parts: scaleParts(PARTS_CROWN_MAIN, 0.78) },
      { id: 'cb_r', label: 'Right Belfry', pivot: [0.46, 1.24, STAGE.PUPPET_Z - 0.10], targetRotY: -0.44, startRotY: 1.72, parts: scaleParts(PARTS_TOWER_RIGHT, 0.86) },
    ],
    movingPiece: makePendulum(6.2, 0.42, 'blades', 1.32),
  },
  {
    id: 'compass_rose', chapterIndex: 2, title: 'The Navigator Rose',
    subtitle: 'Align airship, galleon sails, and star crown.',
    targetLightY: 1.34, startLightY: 2.34,
    puppets: [
      { id: 'cr_hull', label: 'Ship', pivot: [0, 1.06, STAGE.PUPPET_Z + 0.08], targetRotY: 0.36, startRotY: -1.68, parts: scaleParts(PARTS_GALLEON_HULL, 0.88) },
      { id: 'cr_sails', label: 'Sails', pivot: [0, 1.38, STAGE.PUPPET_Z], targetRotY: -0.42, startRotY: 1.62, parts: scaleParts(PARTS_GALLEON_SAILS, 0.88) },
      { id: 'cr_crest', label: 'Star Crest', pivot: [0, 1.54, STAGE.PUPPET_Z - 0.10], targetRotY: 0.5, startRotY: -1.72, parts: scaleParts(PARTS_CROWN_MAIN, 0.56) },
    ],
  },
  {
    id: 'observatory_dome', chapterIndex: 2, title: 'The Grand Observatory',
    subtitle: 'Three celestial sculptures beneath a sweeping brass arc.',
    targetLightY: 1.44, startLightY: 0.36,
    puppets: [
      { id: 'obs_l', label: 'West Wing', pivot: [-0.44, 1.22, STAGE.PUPPET_Z + 0.08], targetRotY: -0.44, startRotY: 1.72, parts: scaleParts(PARTS_TOWER_LEFT, 0.84) },
      { id: 'obs_c', label: 'Great Dome', pivot: [0, 1.24, STAGE.PUPPET_Z], targetRotY: 0.38, startRotY: -1.66, parts: scaleParts(PARTS_MUSHROOM, 0.82) },
      { id: 'obs_r', label: 'East Spire', pivot: [0.44, 1.22, STAGE.PUPPET_Z - 0.10], targetRotY: -0.52, startRotY: 1.58, parts: scaleParts(PARTS_TOWER_RIGHT, 0.84) },
    ],
    movingPiece: makePendulum(5.6, 0.44, 'crescent', 1.40),
  },

  // =========================================================================
  // CHAPTER IV: MYTH & LEGEND (Levels 39-51) — 3 Puppets + Moving & Winged
  // =========================================================================
  {
    id: 'three_hydra', chapterIndex: 3, title: 'The Three-Headed Hydra',
    subtitle: 'Tame three serpentine puppets into one mythic silhouette.',
    targetLightY: 1.34, startLightY: 2.36,
    puppets: [
      { id: 'hyd_l', label: 'Left Head', pivot: [-0.40, 1.28, STAGE.PUPPET_Z + 0.08], targetRotY: 0.42, startRotY: -1.72, parts: mirrorPartsU(PARTS_SERPENT_HEAD) },
      { id: 'hyd_c', label: 'Central Coil', pivot: [0, 1.20, STAGE.PUPPET_Z], targetRotY: -0.34, startRotY: 1.66, parts: PARTS_SERPENT_MID },
      { id: 'hyd_r', label: 'Right Head', pivot: [0.40, 1.28, STAGE.PUPPET_Z - 0.10], targetRotY: 0.48, startRotY: -1.64, parts: PARTS_SERPENT_HEAD },
    ],
  },
  {
    id: 'pegasus_flight', chapterIndex: 3, title: 'Pegasus in Flight',
    subtitle: 'Align the winged steed as its pinions beat in rhythm!',
    targetLightY: 1.38, startLightY: 0.38,
    puppets: [
      { id: 'peg_body', label: 'Steed', pivot: [0.06, 1.20, STAGE.PUPPET_Z + 0.08], targetRotY: -0.36, startRotY: 1.68, parts: PARTS_STEED },
      {
        id: 'peg_wings', label: 'Flapping Wings', pivot: [0, 1.30, STAGE.PUPPET_Z - 0.06], targetRotY: 0.34, startRotY: -1.72,
        wingFlap: { periodSec: 6.2, amplitude: 0.28, leftPivot: [-0.12, 0.12], rightPivot: [0.12, 0.12] },
        parts: [...PARTS_WING_LEFT_HERO, ...PARTS_WING_RIGHT_HERO],
      },
      { id: 'peg_crest', label: 'Star Halo', pivot: [0, 1.54, STAGE.PUPPET_Z - 0.14], targetRotY: -0.44, startRotY: 1.58, parts: scaleParts(PARTS_CROWN_MAIN, 0.56) },
    ],
  },
  {
    id: 'kraken_ship', chapterIndex: 3, title: 'Kraken & Galleon',
    subtitle: 'Hold the ship steady between twin rising sea-tentacles.',
    targetLightY: 1.30, startLightY: 2.34,
    puppets: [
      { id: 'krk_l', label: 'Port Tentacle', pivot: [-0.46, 1.22, STAGE.PUPPET_Z + 0.08], targetRotY: 0.46, startRotY: -1.62, parts: PARTS_SERPENT_TAIL },
      { id: 'krk_c', label: 'Galleon', pivot: [0, 1.22, STAGE.PUPPET_Z], targetRotY: -0.38, startRotY: 1.74, parts: scaleParts(PARTS_GALLEON_HULL, 0.84) },
      { id: 'krk_r', label: 'Starboard Coil', pivot: [0.46, 1.24, STAGE.PUPPET_Z - 0.10], targetRotY: 0.42, startRotY: -1.68, parts: PARTS_SERPENT_HEAD },
    ],
    movingPiece: makePendulum(5.4, 0.46, 'pennant', 1.44),
  },
  {
    id: 'sphinx_sands', chapterIndex: 3, title: 'The Sphinx of Sands',
    subtitle: 'Unite royal crown, desert lion, and sweeping wings.',
    targetLightY: 1.42, startLightY: 0.34,
    puppets: [
      { id: 'sph_body', label: 'Lion Body', pivot: [-0.08, 1.18, STAGE.PUPPET_Z + 0.08], targetRotY: -0.42, startRotY: 1.78, parts: scaleParts(PARTS_STEED, 0.9) },
      { id: 'sph_wings', label: 'Desert Wings', pivot: [0, 1.30, STAGE.PUPPET_Z], targetRotY: 0.38, startRotY: -1.64, parts: [...PARTS_WING_LEFT_HERO, ...PARTS_WING_RIGHT_HERO] },
      { id: 'sph_crown', label: 'Pharaoh Crest', pivot: [0.28, 1.42, STAGE.PUPPET_Z - 0.10], targetRotY: -0.46, startRotY: 1.62, parts: scaleParts(PARTS_CROWN_MAIN, 0.64) },
    ],
  },
  {
    id: 'sun_chariot', chapterIndex: 3, title: 'The Sun Chariot',
    subtitle: 'Three golden sculptures racing across a swinging solar arc.',
    targetLightY: 1.34, startLightY: 2.38,
    puppets: [
      { id: 'sc_coach', label: 'Sun Coach', pivot: [-0.42, 1.20, STAGE.PUPPET_Z + 0.08], targetRotY: 0.48, startRotY: -1.72, parts: scaleParts(PARTS_CARRIAGE, 0.82) },
      { id: 'sc_steed', label: 'Solar Steed', pivot: [0.36, 1.22, STAGE.PUPPET_Z], targetRotY: -0.44, startRotY: 1.66, parts: scaleParts(PARTS_STAG, 0.82) },
      { id: 'sc_harp', label: 'Sun Lyre', pivot: [0, 1.46, STAGE.PUPPET_Z - 0.10], targetRotY: 0.36, startRotY: -1.58, parts: scaleParts(PARTS_CROWN_MAIN, 0.62) },
    ],
    movingPiece: makePendulum(5.2, 0.48, 'crescent', 1.38),
  },
  {
    id: 'sea_serpent', chapterIndex: 3, title: 'The Abyssal Serpent',
    subtitle: 'Align three coiling segments through surging ocean swells.',
    targetLightY: 1.26, startLightY: 0.32,
    puppets: [
      { id: 'ss_head', label: 'Fanged Head', pivot: [0.44, 1.28, STAGE.PUPPET_Z + 0.08], targetRotY: -0.5, startRotY: 1.68, parts: PARTS_SERPENT_HEAD },
      { id: 'ss_coil', label: 'Dorsal Coils', pivot: [0, 1.22, STAGE.PUPPET_Z], targetRotY: 0.44, startRotY: -1.74, parts: PARTS_SERPENT_MID },
      { id: 'ss_tail', label: 'Barbed Tail', pivot: [-0.44, 1.22, STAGE.PUPPET_Z - 0.10], targetRotY: -0.46, startRotY: 1.62, parts: PARTS_SERPENT_TAIL },
    ],
    movingPiece: makePendulum(5.0, 0.50, 'wings', 1.26),
  },
  {
    id: 'winged_valkyrie', chapterIndex: 3, title: 'The Winged Valkyrie',
    subtitle: 'Heroic silhouette framed by twin articulated wings.',
    targetLightY: 1.40, startLightY: 2.36,
    puppets: [
      { id: 'vlk_body', label: 'Valkyrie', pivot: [0, 1.24, STAGE.PUPPET_Z + 0.08], targetRotY: 0.42, startRotY: -1.78, parts: PARTS_TITAN_BODY },
      { id: 'vlk_wl', label: 'Left Wing', pivot: [-0.14, 1.28, STAGE.PUPPET_Z], targetRotY: -0.46, startRotY: 1.64, parts: PARTS_WING_LEFT_HERO },
      { id: 'vlk_wr', label: 'Right Wing', pivot: [0.14, 1.28, STAGE.PUPPET_Z - 0.10], targetRotY: 0.50, startRotY: -1.66, parts: PARTS_WING_RIGHT_HERO },
    ],
  },
  {
    id: 'forest_spirit', chapterIndex: 3, title: 'The Forest Spirit',
    subtitle: 'Stag monarch, perched raven, and woodland shrine unite.',
    targetLightY: 1.32, startLightY: 0.36,
    puppets: [
      { id: 'fs_stag', label: 'Spirit Stag', pivot: [0.06, 1.22, STAGE.PUPPET_Z + 0.08], targetRotY: -0.48, startRotY: 1.72, parts: PARTS_STAG },
      { id: 'fs_raven', label: 'Raven Guide', pivot: [-0.42, 1.34, STAGE.PUPPET_Z], targetRotY: 0.44, startRotY: -1.62, parts: scaleParts(PARTS_RAVEN, 0.76) },
      { id: 'fs_shrine', label: 'Lantern', pivot: [0.46, 1.18, STAGE.PUPPET_Z - 0.10], targetRotY: -0.38, startRotY: 1.68, parts: scaleParts(PARTS_TEAPOT, 0.68) },
    ],
    movingPiece: makePendulum(5.0, 0.46, 'crescent', 1.38),
  },
  {
    id: 'golden_chimera', chapterIndex: 3, title: 'The Golden Chimera',
    subtitle: 'Forge dragon front, peacock fan, and serpent tail into one.',
    targetLightY: 1.36, startLightY: 2.38,
    puppets: [
      { id: 'chm_f', label: 'Dragon Crest', pivot: [0.34, 1.28, STAGE.PUPPET_Z + 0.08], targetRotY: 0.46, startRotY: -1.74, parts: PARTS_DRAGON_FRONT },
      { id: 'chm_m', label: 'Plumed Back', pivot: [-0.14, 1.24, STAGE.PUPPET_Z], targetRotY: -0.42, startRotY: 1.68, parts: PARTS_PEACOCK_FAN },
      { id: 'chm_t', label: 'Serpent Tail', pivot: [-0.44, 1.20, STAGE.PUPPET_Z - 0.10], targetRotY: 0.52, startRotY: -1.62, parts: PARTS_SERPENT_TAIL },
    ],
  },
  {
    id: 'ancient_titan', chapterIndex: 3, title: 'The Ancient Titan',
    subtitle: 'Towering sentinel guarded by twin clockwork spires.',
    targetLightY: 1.48, startLightY: 0.34,
    puppets: [
      { id: 'tit_l', label: 'Left Pillar', pivot: [-0.48, 1.22, STAGE.PUPPET_Z + 0.08], targetRotY: -0.52, startRotY: 1.68, parts: scaleParts(PARTS_TOWER_LEFT, 0.84) },
      { id: 'tit_c', label: 'Titan', pivot: [0, 1.24, STAGE.PUPPET_Z], targetRotY: 0.46, startRotY: -1.72, parts: PARTS_TITAN_BODY },
      { id: 'tit_r', label: 'Right Pillar', pivot: [0.48, 1.22, STAGE.PUPPET_Z - 0.10], targetRotY: -0.44, startRotY: 1.74, parts: scaleParts(PARTS_TOWER_RIGHT, 0.84) },
    ],
    movingPiece: makePendulum(4.8, 0.48, 'blades', 1.32),
  },
  {
    id: 'thunder_hawk', chapterIndex: 3, title: 'The Thunder Hawk',
    subtitle: 'Align the storm raptor with its rhythmic flapping wings!',
    targetLightY: 1.34, startLightY: 2.34,
    puppets: [
      { id: 'th_body', label: 'Hawk Body', pivot: [0.08, 1.24, STAGE.PUPPET_Z + 0.08], targetRotY: 0.44, startRotY: -1.76, parts: PARTS_BIRD_BODY },
      {
        id: 'th_wings', label: 'Storm Wings', pivot: [0, 1.28, STAGE.PUPPET_Z - 0.04], targetRotY: -0.42, startRotY: 1.72,
        wingFlap: { periodSec: 5.4, amplitude: 0.32, leftPivot: [-0.14, 0.12], rightPivot: [0.14, 0.12] },
        parts: [...PARTS_WING_LEFT_HERO, ...PARTS_WING_RIGHT_HERO],
      },
      { id: 'th_tail', label: 'Tail Plumes', pivot: [-0.34, 1.20, STAGE.PUPPET_Z - 0.12], targetRotY: 0.50, startRotY: -1.64, parts: PARTS_SERPENT_TAIL },
    ],
  },
  {
    id: 'crystal_phoenix', chapterIndex: 3, title: 'The Crystalline Phoenix',
    subtitle: 'Three shimmering avian puppets beneath a swift solar pendulum.',
    targetLightY: 1.38, startLightY: 0.30,
    puppets: [
      { id: 'cp_body', label: 'Phoenix', pivot: [0.16, 1.24, STAGE.PUPPET_Z + 0.08], targetRotY: -0.48, startRotY: 1.78, parts: PARTS_BIRD_BODY },
      { id: 'cp_wings', label: 'Crystal Wings', pivot: [-0.18, 1.28, STAGE.PUPPET_Z], targetRotY: 0.46, startRotY: -1.74, parts: PARTS_BIRD_WINGS },
      { id: 'cp_fan', label: 'Radiant Tail', pivot: [-0.36, 1.22, STAGE.PUPPET_Z - 0.10], targetRotY: -0.52, startRotY: 1.66, parts: PARTS_PEACOCK_FAN },
    ],
    movingPiece: makePendulum(4.8, 0.48, 'crescent', 1.40),
  },
  {
    id: 'sovereign_crown', chapterIndex: 3, title: "The Sovereign's Crest",
    subtitle: 'Royal heraldry — the penultimate test before the Grand Finale.',
    targetLightY: 1.42, startLightY: 2.40,
    puppets: [
      { id: 'sv_l', label: 'West Herald', pivot: [-0.46, 1.24, STAGE.PUPPET_Z + 0.08], targetRotY: 0.52, startRotY: -1.76, parts: mirrorPartsU(scaleParts(PARTS_SWAN, 0.78)) },
      { id: 'sv_c', label: 'Royal Crown', pivot: [0, 1.26, STAGE.PUPPET_Z], targetRotY: -0.46, startRotY: 1.72, parts: PARTS_CROWN_MAIN },
      { id: 'sv_r', label: 'East Herald', pivot: [0.46, 1.24, STAGE.PUPPET_Z - 0.10], targetRotY: 0.48, startRotY: -1.68, parts: scaleParts(PARTS_SWAN, 0.78) },
    ],
    movingPiece: makePendulum(4.6, 0.46, 'pennant', 1.46),
  },

  // =========================================================================
  // CHAPTER V: GRAND FINALE (Level 52) — MAJESTIC DRAGON WITH FLAPPING WINGS
  // =========================================================================
  {
    id: 'grand_finale_dragon',
    chapterIndex: 4,
    title: 'The Sovereign Dragon',
    subtitle: 'GRAND FINALE — Align all three rotating puppets as the majestic dragon wings flap in rhythm!',
    targetLightY: 1.34,
    startLightY: 0.38,
    isGrandFinale: true,
    puppets: [
      {
        id: 'finale_dragon_head',
        label: 'Head & Crest',
        pivot: [0.28, 1.30, STAGE.PUPPET_Z + 0.10],
        targetRotY: 0.32,
        startRotY: -1.68,
        parts: FINALE_DRAGON_HEAD,
      },
      {
        id: 'finale_dragon_torso',
        label: 'Torso & Tail',
        pivot: [-0.14, 1.18, STAGE.PUPPET_Z],
        targetRotY: -0.28,
        startRotY: 1.76,
        parts: FINALE_DRAGON_TORSO,
      },
      {
        id: 'finale_dragon_wings',
        label: 'Flapping Wings',
        pivot: [0.02, 1.32, STAGE.PUPPET_Z - 0.12],
        targetRotY: 0.36,
        startRotY: -1.74,
        wingFlap: {
          periodSec: 5.2,
          amplitude: 0.34,
          leftPivot: [-0.12, 0.12],
          rightPivot: [0.12, 0.12],
        },
        parts: FINALE_DRAGON_WINGS,
      },
    ],
  },
];

// Build final 52-level campaign with smooth level-by-level difficulty scaling
export const LEVELS: LevelConfig[] = BLUEPRINTS.map((bp, idx) => {
  const levelNumber = idx + 1;
  const t = idx / Math.max(1, BLUEPRINTS.length - 1); // 0..1

  // Smoothly scale match threshold from 86.0% (Act 1) up to 91.5% (late acts) and 90.0% (fair Grand Finale with flapping wings)
  const matchThreshold = bp.isGrandFinale
    ? 90.0
    : Math.round((86.0 + t * 5.5) * 10) / 10;

  // Smoothly scale hold duration from 0.42s (Act 1) up to 0.62s (late acts), 0.52s on flapping Grand Finale
  const holdSec = bp.isGrandFinale
    ? 0.52
    : Math.round((0.42 + t * 0.20) * 100) / 100;

  // Timed mode budgets scale to puppet count and tighten gradually per chapter
  const puppetCount = bp.puppets.length;
  const baseTime = puppetCount === 1 ? 72 : puppetCount === 2 ? 96 : 118;
  const difficultyTighten = Math.round(t * 24);
  const timeLimitSec = bp.isGrandFinale
    ? 125
    : Math.max(46, baseTime - difficultyTighten + (bp.movingPiece ? 8 : 0));

  return {
    id: bp.id,
    levelNumber,
    chapterIndex: bp.chapterIndex,
    actRoman: bp.isGrandFinale ? 'GRAND FINALE' : `ACT ${toRoman(levelNumber)}`,
    title: bp.title,
    subtitle: bp.subtitle,
    timeLimitSec,
    matchThreshold,
    holdSec,
    targetLightY: bp.targetLightY,
    startLightY: bp.startLightY,
    isGrandFinale: bp.isGrandFinale,
    puppets: bp.puppets,
    movingPiece: bp.movingPiece,
  };
});

// =========================================================================
// Story Mode: 3 Challenging Multi-Object Shadow Puzzle Acts (90% Lock-In)
// =========================================================================

const STORY_PARTS_CRESCENT_SPIRE: PuppetPartDef[] = [
  // Graceful crescent moon arc cradling a miniature belfry lantern
  { kind: 'sphere', u: 0.06, v: 0.42, dz: 0.14, scale: [0.34, 0.22, 0.2], rot: [0, 0, -0.58], mat: 'brass' },
  { kind: 'capsule', u: 0.26, v: 0.12, dz: -0.14, scale: [0.16, 0.44, 0.16], rot: [0, 0, -0.22], mat: 'wood' },
  { kind: 'capsule', u: 0.24, v: -0.24, dz: 0.16, scale: [0.16, 0.42, 0.16], rot: [0, 0, 0.28], mat: 'wood' },
  { kind: 'sphere', u: 0.02, v: -0.46, dz: -0.16, scale: [0.34, 0.2, 0.2], rot: [0, 0, 0.52], mat: 'brass' },
  // Hanging belfry spire & clocktower finial inside the crescent
  { kind: 'cylinder', u: -0.06, v: 0.2, dz: -0.2, scale: [0.03, 0.28, 0.03], mat: 'brass' },
  { kind: 'cone', u: -0.06, v: 0.04, dz: 0.18, scale: [0.22, 0.22, 0.22], mat: 'darkWood' },
  { kind: 'box', u: -0.06, v: -0.14, dz: -0.12, scale: [0.18, 0.2, 0.18], mat: 'wood' },
  { kind: 'cone', u: -0.06, v: -0.28, dz: 0.14, scale: [0.14, 0.14, 0.14], rot: [0, 0, Math.PI], mat: 'brass' },
];

const STORY_PARTS_GATE_LEFT: PuppetPartDef[] = [
  // Ornate left theatre archway pillar with finial & inward arch rib
  { kind: 'box', u: -0.04, v: -0.48, dz: 0.08, scale: [0.34, 0.18, 0.24], mat: 'darkWood' },
  { kind: 'box', u: -0.06, v: -0.04, dz: -0.14, scale: [0.22, 0.78, 0.22], mat: 'wood' },
  { kind: 'box', u: -0.04, v: 0.36, dz: 0.16, scale: [0.3, 0.12, 0.24], mat: 'brass' },
  { kind: 'cone', u: -0.06, v: 0.58, dz: -0.18, scale: [0.24, 0.36, 0.24], mat: 'darkWood' },
  { kind: 'capsule', u: 0.22, v: 0.38, dz: 0.18, scale: [0.11, 0.42, 0.12], rot: [0, 0, -0.82], mat: 'wood' },
];

const STORY_PARTS_GATE_RIGHT: PuppetPartDef[] = [
  // Symmetrical right theatre archway pillar with finial & inward arch rib
  { kind: 'box', u: 0.04, v: -0.48, dz: -0.08, scale: [0.34, 0.18, 0.24], mat: 'darkWood' },
  { kind: 'box', u: 0.06, v: -0.04, dz: 0.14, scale: [0.22, 0.78, 0.22], mat: 'wood' },
  { kind: 'box', u: 0.04, v: 0.36, dz: -0.16, scale: [0.3, 0.12, 0.24], mat: 'brass' },
  { kind: 'cone', u: 0.06, v: 0.58, dz: 0.18, scale: [0.24, 0.36, 0.24], mat: 'darkWood' },
  { kind: 'capsule', u: -0.22, v: 0.38, dz: -0.18, scale: [0.11, 0.42, 0.12], rot: [0, 0, 0.82], mat: 'wood' },
];

const STORY_PARTS_PHOENIX_CENTER: PuppetPartDef[] = [
  // Rising Phoenix torso, plumed crest, sweeping wings & fanned tail
  { kind: 'sphere', u: 0.0, v: -0.04, dz: 0.08, scale: [0.26, 0.32, 0.24], mat: 'wood' },
  { kind: 'capsule', u: 0.0, v: 0.24, dz: -0.12, scale: [0.1, 0.28, 0.1], mat: 'wood' },
  { kind: 'sphere', u: 0.02, v: 0.42, dz: 0.14, scale: [0.16, 0.15, 0.15], mat: 'darkWood' },
  { kind: 'cone', u: 0.16, v: 0.42, dz: -0.14, scale: [0.07, 0.18, 0.07], rot: [0, 0, -1.55], mat: 'brass' },
  { kind: 'cone', u: -0.06, v: 0.58, dz: 0.18, scale: [0.08, 0.24, 0.08], rot: [0, 0, 0.45], mat: 'brass' },
  // Left & right sweeping sculptural wings
  { kind: 'cone', u: -0.34, v: 0.24, dz: -0.16, scale: [0.32, 0.56, 0.14], rot: [0, 0, 0.92], mat: 'darkWood' },
  { kind: 'cone', u: -0.46, v: 0.04, dz: 0.18, scale: [0.24, 0.44, 0.12], rot: [0, 0, 1.32], mat: 'wood' },
  { kind: 'cone', u: 0.34, v: 0.24, dz: 0.16, scale: [0.32, 0.56, 0.14], rot: [0, 0, -0.92], mat: 'darkWood' },
  { kind: 'cone', u: 0.46, v: 0.04, dz: -0.18, scale: [0.24, 0.44, 0.12], rot: [0, 0, -1.32], mat: 'wood' },
  // Fanned tail feathers
  { kind: 'cone', u: -0.12, v: -0.38, dz: 0.16, scale: [0.14, 0.42, 0.1], rot: [0, 0, 2.86], mat: 'brass' },
  { kind: 'cone', u: 0.0, v: -0.44, dz: -0.16, scale: [0.16, 0.48, 0.1], rot: [0, 0, Math.PI], mat: 'darkWood' },
  { kind: 'cone', u: 0.12, v: -0.38, dz: 0.16, scale: [0.14, 0.42, 0.1], rot: [0, 0, -2.86], mat: 'brass' },
];

const STORY_PARTS_SKY_GALLEON: PuppetPartDef[] = [
  // Tall-masted flying galleon with hull, prow & twin billowing sails
  { kind: 'sphere', u: 0.0, v: -0.34, dz: 0.08, scale: [0.76, 0.24, 0.26], mat: 'darkWood' },
  { kind: 'cone', u: 0.44, v: -0.26, dz: -0.16, scale: [0.14, 0.32, 0.14], rot: [0, 0, -1.25], mat: 'brass' },
  { kind: 'cylinder', u: -0.06, v: 0.12, dz: -0.12, scale: [0.04, 0.78, 0.04], mat: 'brass' },
  { kind: 'box', u: 0.06, v: 0.18, dz: 0.18, scale: [0.38, 0.36, 0.12], rot: [0, 0, -0.08], mat: 'wood' },
  { kind: 'box', u: -0.22, v: 0.04, dz: -0.18, scale: [0.26, 0.28, 0.12], rot: [0, 0, 0.12], mat: 'wood' },
  { kind: 'cone', u: -0.06, v: 0.56, dz: 0.14, scale: [0.12, 0.2, 0.08], rot: [0, 0, -1.52], mat: 'brass' },
];

const STORY_PARTS_LIGHTHOUSE: PuppetPartDef[] = [
  // Tapered coastal lighthouse with rocky base, gallery deck & domed lantern spire
  { kind: 'sphere', u: 0.0, v: -0.46, dz: 0.1, scale: [0.58, 0.22, 0.28], mat: 'darkWood' },
  { kind: 'cylinder', u: 0.0, v: -0.06, dz: -0.14, scale: [0.24, 0.68, 0.24], mat: 'wood' },
  { kind: 'box', u: 0.0, v: 0.30, dz: 0.16, scale: [0.34, 0.08, 0.28], mat: 'brass' },
  { kind: 'cylinder', u: 0.0, v: 0.42, dz: -0.14, scale: [0.18, 0.18, 0.18], mat: 'brass' },
  { kind: 'cone', u: 0.0, v: 0.60, dz: 0.16, scale: [0.26, 0.24, 0.26], mat: 'darkWood' },
];

const STORY_PARTS_STAR_WHALE: PuppetPartDef[] = [
  // Graceful sky whale arching across the upper parchment sky
  { kind: 'sphere', u: 0.06, v: 0.04, dz: 0.1, scale: [0.68, 0.28, 0.26], rot: [0, 0, -0.1], mat: 'darkWood' },
  { kind: 'sphere', u: 0.36, v: 0.0, dz: -0.14, scale: [0.28, 0.22, 0.22], mat: 'wood' },
  { kind: 'capsule', u: -0.34, v: 0.08, dz: -0.16, scale: [0.12, 0.32, 0.12], rot: [0, 0, 1.38], mat: 'wood' },
  { kind: 'cone', u: -0.52, v: 0.22, dz: 0.18, scale: [0.16, 0.28, 0.1], rot: [0, 0, 0.58], mat: 'brass' },
  { kind: 'cone', u: -0.52, v: -0.04, dz: -0.18, scale: [0.16, 0.26, 0.1], rot: [0, 0, 2.38], mat: 'brass' },
  { kind: 'cone', u: 0.08, v: -0.16, dz: 0.16, scale: [0.14, 0.26, 0.1], rot: [0, 0, 2.25], mat: 'darkWood' },
];

export const STORY_PUZZLE_ACTS: LevelConfig[] = [
  {
    id: 'story_puzzle_clockwork_owl',
    levelNumber: 1,
    chapterIndex: 2,
    actRoman: 'STORY ACT I',
    title: "The Clockmaker's Owl & Crescent",
    subtitle: 'Align the perched Owl with the Crescent Belltower as the brass pendulum swings',
    timeLimitSec: 115,
    matchThreshold: 90.0,
    holdSec: 0.52,
    targetLightY: 1.36,
    startLightY: 2.22,
    isStoryPuzzle: true,
    storyGel: 'sapphire',
    puppets: [
      {
        id: 'sp1_owl',
        label: 'Clockwork Owl',
        pivot: [-0.62, 1.24, STAGE.PUPPET_Z + 0.06],
        targetRotY: 0.34,
        startRotY: -1.68,
        parts: PARTS_OWL_BODY,
      },
      {
        id: 'sp1_crescent',
        label: 'Crescent Spire',
        pivot: [0.66, 1.32, STAGE.PUPPET_Z - 0.14],
        targetRotY: -0.32,
        startRotY: 1.84,
        parts: STORY_PARTS_CRESCENT_SPIRE,
      },
    ],
    movingPiece: {
      pivot: [0.02, 2.18, STAGE.PUPPET_Z - 0.18],
      axis: 'z',
      periodSec: 4.8,
      amplitude: 0.26,
      parts: [
        { kind: 'cylinder', u: 0, v: -0.44, dz: 0, scale: [0.032, 0.86, 0.032], mat: 'brass' },
        { kind: 'sphere', u: 0, v: -0.88, dz: 0.04, scale: [0.18, 0.18, 0.14], mat: 'brass' },
      ],
    },
  },
  {
    id: 'story_puzzle_phoenix_gate',
    levelNumber: 2,
    chapterIndex: 3,
    actRoman: 'STORY ACT II',
    title: 'The Phoenix & The Gilded Gate',
    subtitle: 'Unite 3 puppets—twin archway pillars flanking a rising firebird in crimson light',
    timeLimitSec: 125,
    matchThreshold: 90.0,
    holdSec: 0.54,
    targetLightY: 1.32,
    startLightY: 0.42,
    isStoryPuzzle: true,
    storyGel: 'crimson',
    puppets: [
      {
        id: 'sp2_gate_left',
        label: 'Left Pillar',
        pivot: [-0.94, 1.2, STAGE.PUPPET_Z + 0.08],
        targetRotY: -0.28,
        startRotY: 1.62,
        parts: STORY_PARTS_GATE_LEFT,
      },
      {
        id: 'sp2_phoenix',
        label: 'Rising Phoenix',
        pivot: [0.0, 1.38, STAGE.PUPPET_Z - 0.12],
        targetRotY: 0.26,
        startRotY: -1.85,
        parts: STORY_PARTS_PHOENIX_CENTER,
      },
      {
        id: 'sp2_gate_right',
        label: 'Right Pillar',
        pivot: [0.94, 1.2, STAGE.PUPPET_Z + 0.08],
        targetRotY: 0.28,
        startRotY: -1.58,
        parts: STORY_PARTS_GATE_RIGHT,
      },
    ],
  },
  {
    id: 'story_puzzle_starlit_armada',
    levelNumber: 3,
    chapterIndex: 3,
    actRoman: 'STORY ACT III',
    title: 'The Starlit Armada',
    subtitle: 'Choreograph 3 celestial voyagers—Sky Galleon, Lighthouse & Star Whale in harmony',
    timeLimitSec: 135,
    matchThreshold: 90.0,
    holdSec: 0.56,
    targetLightY: 1.42,
    startLightY: 2.34,
    isStoryPuzzle: true,
    storyGel: 'amethyst',
    puppets: [
      {
        id: 'sp3_galleon',
        label: 'Sky Galleon',
        pivot: [-0.72, 1.14, STAGE.PUPPET_Z + 0.08],
        targetRotY: 0.36,
        startRotY: -1.78,
        parts: STORY_PARTS_SKY_GALLEON,
      },
      {
        id: 'sp3_whale',
        label: 'Star Whale',
        pivot: [0.02, 1.72, STAGE.PUPPET_Z - 0.2],
        targetRotY: -0.24,
        startRotY: 1.92,
        parts: STORY_PARTS_STAR_WHALE,
      },
      {
        id: 'sp3_lighthouse',
        label: 'Lighthouse',
        pivot: [0.84, 1.18, STAGE.PUPPET_Z - 0.06],
        targetRotY: -0.38,
        startRotY: 1.54,
        parts: STORY_PARTS_LIGHTHOUSE,
      },
    ],
  },
  {
    id: 'story_puzzle_clockwork_gears',
    levelNumber: 4,
    chapterIndex: 3,
    actRoman: 'STORY ACT IV',
    title: 'The Grand Clockwork Belfry',
    subtitle: 'Align 3 clocktower puppets amidst interlocking rotating brass gears & ticking escapement',
    timeLimitSec: 145,
    matchThreshold: 90.0,
    holdSec: 0.56,
    targetLightY: 1.38,
    startLightY: 0.44,
    isStoryPuzzle: true,
    storyGel: 'amber',
    puppets: [
      {
        id: 'sp4_belfry_left',
        label: 'West Belfry',
        pivot: [-0.88, 1.18, STAGE.PUPPET_Z + 0.08],
        targetRotY: 0.34,
        startRotY: -1.72,
        parts: [
          // Tall carved clocktower arch with hanging brass bell & finial spire
          { kind: 'box', u: 0.0, v: -0.34, dz: 0.1, scale: [0.46, 0.32, 0.24], mat: 'darkWood' },
          { kind: 'box', u: -0.16, v: 0.04, dz: -0.14, scale: [0.12, 0.56, 0.16], mat: 'wood' },
          { kind: 'box', u: 0.16, v: 0.04, dz: 0.14, scale: [0.12, 0.56, 0.16], mat: 'wood' },
          { kind: 'cone', u: 0.0, v: 0.54, dz: -0.12, scale: [0.54, 0.48, 0.34], mat: 'darkWood' },
          { kind: 'cone', u: 0.0, v: 0.06, dz: 0.16, scale: [0.18, 0.22, 0.18], mat: 'brass' },
          { kind: 'sphere', u: 0.0, v: 0.82, dz: 0.12, scale: [0.09, 0.09, 0.09], mat: 'brass' },
          { kind: 'gear', u: 0.28, v: -0.14, dz: -0.18, scale: [0.36, 0.36, 0.14], mat: 'brass' },
        ],
      },
      {
        id: 'sp4_clock_herald',
        label: 'Clockwork Herald',
        pivot: [0.0, 1.16, STAGE.PUPPET_Z - 0.04],
        targetRotY: -0.3,
        startRotY: 1.82,
        parts: [
          // Sculpted clockface automaton crowned with hands & spoked brass halo
          { kind: 'box', u: 0.0, v: -0.34, dz: 0.08, scale: [0.54, 0.28, 0.22], mat: 'darkWood' },
          { kind: 'capsule', u: 0.0, v: -0.02, dz: -0.12, scale: [0.18, 0.44, 0.18], mat: 'wood' },
          { kind: 'torus', u: 0.0, v: 0.32, dz: 0.14, scale: [0.44, 0.44, 0.16], mat: 'brass' },
          { kind: 'box', u: 0.04, v: 0.38, dz: -0.14, scale: [0.04, 0.22, 0.04], rot: [0, 0, -0.35], mat: 'darkWood' },
          { kind: 'box', u: -0.06, v: 0.32, dz: 0.16, scale: [0.16, 0.04, 0.04], rot: [0, 0, 0.42], mat: 'darkWood' },
          { kind: 'cone', u: -0.28, v: 0.04, dz: 0.16, scale: [0.22, 0.36, 0.12], rot: [0, 0, 0.85], mat: 'wood' },
          { kind: 'cone', u: 0.28, v: 0.04, dz: -0.16, scale: [0.22, 0.36, 0.12], rot: [0, 0, -0.85], mat: 'wood' },
        ],
      },
      {
        id: 'sp4_belfry_right',
        label: 'Escapement Tower',
        pivot: [0.88, 1.18, STAGE.PUPPET_Z + 0.06],
        targetRotY: -0.36,
        startRotY: 1.64,
        parts: [
          // Counterweight tower column, brass domed cap & side cogwheel crest
          { kind: 'box', u: 0.0, v: -0.34, dz: -0.1, scale: [0.46, 0.32, 0.24], mat: 'darkWood' },
          { kind: 'cylinder', u: 0.0, v: 0.06, dz: 0.12, scale: [0.3, 0.56, 0.26], mat: 'wood' },
          { kind: 'sphere', u: 0.0, v: 0.42, dz: -0.14, scale: [0.38, 0.32, 0.3], mat: 'darkWood' },
          { kind: 'cylinder', u: 0.0, v: 0.68, dz: 0.14, scale: [0.04, 0.26, 0.04], mat: 'brass' },
          { kind: 'gear', u: -0.28, v: 0.12, dz: 0.18, scale: [0.34, 0.34, 0.14], mat: 'brass' },
        ],
      },
    ],
    // Primary large rotating 10-tooth brass drive gear
    movingPiece: {
      pivot: [-0.36, 1.66, STAGE.PUPPET_Z - 0.2],
      axis: 'z',
      mode: 'spin',
      direction: 1,
      initialPhase: 0.35,
      periodSec: 16.0,
      amplitude: 1.0,
      parts: [
        { kind: 'gear', u: 0, v: 0, dz: 0, scale: [0.68, 0.68, 0.12], mat: 'brass' },
      ],
    },
    // Interlocking counter-rotating pinion gear + ticking escapement pendulum
    extraMovingPieces: [
      {
        pivot: [0.34, 1.72, STAGE.PUPPET_Z - 0.22],
        axis: 'z',
        mode: 'spin',
        direction: -1,
        initialPhase: 0.62,
        periodSec: 12.0,
        amplitude: 1.0,
        parts: [
          { kind: 'gear', u: 0, v: 0, dz: 0, scale: [0.54, 0.54, 0.12], mat: 'darkWood' },
        ],
      },
      {
        pivot: [0.0, 2.18, STAGE.PUPPET_Z - 0.18],
        axis: 'z',
        mode: 'oscillate',
        initialPhase: 0.85,
        periodSec: 5.2,
        amplitude: 0.2,
        parts: [
          { kind: 'cylinder', u: 0, v: -0.34, dz: 0, scale: [0.028, 0.64, 0.028], mat: 'brass' },
          { kind: 'gear', u: 0, v: -0.68, dz: 0.02, scale: [0.24, 0.24, 0.08], mat: 'brass' },
        ],
      },
    ],
  },
  {
    id: 'story_puzzle_grand_symphony',
    levelNumber: 5,
    chapterIndex: 4,
    actRoman: 'STORY ACT V · FINALE',
    title: 'The Grand Shadow Symphony',
    subtitle: 'Conduct 3 animated performers — Maestro, Celestial Phoenix & Clockwork Lyre — under cascading spotlight cues',
    timeLimitSec: 165,
    matchThreshold: 90.0,
    holdSec: 0.58,
    targetLightY: 1.38,
    startLightY: 2.28,
    isStoryPuzzle: true,
    isGrandFinale: true,
    storyGel: 'amber',
    spotlightCueSequence: [
      { gel: 'amber', cueName: 'Overture Gold', durationSec: 5.5 },
      { gel: 'crimson', cueName: 'Crescendo Crimson', durationSec: 5.5 },
      { gel: 'sapphire', cueName: 'Nocturne Sapphire', durationSec: 5.5 },
      { gel: 'amethyst', cueName: 'Symphonic Violet', durationSec: 5.5 },
      { gel: 'emerald', cueName: 'Aurora Encore', durationSec: 5.5 },
    ],
    puppets: [
      {
        id: 'sp5_maestro',
        label: 'Grand Maestro',
        pivot: [-0.88, 1.18, STAGE.PUPPET_Z + 0.08],
        targetRotY: 0.34,
        startRotY: -1.74,
        parts: [
          // Maestro coat & flowing tails
          { kind: 'box', u: 0.0, v: -0.32, dz: 0.08, scale: [0.38, 0.44, 0.22], mat: 'darkWood' },
          { kind: 'cone', u: -0.14, v: -0.52, dz: -0.12, scale: [0.24, 0.38, 0.14], rot: [0, 0, 2.85], mat: 'darkWood' },
          { kind: 'cone', u: 0.14, v: -0.52, dz: 0.12, scale: [0.24, 0.38, 0.14], rot: [0, 0, -2.85], mat: 'wood' },
          // Upright torso & sculpted head with tall conductor's top hat
          { kind: 'capsule', u: 0.0, v: 0.06, dz: -0.10, scale: [0.22, 0.42, 0.20], mat: 'wood' },
          { kind: 'sphere', u: 0.0, v: 0.42, dz: 0.12, scale: [0.22, 0.22, 0.20], mat: 'darkWood' },
          { kind: 'box', u: 0.0, v: 0.56, dz: -0.08, scale: [0.30, 0.05, 0.26], mat: 'brass' },
          { kind: 'cylinder', u: 0.0, v: 0.69, dz: 0.08, scale: [0.20, 0.24, 0.20], mat: 'darkWood' },
          // Raised conducting arm & gleaming brass baton
          { kind: 'capsule', u: 0.24, v: 0.24, dz: 0.16, scale: [0.08, 0.32, 0.08], rot: [0, 0, -0.82], mat: 'wood' },
          { kind: 'cylinder', u: 0.48, v: 0.44, dz: -0.14, scale: [0.025, 0.44, 0.025], rot: [0, 0, -0.68], mat: 'brass' },
          // Sweeping left gesture arm
          { kind: 'capsule', u: -0.24, v: 0.14, dz: -0.16, scale: [0.08, 0.28, 0.08], rot: [0, 0, 1.05], mat: 'wood' },
        ],
      },
      {
        id: 'sp5_celestial_phoenix',
        label: 'Celestial Phoenix',
        pivot: [0.0, 1.38, STAGE.PUPPET_Z - 0.06],
        targetRotY: -0.24,
        startRotY: 1.88,
        wingFlap: {
          periodSec: 3.4,
          amplitude: 0.22,
          leftPivot: [-0.14, 0.14],
          rightPivot: [0.14, 0.14],
        },
        parts: [
          // Phoenix core body, arched neck, crested head & fanned brass tail
          { kind: 'sphere', u: 0.0, v: -0.02, dz: 0.08, scale: [0.26, 0.32, 0.24], mat: 'wood' },
          { kind: 'capsule', u: 0.0, v: 0.26, dz: -0.10, scale: [0.10, 0.28, 0.10], mat: 'wood' },
          { kind: 'sphere', u: 0.02, v: 0.44, dz: 0.12, scale: [0.17, 0.16, 0.16], mat: 'darkWood' },
          { kind: 'cone', u: 0.17, v: 0.44, dz: -0.14, scale: [0.07, 0.18, 0.07], rot: [0, 0, -1.55], mat: 'brass' },
          { kind: 'cone', u: -0.06, v: 0.60, dz: 0.16, scale: [0.09, 0.24, 0.08], rot: [0, 0, 0.42], mat: 'brass' },
          // Articulated flapping left & right symphony wings
          { kind: 'cone', u: -0.36, v: 0.26, dz: -0.14, scale: [0.34, 0.58, 0.14], rot: [0, 0, 0.90], mat: 'darkWood', wingSide: 'left' },
          { kind: 'cone', u: -0.48, v: 0.06, dz: 0.16, scale: [0.26, 0.46, 0.12], rot: [0, 0, 1.32], mat: 'wood', wingSide: 'left' },
          { kind: 'cone', u: 0.36, v: 0.26, dz: 0.14, scale: [0.34, 0.58, 0.14], rot: [0, 0, -0.90], mat: 'darkWood', wingSide: 'right' },
          { kind: 'cone', u: 0.48, v: 0.06, dz: -0.16, scale: [0.26, 0.46, 0.12], rot: [0, 0, -1.32], mat: 'wood', wingSide: 'right' },
          // Radiant tail plumes
          { kind: 'cone', u: -0.12, v: -0.38, dz: 0.14, scale: [0.14, 0.42, 0.10], rot: [0, 0, 2.86], mat: 'brass' },
          { kind: 'cone', u: 0.0, v: -0.46, dz: -0.14, scale: [0.16, 0.48, 0.10], rot: [0, 0, Math.PI], mat: 'darkWood' },
          { kind: 'cone', u: 0.12, v: -0.38, dz: 0.14, scale: [0.14, 0.42, 0.10], rot: [0, 0, -2.86], mat: 'brass' },
        ],
      },
      {
        id: 'sp5_clockwork_lyre',
        label: 'Clockwork Lyre',
        pivot: [0.88, 1.18, STAGE.PUPPET_Z + 0.06],
        targetRotY: -0.34,
        startRotY: 1.66,
        parts: [
          // Ornate orchestral lyre frame with twin curved arms & brass star crest
          { kind: 'box', u: 0.0, v: -0.36, dz: 0.08, scale: [0.46, 0.24, 0.22], mat: 'darkWood' },
          { kind: 'capsule', u: -0.22, v: 0.04, dz: -0.12, scale: [0.10, 0.62, 0.10], rot: [0, 0, 0.16], mat: 'wood' },
          { kind: 'capsule', u: 0.22, v: 0.04, dz: 0.12, scale: [0.10, 0.62, 0.10], rot: [0, 0, -0.16], mat: 'wood' },
          { kind: 'box', u: 0.0, v: 0.36, dz: -0.14, scale: [0.56, 0.09, 0.14], mat: 'brass' },
          { kind: 'cylinder', u: -0.09, v: 0.04, dz: 0.14, scale: [0.02, 0.56, 0.02], mat: 'brass' },
          { kind: 'cylinder', u: 0.0, v: 0.04, dz: -0.14, scale: [0.02, 0.56, 0.02], mat: 'brass' },
          { kind: 'cylinder', u: 0.09, v: 0.04, dz: 0.14, scale: [0.02, 0.56, 0.02], mat: 'brass' },
          { kind: 'gear', u: 0.0, v: 0.58, dz: 0.12, scale: [0.30, 0.30, 0.10], mat: 'brass' },
        ],
      },
    ],
    // Overhead rotating celestial symphony astrolabe wheel
    movingPiece: {
      pivot: [0.0, 2.02, STAGE.PUPPET_Z - 0.20],
      axis: 'z',
      mode: 'spin',
      direction: 1,
      initialPhase: 0.4,
      periodSec: 18.0,
      amplitude: 1.0,
      parts: [
        { kind: 'gear', u: 0, v: 0, dz: 0, scale: [0.58, 0.58, 0.10], mat: 'brass' },
      ],
    },
    // Subtle swinging symphony metronome pendulum behind the phoenix
    extraMovingPieces: [
      {
        pivot: [0.0, 2.22, STAGE.PUPPET_Z - 0.24],
        axis: 'z',
        mode: 'oscillate',
        initialPhase: 0.7,
        periodSec: 5.6,
        amplitude: 0.18,
        parts: [
          { kind: 'cylinder', u: 0, v: -0.28, dz: 0, scale: [0.024, 0.54, 0.024], mat: 'brass' },
          { kind: 'sphere', u: 0, v: -0.56, dz: 0.02, scale: [0.13, 0.13, 0.10], mat: 'brass' },
        ],
      },
    ],
  },
];

export interface PuppetMaterials {
  wood: THREE.MeshPhysicalMaterial;
  darkWood: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshPhysicalMaterial;
  highlightBrass: THREE.MeshPhysicalMaterial;
}

function createClockworkGearGeometry(teeth = 10): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const outerR = 0.5;
  const rootR = 0.395;
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.76;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  // Central axle bore hole
  const hubHole = new THREE.Path();
  hubHole.absarc(0, 0, 0.085, 0, Math.PI * 2, true);
  shape.holes.push(hubHole);

  // 5 spoked cutouts so crisp light shines through the rotating clockwork gear
  const spokes = 5;
  const innerCutR = 0.145;
  const outerCutR = 0.315;
  const spokeStep = (Math.PI * 2) / spokes;
  for (let s = 0; s < spokes; s++) {
    const sa0 = s * spokeStep + 0.19;
    const sa1 = (s + 1) * spokeStep - 0.19;
    const hole = new THREE.Path();
    const arcSegs = 6;
    hole.moveTo(Math.cos(sa0) * innerCutR, Math.sin(sa0) * innerCutR);
    for (let k = 0; k <= arcSegs; k++) {
      const a = sa0 + ((sa1 - sa0) * k) / arcSegs;
      hole.lineTo(Math.cos(a) * outerCutR, Math.sin(a) * outerCutR);
    }
    for (let k = arcSegs; k >= 0; k--) {
      const a = sa0 + ((sa1 - sa0) * k) / arcSegs;
      hole.lineTo(Math.cos(a) * innerCutR, Math.sin(a) * innerCutR);
    }
    hole.closePath();
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geom.center();
  return geom;
}

function createPrimitiveGeometry(kind: PuppetPartDef['kind']): THREE.BufferGeometry {
  switch (kind) {
    case 'sphere':
      return new THREE.SphereGeometry(0.5, 44, 32);
    case 'box':
      return new RoundedBoxGeometry(1, 1, 1, 4, 0.085);
    case 'cylinder':
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 32);
    case 'cone':
      return new THREE.ConeGeometry(0.5, 1, 36);
    case 'capsule':
      return new THREE.CapsuleGeometry(0.5, 1.0, 18, 28);
    case 'torus':
      return new THREE.TorusGeometry(0.42, 0.14, 22, 44);
    case 'gear':
      return createClockworkGearGeometry(10);
  }
}

const geomCache = new Map<string, THREE.BufferGeometry>();
function getCachedGeometry(kind: PuppetPartDef['kind']): THREE.BufferGeometry {
  let g = geomCache.get(kind);
  if (!g) {
    g = createPrimitiveGeometry(kind);
    geomCache.set(kind, g);
  }
  return g;
}

const ferruleGeom = new THREE.CylinderGeometry(0.017, 0.022, 0.032, 16);
const gimbalRingGeom = new THREE.TorusGeometry(0.062, 0.01, 12, 28);
const wireEyeletGeom = new THREE.TorusGeometry(0.024, 0.0055, 10, 20);
const upAxis = new THREE.Vector3(0, 1, 0);

export interface BuiltPuppetAssembly {
  root: THREE.Group;
  inner: THREE.Group;
  wireGroup: THREE.Group;
  ringIndicator: THREE.Mesh;
  hatSocket: THREE.Group;
  scarfSocket: THREE.Group;
  wingLeftGroup?: THREE.Group;
  wingRightGroup?: THREE.Group;
  wingFlap?: WingFlapConfig;
}

/**
 * Builds a 3D sculptural rod-and-blob puppet assembly whose depth-offset parts
 * project cleanly along spotlight rays at the target pose. Supports articulated
 * flapping wings and decorative hat/scarf wardrobe sockets.
 */
export function buildPuppetAssembly(
  def: PuppetAssemblyDef,
  targetLightY: number,
  materials: PuppetMaterials
): BuiltPuppetAssembly {
  const root = new THREE.Group();
  root.name = def.id;
  root.position.set(def.pivot[0], def.pivot[1], def.pivot[2]);
  if (def.tiltX) root.rotation.x = def.tiltX;

  const inner = new THREE.Group();
  inner.rotation.y = -def.targetRotY;
  root.add(inner);

  const L = new THREE.Vector3(0, targetLightY, STAGE.LIGHT_Z);
  const P = new THREE.Vector3(def.pivot[0], def.pivot[1], def.pivot[2]);
  const rodGeom = getCachedGeometry('cylinder');

  // Machined antique brass central gimbal hub with decorative equatorial ring
  const hub = new THREE.Mesh(getCachedGeometry('sphere'), materials.brass);
  hub.scale.set(0.088, 0.088, 0.088);
  hub.castShadow = true;
  hub.receiveShadow = true;
  inner.add(hub);

  const gimbalRing = new THREE.Mesh(gimbalRingGeom, materials.brass);
  gimbalRing.rotation.x = Math.PI / 2;
  gimbalRing.castShadow = false;
  inner.add(gimbalRing);

  const wireEyelet = new THREE.Mesh(wireEyeletGeom, materials.brass);
  wireEyelet.position.set(0, 0.062, 0);
  wireEyelet.castShadow = false;
  inner.add(wireEyelet);

  // Selection ring indicator around the pivot (visible in multi-object levels)
  const ringIndicator = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.016, 14, 36),
    materials.highlightBrass
  );
  ringIndicator.rotation.x = Math.PI / 2;
  ringIndicator.position.y = -0.78;
  ringIndicator.visible = false;
  ringIndicator.castShadow = false;
  root.add(ringIndicator);

  // Optional articulated flapping wing pivot groups
  let wingLeftGroup: THREE.Group | undefined;
  let wingRightGroup: THREE.Group | undefined;
  if (def.wingFlap) {
    wingLeftGroup = new THREE.Group();
    wingLeftGroup.position.set(def.wingFlap.leftPivot[0], def.wingFlap.leftPivot[1], 0);
    inner.add(wingLeftGroup);

    wingRightGroup = new THREE.Group();
    wingRightGroup.position.set(def.wingFlap.rightPivot[0], def.wingFlap.rightPivot[1], 0);
    inner.add(wingRightGroup);

    // Ornate brass wing-hinge joints with bevel rings
    for (const wg of [wingLeftGroup, wingRightGroup]) {
      const hinge = new THREE.Mesh(getCachedGeometry('sphere'), materials.brass);
      hinge.scale.set(0.062, 0.062, 0.062);
      hinge.castShadow = false;
      wg.add(hinge);

      const hingeCollar = new THREE.Mesh(wireEyeletGeom, materials.brass);
      hingeCollar.scale.set(1.4, 1.4, 1.4);
      hingeCollar.castShadow = false;
      wg.add(hingeCollar);
    }
  }

  let maxPartY = 0.25;
  let hatX = 0;

  if (def.customParts && def.customParts.length > 0) {
    const builtCustom = buildCustomPuppetPartsGroup(def.customParts, materials, {
      scaleFactor: def.customScale ?? 1.0,
      puppetId: def.id,
    });
    inner.add(builtCustom.group);
    maxPartY = builtCustom.maxY;
    hatX = builtCustom.hatX;
  } else {
    for (const part of def.parts) {
      const Q = new THREE.Vector3(P.x + part.u, P.y + part.v, P.z);
      const denom = P.z - L.z;
      const t = (P.z + part.dz - L.z) / denom;
      const W = new THREE.Vector3().copy(L).addScaledVector(Q.clone().sub(L), t);
      const localPos = W.sub(P);

      if (localPos.y + part.scale[1] * 0.45 > maxPartY) {
        maxPartY = localPos.y + part.scale[1] * 0.45;
        hatX = THREE.MathUtils.clamp(localPos.x, -0.35, 0.35);
      }

      const mat =
        part.mat === 'brass'
          ? materials.brass
          : part.mat === 'darkWood'
          ? materials.darkWood
          : materials.wood;

      const mesh = new THREE.Mesh(getCachedGeometry(part.kind), mat);
      mesh.scale.set(part.scale[0] * t, part.scale[1] * t, part.scale[2] * t);
      if (part.rot) {
        mesh.rotation.set(part.rot[0], part.rot[1], part.rot[2]);
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.puppetId = def.id;

      let parentGroup: THREE.Group = inner;
      let relPos = localPos.clone();
      if (part.wingSide === 'left' && wingLeftGroup) {
        parentGroup = wingLeftGroup;
        relPos.sub(wingLeftGroup.position);
      } else if (part.wingSide === 'right' && wingRightGroup) {
        parentGroup = wingRightGroup;
        relPos.sub(wingRightGroup.position);
      }

      mesh.position.copy(relPos);
      parentGroup.add(mesh);

      // Connect piece to its parent joint with a slender antique brass rod + machined ferrules
      const dist = relPos.length();
      if (dist > 0.14) {
        const dir = relPos.clone().normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(upAxis, dir);

        const rod = new THREE.Mesh(rodGeom, materials.brass);
        rod.position.copy(relPos).multiplyScalar(0.5);
        rod.scale.set(0.014, dist, 0.014);
        rod.quaternion.copy(quat);
        rod.castShadow = false;
        parentGroup.add(rod);

        // Machined brass collar near the hub & near the piece attachment
        const hubCollar = new THREE.Mesh(ferruleGeom, materials.brass);
        hubCollar.position.copy(dir).multiplyScalar(Math.min(0.068, dist * 0.28));
        hubCollar.quaternion.copy(quat);
        hubCollar.castShadow = false;
        parentGroup.add(hubCollar);

        if (dist > 0.24) {
          const endCollar = new THREE.Mesh(ferruleGeom, materials.brass);
          endCollar.position.copy(dir).multiplyScalar(dist * 0.78);
          endCollar.quaternion.copy(quat);
          endCollar.scale.set(0.85, 0.85, 0.85);
          endCollar.castShadow = false;
          parentGroup.add(endCollar);
        }
      }
    }
  }

  // Wardrobe attachment sockets (hats perch atop the puppet, scarves drape the central hub)
  const hatSocket = new THREE.Group();
  hatSocket.name = 'hat_socket';
  hatSocket.position.set(hatX, Math.min(0.92, maxPartY + 0.02), 0.04);
  inner.add(hatSocket);

  const scarfSocket = new THREE.Group();
  scarfSocket.name = 'scarf_socket';
  scarfSocket.position.set(0, -0.02, 0.02);
  inner.add(scarfSocket);

  // Slender vertical suspension wire rising into the theatre flies + brass counterweight bead
  const wireGroup = new THREE.Group();
  wireGroup.name = 'puppet_wire_group';
  const wire = new THREE.Mesh(rodGeom, materials.brass);
  wire.position.set(0, 1.35, 0);
  wire.scale.set(0.0075, 2.7, 0.0075);
  wire.castShadow = false;
  wireGroup.add(wire);

  const wireBead = new THREE.Mesh(ferruleGeom, materials.brass);
  wireBead.position.set(0, 0.85, 0);
  wireBead.scale.set(0.7, 1.1, 0.7);
  wireBead.castShadow = false;
  wireGroup.add(wireBead);
  root.add(wireGroup);

  return {
    root,
    inner,
    wireGroup,
    ringIndicator,
    hatSocket,
    scarfSocket,
    wingLeftGroup,
    wingRightGroup,
    wingFlap: def.wingFlap,
  };
}

export function buildMovingPieceGroup(
  def: NonNullable<LevelConfig['movingPiece']>,
  targetLightY: number,
  materials: PuppetMaterials
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'moving_clockwork_piece';
  root.position.set(def.pivot[0], def.pivot[1], def.pivot[2]);

  const L = new THREE.Vector3(0, targetLightY, STAGE.LIGHT_Z);
  const P = new THREE.Vector3(def.pivot[0], def.pivot[1], def.pivot[2]);
  const rodGeom = getCachedGeometry('cylinder');

  // Clockwork brass axle hub
  const axleHub = new THREE.Mesh(gimbalRingGeom, materials.brass);
  axleHub.castShadow = false;
  root.add(axleHub);

  for (const part of def.parts) {
    const Q = new THREE.Vector3(P.x + part.u, P.y + part.v, P.z);
    const t = (P.z + part.dz - L.z) / (P.z - L.z);
    const W = new THREE.Vector3().copy(L).addScaledVector(Q.clone().sub(L), t);
    const localPos = W.sub(P);

    const mat =
      part.mat === 'brass'
        ? materials.brass
        : part.mat === 'darkWood'
        ? materials.darkWood
        : materials.wood;

    const mesh = new THREE.Mesh(getCachedGeometry(part.kind), mat);
    mesh.position.copy(localPos);
    mesh.scale.set(part.scale[0] * t, part.scale[1] * t, part.scale[2] * t);
    if (part.rot) {
      mesh.rotation.set(part.rot[0], part.rot[1], part.rot[2]);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    const dist = localPos.length();
    if (dist > 0.1) {
      const dir = localPos.clone().normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(upAxis, dir);

      const rod = new THREE.Mesh(rodGeom, materials.brass);
      rod.position.copy(localPos).multiplyScalar(0.5);
      rod.scale.set(0.016, dist, 0.016);
      rod.quaternion.copy(quat);
      rod.castShadow = false;
      root.add(rod);

      const collar = new THREE.Mesh(ferruleGeom, materials.brass);
      collar.position.copy(dir).multiplyScalar(Math.min(0.07, dist * 0.3));
      collar.quaternion.copy(quat);
      collar.castShadow = false;
      root.add(collar);
    }
  }

  return root;
}

export interface StoryPuppetCatalogEntry {
  id: StoryPuppetShapeId;
  name: string;
  parts: PuppetPartDef[];
}

export const STORY_PUPPET_CATALOG: StoryPuppetCatalogEntry[] = [
  { id: 'rabbit', name: 'Moon Rabbit', parts: PARTS_RABBIT },
  { id: 'fox', name: 'Woodland Fox', parts: PARTS_FOX },
  { id: 'swan', name: 'Crescent Swan', parts: PARTS_SWAN },
  { id: 'stag', name: 'Antlered Stag', parts: PARTS_STAG },
  { id: 'castle', name: 'Storybook Castle', parts: PARTS_CASTLE },
  { id: 'owl', name: 'Clockwork Owl', parts: PARTS_OWL_BODY },
  { id: 'raven', name: 'Perched Raven', parts: PARTS_RAVEN },
  { id: 'mushroom', name: 'Toadstool Cottage', parts: PARTS_MUSHROOM },
  { id: 'teapot', name: 'Parlour Teapot', parts: PARTS_TEAPOT },
  { id: 'bird', name: 'Dancing Songbird', parts: PARTS_BIRD_BODY },
  { id: 'dragon_head', name: 'Sovereign Dragon', parts: FINALE_DRAGON_HEAD },
  { id: 'peacock', name: 'Royal Peacock', parts: PARTS_PEACOCK_BODY },
  { id: 'steed', name: 'Royal Steed', parts: PARTS_STEED },
  { id: 'whale', name: 'Starlit Whale', parts: PARTS_WHALE_FRONT },
  { id: 'airship', name: 'Brass Dirigible', parts: PARTS_AIRSHIP_HULL },
  { id: 'crown', name: 'Sovereign Crown', parts: PARTS_CROWN_MAIN },
];

export function buildStoryPuppetDefs(
  configs: StoryPuppetConfig[],
  customPuppets: CustomPuppetDef[] = []
): PuppetAssemblyDef[] {
  const count = Math.max(1, Math.min(3, configs.length));
  const pivotsByCount: Record<number, Array<[number, number, number]>> = {
    1: [[0, 1.25, STAGE.PUPPET_Z]],
    2: [
      [-0.48, 1.24, STAGE.PUPPET_Z + 0.08],
      [0.48, 1.24, STAGE.PUPPET_Z - 0.1],
    ],
    3: [
      [-0.68, 1.23, STAGE.PUPPET_Z + 0.1],
      [0.0, 1.27, STAGE.PUPPET_Z],
      [0.68, 1.23, STAGE.PUPPET_Z - 0.12],
    ],
  };
  const scaleFactor = count === 1 ? 1.0 : count === 2 ? 0.84 : 0.72;
  const pivots = pivotsByCount[count];

  return configs.slice(0, count).map((cfg, idx) => {
    const customMatch = cfg.customPuppetId
      ? customPuppets.find((cp) => cp.id === cfg.customPuppetId)
      : undefined;
    if (customMatch && customMatch.parts.length > 0) {
      return {
        id: `story_puppet_${idx}_custom_${customMatch.id}`,
        label: cfg.label || customMatch.name,
        pivot: pivots[idx],
        targetRotY: 0,
        startRotY: idx === 0 ? -0.25 : idx === 1 ? 0.25 : 0,
        parts: [],
        customParts: customMatch.parts,
        customScale: scaleFactor,
      };
    }

    const entry = STORY_PUPPET_CATALOG.find((e) => e.id === cfg.shapeId) ?? STORY_PUPPET_CATALOG[0];
    const parts = scaleFactor < 0.99 ? scaleParts(entry.parts, scaleFactor) : entry.parts;
    return {
      id: `story_puppet_${idx}_${cfg.shapeId}`,
      label: cfg.label || entry.name,
      pivot: pivots[idx],
      targetRotY: 0,
      startRotY: idx === 0 ? -0.25 : idx === 1 ? 0.25 : 0,
      parts,
    };
  });
}
