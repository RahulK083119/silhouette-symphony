import {
  HatId,
  ScarfId,
  SpotlightGelId,
  StoryPerformance,
  StoryPuppetShapeId,
} from './types';
import { generateAutoKeyframes, sampleStoryKeyframes } from './storyMode';

const GEL_COLORS: Record<SpotlightGelId, { core: string; mid: string; edge: string; accent: string }> = {
  amber: {
    core: '#fff2cc',
    mid: '#f0b858',
    edge: '#5a3110',
    accent: '#f7c96e',
  },
  tungsten: {
    core: '#fff8ea',
    mid: '#f2d6a2',
    edge: '#594225',
    accent: '#ffe4b5',
  },
  rose: {
    core: '#ffe0ec',
    mid: '#e87aa6',
    edge: '#541936',
    accent: '#ff9ec4',
  },
  indigo: {
    core: '#dde0ff',
    mid: '#5a62d9',
    edge: '#16184d',
    accent: '#8f96ff',
  },
  cyan: {
    core: '#dbfaff',
    mid: '#3cc7e6',
    edge: '#0e3c4d',
    accent: '#7eeaff',
  },
  crimson: {
    core: '#ffd8d8',
    mid: '#d94858',
    edge: '#4d0e1a',
    accent: '#ff7084',
  },
  sapphire: {
    core: '#d8eaff',
    mid: '#4a7ed6',
    edge: '#11224a',
    accent: '#78b0ff',
  },
  emerald: {
    core: '#d8ffe8',
    mid: '#3ca36e',
    edge: '#0f3825',
    accent: '#6ee0a4',
  },
  amethyst: {
    core: '#f0dcff',
    mid: '#8e54c9',
    edge: '#2d124a',
    accent: '#c48eff',
  },
};

export interface LobbyScreeningCallbacks {
  onCue?: (speaker: string, text: string) => void;
  onFinish?: (story: StoryPerformance) => void;
}

/**
 * Interactive 2D Shadow Puppet Projector Screen for the Theatre Lobby.
 * Replays recorded/shared StoryPerformance keyframes, spotlight gel shifts,
 * light-height parallax, dressed puppet silhouettes, and synchronized cues
 * right inside the Theatre Lobby modal.
 */
