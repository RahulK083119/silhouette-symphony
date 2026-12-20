import {
  PosterBackgroundId,
  PosterMotifId,
  PosterSilhouetteId,
  PosterStamp,
  PosterTemplateId,
  ShowPoster,
} from './types';

export const POSTER_CANVAS_W = 320;
export const POSTER_CANVAS_H = 440;
export const POSTER_RENDER_SCALE = 2;

export interface PosterTemplateMeta {
  id: PosterTemplateId;
  label: string;
  description: string;
}

export const POSTER_TEMPLATES: PosterTemplateMeta[] = [
  { id: 'gilded_deco', label: 'Gilded Deco', description: 'Stepped brass corner filigree' },
  { id: 'velvet_playbill', label: 'Velvet Playbill', description: 'Classic oval medallion frame' },
  { id: 'starlight_marquee', label: 'Starlight Marquee', description: 'Glowing bulb marquee rim' },
  { id: 'brass_arch', label: 'Brass Arch', description: 'Proscenium arch with laurel crest' },
];

export interface PosterBackgroundMeta {
  id: PosterBackgroundId;
  label: string;
  topColor: string;
  midColor: string;
  botColor: string;
  textColor: string;
  accentColor: string;
}

export const POSTER_BACKGROUNDS: PosterBackgroundMeta[] = [
  {
    id: 'crimson_velvet',
    label: 'Crimson Velvet',
    topColor: '#5c101b',
    midColor: '#360911',
    botColor: '#1a0508',
    textColor: '#fff3d4',
    accentColor: '#f4ca64',
  },
  {
    id: 'midnight_indigo',
    label: 'Midnight Indigo',
    topColor: '#1b2654',
    midColor: '#111636',
    botColor: '#090b1e',
    textColor: '#f4f0e4',
    accentColor: '#f5d278',
  },
  {
    id: 'antique_parchment',
    label: 'Antique Parchment',
    topColor: '#f4e4c2',
    midColor: '#dfc492',
    botColor: '#b9925c',
    textColor: '#28150c',
    accentColor: '#8c202a',
  },
  {
    id: 'emerald_salon',
    label: 'Emerald Salon',
    topColor: '#164d38',
    midColor: '#0d3123',
    botColor: '#071b13',
    textColor: '#f7efd9',
    accentColor: '#f0c65c',
  },
  {
    id: 'royal_amethyst',
    label: 'Royal Amethyst',
    topColor: '#421c5e',
    midColor: '#29103d',
    botColor: '#140721',
    textColor: '#fbf0ff',
    accentColor: '#f4ca64',
  },
  {
    id: 'burnished_gold',
    label: 'Burnished Gold',
    topColor: '#7a511c',
    midColor: '#4c2f0e',
    botColor: '#241407',
    textColor: '#fff6de',
    accentColor: '#ffe38e',
  },
];

export interface PosterMotifMeta {
  id: PosterMotifId;
  label: string;
  icon: string;
}

export const POSTER_MOTIFS: PosterMotifMeta[] = [
  { id: 'star', label: 'Star', icon: '★' },
  { id: 'moon', label: 'Crescent', icon: '☾' },
  { id: 'crown', label: 'Crown', icon: '♛' },
  { id: 'music_note', label: 'Note', icon: '♪' },
  { id: 'mask', label: 'Masks', icon: '🎭' },
  { id: 'sparkle', label: 'Sparkle', icon: '✦' },
  { id: 'curtain_tassel', label: 'Tassel', icon: '⚜' },
  { id: 'spotlight_beam', label: 'Starburst', icon: '✹' },
];

export interface PosterSilhouetteMeta {
  id: PosterSilhouetteId;
  label: string;
  /** Optional level index (0-based) to display a solved badge when the player has cleared that act */
  actIndex?: number;
}

