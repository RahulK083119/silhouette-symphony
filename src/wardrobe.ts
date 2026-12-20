import * as THREE from 'three';
import { HatId, InstrumentId, ScarfId } from './types';

export interface HatCatalogItem {
  id: HatId;
  name: string;
  description: string;
  unlockActsRequired: number;
  swatchColor: string;
}

export interface ScarfCatalogItem {
  id: ScarfId;
  name: string;
  description: string;
  unlockActsRequired: number;
  swatchColor: string;
}

export const HAT_CATALOG: HatCatalogItem[] = [
  {
    id: 'none',
    name: 'Bare Wood',
    description: 'Classic unadorned carved marionette.',
    unlockActsRequired: 0,
    swatchColor: '#6b4226',
  },
  {
    id: 'beret',
    name: 'Velvet Beret',
    description: 'Crimson Parisian puppeteer beret.',
    unlockActsRequired: 0,
    swatchColor: '#9c1c2c',
  },
  {
    id: 'phantom_mask',
    name: 'Phantom Half-Mask',
    description: 'Porcelain opera half-mask with gold filigree.',
    unlockActsRequired: 1,
    swatchColor: '#ebe0cc',
  },
  {
    id: 'tophat',
    name: 'Silk Top Hat',
    description: 'Victorian stage magician cylinder.',
    unlockActsRequired: 2,
    swatchColor: '#242028',
  },
  {
    id: 'jester',
    name: 'Jester Cap',
    description: 'Three-pointed gilded court motley with bells.',
    unlockActsRequired: 4,
    swatchColor: '#c92a42',
  },
  {
    id: 'brass_monocle',
    name: 'Brass Monocle',
    description: 'Polished steampunk monocle with gold chain.',
    unlockActsRequired: 6,
    swatchColor: '#d9a441',
  },
  {
    id: 'wizard',
    name: 'Starlight Wizard',
    description: 'Midnight velvet spire dusted in gold.',
    unlockActsRequired: 12,
    swatchColor: '#26347a',
  },
  {
    id: 'starlight_crown',
    name: 'Starlight Crown',
    description: 'Celestial gilded tiara set with sapphires.',
    unlockActsRequired: 18,
    swatchColor: '#5c82e6',
  },
  {
    id: 'crown',
    name: 'Sovereign Crown',
    description: 'Gilded royal circlet with ruby gems.',
    unlockActsRequired: 26,
    swatchColor: '#e8b948',
  },
  {
    id: 'dragon_helm',
    name: 'Dragon Diadem',
    description: 'Horned golden crest of the grand finale.',
    unlockActsRequired: 36,
    swatchColor: '#ff9636',
  },
];

export const SCARF_CATALOG: ScarfCatalogItem[] = [
  {
    id: 'none',
    name: 'No Costume',
    description: 'Clean brass armature without drapery.',
    unlockActsRequired: 0,
    swatchColor: '#5c4632',
  },
  {
    id: 'crimson',
    name: 'Velvet Crimson Scarf',
    description: 'Plush theatre curtain silk with gold tassels.',
    unlockActsRequired: 0,
    swatchColor: '#a3162a',
  },
  {
    id: 'velvet_cape',
    name: 'Velvet Cape',
    description: 'Dramatic burgundy theatre cloak with gold clasp.',
    unlockActsRequired: 1,
    swatchColor: '#7d1226',
  },
  {
    id: 'gold',
    name: 'Golden Silk Sash',
    description: 'Luminous champagne ribbon from the royal box.',
    unlockActsRequired: 3,
    swatchColor: '#eab84a',
  },
  {
    id: 'clockwork_collar',
    name: 'Clockwork Collar',
    description: 'Brass filigree collar with spinning gears.',
    unlockActsRequired: 5,
    swatchColor: '#c98e32',
  },
  {
    id: 'emerald',
    name: 'Emerald Brocade',
    description: 'Deep woodland velvet clasped in brass.',
    unlockActsRequired: 10,
    swatchColor: '#19784d',
  },
  {
    id: 'harlequin_ruff',
    name: 'Harlequin Ruff',
    description: 'Pleated ivory & crimson Elizabethan neck ruff.',
    unlockActsRequired: 14,
    swatchColor: '#e8d8be',
  },
  {
    id: 'starlight',
    name: 'Starlight Shawl',
    description: 'Twinkling twilight indigo theatre drape.',
    unlockActsRequired: 20,
    swatchColor: '#4c3899',
  },
  {
    id: 'phoenix',
    name: 'Phoenix Sash',
    description: 'Flame-woven amber & scarlet silk.',
    unlockActsRequired: 32,
    swatchColor: '#e04f1f',
  },
];

export function isHatUnlocked(id: HatId, completedCount: number): boolean {
  const item = HAT_CATALOG.find((h) => h.id === id);
  return item ? completedCount >= item.unlockActsRequired : false;
}

export function isScarfUnlocked(id: ScarfId, completedCount: number): boolean {
  const item = SCARF_CATALOG.find((s) => s.id === id);
  return item ? completedCount >= item.unlockActsRequired : false;
}

export function getNewlyUnlockedItems(prevCompleted: number, nextCompleted: number): string[] {
  const unlocked: string[] = [];
  for (const h of HAT_CATALOG) {
    if (h.unlockActsRequired > prevCompleted && h.unlockActsRequired <= nextCompleted) {
      unlocked.push(`Hat: ${h.name}`);
    }
  }
  for (const s of SCARF_CATALOG) {
    if (s.unlockActsRequired > prevCompleted && s.unlockActsRequired <= nextCompleted) {
      unlocked.push(`Costume: ${s.name}`);
    }
  }
  return unlocked;
}

