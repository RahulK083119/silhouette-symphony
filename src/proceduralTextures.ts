import * as THREE from 'three';

export interface ProceduralPBRSet {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface TheatreProceduralMaps {
  brass: ProceduralPBRSet;
  floor: ProceduralPBRSet;
  paperFiberBump: THREE.CanvasTexture;
  velvetWeaveBump: THREE.CanvasTexture;
  woodMicroNormal: THREE.CanvasTexture;
  allTextures: THREE.Texture[];
}

/** Fast deterministic hash in [0, 1) for crisp procedural detail without Math.random jitter */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Smooth 2D value noise with seamless tile wrapping over period (px, py) */
function tileNoise(x: number, y: number, px: number, py: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % px) + px) % px;
  const x1 = (x0 + 1) % px;
  const y0 = ((yi % py) + py) % py;
  const y1 = (y0 + 1) % py;

  const a = hash2(x0, y0);
  const b = hash2(x1, y0);
  const c = hash2(x0, y1);
  const d = hash2(x1, y1);

  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbmTile(u: number, v: number, baseFreqX: number, baseFreqY: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;
  for (let i = 0; i < octaves; i++) {
    sum += tileNoise(u * fx, v * fy, fx, fy) * amp;
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

/** Converts a scalar heightfield Float32Array [0..1] into a tangent-space normal CanvasTexture */
function heightToNormalTexture(
  height: Float32Array,
  size: number,
  strength: number,
  repeatX: number,
  repeatY: number,
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = height[y * size + xm];
      const hR = height[y * size + xp];
      const hD = height[ym * size + x];
      const hU = height[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Converts a scalar Float32Array [0..1] into a linear grayscale CanvasTexture (roughness or bump) */
function scalarToGrayTexture(
  values: Float32Array,
  size: number,
  repeatX: number,
  repeatY: number,
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, Math.round(values[i] * 255)));
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates ultra-crisp procedural PBR detail maps (512x512 seamless tiles with
 * high-frequency micro-detail) for brushed antique brass, varnished stage floorboards,
 * woven cotton paper fibers, velvet micro-nap, and heirloom wood grain pores.
 */
export function createTheatreProceduralMaps(anisotropy = 8): TheatreProceduralMaps {
  const allTextures: THREE.Texture[] = [];

  // 1. Brushed Antique Brass (lathe-turned fine anisotropic streaks + subtle aged patina)
  const brassSize = 512;
  const brassHeight = new Float32Array(brassSize * brassSize);
  const brassRough = new Float32Array(brassSize * brassSize);
  for (let y = 0; y < brassSize; y++) {
    const v = y / brassSize;
    for (let x = 0; x < brassSize; x++) {
      const u = x / brassSize;
      const streak = fbmTile(u, v, 8, 96, 3);
      const patina = fbmTile(u, v, 6, 6, 4);
      const micro = hash2(x, y) * 0.08;
      const idx = y * brassSize + x;
      brassHeight[idx] = streak * 0.62 + patina * 0.30 + micro;
      brassRough[idx] = 0.14 + patina * 0.22 + (1 - streak) * 0.10;
    }
  }
  const brass: ProceduralPBRSet = {
    normalMap: heightToNormalTexture(brassHeight, brassSize, 2.4, 2, 2, anisotropy),
    roughnessMap: scalarToGrayTexture(brassRough, brassSize, 2, 2, anisotropy),
    bumpMap: scalarToGrayTexture(brassHeight, brassSize, 2, 2, anisotropy),
  };
  allTextures.push(brass.normalMap, brass.roughnessMap, brass.bumpMap);

  // 2. Stage Floorboards (plank bevel seams, rich wood grain fibers, subtle nail dimples & varnish)
  const floorSize = 512;
  const floorHeight = new Float32Array(floorSize * floorSize);
  const floorRough = new Float32Array(floorSize * floorSize);
  const plankCount = 8;
  for (let y = 0; y < floorSize; y++) {
    const v = y / floorSize;
    const plankF = v * plankCount;
    const plankIdx = Math.floor(plankF);
    const plankLocalV = plankF - plankIdx;
    // Chamfered plank seam along horizontal edge
    const edgeDist = Math.min(plankLocalV, 1 - plankLocalV);
    const seamBevel = Math.min(1, edgeDist / 0.055);
    const plankShift = hash2(plankIdx * 13.7, 4.1);

    for (let x = 0; x < floorSize; x++) {
      const u = x / floorSize;
      // Staggered vertical plank butt-joint
      const jointU = (u + plankShift) % 1;
      const jointDist = Math.min(jointU, 1 - jointU);
      const jointBevel = Math.min(1, jointDist / 0.016);

      // Fine elongated wood grain along X
      const grain = fbmTile((u + plankShift) % 1, v, 6, 48, 4);
      const pores = fbmTile(u, v, 24, 96, 2);
      const wear = fbmTile(u, v, 4, 4, 3);

      const bevel = Math.min(seamBevel, jointBevel);
      const idx = y * floorSize + x;
      floorHeight[idx] = bevel * (0.68 + grain * 0.24 + pores * 0.08);
      // Plank seams are matte/dusty, polished board centers catch warm specular footlight glints
      floorRough[idx] = 0.26 + (1 - bevel) * 0.52 + wear * 0.22 + (1 - grain) * 0.08;
    }
  }
  const floor: ProceduralPBRSet = {
    normalMap: heightToNormalTexture(floorHeight, floorSize, 4.2, 3, 2, anisotropy),
    roughnessMap: scalarToGrayTexture(floorRough, floorSize, 3, 2, anisotropy),
    bumpMap: scalarToGrayTexture(floorHeight, floorSize, 3, 2, anisotropy),
  };
  allTextures.push(floor.normalMap, floor.roughnessMap, floor.bumpMap);

  // 3. Woven Cotton/Linen Paper Screen Micro-Fiber Bump Map (laid paper ribs + organic deckle fibers)
  const paperSize = 512;
  const paperHeight = new Float32Array(paperSize * paperSize);
  for (let y = 0; y < paperSize; y++) {
    const v = y / paperSize;
    // Subtle laid-paper horizontal wire lines
    const laidRib = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 64);
    for (let x = 0; x < paperSize; x++) {
      const u = x / paperSize;
      const fiberA = fbmTile(u, v, 28, 12, 3);
      const fiberB = fbmTile(u, v, 12, 28, 3);
      const pulp = fbmTile(u, v, 8, 8, 3);
      const speck = hash2(x * 1.3, y * 1.7);
      paperHeight[y * paperSize + x] =
        pulp * 0.34 + fiberA * 0.24 + fiberB * 0.24 + laidRib * 0.10 + speck * 0.08;
    }
  }
  const paperFiberBump = scalarToGrayTexture(paperHeight, paperSize, 3.5, 2.2, anisotropy);
  allTextures.push(paperFiberBump);

  // 4. Velvet Micro-Weave Nap Bump Map
  const velvetSize = 256;
  const velvetHeight = new Float32Array(velvetSize * velvetSize);
  for (let y = 0; y < velvetSize; y++) {
    const v = y / velvetSize;
    for (let x = 0; x < velvetSize; x++) {
      const u = x / velvetSize;
      const weave = fbmTile(u, v, 32, 32, 3);
      const nap = hash2(x, y);
      velvetHeight[y * velvetSize + x] = weave * 0.65 + nap * 0.35;
    }
  }
  const velvetWeaveBump = scalarToGrayTexture(velvetHeight, velvetSize, 6, 6, anisotropy);
  allTextures.push(velvetWeaveBump);

  // 5. Fine Lacquered Wood Pore Micro-Normal Map (for clearcoatNormalMap on puppets & proscenium)
  const woodSize = 256;
  const woodHeight = new Float32Array(woodSize * woodSize);
  for (let y = 0; y < woodSize; y++) {
    const v = y / woodSize;
    for (let x = 0; x < woodSize; x++) {
      const u = x / woodSize;
      const rings = fbmTile(u, v, 6, 36, 4);
      const fine = fbmTile(u, v, 24, 64, 2);
      woodHeight[y * woodSize + x] = rings * 0.72 + fine * 0.28;
    }
  }
  const woodMicroNormal = heightToNormalTexture(woodHeight, woodSize, 2.2, 2, 2, anisotropy);
  allTextures.push(woodMicroNormal);

  return {
    brass,
    floor,
    paperFiberBump,
    velvetWeaveBump,
    woodMicroNormal,
    allTextures,
  };
}