export const POSTER_SILHOUETTES: PosterSilhouetteMeta[] = [
  { id: 'rabbit', label: 'Moon Rabbit', actIndex: 0 },
  { id: 'fox', label: 'Velvet Fox', actIndex: 2 },
  { id: 'swan', label: 'Silver Swan', actIndex: 4 },
  { id: 'stag', label: 'Royal Stag', actIndex: 6 },
  { id: 'castle', label: 'Shadow Castle', actIndex: 1 },
  { id: 'owl', label: 'Lantern Owl', actIndex: 3 },
  { id: 'airship', label: 'Brass Airship', actIndex: 25 },
  { id: 'dragon', label: 'Sovereign Dragon', actIndex: 51 },
  { id: 'none', label: 'None (Text Only)' },
];

export const POSTER_STAMP_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'Gilded Gold', hex: '#f4ca64' },
  { name: 'Warm Ivory', hex: '#fff2d1' },
  { name: 'Crimson Velvet', hex: '#c82438' },
  { name: 'Theatre Ink', hex: '#1e100a' },
  { name: 'Sapphire Mist', hex: '#7ac2ff' },
  { name: 'Emerald Leaf', hex: '#6be0a6' },
];

export const VALID_POSTER_TEMPLATES = new Set<PosterTemplateId>(POSTER_TEMPLATES.map((t) => t.id));
export const VALID_POSTER_BACKGROUNDS = new Set<PosterBackgroundId>(POSTER_BACKGROUNDS.map((b) => b.id));
export const VALID_POSTER_MOTIFS = new Set<PosterMotifId>(POSTER_MOTIFS.map((m) => m.id));
export const VALID_POSTER_SILHOUETTES = new Set<PosterSilhouetteId>(POSTER_SILHOUETTES.map((s) => s.id));

function drawStarPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, pts = 5): void {
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i * Math.PI) / pts - Math.PI / 2;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawMotifOnCanvas(
  ctx: CanvasRenderingContext2D,
  motif: PosterMotifId,
  x: number,
  y: number,
  scale: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  switch (motif) {
    case 'star':
      drawStarPath(ctx, 0, 0, 18, 7.5, 5);
      ctx.fill();
      break;
    case 'sparkle':
      drawStarPath(ctx, 0, 0, 20, 4.5, 4);
      ctx.fill();
      break;
    case 'spotlight_beam':
      drawStarPath(ctx, 0, 0, 20, 9, 8);
      ctx.fill();
      break;
    case 'moon':
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0.35 * Math.PI, 1.65 * Math.PI, false);
      ctx.arc(6, -2, 13, 1.55 * Math.PI, 0.45 * Math.PI, true);
      ctx.closePath();
      ctx.fill();
      break;
    case 'crown':
      ctx.beginPath();
      ctx.moveTo(-17, 10);
      ctx.lineTo(-19, -7);
      ctx.lineTo(-8, 1);
      ctx.lineTo(0, -13);
      ctx.lineTo(8, 1);
      ctx.lineTo(19, -7);
      ctx.lineTo(17, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-17, 12, 34, 4);
      break;
    case 'music_note':
      ctx.beginPath();
      ctx.ellipse(-6, 10, 7, 5, -0.35, 0, Math.PI * 2);
      ctx.ellipse(10, 6, 7, 5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-1, -14, 3.2, 23);
      ctx.fillRect(15, -18, 3.2, 23);
      ctx.beginPath();
      ctx.moveTo(-1, -14);
      ctx.lineTo(18.2, -18);
      ctx.lineTo(18.2, -12.5);
      ctx.lineTo(-1, -8.5);
      ctx.closePath();
      ctx.fill();
      break;
    case 'mask':
      // Classic comedy/tragedy theatrical mask silhouette
      ctx.beginPath();
      ctx.moveTo(-16, -12);
      ctx.quadraticCurveTo(0, -18, 16, -12);
      ctx.quadraticCurveTo(18, 6, 0, 16);
      ctx.quadraticCurveTo(-18, 6, -16, -12);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.ellipse(-6, -3, 3.5, 2.2, -0.15, 0, Math.PI * 2);
      ctx.ellipse(6, -3, 3.5, 2.2, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 3, 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    case 'curtain_tassel':
      ctx.beginPath();
      ctx.arc(0, -12, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5, -6);
      ctx.lineTo(5, -6);
      ctx.lineTo(10, 14);
      ctx.lineTo(0, 10);
      ctx.lineTo(-10, 14);
      ctx.closePath();
      ctx.fill();
      break;
  }

  ctx.restore();
}