function makeFabricMat(color: number, sheenColor: number, roughness = 0.72): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.04,
    sheen: 0.9,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(sheenColor),
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
  });
}

function makeGoldMat(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xf0c256,
    roughness: 0.22,
    metalness: 0.9,
    envMapIntensity: 1.0,
  });
}

function disableShadowsRecursive(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });
}

/**
 * Builds a decorative 3D hat mesh group. All meshes have castShadow = false
 * so they adorn the wooden puppet in 3D without altering shadow-matching fairness.
 */
export function buildHatMesh(hatId: HatId): THREE.Group | null {
  if (hatId === 'none') return null;

  const group = new THREE.Group();
  group.name = `wardrobe_hat_${hatId}`;
  const gold = makeGoldMat();

  switch (hatId) {
    case 'beret': {
      const velvet = makeFabricMat(0x9a1829, 0xff5e72, 0.78);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), velvet);
      cap.scale.set(1.18, 0.44, 1.12);
      cap.position.set(0.02, 0.05, 0);
      cap.rotation.z = -0.18;
      group.add(cap);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 10, 22), gold);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.01;
      group.add(band);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.05, 8), velvet);
      stem.position.set(0.04, 0.12, 0);
      stem.rotation.z = -0.25;
      group.add(stem);
      break;
    }

    case 'tophat': {
      const satin = makeFabricMat(0x1f1b24, 0x6a5f78, 0.48);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.022, 24), satin);
      brim.position.y = 0.01;
      group.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.11, 0.24, 24), satin);
      crown.position.y = 0.13;
      group.add(crown);

      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.114, 0.045, 24), gold);
      ribbon.position.y = 0.045;
      group.add(ribbon);
      break;
    }

    case 'jester': {
      const crimson = makeFabricMat(0xb81f36, 0xff6b82, 0.72);
      const royal = makeFabricMat(0x28367a, 0x6c88ff, 0.72);
      const base = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 10, 22), gold);
      base.rotation.x = Math.PI / 2;
      base.position.y = 0.02;
      group.add(base);

      const horns: Array<{ rotZ: number; rotX: number; mat: THREE.Material }> = [
        { rotZ: 0.65, rotX: 0.15, mat: crimson },
        { rotZ: -0.65, rotX: 0.15, mat: royal },
        { rotZ: 0, rotX: -0.55, mat: crimson },
      ];
      for (const h of horns) {
        const pivot = new THREE.Group();
        pivot.position.y = 0.03;
        pivot.rotation.set(h.rotX, 0, h.rotZ);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 14), h.mat);
        cone.position.y = 0.12;
        pivot.add(cone);

        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), gold);
        bell.position.y = 0.25;
        pivot.add(bell);
        group.add(pivot);
      }
      break;
    }

    case 'wizard': {
      const indigo = makeFabricMat(0x202b68, 0x6e85ff, 0.68);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.018, 24), indigo);
      brim.position.y = 0.01;
      group.add(brim);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 20), indigo);
      cone.position.set(0.015, 0.18, 0);
      cone.rotation.z = -0.14;
      group.add(cone);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.016, 10, 22), gold);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.03;
      group.add(band);

      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), gold);
      star.position.set(0.06, 0.18, 0.085);
      group.add(star);
      break;
    }

    case 'crown': {
      const rubyMat = new THREE.MeshStandardMaterial({
        color: 0xd91c3c,
        emissive: 0x5c0615,
        emissiveIntensity: 0.65,
        roughness: 0.15,
        metalness: 0.35,
      });
      const velvet = makeFabricMat(0x7c1222, 0xe84860, 0.8);
      const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), velvet);
      cushion.scale.set(1, 0.6, 1);
      cushion.position.y = 0.07;
      group.add(cushion);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.085, 24, 1, true), gold);
      band.position.y = 0.045;
      group.add(band);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 8), gold);
        prong.position.set(Math.cos(ang) * 0.125, 0.12, Math.sin(ang) * 0.125);
        group.add(prong);

        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 0), rubyMat);
        gem.position.set(Math.cos(ang) * 0.132, 0.05, Math.sin(ang) * 0.132);
        group.add(gem);
      }
      break;
    }

    case 'phantom_mask': {
      const porcelain = new THREE.MeshPhysicalMaterial({
        color: 0xf4ecdc,
        roughness: 0.24,
        metalness: 0.05,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
        side: THREE.DoubleSide,
      });
      const velvet = makeFabricMat(0x7c1424, 0xd8465c, 0.72);
      // Curved theatrical half-mask shell
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 22, 16, -Math.PI * 0.12, Math.PI * 0.64, Math.PI * 0.22, Math.PI * 0.44),
        porcelain
      );
      shell.position.set(0.015, 0.04, 0.02);
      shell.rotation.y = Math.PI * 0.25;
      group.add(shell);

      // Golden filigree brow trim
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.011, 8, 22, Math.PI * 0.68), gold);
      trim.position.set(0.015, 0.068, 0.024);
      trim.rotation.x = Math.PI * 0.46;
      trim.rotation.z = -Math.PI * 0.08;
      group.add(trim);

      // Velvet ribbon tie wrapping around puppet crown
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.014, 8, 22), velvet);
      ribbon.rotation.x = Math.PI / 2;
      ribbon.position.y = 0.04;
      group.add(ribbon);
      break;
    }

    case 'brass_monocle': {
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: 0xd8f0ff,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 10, 22), gold);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.03;
      group.add(band);

      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 12, 24), gold);
      frame.position.set(0.068, 0.055, 0.122);
      frame.rotation.y = 0.25;
      group.add(frame);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.056, 20), lensMat);
      lens.position.set(0.068, 0.055, 0.124);
      lens.rotation.y = 0.25;
      group.add(lens);

      // Miniature brass side gear & dangling chain beads
      const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 10), gold);
      gear.rotation.x = Math.PI / 2;
      gear.position.set(0.125, 0.055, 0.105);
      group.add(gear);

      for (let i = 0; i < 4; i++) {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), gold);
        bead.position.set(0.122 + i * 0.005, 0.025 - i * 0.026, 0.098 - i * 0.01);
        group.add(bead);
      }
      break;
    }

    case 'starlight_crown': {
      const sapphire = new THREE.MeshStandardMaterial({
        color: 0x3b72ff,
        emissive: 0x1638a8,
        emissiveIntensity: 0.85,
        roughness: 0.14,
        metalness: 0.3,
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.016, 10, 26), gold);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.03;
      group.add(band);

      // Central crescent & star spire
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 10, 18, Math.PI * 1.35), gold);
      crescent.position.set(0, 0.135, 0.11);
      crescent.rotation.z = Math.PI * 0.85;
      group.add(crescent);

      const centerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), sapphire);
      centerStar.position.set(0, 0.14, 0.115);
      group.add(centerStar);

      // 5 celestial starlight rays around circlet
      for (let i = 0; i < 5; i++) {
        const ang = ((i - 2) / 5) * Math.PI * 1.4 + Math.PI * 0.5;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.085, 6), gold);
        spire.position.set(Math.cos(ang) * 0.13, 0.08, Math.sin(ang) * 0.13);
        group.add(spire);

        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), sapphire);
        gem.position.set(Math.cos(ang) * 0.132, 0.125, Math.sin(ang) * 0.132);
        group.add(gem);
      }
      break;
    }

    case 'dragon_helm': {
      const ember = new THREE.MeshStandardMaterial({
        color: 0xff6e24,
        emissive: 0xd93800,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.5,
      });
      const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 12, 24), gold);
      circlet.rotation.x = Math.PI / 2;
      circlet.position.y = 0.03;
      group.add(circlet);

      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.24, 12), gold);
        horn.position.set(side * 0.14, 0.13, -0.02);
        horn.rotation.z = -side * 0.45;
        horn.rotation.x = -0.25;
        group.add(horn);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), ember);
      gem.position.set(0, 0.09, 0.11);
      group.add(gem);
      break;
    }
  }

  disableShadowsRecursive(group);
  return group;
}