export class LobbyScreeningPlayer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private story: StoryPerformance | null = null;
  private elapsed = 0;
  private playing = false;
  private ended = false;
  private rafId: number | null = null;
  private lastTs = 0;
  private nextCueIdx = 0;
  private activeSubtitle: { speaker: string; text: string; hideAt: number } | null = null;
  private callbacks: LobbyScreeningCallbacks;

  constructor(canvas: HTMLCanvasElement, callbacks: LobbyScreeningCallbacks = {}) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D context for Lobby Screening Screen');
    }
    this.ctx = context;
    this.callbacks = callbacks;
  }

  public loadStory(story: StoryPerformance, autoPlay = true): void {
    const playable: StoryPerformance = {
      ...story,
      cues: story.cues.map((c) => ({ ...c })).sort((a, b) => a.timeSec - b.timeSec),
      keyframes:
        story.keyframes.length > 0
          ? story.keyframes
          : generateAutoKeyframes(story.puppets, story.spotlightGel, story.durationSec),
    };
    const lastCue = playable.cues.length > 0 ? playable.cues[playable.cues.length - 1].timeSec + 3.6 : 0;
    const lastKf = playable.keyframes.length > 0 ? playable.keyframes[playable.keyframes.length - 1].t : 0;
    playable.durationSec = Math.max(4.5, playable.durationSec, lastCue, lastKf);

    this.story = playable;
    this.elapsed = 0;
    this.nextCueIdx = 0;
    this.ended = false;
    this.activeSubtitle = null;
    this.playing = autoPlay;
    this.renderFrame();
    if (autoPlay) {
      this.startLoop();
    } else {
      this.stopLoop();
    }
  }

  public getStory(): StoryPerformance | null {
    return this.story;
  }

  public isPlaying(): boolean {
    return this.playing && !this.ended;
  }

  public getProgress(): { elapsed: number; duration: number; ended: boolean } {
    return {
      elapsed: this.elapsed,
      duration: this.story?.durationSec ?? 0,
      ended: this.ended,
    };
  }

  public togglePlayPause(): boolean {
    if (!this.story) return false;
    if (this.ended) {
      this.restart();
      return true;
    }
    this.playing = !this.playing;
    if (this.playing) {
      this.startLoop();
    } else {
      this.stopLoop();
      this.renderFrame();
    }
    return this.playing;
  }

  public restart(): void {
    if (!this.story) return;
    this.elapsed = 0;
    this.nextCueIdx = 0;
    this.ended = false;
    this.activeSubtitle = null;
    this.playing = true;
    this.startLoop();
  }

  public stop(): void {
    this.playing = false;
    this.stopLoop();
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (now: number) => {
      this.rafId = null;
      if (!this.playing || !this.story) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.step(dt);
      this.renderFrame();
      if (this.playing) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private step(dt: number): void {
    if (!this.story || this.ended) return;
    this.elapsed += dt;

    // Trigger narration / dialogue cues
    while (
      this.nextCueIdx < this.story.cues.length &&
      this.story.cues[this.nextCueIdx].timeSec <= this.elapsed
    ) {
      const cue = this.story.cues[this.nextCueIdx];
      this.nextCueIdx++;
      const nextCue = this.story.cues[this.nextCueIdx];
      const span = nextCue ? Math.max(2.2, nextCue.timeSec - cue.timeSec - 0.15) : 4.2;
      this.activeSubtitle = {
        speaker: cue.speaker,
        text: cue.text,
        hideAt: this.elapsed + Math.min(5.5, span),
      };
      this.callbacks.onCue?.(cue.speaker, cue.text);
    }

    if (this.activeSubtitle && this.elapsed >= this.activeSubtitle.hideAt) {
      this.activeSubtitle = null;
    }

    if (this.elapsed >= this.story.durationSec) {
      this.elapsed = this.story.durationSec;
      this.ended = true;
      this.playing = false;
      this.activeSubtitle = {
        speaker: 'Curtain Call',
        text: 'Finis! Applaud the puppeteer or press Restart to watch again.',
        hideAt: this.story.durationSec + 99,
      };
      this.callbacks.onFinish?.(this.story);
    }
  }

  public renderFrame(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!this.story) {
      ctx.fillStyle = '#1b100b';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    const sample = sampleStoryKeyframes(
      this.story.keyframes,
      this.elapsed,
      this.story.puppets.length,
      this.story.spotlightGel
    );
    const pal = GEL_COLORS[sample.gel] ?? GEL_COLORS.amber;

    // Light height shifts spotlight vertical focus & shadow projection angle
    const lightNorm = Math.max(0, Math.min(1, (sample.lightY - 0.5) / 1.8));
    const spotX = w * 0.5;
    const spotY = h * (0.62 - lightNorm * 0.32);

    // 1. Illuminated parchment paper theatre screen backdrop
    const bgGrad = ctx.createRadialGradient(spotX, spotY, 16, spotX, h * 0.5, w * 0.68);
    bgGrad.addColorStop(0, pal.core);
    bgGrad.addColorStop(0.46, pal.mid);
    bgGrad.addColorStop(1, pal.edge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle paper grain / theatrical lamp dust motes
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#fff9e6';
    for (let i = 0; i < 18; i++) {
      const mx = ((i * 73 + this.elapsed * (12 + (i % 4) * 5)) % (w - 40)) + 20;
      const my = ((i * 47 + Math.sin(this.elapsed * 0.9 + i) * 18) % (h - 70)) + 24;
      const r = 1.2 + (i % 3) * 0.8;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Stage floor silhouette strip
    ctx.fillStyle = '#160b07';
    ctx.fillRect(0, h - 42, w, 42);

    // 3. Draw shadow puppets spaced gracefully across the screen
    const count = this.story.puppets.length;
    const spacing = count === 1 ? 0 : count === 2 ? w * 0.34 : w * 0.27;
    const startX = w * 0.5 - ((count - 1) * spacing) * 0.5;
    const shadowLift = (lightNorm - 0.5) * 28;

    this.story.puppets.forEach((p, idx) => {
      const px = startX + idx * spacing;
      const rot = sample.rots[idx] ?? 0;
      const bob = Math.sin(this.elapsed * 2.2 + idx * 1.9) * 5;
      const py = h * 0.54 + shadowLift + bob;
      const isActive = idx === sample.activePuppet;

      this.drawShadowPuppet(
        ctx,
        px,
        py,
        p.shapeId,
        rot,
        p.hat,
        p.scarf,
        isActive,
        pal.accent
      );
    });

    // 4. Side velvet curtain silhouettes framing the lobby projector screen
    this.drawCurtainFrame(ctx, w, h, this.ended ? 0.24 : 0.08);

    // 5. Subtitle parchment ribbon
    if (this.activeSubtitle) {
      this.drawSubtitleBanner(ctx, w, h, this.activeSubtitle.speaker, this.activeSubtitle.text);
    }

    // 6. Subtle playback progress bar along bottom edge
    const pct = this.story.durationSec > 0 ? Math.min(1, this.elapsed / this.story.durationSec) : 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, h - 5, w, 5);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0, h - 5, w * pct, 5);
  }

  private drawCurtainFrame(ctx: CanvasRenderingContext2D, w: number, h: number, closeAmount: number): void {
    const cw = Math.max(28, w * closeAmount);
    const leftGrad = ctx.createLinearGradient(0, 0, cw, 0);
    leftGrad.addColorStop(0, '#2a060d');
    leftGrad.addColorStop(0.7, '#5c0e1d');
    leftGrad.addColorStop(1, '#31060e');

    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cw, 0);
    ctx.quadraticCurveTo(cw * 0.72, h * 0.52, cw * 0.92, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    const rightGrad = ctx.createLinearGradient(w - cw, 0, w, 0);
    rightGrad.addColorStop(0, '#31060e');
    rightGrad.addColorStop(0.3, '#5c0e1d');
    rightGrad.addColorStop(1, '#2a060d');

    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w - cw, 0);
    ctx.quadraticCurveTo(w - cw * 0.72, h * 0.52, w - cw * 0.92, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Top valence arch trim
    ctx.fillStyle = '#3a0812';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = 'rgba(232, 185, 72, 0.72)';
    ctx.fillRect(0, 14, w, 2);
  }

  private drawSubtitleBanner(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    speaker: string,
    text: string
  ): void {
    const boxW = Math.min(w - 64, 520);
    const boxH = 54;
    const x = (w - boxW) * 0.5;
    const y = h - boxH - 14;

    ctx.save();
    ctx.fillStyle = 'rgba(18, 9, 6, 0.84)';
    ctx.strokeStyle = 'rgba(244, 202, 100, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5cb66';
    ctx.font = 'bold 11px "Space Mono", monospace';
    ctx.fillText(speaker.toUpperCase(), w * 0.5, y + 17);

    ctx.fillStyle = '#fff5e2';
    ctx.font = '14px "Spectral", Georgia, serif';
    const trimmed = text.length > 74 ? `${text.slice(0, 71)}...` : text;
    ctx.fillText(trimmed, w * 0.5, y + 38);
    ctx.restore();
  }

  private drawShadowPuppet(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    shape: StoryPuppetShapeId,
    rotY: number,
    hat: HatId,
    scarf: ScarfId,
    isActive: boolean,
    accentColor: string
  ): void {
    // 2.5D foreshortening as puppet rotates around Y
    const rawCos = Math.cos(rotY);
    const scaleX = (rawCos >= 0 ? 1 : -1) * Math.max(0.24, Math.abs(rawCos));
    const tilt = Math.sin(rotY) * 0.08;

    ctx.save();
    // Puppeteer rod extending downward from puppet to stage floor
    ctx.strokeStyle = 'rgba(26, 12, 8, 0.58)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y + 34);
    ctx.lineTo(x, this.canvas.height - 32);
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scaleX, 1);

    // Subtle soft shadow halo
    ctx.shadowColor = isActive ? accentColor : 'rgba(16, 6, 4, 0.45)';
    ctx.shadowBlur = isActive ? 14 : 6;
    ctx.fillStyle = '#140906';

    this.tracePuppetSilhouette(ctx, shape);

    // Flowing costume / cape silhouette if equipped
    if (scarf !== 'none') {
      ctx.save();
      const wave = Math.sin(this.elapsed * 3.8 + rotY) * 7;
      ctx.fillStyle = '#1b0c08';
      ctx.beginPath();
      if (scarf === 'velvet_cape') {
        ctx.moveTo(-10, -4);
        ctx.quadraticCurveTo(-36 + wave, 18, -32 + wave, 48);
        ctx.lineTo(14 + wave * 0.5, 44);
        ctx.quadraticCurveTo(18, 14, 10, -4);
        ctx.closePath();
      } else if (scarf === 'clockwork_collar' || scarf === 'harlequin_ruff') {
        ctx.ellipse(0, 4, 24, 9, 0, 0, Math.PI * 2);
      } else {
        ctx.moveTo(6, 4);
        ctx.quadraticCurveTo(22 + wave, 18, 16 + wave, 40);
        ctx.lineTo(6 + wave * 0.6, 36);
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();
    }

    // Theatrical hat / mask silhouette if equipped
    if (hat !== 'none') {
      this.drawHatSilhouette(ctx, hat);
    }

    ctx.restore();
  }

  private drawHatSilhouette(ctx: CanvasRenderingContext2D, hat: HatId): void {
    ctx.save();
    ctx.translate(0, -46);
    ctx.fillStyle = '#140906';
    switch (hat) {
      case 'tophat':
        ctx.fillRect(-18, -2, 36, 5);
        ctx.fillRect(-11, -24, 22, 23);
        break;
      case 'jester':
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(-24, -18);
        ctx.lineTo(-4, -8);
        ctx.lineTo(0, -24);
        ctx.lineTo(6, -8);
        ctx.lineTo(24, -18);
        ctx.lineTo(14, 0);
        ctx.closePath();
        ctx.fill();
        break;
      case 'wizard':
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-13, 0);
        ctx.lineTo(3, -32);
        ctx.lineTo(13, 0);
        ctx.closePath();
        ctx.fill();
        break;
      case 'crown':
      case 'starlight_crown':
      case 'dragon_helm':
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(-16, -16);
        ctx.lineTo(-6, -8);
        ctx.lineTo(0, -20);
        ctx.lineTo(6, -8);
        ctx.lineTo(16, -16);
        ctx.lineTo(14, 0);
        ctx.closePath();
        ctx.fill();
        break;
      case 'phantom_mask':
      case 'brass_monocle':
        ctx.beginPath();
        ctx.arc(10, 10, 9, 0, Math.PI * 2);
        ctx.strokeStyle = '#f4ca64';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      case 'beret':
      default:
        ctx.beginPath();
        ctx.ellipse(2, -5, 17, 7, -0.18, 0, Math.PI * 2);
        ctx.fill();
        break;
    }
    ctx.restore();
  }

  private tracePuppetSilhouette(ctx: CanvasRenderingContext2D, shape: StoryPuppetShapeId): void {
    ctx.beginPath();
    switch (shape) {
      case 'rabbit':
        // Body + head + two tall ears
        ctx.ellipse(0, 16, 22, 26, 0, 0, Math.PI * 2);
        ctx.ellipse(8, -14, 15, 14, 0, 0, Math.PI * 2);
        ctx.ellipse(2, -40, 5.5, 19, -0.22, 0, Math.PI * 2);
        ctx.ellipse(14, -40, 5.5, 19, 0.14, 0, Math.PI * 2);
        ctx.ellipse(-20, 28, 7, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'fox':
        // Sleek body, pointed ears & bushy tail
        ctx.ellipse(0, 14, 24, 18, 0, 0, Math.PI * 2);
        ctx.ellipse(18, -10, 15, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(10, -18);
        ctx.lineTo(14, -36);
        ctx.lineTo(22, -18);
        ctx.moveTo(22, -18);
        ctx.lineTo(28, -34);
        ctx.lineTo(31, -14);
        ctx.moveTo(28, -12);
        ctx.lineTo(44, -6);
        ctx.lineTo(26, -2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-30, 8, 20, 10, -0.45, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'swan':
        ctx.ellipse(-4, 18, 30, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#140906';
        ctx.beginPath();
        ctx.moveTo(16, 12);
        ctx.bezierCurveTo(30, -8, 10, -34, 24, -38);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(25, -36, 9, 6, 0.2, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'owl':
        ctx.ellipse(0, 10, 24, 30, 0, 0, Math.PI * 2);
        ctx.ellipse(0, -22, 18, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-14, -32);
        ctx.lineTo(-20, -45);
        ctx.lineTo(-6, -34);
        ctx.moveTo(14, -32);
        ctx.lineTo(20, -45);
        ctx.lineTo(6, -34);
        ctx.fill();
        // Glowing eye cutouts
        ctx.fillStyle = '#ffe59e';
        ctx.beginPath();
        ctx.arc(-7, -22, 3.2, 0, Math.PI * 2);
        ctx.arc(7, -22, 3.2, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'castle':
        ctx.fillRect(-30, -6, 60, 48);
        ctx.fillRect(-34, -32, 16, 74);
        ctx.fillRect(18, -32, 16, 74);
        ctx.fillRect(-10, -44, 20, 86);
        ctx.beginPath();
        ctx.moveTo(-36, -32);
        ctx.lineTo(-26, -50);
        ctx.lineTo(-16, -32);
        ctx.moveTo(16, -32);
        ctx.lineTo(26, -50);
        ctx.lineTo(36, -32);
        ctx.moveTo(-12, -44);
        ctx.lineTo(0, -64);
        ctx.lineTo(12, -44);
        ctx.fill();
        break;

      case 'whale':
        ctx.ellipse(-4, 6, 38, 22, -0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-36, 4);
        ctx.lineTo(-56, -14);
        ctx.lineTo(-46, 8);
        ctx.lineTo(-56, 24);
        ctx.closePath();
        ctx.fill();
        break;

      case 'airship':
        ctx.ellipse(0, -14, 42, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-14, 14, 28, 12);
        ctx.strokeStyle = '#140906';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 4);
        ctx.lineTo(-10, 14);
        ctx.moveTo(10, 4);
        ctx.lineTo(10, 14);
        ctx.stroke();
        break;

      case 'dragon_head':
        ctx.ellipse(0, 6, 26, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(14, -8);
        ctx.lineTo(44, -2);
        ctx.lineTo(38, 10);
        ctx.lineTo(14, 12);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-6, -12);
        ctx.lineTo(-28, -40);
        ctx.lineTo(-14, -8);
        ctx.moveTo(4, -14);
        ctx.lineTo(-12, -42);
        ctx.lineTo(10, -10);
        ctx.fill();
        break;

      case 'stag':
      case 'steed':
        ctx.ellipse(-4, 14, 26, 17, 0, 0, Math.PI * 2);
        ctx.ellipse(18, -16, 14, 10, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#140906';
        ctx.beginPath();
        ctx.moveTo(8, 6);
        ctx.lineTo(16, -14);
        ctx.stroke();
        if (shape === 'stag') {
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(16, -24);
          ctx.lineTo(8, -46);
          ctx.moveTo(12, -36);
          ctx.lineTo(2, -40);
          ctx.moveTo(20, -24);
          ctx.lineTo(28, -46);
          ctx.moveTo(24, -36);
          ctx.lineTo(34, -40);
          ctx.stroke();
        }
        break;

      case 'bird':
      case 'raven':
      case 'peacock':
        ctx.ellipse(0, 8, 22, 16, -0.15, 0, Math.PI * 2);
        ctx.ellipse(18, -12, 12, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(28, -15);
        ctx.lineTo(42, -10);
        ctx.lineTo(28, -6);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-18, -6, 24, 10, -0.55, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'mushroom':
        ctx.fillRect(-10, 4, 20, 34);
        ctx.beginPath();
        ctx.arc(0, 4, 34, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        break;

      case 'teapot':
        ctx.ellipse(0, 12, 26, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#140906';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(-26, 12, 12, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(22, 12);
        ctx.quadraticCurveTo(38, 4, 42, -8);
        ctx.stroke();
        break;

      case 'crown':
      default:
        ctx.moveTo(-28, 24);
        ctx.lineTo(-34, -18);
        ctx.lineTo(-14, 2);
        ctx.lineTo(0, -28);
        ctx.lineTo(14, 2);
        ctx.lineTo(34, -18);
        ctx.lineTo(28, 24);
        ctx.closePath();
        ctx.fill();
        break;
    }
  }
}