function drawCenterSilhouette(
  ctx: CanvasRenderingContext2D,
  silhouette: PosterSilhouetteId,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  rimColor: string
): void {
  if (silhouette === 'none') return;

  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 100;
  ctx.scale(s, s);
  ctx.fillStyle = fill;
  ctx.shadowColor = rimColor;
  ctx.shadowBlur = 16;

  switch (silhouette) {
    case 'rabbit':
      ctx.beginPath();
      // Body
      ctx.ellipse(-10, 22, 30, 24, -0.15, 0, Math.PI * 2);
      // Tail
      ctx.moveTo(-40, 24);
      ctx.arc(-44, 24, 10, 0, Math.PI * 2);
      // Head
      ctx.moveTo(32, -8);
      ctx.arc(16, -8, 17, 0, Math.PI * 2);
      // Ears
      ctx.ellipse(8, -42, 7.5, 28, -0.22, 0, Math.PI * 2);
      ctx.ellipse(23, -44, 7, 29, 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'fox':
      ctx.beginPath();
      // Sitting body
      ctx.ellipse(-4, 22, 24, 28, 0.1, 0, Math.PI * 2);
      // Fluffy tail
      ctx.ellipse(-36, 16, 15, 32, -0.58, 0, Math.PI * 2);
      // Head
      ctx.arc(12, -12, 16, 0, Math.PI * 2);
      ctx.fill();
      // Snout & ears
      ctx.beginPath();
      ctx.moveTo(22, -16);
      ctx.lineTo(44, -8);
      ctx.lineTo(20, -2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2, -22);
      ctx.lineTo(-4, -48);
      ctx.lineTo(14, -26);
      ctx.moveTo(14, -24);
      ctx.lineTo(24, -48);
      ctx.lineTo(26, -20);
      ctx.closePath();
      ctx.fill();
      break;

    case 'swan':
      ctx.beginPath();
      ctx.ellipse(-8, 22, 42, 20, -0.05, 0, Math.PI * 2);
      ctx.fill();
      // Wing arch
      ctx.beginPath();
      ctx.moveTo(-46, 20);
      ctx.quadraticCurveTo(-24, -18, 14, 10);
      ctx.lineTo(-34, 26);
      ctx.closePath();
      ctx.fill();
      // Graceful S-neck
      ctx.lineWidth = 10;
      ctx.strokeStyle = fill;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(24, 16);
      ctx.bezierCurveTo(36, -6, 12, -30, 28, -42);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(31, -41, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(39, -43);
      ctx.lineTo(52, -37);
      ctx.lineTo(39, -35);
      ctx.closePath();
      ctx.fill();
      break;

    case 'stag':
      ctx.beginPath();
      ctx.ellipse(-4, 16, 32, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Legs
      ctx.fillRect(-26, 24, 7, 32);
      ctx.fillRect(14, 24, 7, 32);
      // Neck & head
      ctx.beginPath();
      ctx.moveTo(14, 8);
      ctx.lineTo(26, -24);
      ctx.lineTo(38, -20);
      ctx.lineTo(26, 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(34, -24, 14, 9, -0.15, 0, Math.PI * 2);
      ctx.fill();
      // Antlers
      ctx.strokeStyle = fill;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(28, -32);
      ctx.lineTo(14, -56);
      ctx.moveTo(21, -44);
      ctx.lineTo(6, -46);
      ctx.moveTo(32, -32);
      ctx.lineTo(44, -58);
      ctx.moveTo(38, -46);
      ctx.lineTo(52, -48);
      ctx.stroke();
      break;

    case 'castle':
      // Main keep & towers
      ctx.fillRect(-46, 2, 92, 46);
      ctx.fillRect(-48, -24, 20, 72);
      ctx.fillRect(28, -24, 20, 72);
      ctx.fillRect(-15, -36, 30, 84);
      // Spires
      ctx.beginPath();
      ctx.moveTo(-52, -24);
      ctx.lineTo(-38, -50);
      ctx.lineTo(-24, -24);
      ctx.moveTo(24, -24);
      ctx.lineTo(38, -50);
      ctx.lineTo(52, -24);
      ctx.moveTo(-20, -36);
      ctx.lineTo(0, -68);
      ctx.lineTo(20, -36);
      ctx.closePath();
      ctx.fill();
      break;

    case 'owl':
      ctx.beginPath();
      ctx.ellipse(0, 14, 28, 36, 0, 0, Math.PI * 2);
      ctx.arc(0, -24, 20, 0, Math.PI * 2);
      ctx.fill();
      // Ear tufts
      ctx.beginPath();
      ctx.moveTo(-18, -32);
      ctx.lineTo(-24, -50);
      ctx.lineTo(-8, -40);
      ctx.moveTo(18, -32);
      ctx.lineTo(24, -50);
      ctx.lineTo(8, -40);
      ctx.closePath();
      ctx.fill();
      // Glowing eyes
      ctx.fillStyle = rimColor;
      ctx.beginPath();
      ctx.arc(-8, -24, 4.5, 0, Math.PI * 2);
      ctx.arc(8, -24, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'airship':
      ctx.beginPath();
      ctx.ellipse(0, -14, 48, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tail fins
      ctx.beginPath();
      ctx.moveTo(-36, -24);
      ctx.lineTo(-56, -40);
      ctx.lineTo(-46, -14);
      ctx.lineTo(-56, 8);
      ctx.lineTo(-36, -4);
      ctx.closePath();
      ctx.fill();
      // Gondola
      ctx.fillRect(-16, 18, 32, 14);
      ctx.strokeStyle = fill;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(-10, 18);
      ctx.moveTo(12, 8);
      ctx.lineTo(10, 18);
      ctx.stroke();
      break;

    case 'dragon':
      // Sweeping winged dragon silhouette
      ctx.beginPath();
      // Body & tail
      ctx.moveTo(-48, 36);
      ctx.quadraticCurveTo(-18, 40, 10, 12);
      ctx.quadraticCurveTo(22, -6, 36, -14);
      ctx.lineTo(54, -24);
      ctx.lineTo(38, -28);
      ctx.lineTo(26, -42);
      ctx.lineTo(22, -24);
      ctx.quadraticCurveTo(4, -8, -14, 18);
      ctx.closePath();
      ctx.fill();
      // Left & right majestic bat wings
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(-52, -40);
      ctx.lineTo(-44, -10);
      ctx.lineTo(-30, -16);
      ctx.lineTo(-24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(44, -52);
      ctx.lineTo(48, -22);
      ctx.lineTo(30, -24);
      ctx.lineTo(22, -4);
      ctx.closePath();
      ctx.fill();
      break;
  }

  ctx.restore();
}

function wrapPosterText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 3);
}

/**
 * Renders a complete ShowPoster onto a 2D canvas context.
 * Accepts optional preloaded keepsakeImage and paintImage for synchronous rendering.
 */
export function renderPosterToContext(
  ctx: CanvasRenderingContext2D,
  poster: Pick<
    ShowPoster,
    | 'title'
    | 'subtitle'
    | 'template'
    | 'background'
    | 'silhouette'
    | 'showCurtains'
    | 'showSpotlights'
    | 'showStars'
    | 'stamps'
  >,
  keepsakeImg?: HTMLImageElement | null,
  paintLayer?: HTMLCanvasElement | HTMLImageElement | null
): void {
  const w = POSTER_CANVAS_W;
  const h = POSTER_CANVAS_H;
  const scaleX = ctx.canvas.width > 0 ? ctx.canvas.width / w : 1;
  const scaleY = ctx.canvas.height > 0 ? ctx.canvas.height / h : 1;
  const bg = POSTER_BACKGROUNDS.find((b) => b.id === poster.background) ?? POSTER_BACKGROUNDS[0];
  const isLightBg = poster.background === 'antique_parchment';

  ctx.save();
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // 1. Rich theatrical backdrop gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, bg.topColor);
  grad.addColorStop(0.55, bg.midColor);
  grad.addColorStop(1, bg.botColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle paper vignette / texture grain
  const rad = ctx.createRadialGradient(w * 0.5, h * 0.44, 24, w * 0.5, h * 0.44, w * 0.85);
  rad.addColorStop(0, isLightBg ? 'rgba(255, 250, 232, 0.25)' : 'rgba(255, 214, 128, 0.18)');
  rad.addColorStop(1, 'rgba(10, 4, 3, 0.42)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  // 2. Optional Dual Spotlight Beams
  if (poster.showSpotlights) {
    ctx.save();
    for (const side of [-1, 1]) {
      const beamGrad = ctx.createLinearGradient(side < 0 ? 14 : w - 14, 18, w * 0.5, h * 0.65);
      beamGrad.addColorStop(0, isLightBg ? 'rgba(244, 198, 92, 0.34)' : 'rgba(255, 224, 140, 0.26)');
      beamGrad.addColorStop(1, 'rgba(255, 224, 140, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(side < 0 ? 12 : w - 12, 16);
      ctx.lineTo(w * 0.5 + side * 125, h * 0.68);
      ctx.lineTo(w * 0.5 - side * 55, h * 0.68);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Optional Starfield
  if (poster.showStars) {
    ctx.save();
    ctx.fillStyle = bg.accentColor;
    const starCoords: Array<[number, number, number]> = [
      [48, 72, 4.5], [272, 78, 5], [76, 132, 3.2], [248, 128, 3.5],
      [44, 238, 3.8], [276, 234, 4.2], [86, 302, 3], [236, 304, 3.2],
      [160, 58, 5.5], [112, 86, 2.8], [210, 86, 2.8],
    ];
    for (const [sx, sy, sr] of starCoords) {
      ctx.globalAlpha = 0.72;
      drawStarPath(ctx, sx, sy, sr, sr * 0.42, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Centerpiece Medallion / Illuminated Paper Disc + Silhouette or Keepsake Photo
  const discX = w * 0.5;
  const discY = h * 0.455;
  const discR = 90;

  ctx.save();
  // Warm backlit paper moon disc
  const moonGrad = ctx.createRadialGradient(discX, discY - 8, 12, discX, discY, discR);
  moonGrad.addColorStop(0, '#fff7dc');
  moonGrad.addColorStop(0.7, '#f0d396');
  moonGrad.addColorStop(1, '#c89b52');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(discX, discY, discR, 0, Math.PI * 2);
  ctx.fill();

  if (keepsakeImg && keepsakeImg.complete && keepsakeImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(discX, discY, discR - 4, 0, Math.PI * 2);
    ctx.clip();
    const imgAspect = keepsakeImg.naturalWidth / Math.max(1, keepsakeImg.naturalHeight);
    const drawH = (discR - 4) * 2;
    const drawW = drawH * imgAspect;
    ctx.drawImage(keepsakeImg, discX - drawW * 0.5, discY - drawH * 0.5, drawW, drawH);
    ctx.restore();
  } else {
    drawCenterSilhouette(ctx, poster.silhouette, discX, discY + 2, 122, '#1d0d08', bg.accentColor);
  }

  // Brass medallion ring
  ctx.strokeStyle = bg.accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(discX, discY, discR + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.arc(discX, discY, discR + 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 5. Optional Velvet Curtains Framing Top & Sides
  if (poster.showCurtains) {
    ctx.save();
    const curtainGrad = ctx.createLinearGradient(0, 0, 62, 0);
    curtainGrad.addColorStop(0, '#5a0c18');
    curtainGrad.addColorStop(0.65, '#8c1728');
    curtainGrad.addColorStop(1, '#3d070f');
    ctx.fillStyle = curtainGrad;

    // Left drape
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(84, 0);
    ctx.quadraticCurveTo(44, h * 0.34, 24, h * 0.62);
    ctx.lineTo(36, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Right drape
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w - 84, 0);
    ctx.quadraticCurveTo(w - 44, h * 0.34, w - 24, h * 0.62);
    ctx.lineTo(w - 36, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Top valance swags
    ctx.fillStyle = '#6d101f';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, 26);
    ctx.quadraticCurveTo(w * 0.75, 48, w * 0.5, 24);
    ctx.quadraticCurveTo(w * 0.25, 48, 0, 26);
    ctx.closePath();
    ctx.fill();

    // Gold trim along valance
    ctx.strokeStyle = '#f4ca64';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.quadraticCurveTo(w * 0.25, 48, w * 0.5, 24);
    ctx.quadraticCurveTo(w * 0.75, 48, w, 26);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Template Frame Border Ornamentation
  ctx.save();
  ctx.strokeStyle = bg.accentColor;
  if (poster.template === 'gilded_deco') {
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(21, 21, w - 42, h - 42);
    // Art-deco corner brackets
    const corners: Array<[number, number, number, number]> = [
      [14, 14, 1, 1],
      [w - 14, 14, -1, 1],
      [14, h - 14, 1, -1],
      [w - 14, h - 14, -1, -1],
    ];
    ctx.lineWidth = 2.5;
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 28, cy);
      ctx.lineTo(cx + dx * 28, cy + dy * 12);
      ctx.lineTo(cx + dx * 12, cy + dy * 12);
      ctx.lineTo(cx + dx * 12, cy + dy * 28);
      ctx.lineTo(cx, cy + dy * 28);
      ctx.stroke();
    }
  } else if (poster.template === 'velvet_playbill') {
    ctx.lineWidth = 2.5;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.3;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.setLineDash([]);
    // Top & bottom diamond ornaments
    for (const oy of [16, h - 16]) {
      ctx.fillStyle = bg.accentColor;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, oy - 7);
      ctx.lineTo(w * 0.5 + 10, oy);
      ctx.lineTo(w * 0.5, oy + 7);
      ctx.lineTo(w * 0.5 - 10, oy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (poster.template === 'starlight_marquee') {
    ctx.lineWidth = 2.5;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    // Glowing marquee bulbs around the perimeter
    ctx.fillStyle = '#fff2be';
    ctx.shadowColor = '#f4ca64';
    ctx.shadowBlur = 8;
    for (let x = 22; x <= w - 22; x += 23) {
      ctx.beginPath();
      ctx.arc(x, 14, 3.2, 0, Math.PI * 2);
      ctx.arc(x, h - 14, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = 36; y <= h - 36; y += 24) {
      ctx.beginPath();
      ctx.arc(14, y, 3.2, 0, Math.PI * 2);
      ctx.arc(w - 14, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (poster.template === 'brass_arch') {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, h - 18);
    ctx.lineTo(18, 96);
    ctx.arc(w * 0.5, 96, w * 0.5 - 18, Math.PI, 0, false);
    ctx.lineTo(w - 18, h - 18);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(25, h - 25);
    ctx.lineTo(25, 98);
    ctx.arc(w * 0.5, 98, w * 0.5 - 25, Math.PI, 0, false);
    ctx.lineTo(w - 25, h - 25);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  // 7. User-placed decorative motif stamps
  for (const st of poster.stamps) {
    drawMotifOnCanvas(ctx, st.motif, st.u * w, st.v * h, st.scale, st.color);
  }

  // 8. Optional freehand gold-leaf paint layer
  if (paintLayer) {
    ctx.drawImage(paintLayer, 0, 0, w, h);
  }

  // 9. Theatrical Typography: Top Kicker, Main Title & Subtitle
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top kicker
  ctx.font = '700 10px "Space Mono", monospace';
  ctx.fillStyle = bg.accentColor;
  ctx.fillText('SILHOUETTE SYMPHONY PRESENTS', w * 0.5, 48);

  // Decorative rule under kicker
  ctx.strokeStyle = bg.accentColor;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, 60);
  ctx.lineTo(w * 0.76, 60);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Main Show Title (bottom banner area)
  const titleText = (poster.title || 'Untitled Show').trim();
  ctx.font = '700 25px "Spectral", Georgia, serif';
  ctx.fillStyle = bg.textColor;
  ctx.shadowColor = isLightBg ? 'rgba(255, 240, 200, 0.5)' : 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 8;
  const titleLines = wrapPosterText(ctx, titleText, w - 62);
  const titleStartY = titleLines.length > 1 ? h - 106 : h - 96;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, w * 0.5, titleStartY + idx * 26);
  });

  // Subtitle
  const subText = (poster.subtitle || '').trim();
  if (subText) {
    ctx.shadowBlur = 4;
    ctx.font = '400 12.5px "Spectral", Georgia, serif';
    ctx.fillStyle = bg.accentColor;
    const subLines = wrapPosterText(ctx, subText, w - 68);
    const subStartY = titleStartY + titleLines.length * 26 + 5;
    subLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, w * 0.5, subStartY + idx * 16);
    });
  }

  // Footer playbill line (cleanly inset above all template borders)
  ctx.shadowBlur = 0;
  ctx.font = '700 8.5px "Space Mono", monospace';
  ctx.fillStyle = bg.accentColor;
  ctx.globalAlpha = 0.82;
  ctx.fillText('★ GRAND PAPER THEATRE · NIGHTLY ★', w * 0.5, h - 34);
  ctx.restore();
  ctx.restore();
}

export function renderPosterToDataUrl(
  poster: Pick<
    ShowPoster,
    | 'title'
    | 'subtitle'
    | 'template'
    | 'background'
    | 'silhouette'
    | 'showCurtains'
    | 'showSpotlights'
    | 'showStars'
    | 'stamps'
  >,
  keepsakeImg?: HTMLImageElement | null,
  paintLayer?: HTMLCanvasElement | HTMLImageElement | null
): string {
  const canvas = document.createElement('canvas');
  canvas.width = POSTER_CANVAS_W * POSTER_RENDER_SCALE;
  canvas.height = POSTER_CANVAS_H * POSTER_RENDER_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  renderPosterToContext(ctx, poster, keepsakeImg, paintLayer);
  return canvas.toDataURL('image/jpeg', 0.92);
}

export function createDefaultShowPosters(): ShowPoster[] {
  const nowIso = new Date().toISOString().slice(0, 10);
  const defaults: Array<Omit<ShowPoster, 'renderedDataUrl'>> = [
    {
      id: 'poster_default_rabbit',
      title: 'The Moon Rabbit',
      subtitle: 'Act I · Woodland Fables in Golden Light',
      template: 'starlight_marquee',
      background: 'crimson_velvet',
      silhouette: 'rabbit',
      keepsakeDataUrl: null,
      showCurtains: true,
      showSpotlights: true,
      showStars: true,
      stamps: [
        { id: 'st_1', motif: 'moon', u: 0.22, v: 0.27, scale: 0.9, color: '#f4ca64' },
        { id: 'st_2', motif: 'sparkle', u: 0.78, v: 0.27, scale: 0.9, color: '#fff2d1' },
      ],
      paintDataUrl: null,
      createdIso: nowIso,
    },
    {
      id: 'poster_default_dragon',
      title: 'The Sovereign Dragon',
      subtitle: 'Grand Finale · Wings of Paper & Brass',
      template: 'gilded_deco',
      background: 'midnight_indigo',
      silhouette: 'dragon',
      keepsakeDataUrl: null,
      showCurtains: false,
      showSpotlights: true,
      showStars: true,
      stamps: [
        { id: 'st_3', motif: 'crown', u: 0.5, v: 0.19, scale: 0.95, color: '#f4ca64' },
        { id: 'st_4', motif: 'star', u: 0.2, v: 0.66, scale: 0.72, color: '#f4ca64' },
        { id: 'st_5', motif: 'star', u: 0.8, v: 0.66, scale: 0.72, color: '#f4ca64' },
      ],
      paintDataUrl: null,
      createdIso: nowIso,
    },
  ];

  return defaults.map((p) => ({
    ...p,
    renderedDataUrl: renderPosterToDataUrl(p),
  }));
}

export function createBlankPosterDraft(): ShowPoster {
  const base: Omit<ShowPoster, 'renderedDataUrl'> = {
    id: `poster_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'Midnight Marionette',
    subtitle: 'One Night Only · Grand Paper Stage',
    template: 'velvet_playbill',
    background: 'crimson_velvet',
    silhouette: 'swan',
    keepsakeDataUrl: null,
    showCurtains: true,
    showSpotlights: true,
    showStars: true,
    stamps: [],
    paintDataUrl: null,
    createdIso: new Date().toISOString().slice(0, 10),
  };
  return {
    ...base,
    renderedDataUrl: renderPosterToDataUrl(base),
  };
}