export interface ScarfRig {
  group: THREE.Group;
  tails: THREE.Object3D[];
  gears?: THREE.Object3D[];
}

/**
 * Builds a decorative 3D scarf, cape, or theatrical collar around the puppet's central hub,
 * with fluttering silk tails / billowing cape panels / spinning clockwork gears.
 * All meshes have castShadow = false to preserve shadow-matching fairness.
 */
export function buildScarfMesh(scarfId: ScarfId): ScarfRig | null {
  if (scarfId === 'none') return null;

  const group = new THREE.Group();
  group.name = `wardrobe_scarf_${scarfId}`;
  const gold = makeGoldMat();

  if (scarfId === 'velvet_cape') {
    const burgundy = makeFabricMat(0x7c1026, 0xe84866, 0.72);
    const lining = makeFabricMat(0xdca944, 0xfff0b2, 0.54);

    // High regal cape collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.08, 22, 1, true), burgundy);
    collar.position.y = 0.02;
    group.add(collar);

    // Ornate golden front clasp
    const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), gold);
    clasp.position.set(0, 0.01, 0.125);
    group.add(clasp);

    // Three overlapping billowing cape panels draped behind the puppet
    const tails: THREE.Object3D[] = [];
    const panelSpecs = [
      { x: 0, z: -0.1, w: 0.28, len: 0.44, rotY: 0 },
      { x: -0.11, z: -0.06, w: 0.16, len: 0.4, rotY: 0.42 },
      { x: 0.11, z: -0.06, w: 0.16, len: 0.4, rotY: -0.42 },
    ];
    for (const ps of panelSpecs) {
      const pivot = new THREE.Group();
      pivot.position.set(ps.x, 0.0, ps.z);
      pivot.rotation.y = ps.rotY;

      const outer = new THREE.Mesh(new THREE.BoxGeometry(ps.w, ps.len, 0.016), burgundy);
      outer.position.y = -ps.len * 0.5;
      pivot.add(outer);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(ps.w * 1.02, 0.032, 0.022), lining);
      trim.position.y = -ps.len - 0.01;
      pivot.add(trim);

      group.add(pivot);
      tails.push(pivot);
    }

    disableShadowsRecursive(group);
    return { group, tails };
  }

  if (scarfId === 'clockwork_collar') {
    const bronze = new THREE.MeshStandardMaterial({
      color: 0xb87a2e,
      roughness: 0.3,
      metalness: 0.88,
      envMapIntensity: 1.0,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 12, 26), bronze);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.014, 10, 24), gold);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.014;
    group.add(innerRing);

    const gears: THREE.Object3D[] = [];
    const gearSpecs: Array<[number, number, number, number]> = [
      [0, 0.008, 0.145, 0.046],
      [-0.12, 0.012, 0.075, 0.036],
      [0.12, 0.012, 0.075, 0.036],
    ];
    for (const [gx, gy, gz, rad] of gearSpecs) {
      const gearGroup = new THREE.Group();
      gearGroup.position.set(gx, gy, gz);
      gearGroup.rotation.x = Math.PI * 0.35;

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.014, 14), gold);
      disc.rotation.x = Math.PI / 2;
      gearGroup.add(disc);

      for (let t = 0; t < 8; t++) {
        const ang = (t / 8) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.014), bronze);
        tooth.position.set(Math.cos(ang) * (rad + 0.008), Math.sin(ang) * (rad + 0.008), 0);
        tooth.rotation.z = ang;
        gearGroup.add(tooth);
      }

      group.add(gearGroup);
      gears.push(gearGroup);
    }

    disableShadowsRecursive(group);
    return { group, tails: [], gears };
  }

  if (scarfId === 'harlequin_ruff') {
    const ivory = makeFabricMat(0xf0e4ce, 0xffffff, 0.66);
    const crimson = makeFabricMat(0xa6182c, 0xff6e82, 0.72);
    const pleatCount = 14;
    for (let i = 0; i < pleatCount; i++) {
      const ang = (i / pleatCount) * Math.PI * 2;
      const mat = i % 2 === 0 ? ivory : crimson;
      const pleat = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 8), mat);
      pleat.position.set(Math.cos(ang) * 0.125, 0.0, Math.sin(ang) * 0.125);
      pleat.rotation.z = Math.PI / 2;
      pleat.rotation.y = -ang;
      group.add(pleat);
    }
    const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 10, 24), gold);
    clasp.rotation.x = Math.PI / 2;
    clasp.position.y = 0.016;
    group.add(clasp);

    disableShadowsRecursive(group);
    return { group, tails: [] };
  }

  const palettes: Record<'crimson' | 'gold' | 'emerald' | 'starlight' | 'phoenix', { main: number; sheen: number; trim: number }> = {
    crimson: { main: 0x9e1628, sheen: 0xff6b7d, trim: 0xf2c65e },
    gold: { main: 0xdca538, sheen: 0xfff0b0, trim: 0xfff3c9 },
    emerald: { main: 0x166e46, sheen: 0x5ef0a8, trim: 0xe6be5c },
    starlight: { main: 0x3b2c82, sheen: 0xb39dff, trim: 0xffe48c },
    phoenix: { main: 0xd9431c, sheen: 0xffb347, trim: 0xffd766 },
  };

  const pal = palettes[scarfId];
  const fabric = makeFabricMat(pal.main, pal.sheen, 0.62);
  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trim,
    roughness: 0.28,
    metalness: 0.85,
    envMapIntensity: 0.9,
  });

  // Draped collar wrap
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.036, 12, 24), fabric);
  collar.rotation.x = Math.PI / 2 + 0.14;
  group.add(collar);

  // Brass / gold clasp knot
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), trimMat);
  knot.position.set(0.06, -0.02, 0.09);
  group.add(knot);

  // Two flowing silk tails that flutter dynamically
  const tails: THREE.Object3D[] = [];
  const tailConfigs = [
    { x: 0.08, z: 0.085, len: 0.34, width: 0.075, rotZ: 0.22 },
    { x: 0.03, z: 0.075, len: 0.26, width: 0.062, rotZ: -0.18 },
  ];

  for (const cfg of tailConfigs) {
    const tailPivot = new THREE.Group();
    tailPivot.position.set(cfg.x, -0.03, cfg.z);
    tailPivot.rotation.z = cfg.rotZ;

    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(cfg.width, cfg.len, 0.016), fabric);
    ribbon.position.y = -cfg.len * 0.5;
    tailPivot.add(ribbon);

    const fringe = new THREE.Mesh(new THREE.BoxGeometry(cfg.width * 1.05, 0.035, 0.02), trimMat);
    fringe.position.y = -cfg.len - 0.012;
    tailPivot.add(fringe);

    group.add(tailPivot);
    tails.push(tailPivot);
  }

  disableShadowsRecursive(group);
  return { group, tails };
}

