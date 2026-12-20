import * as THREE from 'three';
import { STAGE } from './levels';

export type TimeAttackObstacleKind = 'cloud' | 'pendulum' | 'prop';

export interface TimeAttackObstacleDef {
  kind: TimeAttackObstacleKind;
  label: string;
  /** Period of one full sweep/oscillation in seconds */
  periodSec: number;
  /** Horizontal travel amplitude or swing angle amplitude */
  amplitude: number;
  /** Vertical world position */
  y: number;
  /** Z depth between spotlight and paper screen */
  z: number;
  /** Initial phase offset in radians */
  phase: number;
  /** Uniform scale multiplier */
  scale: number;
}

export interface TimeAttackStageSpec {
  /** Index into LEVELS[] */
  levelIndex: number;
  /** Tighter countdown time limit for Time Attack */
  timeLimitSec: number;
  /** Moving shadow obstacles active during this stage */
  obstacles: TimeAttackObstacleDef[];
}

export interface ActiveTimeAttackObstacle {
  def: TimeAttackObstacleDef;
  group: THREE.Group;
  phase: number;
  /** Normalized proximity to the central shadow zone [0..1] where 1 = directly occluding */
  occlusionFactor: number;
}

/**
 * Curated 5-Act Time Attack Challenge gauntlet with escalating moving shadow
 * obstacles and shrinking spotlight countdown timers.
 */
export const TIME_ATTACK_GAUNTLET: TimeAttackStageSpec[] = [
  {
    levelIndex: 0, // The Moon Rabbit
    timeLimitSec: 30,
    obstacles: [
      {
        kind: 'cloud',
        label: 'Drifting Paper Cloud',
        periodSec: 7.2,
        amplitude: 2.35,
        y: 1.52,
        z: STAGE.PUPPET_Z + 0.34,
        phase: 1.15,
        scale: 0.92,
      },
    ],
  },
  {
    levelIndex: 2, // The Woodland Fox
    timeLimitSec: 32,
    obstacles: [
      {
        kind: 'pendulum',
        label: 'Swinging Brass Pendulum',
        periodSec: 5.8,
        amplitude: 0.72,
        y: 2.72,
        z: STAGE.PUPPET_Z + 0.36,
        phase: 0.95,
        scale: 1.0,
      },
    ],
  },
  {
    levelIndex: 10, // The Dancing Bird (2 puppets)
    timeLimitSec: 38,
    obstacles: [
      {
        kind: 'prop',
        label: 'Sliding Stage Flat',
        periodSec: 6.4,
        amplitude: 2.45,
        y: 1.02,
        z: STAGE.PUPPET_Z + 0.38,
        phase: 1.4,
        scale: 0.96,
      },
    ],
  },
  {
    levelIndex: 12, // The Clockwork Owl
    timeLimitSec: 36,
    obstacles: [
      {
        kind: 'cloud',
        label: 'Drifting Paper Cloud',
        periodSec: 6.2,
        amplitude: 2.45,
        y: 1.64,
        z: STAGE.PUPPET_Z + 0.34,
        phase: 0.6,
        scale: 0.88,
      },
      {
        kind: 'pendulum',
        label: 'Swinging Brass Pendulum',
        periodSec: 5.2,
        amplitude: 0.68,
        y: 2.75,
        z: STAGE.PUPPET_Z + 0.44,
        phase: 2.3,
        scale: 0.9,
      },
    ],
  },
  {
    levelIndex: 11, // The Sky Dragon (2 puppets finale)
    timeLimitSec: 42,
    obstacles: [
      {
        kind: 'cloud',
        label: 'Storm Paper Cloud',
        periodSec: 5.6,
        amplitude: 2.5,
        y: 1.72,
        z: STAGE.PUPPET_Z + 0.34,
        phase: 1.25,
        scale: 0.92,
      },
      {
        kind: 'prop',
        label: 'Sliding Wing Prop',
        periodSec: 6.8,
        amplitude: 2.55,
        y: 0.88,
        z: STAGE.PUPPET_Z + 0.42,
        phase: 2.8,
        scale: 0.92,
      },
    ],
  },
];

export function computeTimeAttackActScore(
  stageIndex: number,
  timeRemainingSec: number,
  timeLimitSec: number
): number {
  const base = 1000 + stageIndex * 250;
  const timeBonus = Math.round(Math.max(0, timeRemainingSec) * 45);
  const speedRatio = Math.max(0, Math.min(1, timeRemainingSec / Math.max(1, timeLimitSec)));
  const speedBonus = speedRatio >= 0.45 ? 350 : speedRatio >= 0.25 ? 150 : 0;
  return base + timeBonus + speedBonus;
}

