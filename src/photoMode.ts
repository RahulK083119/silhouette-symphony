import { PhotoFilterId, PhotoFrameId } from './types';
import { isInPlayablesEnv } from './ytPlayables';

export interface PhotoFilterMeta {
  id: PhotoFilterId;
  label: string;
  shaderIndex: number;
}

export const PHOTO_FILTERS: PhotoFilterMeta[] = [
  { id: 'classic', label: 'Classic Stage', shaderIndex: 0 },
  { id: 'sepia', label: 'Warm Sepia', shaderIndex: 1 },
  { id: 'silver_gelatin', label: 'Silver Gelatin B&W', shaderIndex: 2 },
  { id: 'technicolor', label: 'Technicolor Velvet', shaderIndex: 5 },
  { id: 'daguerreotype', label: 'Faded Daguerreotype', shaderIndex: 6 },
  { id: 'golden', label: 'Golden Hour', shaderIndex: 3 },
  { id: 'tintype', label: 'Moonlit Tintype', shaderIndex: 4 },
];

export interface PhotoFrameMeta {
  id: PhotoFrameId;
  label: string;
}

export const PHOTO_FRAMES: PhotoFrameMeta[] = [
  { id: 'gold_playbill', label: 'Ornate Gold Playbill' },
  { id: 'torn_deckle', label: 'Torn Paper Deckle' },
  { id: 'vintage_postcard', label: 'Vintage Postcard' },
  { id: 'none', label: 'No Frame' },
];

export function getPhotoFilterIndex(id: PhotoFilterId): number {
  if (id === 'noir') return 2; // Legacy alias -> Silver Gelatin B&W
  return PHOTO_FILTERS.find((f) => f.id === id)?.shaderIndex ?? 0;
}

/**
 * Theatrical vintage photo filter ShaderPass definition for Three.js EffectComposer.
 * When uFilter == 0 (classic) and uStrength == 0, passes image through cleanly.
 */