export function updateScarfAnimation(rig: ScarfRig | null, elapsedTime: number, angVel: number): void {
  if (!rig) return;
  const flutterBoost = Math.min(0.45, Math.abs(angVel) * 0.08);
  rig.tails.forEach((tail, idx) => {
    const phase = elapsedTime * (2.6 + idx * 0.7) + idx * 1.4;
    tail.rotation.x = 0.12 + Math.sin(phase) * (0.1 + flutterBoost);
    tail.rotation.z = (idx === 0 ? 0.22 : -0.18) + Math.cos(phase * 0.8) * (0.07 + flutterBoost * 0.6) - angVel * 0.06;
  });
  if (rig.gears && rig.gears.length > 0) {
    const spinRate = 1.1 + Math.min(3.0, Math.abs(angVel) * 0.45);
    rig.gears.forEach((gear, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      gear.rotation.z = elapsedTime * spinRate * dir;
    });
  }
}

// =========================================================================
// Interactive Musical Instrument Stage Props (Wardrobe)
// =========================================================================

export interface InstrumentCatalogItem {
  id: InstrumentId;
  category: 'musical' | 'foley';
  name: string;
  description: string;
  swatchColor: string;
  icon: string;
  /** World stage placement near the puppets (castShadow = false) */
  stagePos: [number, number, number];
  stageRotY: number;
  pan: number;
}