/**
 * Builds a 3D theatrical moving shadow obstacle (paper cloud, brass pendulum, or sliding stage prop)
 * that casts real shadows onto the backdrop and participates in ShadowMatcher occlusion.
 */
export function buildTimeAttackObstacle(def: TimeAttackObstacleDef): ActiveTimeAttackObstacle {
  const group = new THREE.Group();
  group.position.set(0, def.y, def.z);
  group.scale.setScalar(def.scale);

  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xd9c39e,
    roughness: 0.88,
    metalness: 0.04,
  });
  const darkPaperMat = new THREE.MeshStandardMaterial({
    color: 0x3b2419,
    roughness: 0.78,
    metalness: 0.1,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe3b44c,
    roughness: 0.3,
    metalness: 0.88,
  });

  if (def.kind === 'cloud') {
    // Layered scalloped paper-theatre cloud suspended by thin brass wires
    const puffs: Array<[number, number, number, number]> = [
      [0, 0.02, 0, 0.24],
      [-0.22, -0.04, 0.015, 0.18],
      [0.22, -0.04, -0.015, 0.19],
      [-0.1, 0.11, 0.01, 0.16],
      [0.12, 0.1, -0.01, 0.15],
    ];
    for (const [px, py, pz, r] of puffs) {
      const puff = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.045, 18), paperMat);
      puff.rotation.x = Math.PI / 2;
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      puff.receiveShadow = false;
      group.add(puff);
    }
    // Flat bottom cloud base
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.048), paperMat);
    base.position.set(0, -0.07, 0);
    base.castShadow = true;
    group.add(base);

    // Delicate suspension wire up to fly-rail (non-shadow-casting)
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.8, 6), brassMat);
    wire.position.set(0, 0.95, 0);
    wire.castShadow = false;
    group.add(wire);
  } else if (def.kind === 'pendulum') {
    // Ornate swinging brass pendulum hanging from top proscenium
    const pivotCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), brassMat);
    pivotCap.rotation.x = Math.PI / 2;
    pivotCap.castShadow = false;
    group.add(pivotCap);

    const rodLen = 1.48;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, rodLen, 10), brassMat);
    rod.position.set(0, -rodLen * 0.5, 0);
    rod.castShadow = true;
    group.add(rod);

    // Ornate crescent/sunburst brass pendulum bob
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), darkPaperMat);
    bob.rotation.x = Math.PI / 2;
    bob.position.set(0, -rodLen, 0);
    bob.castShadow = true;
    group.add(bob);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 10, 28), brassMat);
    rim.position.set(0, -rodLen, 0);
    rim.castShadow = true;
    group.add(rim);
  } else {
    // Sliding stage prop: ornate paper-cutout theatre spire / balustrade flat
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.045), darkPaperMat);
    panel.position.set(0, 0, 0);
    panel.castShadow = true;
    group.add(panel);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.36, 4), darkPaperMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 0.52, 0);
    spire.castShadow = true;
    group.add(spire);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.06), brassMat);
    trim.position.set(0, -0.34, 0);
    trim.castShadow = true;
    group.add(trim);
  }

  return {
    def,
    group,
    phase: def.phase,
    occlusionFactor: 0,
  };
}

/**
 * Advances a Time Attack moving obstacle and returns its normalized center-occlusion factor [0..1].
 */
export function updateTimeAttackObstacle(obs: ActiveTimeAttackObstacle, dt: number): number {
  obs.phase += (dt / obs.def.periodSec) * Math.PI * 2;
  const s = Math.sin(obs.phase);

  if (obs.def.kind === 'pendulum') {
    const angle = s * obs.def.amplitude;
    obs.group.rotation.z = angle;
    // Pendulum bob is at center when angle is near 0
    const normCenter = 1 - Math.min(1, Math.abs(angle) / Math.max(0.15, obs.def.amplitude * 0.42));
    obs.occlusionFactor = normCenter;
  } else if (obs.def.kind === 'cloud') {
    const x = s * obs.def.amplitude;
    const bob = Math.cos(obs.phase * 2) * 0.06;
    obs.group.position.x = x;
    obs.group.position.y = obs.def.y + bob;
    const normCenter = 1 - Math.min(1, Math.abs(x) / 0.92);
    obs.occlusionFactor = normCenter;
  } else {
    // Sliding stage prop glides smoothly from wing into center-edge and back
    const x = s * obs.def.amplitude;
    obs.group.position.x = x;
    const normCenter = 1 - Math.min(1, Math.abs(x) / 0.88);
    obs.occlusionFactor = normCenter;
  }

  return obs.occlusionFactor;
}