export const PhotoFilterShader = {
  uniforms: {
    tDiffuse: { value: null },
    uFilter: { value: 0 },
    uStrength: { value: 0.0 },
    uTime: { value: 0.0 },
    uResolution: { value: { x: 1280, y: 720 } },
    uClarity: { value: 0.22 },
    uVignette: { value: 0.20 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform int uFilter;
    uniform float uStrength;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uClarity;
    uniform float uVignette;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = base.rgb;

      // Subtle luminance-preserving micro-clarity sharpening
      if (uClarity > 0.001) {
        vec2 texel = 1.0 / max(uResolution, vec2(1.0));
        vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb;
        vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb;
        vec3 e = texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb;
        vec3 w = texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb;
        vec3 blur = (n + s + e + w) * 0.25;
        vec3 detail = clamp(col - blur, vec3(-0.12), vec3(0.12));
        col = max(vec3(0.0), col + detail * uClarity);
      }

      vec2 centered = vUv - 0.5;
      float dist = length(centered * vec2(1.15, 1.0));

      if (uStrength <= 0.001 || uFilter == 0) {
        if (uVignette > 0.001) {
          float vig = smoothstep(0.94, 0.36, dist);
          col *= mix(1.0 - uVignette, 1.0, vig);
        }
        gl_FragColor = vec4(col, base.a);
        return;
      }

      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      float grain = (hash(vUv * 420.0 + fract(uTime * 1.7)) - 0.5) * 0.048;
      vec3 graded = col;

      if (uFilter == 1) {
        // Warm Sepia — antique theatre parchment tone
        vec3 sepia = vec3(
          dot(col, vec3(0.41, 0.74, 0.20)),
          dot(col, vec3(0.34, 0.65, 0.17)),
          dot(col, vec3(0.25, 0.49, 0.13))
        );
        sepia = pow(max(sepia, 0.0), vec3(0.95)) * vec3(1.06, 0.99, 0.88);
        float vig = smoothstep(0.92, 0.25, dist);
        graded = sepia * (0.62 + 0.42 * vig) + grain;
      } else if (uFilter == 2) {
        // Silver Gelatin B&W — crisp high-contrast darkroom monochrome
        float contrast = smoothstep(0.05, 0.94, luma);
        float silverCurve = mix(luma, contrast, 0.72);
        vec3 mono = vec3(silverCurve * 1.03, silverCurve * 1.01, silverCurve * 0.98);
        float vig = smoothstep(0.86, 0.22, dist);
        graded = mono * (0.48 + 0.56 * vig) + grain * 1.25;
      } else if (uFilter == 3) {
        // Golden Hour — luminous amber highlights + velvety shadows
        vec3 shadowTint = vec3(0.18, 0.08, 0.12);
        vec3 highTint = vec3(1.16, 0.95, 0.64);
        graded = mix(col * 0.85 + shadowTint * 0.22, col * highTint, smoothstep(0.18, 0.82, luma));
        float vig = smoothstep(0.96, 0.30, dist);
        graded = graded * (0.76 + 0.28 * vig) + grain * 0.55;
      } else if (uFilter == 4) {
        // Moonlit Tintype — cool Prussian blue shadows with ivory highlights
        vec3 darkBlue = vec3(0.06, 0.12, 0.22);
        vec3 ivory = vec3(0.94, 0.96, 0.90);
        graded = mix(darkBlue, ivory, pow(clamp(luma * 1.12, 0.0, 1.0), 0.92));
        float vig = smoothstep(0.88, 0.24, dist);
        graded = graded * (0.58 + 0.46 * vig) + grain * 1.1;
      } else if (uFilter == 5) {
        // Technicolor Velvet — 3-strip theatrical dye-transfer crimson, emerald & gold
        vec3 sat = mix(vec3(luma), col, 1.48);
        vec3 dye = vec3(
          pow(max(sat.r, 0.0), 0.92) * 1.14,
          pow(max(sat.g, 0.0), 1.02) * 0.98,
          pow(max(sat.b, 0.0), 0.96) * 1.08
        );
        // Subtle velvet magenta shadow lift & warm gold highlights
        dye += vec3(0.045, 0.01, 0.03) * (1.0 - luma);
        dye += vec3(0.05, 0.03, -0.01) * smoothstep(0.55, 1.0, luma);
        float vig = smoothstep(0.95, 0.28, dist);
        graded = dye * (0.68 + 0.35 * vig) + grain * 0.65;
      } else if (uFilter == 6) {
        // Faded Daguerreotype — silver-oxide patina, lifted blacks, soft edge burn & micro-scratches
        float fadedLuma = 0.12 + pow(clamp(luma, 0.0, 1.0), 0.86) * 0.78;
        vec3 silverTone = vec3(fadedLuma * 1.04, fadedLuma * 0.98, fadedLuma * 0.89);
        // Subtle iridescent copper-blue edge oxidation
        float edgeOxide = smoothstep(0.32, 0.84, dist);
        vec3 oxideTint = mix(silverTone, silverTone * vec3(0.92, 0.86, 0.78) + vec3(0.05, 0.04, 0.06), edgeOxide * 0.6);
        float scratch = step(0.996, hash(vec2(floor(vUv.x * 360.0), 7.1))) * 0.055;
        float vig = smoothstep(0.84, 0.18, dist);
        graded = oxideTint * (0.45 + 0.58 * vig) + grain * 1.45 + scratch;
      }

      vec3 finalCol = mix(col, clamp(graded, 0.0, 1.0), uStrength);
      gl_FragColor = vec4(finalCol, base.a);
    }
  `,
};

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const PHOTO_CAMERA_PRESETS: CameraPreset[] = [
  { id: 'front', label: 'Front Row', position: [0, 1.25, 5.05], target: [0, 1.22, -1.2] },
  { id: 'balcony', label: 'Royal Balcony', position: [0, 2.75, 4.45], target: [0, 1.15, -1.2] },
  { id: 'left', label: 'Left Wing', position: [-2.75, 1.35, 3.65], target: [0, 1.22, -1.35] },
  { id: 'right', label: 'Right Wing', position: [2.75, 1.35, 3.65], target: [0, 1.22, -1.35] },
  { id: 'closeup', label: 'Stage Close-Up', position: [0.35, 1.28, 2.65], target: [0, 1.24, -1.6] },
];

function drawCornerRosette(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#f4ca64';
  ctx.fillStyle = '#f4ca64';
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTornDeckleBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pad: number,
  footerH: number
): void {
  // Warm cream cotton paper backing
  ctx.fillStyle = '#efe3ca';
  ctx.fillRect(0, 0, w, h);

  // Subtle organic paper speckles
  ctx.fillStyle = 'rgba(110, 78, 46, 0.08)';
  for (let i = 0; i < 420; i++) {
    const px = ((i * 7919) % 1000) / 1000 * w;
    const py = ((i * 6271) % 1000) / 1000 * h;
    const sz = 1 + (i % 3);
    ctx.fillRect(px, py, sz, sz);
  }

  // Outer dark deckle shadow edge
  ctx.save();
  ctx.strokeStyle = 'rgba(42, 24, 14, 0.35)';
  ctx.lineWidth = Math.max(3, Math.round(pad * 0.16));
  ctx.beginPath();
  const step = Math.max(14, Math.round(w / 72));
  const jitter = (n: number) => Math.sin(n * 1.9) * 3.5 + Math.cos(n * 3.7) * 2.2;
  ctx.moveTo(4, 4);
  for (let x = 4; x < w - 4; x += step) ctx.lineTo(x, 4 + Math.abs(jitter(x)));
  for (let y = 4; y < h - 4; y += step) ctx.lineTo(w - 4 - Math.abs(jitter(y)), y);
  for (let x = w - 4; x > 4; x -= step) ctx.lineTo(x, h - 4 - Math.abs(jitter(x + 19)));
  for (let y = h - 4; y > 4; y -= step) ctx.lineTo(4 + Math.abs(jitter(y + 31)), y);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Inner soft torn-paper shadow bevel around photo opening
  ctx.strokeStyle = 'rgba(72, 48, 28, 0.28)';
  ctx.lineWidth = Math.max(2, Math.round(pad * 0.09));
  ctx.strokeRect(pad - 2, pad - 2, w - pad * 2 + 4, h - pad * 2 - footerH + 4);
}

function drawVintagePostcardDecor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pad: number,
  footerH: number,
  actNumber: number,
  actTitle: string,
  dateStr: string
): void {
  // Double hairline vintage postcard border
  ctx.strokeStyle = '#6c4932';
  ctx.lineWidth = Math.max(2, Math.round(pad * 0.1));
  ctx.strokeRect(pad * 0.45, pad * 0.45, w - pad * 0.9, h - pad * 0.9);
  ctx.strokeStyle = 'rgba(138, 94, 58, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad * 0.65, pad * 0.65, w - pad * 1.3, h - pad * 1.3);

  const footerTop = h - pad - footerH;
  const footerMid = footerTop + footerH * 0.54;
  const baseFont = Math.max(15, Math.round(footerH * 0.34));

  // Left: Act Title + Subtitle
  ctx.fillStyle = '#2d1a10';
  ctx.font = `700 ${baseFont}px Spectral, Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`ACT ${actNumber}: ${actTitle}`, pad + 10, footerMid - baseFont * 0.36);

  ctx.fillStyle = '#6d4c35';
  ctx.font = `700 ${Math.round(baseFont * 0.66)}px "Space Mono", monospace`;
  ctx.fillText(`SILHOUETTE SYMPHONY · ${dateStr}`, pad + 10, footerMid + baseFont * 0.48);

  // Center-right: Circular Royal Paper Theatre Postmark Seal
  const sealR = Math.round(footerH * 0.36);
  const sealX = w - pad - sealR * 3.7;
  const sealY = footerMid;
  ctx.save();
  ctx.strokeStyle = 'rgba(138, 36, 36, 0.72)';
  ctx.fillStyle = 'rgba(138, 36, 36, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sealX, sealY, sealR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sealX, sealY, sealR * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `700 ${Math.max(8, Math.round(sealR * 0.28))}px "Space Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAPER', sealX, sealY - sealR * 0.22);
  ctx.fillText('THEATRE', sealX, sealY + sealR * 0.22);

  // Wavy postmark cancellation lines extending right from seal
  ctx.lineWidth = 1.5;
  for (let row = -1; row <= 1; row++) {
    ctx.beginPath();
    const wy = sealY + row * (sealR * 0.32);
    for (let dx = 0; dx <= sealR * 1.45; dx += 4) {
      const px = sealX + sealR + 4 + dx;
      const py = wy + Math.sin(dx * 0.22) * 2.5;
      if (dx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Far-right: Perforated "Silhouette Symphony" Postage Stamp
  const stampW = Math.round(footerH * 0.88);
  const stampH = Math.round(footerH * 0.74);
  const stampX = w - pad - stampW - 6;
  const stampY = footerMid - stampH * 0.5;
  ctx.save();
  ctx.fillStyle = '#6c1824';
  ctx.fillRect(stampX, stampY, stampW, stampH);
  ctx.strokeStyle = '#f4ca64';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(stampX + 4, stampY + 4, stampW - 8, stampH - 8);
  // Perforation dots around stamp
  ctx.fillStyle = '#f4ead2';
  const perfStep = Math.max(6, Math.round(stampW / 9));
  for (let px = stampX; px <= stampX + stampW; px += perfStep) {
    ctx.beginPath();
    ctx.arc(px, stampY, 2.2, 0, Math.PI * 2);
    ctx.arc(px, stampY + stampH, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let py = stampY; py <= stampY + stampH; py += perfStep) {
    ctx.beginPath();
    ctx.arc(stampX, py, 2.2, 0, Math.PI * 2);
    ctx.arc(stampX + stampW, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe7a3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(8, Math.round(stampH * 0.2))}px Spectral, Georgia, serif`;
  ctx.fillText('SILHOUETTE', stampX + stampW * 0.5, stampY + stampH * 0.34);
  ctx.fillText('SYMPHONY', stampX + stampW * 0.5, stampY + stampH * 0.56);
  ctx.font = `700 ${Math.max(8, Math.round(stampH * 0.18))}px "Space Mono", monospace`;
  ctx.fillText('★ 5¢ ★', stampX + stampW * 0.5, stampY + stampH * 0.78);
  ctx.restore();
}

/**
 * Composites a keepsake or shareable postcard PNG from the live WebGL canvas
 * with the selected snapshot frame overlay, act title, date, and theatrical seal.
 */
export function captureKeepsakeFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  actNumber: number,
  actTitle: string,
  frame: PhotoFrameId = 'gold_playbill'
): { fullDataUrl: string; thumbDataUrl: string; canvas: HTMLCanvasElement } {
  const sw = sourceCanvas.width || 1280;
  const sh = sourceCanvas.height || 720;
  const dateStr = new Date().toISOString().slice(0, 10);

  const out = document.createElement('canvas');
  const minDim = Math.min(sw, sh);

  if (frame === 'none') {
    out.width = sw;
    out.height = sh;
    const ctx = out.getContext('2d')!;
    ctx.drawImage(sourceCanvas, 0, 0, sw, sh);
    // Subtle corner watermark
    const fontSize = Math.max(13, Math.round(minDim * 0.022));
    ctx.fillStyle = 'rgba(255, 240, 200, 0.72)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 6;
    ctx.font = `700 ${fontSize}px Spectral, Georgia, serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`Silhouette Symphony · Act ${actNumber}: ${actTitle}`, sw - 16, sh - 14);
  } else if (frame === 'torn_deckle') {
    const pad = Math.round(minDim * 0.042);
    const footerH = Math.round(minDim * 0.088);
    out.width = sw + pad * 2;
    out.height = sh + pad * 2 + footerH;
    const ctx = out.getContext('2d')!;
    drawTornDeckleBorder(ctx, out.width, out.height, pad, footerH);
    ctx.drawImage(sourceCanvas, pad, pad, sw, sh);

    const fontSize = Math.max(15, Math.round(footerH * 0.38));
    ctx.fillStyle = '#332014';
    ctx.font = `700 ${fontSize}px Spectral, Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Act ${actNumber} — ${actTitle}`, pad + 8, sh + pad + footerH * 0.56);

    ctx.fillStyle = '#7b5539';
    ctx.font = `700 ${Math.round(fontSize * 0.68)}px "Space Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(`SILHOUETTE SYMPHONY · ${dateStr}`, out.width - pad - 8, sh + pad + footerH * 0.56);
  } else if (frame === 'vintage_postcard') {
    const pad = Math.round(minDim * 0.042);
    const footerH = Math.round(minDim * 0.135);
    out.width = sw + pad * 2;
    out.height = sh + pad * 2 + footerH;
    const ctx = out.getContext('2d')!;

    // Warm antique ivory postcard stock
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(0, 0, out.width, out.height);
    // Subtle aged paper vignette on postcard border
    const paperGrad = ctx.createRadialGradient(
      out.width * 0.5,
      out.height * 0.5,
      minDim * 0.3,
      out.width * 0.5,
      out.height * 0.5,
      Math.max(out.width, out.height) * 0.72
    );
    paperGrad.addColorStop(0, 'rgba(255, 250, 236, 0)');
    paperGrad.addColorStop(1, 'rgba(130, 88, 44, 0.18)');
    ctx.fillStyle = paperGrad;
    ctx.fillRect(0, 0, out.width, out.height);

    ctx.drawImage(sourceCanvas, pad, pad, sw, sh);
    // Thin sepia photo mount frame
    ctx.strokeStyle = '#5a3a24';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad - 1, pad - 1, sw + 2, sh + 2);

    drawVintagePostcardDecor(ctx, out.width, out.height, pad, footerH, actNumber, actTitle, dateStr);
  } else {
    // Ornate Gold Playbill (default)
    const pad = Math.round(minDim * 0.032);
    const footerH = Math.round(minDim * 0.088);
    out.width = sw + pad * 2;
    out.height = sh + pad * 2 + footerH;
    const ctx = out.getContext('2d')!;

    ctx.fillStyle = '#1a0b09';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(sourceCanvas, pad, pad, sw, sh);

    // Gilded double filigree border + corner rosettes
    ctx.strokeStyle = '#e6b852';
    ctx.lineWidth = Math.max(2, Math.round(pad * 0.13));
    ctx.strokeRect(pad * 0.48, pad * 0.48, out.width - pad * 0.96, out.height - pad * 0.96);
    ctx.strokeStyle = 'rgba(255, 234, 170, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad - 3, pad - 3, sw + 6, sh + 6);

    const r = Math.max(6, Math.round(pad * 0.34));
    drawCornerRosette(ctx, pad * 0.48, pad * 0.48, r);
    drawCornerRosette(ctx, out.width - pad * 0.48, pad * 0.48, r);
    drawCornerRosette(ctx, pad * 0.48, out.height - pad * 0.48, r);
    drawCornerRosette(ctx, out.width - pad * 0.48, out.height - pad * 0.48, r);

    const fontSize = Math.max(14, Math.round(footerH * 0.38));
    ctx.fillStyle = '#f6ebd4';
    ctx.font = `700 ${fontSize}px Spectral, Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `SILHOUETTE SYMPHONY  ·  ACT ${actNumber}: ${actTitle}`,
      pad + 10,
      sh + pad + footerH * 0.56
    );

    ctx.fillStyle = '#e6b852';
    ctx.font = `700 ${Math.round(fontSize * 0.7)}px "Space Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, out.width - pad - 10, sh + pad + footerH * 0.56);
  }

  const fullDataUrl = out.toDataURL('image/png');

  // Compact thumbnail for Keepsake Gallery persistence (360px wide JPEG)
  const thumbW = 360;
  const thumbH = Math.round((out.height / out.width) * thumbW);
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = thumbW;
  thumbCanvas.height = thumbH;
  const tctx = thumbCanvas.getContext('2d')!;
  tctx.drawImage(out, 0, 0, thumbW, thumbH);
  const thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.8);

  return { fullDataUrl, thumbDataUrl, canvas: out };
}

export function triggerPngDownload(dataUrl: string, filename: string): void {
  try {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    // Ignore in headless/sandboxed environments where downloads are restricted
  }
}

/**
 * Renders a shareable postcard PNG (always using Vintage Postcard if frame === 'none',
 * or the active frame otherwise), triggers PNG download, and attempts to copy to clipboard.
 */
export async function exportShareablePostcard(
  sourceCanvas: HTMLCanvasElement,
  actNumber: number,
  actTitle: string,
  frame: PhotoFrameId
): Promise<{
  fullDataUrl: string;
  thumbDataUrl: string;
  copiedToClipboard: boolean;
}> {
  const effectiveFrame: PhotoFrameId = frame === 'none' ? 'vintage_postcard' : frame;
  const { fullDataUrl, thumbDataUrl, canvas } = captureKeepsakeFromCanvas(
    sourceCanvas,
    actNumber,
    actTitle,
    effectiveFrame
  );
  const slug = actTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  const filename = `silhouette-symphony-postcard-act-${String(actNumber).padStart(2, '0')}-${slug || 'show'}.png`;
  triggerPngDownload(fullDataUrl, filename);

  let copiedToClipboard = false;
  if (!isInPlayablesEnv()) {
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === 'function' &&
        typeof ClipboardItem !== 'undefined'
      ) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (blob) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          copiedToClipboard = true;
        }
      }
    } catch {
      // Clipboard write may be blocked in sandboxed iframes — PNG download already succeeded
    }
  }

  return { fullDataUrl, thumbDataUrl, copiedToClipboard };
}