export const INSTRUMENT_CATALOG: InstrumentCatalogItem[] = [
  {
    id: 'brass_chime',
    category: 'musical',
    name: 'Brass Chime Bell',
    description: 'Upper-left hanging bell chimes with shimmering gold tones.',
    swatchColor: '#ecc056',
    icon: '🔔',
    stagePos: [-1.52, 1.66, 0.08],
    stageRotY: 0.22,
    pan: -0.62,
  },
  {
    id: 'marimba',
    category: 'musical',
    name: 'Rosewood Marimba',
    description: 'Front-left wooden marimba bars playing warm melodic notes.',
    swatchColor: '#8d3e24',
    icon: '🎹',
    stagePos: [-1.28, 0.28, 0.34],
    stageRotY: 0.32,
    pan: -0.5,
  },
  {
    id: 'lyre',
    category: 'musical',
    name: 'Golden Harp Lyre',
    description: 'Right-wing gilded lyre with plucked arpeggio strings.',
    swatchColor: '#f3cf72',
    icon: '🪕',
    stagePos: [1.5, 0.88, 0.08],
    stageRotY: -0.34,
    pan: 0.58,
  },
  {
    id: 'brass_gong',
    category: 'musical',
    name: 'Theatre Gong',
    description: 'Upper-right hammered brass gong with deep orchestral wash.',
    swatchColor: '#c98e2e',
    icon: '🥁',
    stagePos: [1.56, 1.68, -0.02],
    stageRotY: -0.26,
    pan: 0.65,
  },
  {
    id: 'tambourine',
    category: 'musical',
    name: 'Velvet Tambourine',
    description: 'Front-right percussion hoop with crisp brass jingles.',
    swatchColor: '#a62034',
    icon: '✨',
    stagePos: [1.28, 0.3, 0.36],
    stageRotY: -0.28,
    pan: 0.48,
  },
  {
    id: 'rustling_leaves',
    category: 'foley',
    name: 'Rustling Leaves',
    description: 'Backstage woodland branch that flutters with crisp dry autumn leaf rustles.',
    swatchColor: '#4e7a34',
    icon: '🍂',
    stagePos: [-1.58, 0.78, 0.2],
    stageRotY: 0.28,
    pan: -0.66,
  },
  {
    id: 'creaking_door',
    category: 'foley',
    name: 'Creaking Door',
    description: 'Miniature arched stage wing door with resonant wooden hinge creaks.',
    swatchColor: '#6d3e24',
    icon: '🚪',
    stagePos: [1.62, 0.52, 0.24],
    stageRotY: -0.32,
    pan: 0.68,
  },
  {
    id: 'wind_chimes',
    category: 'foley',
    name: 'Wind Chimes',
    description: 'Overhead silver & bamboo chimes that shimmer with airy breeze cascades.',
    swatchColor: '#98c4d8',
    icon: '🎐',
    stagePos: [-0.82, 2.24, 0.14],
    stageRotY: 0.12,
    pan: -0.32,
  },
];

export interface InstrumentPropRig {
  id: InstrumentId;
  group: THREE.Group;
  vibrateGroup: THREE.Group;
  glowMaterials: THREE.MeshStandardMaterial[];
  haloMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  sparkleGroup: THREE.Group;
  basePos: THREE.Vector3;
  pan: number;
  pulse: number;
  vibratePhase: number;
  noteStep: number;
  lastTriggerMs: number;
}

function makeInstrumentWoodMat(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.48,
    metalness: 0.08,
    emissive: 0x3b1e08,
    emissiveIntensity: 0.06,
  });
}

function makeInstrumentBrassMat(color = 0xefc25a): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.24,
    metalness: 0.9,
    emissive: 0xffb838,
    emissiveIntensity: 0.14,
  });
}

function tagInstrumentRecursive(obj: THREE.Object3D, id: InstrumentId): void {
  obj.traverse((child) => {
    child.userData.instrumentId = id;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });
}

/**
 * Builds an interactive 3D musical instrument prop placed near the puppets on stage.
 * All meshes have castShadow = false and live in stage.instrumentContainer so shadow
 * matching remains 100% fair.
 */
export function buildInstrumentProp(id: InstrumentId): InstrumentPropRig {
  const meta = INSTRUMENT_CATALOG.find((m) => m.id === id) ?? INSTRUMENT_CATALOG[0];
  const group = new THREE.Group();
  group.name = `instrument_prop_${id}`;
  group.position.set(meta.stagePos[0], meta.stagePos[1], meta.stagePos[2]);
  group.rotation.y = meta.stageRotY;

  const vibrateGroup = new THREE.Group();
  group.add(vibrateGroup);

  const glowMaterials: THREE.MeshStandardMaterial[] = [];
  const brass = makeInstrumentBrassMat(0xf2c65e);
  const darkWood = makeInstrumentWoodMat(0x472312);
  const rosewood = makeInstrumentWoodMat(0x7c341d);
  const crimson = makeInstrumentWoodMat(0x9a1a2c);
  glowMaterials.push(brass);

  switch (id) {
    case 'brass_chime': {
      // Overhead suspension cord & brass crown ring
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 8), darkWood);
      cord.position.y = 0.52;
      group.add(cord);

      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 10, 22), brass);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = 0.08;
      vibrateGroup.add(crownRing);

      // 4 hanging graduated chime tubes
      const tubeLens = [0.24, 0.30, 0.27, 0.21];
      tubeLens.forEach((len, idx) => {
        const ang = (idx / tubeLens.length) * Math.PI * 2;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 12), brass);
        tube.position.set(Math.cos(ang) * 0.09, 0.06 - len * 0.5, Math.sin(ang) * 0.09);
        vibrateGroup.add(tube);
      });

      // Central theatre bell
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.11, 16, 1, true), brass);
      bell.position.y = -0.02;
      vibrateGroup.add(bell);
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), brass);
      clapper.position.y = -0.085;
      vibrateGroup.add(clapper);
      break;
    }

    case 'marimba': {
      // Low carved wooden & brass trestle stand
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.036, 0.22), darkWood);
      frame.position.y = 0.04;
      group.add(frame);
      for (const sx of [-0.19, 0.19]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.28, 10), brass);
        leg.position.set(sx, -0.1, 0);
        group.add(leg);
      }

      // 5 graduated rosewood marimba bars + brass resonators
      const barColors = [0x87321d, 0x993e24, 0xab4c2a, 0xba5c32, 0xc96e3c];
      for (let i = 0; i < 5; i++) {
        const bx = (i - 2) * 0.084;
        const barLen = 0.23 - i * 0.018;
        const barMat = makeInstrumentWoodMat(barColors[i]);
        glowMaterials.push(barMat);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.022, barLen), barMat);
        bar.position.set(bx, 0.075, 0);
        vibrateGroup.add(bar);

        const resLen = 0.14 - i * 0.014;
        const resonator = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, resLen, 10), brass);
        resonator.position.set(bx, -0.02 - resLen * 0.2, 0);
        vibrateGroup.add(resonator);
      }
      break;
    }

    case 'lyre': {
      // Pedestal stand
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.05, 16), darkWood);
      base.position.y = -0.24;
      group.add(base);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 10), brass);
      post.position.y = -0.12;
      group.add(post);

      // Curved golden lyre arms (half-torus + crossbar + sounding box)
      const soundbox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.055), rosewood);
      soundbox.position.y = 0.02;
      vibrateGroup.add(soundbox);
      glowMaterials.push(rosewood);

      const leftArm = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 10, 18, Math.PI * 0.82), brass);
      leftArm.position.set(-0.02, 0.16, 0);
      leftArm.rotation.z = Math.PI * 0.56;
      vibrateGroup.add(leftArm);

      const rightArm = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 10, 18, Math.PI * 0.82), brass);
      rightArm.position.set(0.02, 0.16, 0);
      rightArm.rotation.z = -Math.PI * 0.38;
      vibrateGroup.add(rightArm);

      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 10), brass);
      crossbar.rotation.z = Math.PI / 2;
      crossbar.position.y = 0.31;
      vibrateGroup.add(crossbar);

      // 5 taut shimmering brass strings
      for (let i = 0; i < 5; i++) {
        const sx = (i - 2) * 0.038;
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.27, 6), brass);
        str.position.set(sx, 0.17, 0);
        vibrateGroup.add(str);
      }
      break;
    }

    case 'brass_gong': {
      // Carved wooden arch frame
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.05), darkWood);
      topBeam.position.y = 0.22;
      group.add(topBeam);
      for (const sx of [-0.18, 0.18]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 10), darkWood);
        pillar.position.set(sx, 0.02, 0);
        group.add(pillar);
      }
      // Suspension cords
      for (const sx of [-0.07, 0.07]) {
        const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 6), crimson);
        strap.position.set(sx, 0.16, 0);
        vibrateGroup.add(strap);
      }

      // Hammered brass gong disc + raised center boss
      const discMat = makeInstrumentBrassMat(0xdca23a);
      glowMaterials.push(discMat);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.022, 24), discMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.y = 0.02;
      vibrateGroup.add(disc);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 10, 24), brass);
      rim.position.y = 0.02;
      vibrateGroup.add(rim);

      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), brass);
      boss.scale.set(1, 1, 0.55);
      boss.position.set(0, 0.02, 0.015);
      vibrateGroup.add(boss);
      break;
    }

    case 'tambourine': {
      // Brass stand post
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.28, 10), brass);
      stand.position.y = -0.14;
      group.add(stand);

      // Wooden hoop + parchment drumhead
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 12, 24), rosewood);
      hoop.rotation.x = 0.24;
      vibrateGroup.add(hoop);
      glowMaterials.push(rosewood);

      const headMat = makeInstrumentWoodMat(0xebd7b2);
      glowMaterials.push(headMat);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.012, 24), headMat);
      head.rotation.x = Math.PI / 2 + 0.24;
      vibrateGroup.add(head);

      // 8 tiny brass jingles around hoop
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const jingle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 12), brass);
        jingle.position.set(Math.cos(ang) * 0.14, Math.sin(ang) * 0.135, 0);
        jingle.rotation.z = ang;
        vibrateGroup.add(jingle);
      }

      // Crimson velvet ribbon accent
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.012), crimson);
      ribbon.position.set(0, -0.17, 0.02);
      ribbon.rotation.z = 0.16;
      vibrateGroup.add(ribbon);
      break;
    }

    case 'rustling_leaves': {
      // Backstage carved woodland branch in a brass pot with layered autumn & emerald paper leaves
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.12, 16), darkWood);
      pot.position.y = -0.22;
      group.add(pot);
      const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 10, 20), brass);
      potRim.rotation.x = Math.PI / 2;
      potRim.position.y = -0.16;
      group.add(potRim);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.42, 10), darkWood);
      stem.position.set(0, 0.03, 0);
      stem.rotation.z = -0.12;
      vibrateGroup.add(stem);

      const twigL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.22, 8), darkWood);
      twigL.position.set(-0.07, 0.09, 0.02);
      twigL.rotation.z = 0.62;
      vibrateGroup.add(twigL);

      const twigR = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.2, 8), darkWood);
      twigR.position.set(0.08, 0.13, -0.02);
      twigR.rotation.z = -0.58;
      vibrateGroup.add(twigR);

      const leafPalette = [0x467834, 0x628e3a, 0xc9762c, 0xdca038, 0xa84624];
      const leafSpecs: Array<[number, number, number, number, number]> = [
        [-0.14, 0.16, 0.04, 0.55, 0.09],
        [-0.08, 0.24, -0.02, 0.28, 0.1],
        [0.02, 0.28, 0.03, -0.1, 0.1],
        [0.13, 0.21, 0.02, -0.52, 0.095],
        [0.16, 0.11, -0.03, -0.82, 0.085],
        [-0.12, 0.04, 0.05, 0.78, 0.08],
        [0.05, 0.09, 0.06, -0.32, 0.085],
      ];
      leafSpecs.forEach(([lx, ly, lz, rz, rad], idx) => {
        const leafMat = makeInstrumentWoodMat(leafPalette[idx % leafPalette.length]);
        leafMat.emissive.setHex(0x4b320e);
        glowMaterials.push(leafMat);
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 10), leafMat);
        leaf.scale.set(0.65, 1.25, 0.18);
        leaf.position.set(lx, ly, lz);
        leaf.rotation.set(0.18 * (idx % 2 === 0 ? 1 : -1), 0.24 * (idx % 3 - 1), rz);
        vibrateGroup.add(leaf);
      });
      break;
    }

    case 'creaking_door': {
      // Miniature arched mahogany backstage wing door with brass hinges & knob
      const threshold = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.12), darkWood);
      threshold.position.y = -0.22;
      group.add(threshold);

      for (const sx of [-0.14, 0.14]) {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.44, 0.07), darkWood);
        jamb.position.set(sx, 0, 0);
        group.add(jamb);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.075), darkWood);
      lintel.position.y = 0.22;
      group.add(lintel);

      // Door leaf mounted in vibrateGroup so it swings smoothly on its hinges when triggered
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.40, 0.028), rosewood);
      doorLeaf.position.set(0, 0, 0.01);
      vibrateGroup.add(doorLeaf);
      glowMaterials.push(rosewood);

      // Recessed upper & lower carved panels
      const panelTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.036), darkWood);
      panelTop.position.set(0, 0.09, 0.01);
      vibrateGroup.add(panelTop);
      const panelBot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.036), darkWood);
      panelBot.position.set(0, -0.09, 0.01);
      vibrateGroup.add(panelBot);

      // Brass hinges + round brass doorknob
      for (const hy of [-0.12, 0.12]) {
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.022, 0.04), brass);
        hinge.position.set(-0.095, hy, 0.012);
        vibrateGroup.add(hinge);
      }
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), brass);
      knob.position.set(0.085, -0.01, 0.036);
      vibrateGroup.add(knob);
      break;
    }

    case 'wind_chimes': {
      // Overhead suspension cord + wooden crescent crown + 6 slender silver/bamboo tubes + wind catcher
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.72, 8), darkWood);
      cord.position.y = 0.44;
      group.add(cord);

      const silverMat = makeInstrumentBrassMat(0xd6e8f2);
      silverMat.emissive.setHex(0x88ccff);
      silverMat.emissiveIntensity = 0.16;
      glowMaterials.push(silverMat);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 10, 24), rosewood);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.09;
      vibrateGroup.add(ring);

      const tubeLens = [0.22, 0.27, 0.32, 0.29, 0.24, 0.19];
      tubeLens.forEach((len, idx) => {
        const ang = (idx / tubeLens.length) * Math.PI * 2;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, len, 10), silverMat);
        tube.position.set(Math.cos(ang) * 0.095, 0.07 - len * 0.5, Math.sin(ang) * 0.095);
        vibrateGroup.add(tube);
      });

      const striker = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 14), brass);
      striker.position.y = -0.06;
      vibrateGroup.add(striker);

      const sail = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), brass);
      sail.scale.set(0.7, 1.35, 0.18);
      sail.position.y = -0.24;
      vibrateGroup.add(sail);
      break;
    }
  }

  // Subtle golden resonance halo ring
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffdf80,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const haloMesh = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.21, 28), haloMat);
  haloMesh.position.set(0, 0.06, 0.04);
  group.add(haloMesh);

  // Subtle resonance sparkle motes
  const sparkleGroup = new THREE.Group();
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xfff0b8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), sparkMat);
    sp.position.set(Math.cos(ang) * 0.18, Math.sin(ang) * 0.18 + 0.05, 0.05);
    sparkleGroup.add(sp);
  }
  sparkleGroup.userData.sparkMat = sparkMat;
  group.add(sparkleGroup);

  // Generous invisible hit sphere for effortless tapping on desktop and touch devices
  const hitMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitSphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), hitMat);
  hitSphere.position.set(0, 0.04, 0);
  group.add(hitSphere);

  tagInstrumentRecursive(group, id);

  return {
    id,
    group,
    vibrateGroup,
    glowMaterials,
    haloMesh,
    haloMat,
    sparkleGroup,
    basePos: new THREE.Vector3(meta.stagePos[0], meta.stagePos[1], meta.stagePos[2]),
    pan: meta.pan,
    pulse: 0,
    vibratePhase: 0,
    noteStep: 0,
    lastTriggerMs: 0,
  };
}

export function triggerInstrumentResonance(rig: InstrumentPropRig, intensity = 1.0): void {
  rig.pulse = Math.max(rig.pulse, Math.min(1.0, intensity));
  rig.vibratePhase = 0;
  rig.noteStep = (rig.noteStep + 1) % 8;
}

export function updateInstrumentProp(rig: InstrumentPropRig, dt: number, elapsedTime: number): void {
  // Gentle theatrical idle float / breeze sway on hanging props
  if (rig.id === 'brass_chime' || rig.id === 'brass_gong' || rig.id === 'wind_chimes') {
    rig.group.position.y = rig.basePos.y + Math.sin(elapsedTime * 1.4 + rig.pan * 2) * 0.008;
  }

  if (rig.pulse > 0.002) {
    const decayRate = rig.id === 'creaking_door' ? 1.05 : rig.id === 'wind_chimes' ? 1.15 : 1.45;
    rig.pulse = Math.max(0, rig.pulse - dt * decayRate);
    rig.vibratePhase += dt * (rig.id === 'rustling_leaves' ? 42 : rig.id === 'creaking_door' ? 9 : 34);

    if (rig.id === 'creaking_door') {
      // Smooth hinged door swing open & creak back
      rig.vibrateGroup.rotation.y = Math.sin(rig.pulse * Math.PI) * 0.48;
      rig.vibrateGroup.rotation.z = Math.sin(rig.vibratePhase * 2.2) * rig.pulse * 0.03;
      rig.vibrateGroup.rotation.x = 0;
      rig.vibrateGroup.scale.setScalar(1 + rig.pulse * 0.04);
    } else if (rig.id === 'rustling_leaves') {
      // Brisk organic leaf-flutter shake
      rig.vibrateGroup.rotation.z = Math.sin(rig.vibratePhase) * rig.pulse * 0.24;
      rig.vibrateGroup.rotation.x = Math.cos(rig.vibratePhase * 1.3) * rig.pulse * 0.14;
      rig.vibrateGroup.rotation.y = Math.sin(rig.vibratePhase * 0.7) * rig.pulse * 0.18;
      rig.vibrateGroup.scale.setScalar(1 + rig.pulse * 0.07);
    } else if (rig.id === 'wind_chimes') {
      // Graceful breeze pendulum swing
      rig.vibrateGroup.rotation.z = Math.sin(rig.vibratePhase * 0.45) * rig.pulse * 0.26;
      rig.vibrateGroup.rotation.y = Math.cos(rig.vibratePhase * 0.35) * rig.pulse * 0.32;
      rig.vibrateGroup.rotation.x = Math.sin(rig.vibratePhase * 0.5) * rig.pulse * 0.12;
      rig.vibrateGroup.scale.setScalar(1 + rig.pulse * 0.05);
    } else {
      const vib = Math.sin(rig.vibratePhase) * rig.pulse;
      rig.vibrateGroup.rotation.z = vib * 0.16;
      rig.vibrateGroup.rotation.x = Math.cos(rig.vibratePhase * 0.8) * rig.pulse * 0.09;
      rig.vibrateGroup.rotation.y = 0;
      const scaleBoost = 1 + rig.pulse * 0.08;
      rig.vibrateGroup.scale.setScalar(scaleBoost);
    }

    for (const mat of rig.glowMaterials) {
      mat.emissiveIntensity = 0.14 + rig.pulse * 1.55;
    }

    rig.haloMat.opacity = rig.pulse * 0.72;
    const haloScale = 0.85 + (1 - rig.pulse) * 1.15;
    rig.haloMesh.scale.setScalar(haloScale);

    const sparkMat = rig.sparkleGroup.userData.sparkMat as THREE.MeshBasicMaterial | undefined;
    if (sparkMat) {
      sparkMat.opacity = rig.pulse * 0.85;
    }
    rig.sparkleGroup.rotation.z = (1 - rig.pulse) * 1.8;
    rig.sparkleGroup.scale.setScalar(0.8 + (1 - rig.pulse) * 0.9);
  } else {
    if (rig.id === 'wind_chimes') {
      rig.vibrateGroup.rotation.set(0, Math.sin(elapsedTime * 0.9) * 0.06, Math.sin(elapsedTime * 1.2) * 0.035);
    } else if (rig.id === 'rustling_leaves') {
      rig.vibrateGroup.rotation.set(0, 0, Math.sin(elapsedTime * 1.5) * 0.025);
    } else {
      rig.vibrateGroup.rotation.set(0, 0, 0);
    }
    rig.vibrateGroup.scale.setScalar(1);
    for (const mat of rig.glowMaterials) {
      mat.emissiveIntensity = 0.14;
    }
    rig.haloMat.opacity = 0;
    const sparkMat = rig.sparkleGroup.userData.sparkMat as THREE.MeshBasicMaterial | undefined;
    if (sparkMat) sparkMat.opacity = 0;
  }
}
