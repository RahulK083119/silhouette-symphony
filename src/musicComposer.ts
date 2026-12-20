import {
  ComposerScaleId,
  ComposerTrackId,
  CustomMusicComposition,
  DynamicStingerConfig,
  MusicComposerState,
  StingerPresetId,
} from './types';

export interface ComposerTrackMeta {
  id: ComposerTrackId;
  label: string;
  shortLabel: string;
  accentColor: string;
  octaveOffset: number;
}

export const COMPOSER_TRACKS: ComposerTrackMeta[] = [
  { id: 'strings', label: 'Warm Strings', shortLabel: 'Strings', accentColor: '#e8a855', octaveOffset: 0 },
  { id: 'woodwinds', label: 'Woodwinds', shortLabel: 'Winds', accentColor: '#6ad1a3', octaveOffset: 1 },
  { id: 'brass', label: 'French Brass', shortLabel: 'Brass', accentColor: '#e86f51', octaveOffset: 0 },
  { id: 'harp', label: 'Harp & Celesta', shortLabel: 'Harp', accentColor: '#9fb8ff', octaveOffset: 1 },
  { id: 'timpani', label: 'Timpani', shortLabel: 'Timpani', accentColor: '#c98ae6', octaveOffset: -1 },
];

export interface ComposerScaleMeta {
  id: ComposerScaleId;
  label: string;
  mood: string;
  noteNames: [string, string, string, string, string];
  /** Base frequencies in Hz for the 5 pitch tiers (index 0..4) in register 0 */
  baseFreqs: [number, number, number, number, number];
}

export const COMPOSER_SCALES: Record<ComposerScaleId, ComposerScaleMeta> = {
  d_major: {
    id: 'd_major',
    label: 'Royal D Major',
    mood: 'Warm & Regal',
    noteNames: ['D', 'E', 'F#', 'A', 'B'],
    baseFreqs: [146.83, 164.81, 185.0, 220.0, 246.94],
  },
  a_minor: {
    id: 'a_minor',
    label: 'Moonlit A Minor',
    mood: 'Mysterious & Wistful',
    noteNames: ['A', 'C', 'D', 'E', 'G'],
    baseFreqs: [110.0, 130.81, 146.83, 164.81, 196.0],
  },
  g_lydian: {
    id: 'g_lydian',
    label: 'Starlight G Lydian',
    mood: 'Wonder & Grandeur',
    noteNames: ['G', 'A', 'B', 'C#', 'D'],
    baseFreqs: [196.0, 220.0, 246.94, 277.18, 293.66],
  },
  c_pentatonic: {
    id: 'c_pentatonic',
    label: 'Storybook C Major',
    mood: 'Playful & Cozy',
    noteNames: ['C', 'D', 'E', 'G', 'A'],
    baseFreqs: [130.81, 146.83, 164.81, 196.0, 220.0],
  },
};

export interface StingerPresetMeta {
  id: StingerPresetId;
  label: string;
  description: string;
}

export const STINGER_PRESETS: StingerPresetMeta[] = [
  { id: 'golden_fanfare', label: 'Golden Brass Fanfare', description: 'Triumphant horn & string chord' },
  { id: 'velvet_harp', label: 'Velvet Harp Glissando', description: 'Cascading warm harp arpeggio' },
  { id: 'celesta_sparkle', label: 'Celesta Starlight', description: 'Shimmering high bell cadence' },
  { id: 'dramatic_brass', label: 'Dramatic Swell', description: 'Low horn fifth with timpani roll' },
  { id: 'clockwork_chime', label: 'Clockwork Bell Chime', description: 'Crisp gilded belfry cadence' },
  { id: 'grand_tutti', label: 'Grand Symphony Tutti', description: 'Full orchestra finale chord & cymbal' },
];

export const VALID_COMPOSER_TRACKS = new Set<ComposerTrackId>(COMPOSER_TRACKS.map((t) => t.id));
export const VALID_COMPOSER_SCALES = new Set<ComposerScaleId>(
  Object.keys(COMPOSER_SCALES) as ComposerScaleId[]
);
export const VALID_STINGER_PRESETS = new Set<StingerPresetId>(STINGER_PRESETS.map((s) => s.id));

export const DEFAULT_STINGERS: DynamicStingerConfig = {
  approachSwell: 'dramatic_brass',
  lockFanfare: 'golden_fanfare',
  curtainRise: 'velvet_harp',
  finaleChord: 'grand_tutti',
};

export const COMPOSER_STEP_COUNT = 16;

export function createEmptyTracks(): Record<ComposerTrackId, number[]> {
  return {
    strings: new Array(COMPOSER_STEP_COUNT).fill(-1),
    woodwinds: new Array(COMPOSER_STEP_COUNT).fill(-1),
    brass: new Array(COMPOSER_STEP_COUNT).fill(-1),
    harp: new Array(COMPOSER_STEP_COUNT).fill(-1),
    timpani: new Array(COMPOSER_STEP_COUNT).fill(-1),
  };
}

export const COMPOSER_PRESETS: CustomMusicComposition[] = [
  {
    id: 'preset_moonlit_overture',
    name: 'Moonlit Overture',
    bpm: 92,
    scale: 'd_major',
    steps: 16,
    tracks: {
      strings: [0, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, -1, 2, -1, 1, -1],
      woodwinds: [-1, -1, 3, -1, 4, -1, 3, -1, 2, -1, 3, -1, 4, -1, -1, -1],
      brass: [0, -1, -1, -1, -1, -1, -1, -1, 3, -1, -1, -1, 0, -1, -1, -1],
      harp: [0, 2, 3, 4, 2, 3, 4, 2, 3, 4, 2, 1, 0, 2, 3, 2],
      timpani: [0, -1, -1, -1, -1, -1, 3, -1, 0, -1, -1, -1, 3, -1, 0, -1],
    },
    mutedTracks: {},
    stingers: {
      approachSwell: 'celesta_sparkle',
      lockFanfare: 'golden_fanfare',
      curtainRise: 'velvet_harp',
      finaleChord: 'grand_tutti',
    },
    createdIso: '2026-12-01',
  },
  {
    id: 'preset_clockwork_waltz',
    name: 'Clockwork Nocturne',
    bpm: 108,
    scale: 'a_minor',
    steps: 16,
    tracks: {
      strings: [0, -1, 2, -1, 3, -1, 2, -1, 1, -1, 3, -1, 4, -1, 2, -1],
      woodwinds: [3, -1, -1, 4, 3, -1, 1, -1, 2, -1, 3, 4, 3, -1, -1, -1],
      brass: [0, -1, -1, -1, 2, -1, -1, -1, 1, -1, -1, -1, 3, -1, -1, -1],
      harp: [0, -1, 3, 2, 1, -1, 4, 3, 2, -1, 3, 1, 0, 2, 4, -1],
      timpani: [0, -1, 0, -1, 2, -1, -1, 0, 1, -1, 1, -1, 3, -1, 0, -1],
    },
    mutedTracks: {},
    stingers: {
      approachSwell: 'clockwork_chime',
      lockFanfare: 'dramatic_brass',
      curtainRise: 'clockwork_chime',
      finaleChord: 'grand_tutti',
    },
    createdIso: '2026-12-01',
  },
  {
    id: 'preset_grand_symphony',
    name: 'Grand Shadow Symphony',
    bpm: 100,
    scale: 'g_lydian',
    steps: 16,
    tracks: {
      strings: [0, -1, 2, -1, 4, -1, 3, -1, 2, -1, 4, -1, 3, -1, 4, -1],
      woodwinds: [-1, 2, 3, 4, -1, 4, 3, 2, -1, 3, 4, -1, 4, 3, 4, -1],
      brass: [0, -1, -1, -1, 2, -1, -1, -1, 4, -1, -1, 3, 4, -1, -1, -1],
      harp: [0, 1, 2, 4, 3, 2, 1, 2, 0, 2, 4, 3, 4, 2, 3, 4],
      timpani: [0, -1, -1, 0, 2, -1, -1, -1, 0, -1, 2, -1, 4, 0, 0, -1],
    },
    mutedTracks: {},
    stingers: {
      approachSwell: 'dramatic_brass',
      lockFanfare: 'golden_fanfare',
      curtainRise: 'velvet_harp',
      finaleChord: 'grand_tutti',
    },
    createdIso: '2026-12-01',
  },
];

export function cloneComposition(comp: CustomMusicComposition): CustomMusicComposition {
  return {
    ...comp,
    tracks: {
      strings: [...comp.tracks.strings],
      woodwinds: [...comp.tracks.woodwinds],
      brass: [...comp.tracks.brass],
      harp: [...comp.tracks.harp],
      timpani: [...comp.tracks.timpani],
    },
    mutedTracks: { ...(comp.mutedTracks ?? {}) },
    stingers: { ...comp.stingers },
  };
}

export function createDefaultMusicComposerState(): MusicComposerState {
  return {
    compositions: COMPOSER_PRESETS.map((p) => cloneComposition(p)),
    activeCompositionId: null,
  };
}

/**
 * Real-time Web Audio orchestral step-sequencer & dynamic stinger synthesizer.
 * Shares the AudioContext from AudioManager so mute state & browser autoplay unlock stay unified.
 */
export class OrchestralSynthEngine {
  private getCtx: () => AudioContext | null;
  private isMutedFn: () => boolean;
  private timerId: number | null = null;
  private currentComposition: CustomMusicComposition | null = null;
  private currentStep = 0;
  private nextNoteTime = 0;
  private playing = false;
  private volumeScale = 0.85;
  private onStepCallback: ((step: number) => void) | null = null;

  constructor(getCtx: () => AudioContext | null, isMutedFn: () => boolean) {
    this.getCtx = getCtx;
    this.isMutedFn = isMutedFn;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getCurrentStep(): number {
    return this.currentStep;
  }

  public setStepListener(cb: ((step: number) => void) | null): void {
    this.onStepCallback = cb;
  }

  public updateCompositionLive(comp: CustomMusicComposition): void {
    this.currentComposition = cloneComposition(comp);
  }

  public start(comp: CustomMusicComposition, volumeScale = 0.85): void {
    this.stop();
    this.currentComposition = cloneComposition(comp);
    this.volumeScale = volumeScale;
    this.currentStep = 0;
    const ctx = this.getCtx();
    if (!ctx) return;

    this.playing = true;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.timerId = window.setInterval(() => this.schedulerTick(), 40);
  }

  public stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.playing = false;
    this.currentStep = 0;
    if (this.onStepCallback) {
      this.onStepCallback(-1);
    }
  }

  private schedulerTick(): void {
    if (!this.playing || !this.currentComposition) return;
    const ctx = this.getCtx();
    if (!ctx) return;

    const comp = this.currentComposition;
    const stepDur = 60 / Math.max(60, Math.min(160, comp.bpm)) / 2; // eighth-note steps
    const lookaheadSec = 0.14;

    while (this.nextNoteTime < ctx.currentTime + lookaheadSec) {
      const stepIdx = this.currentStep % COMPOSER_STEP_COUNT;
      if (!this.isMutedFn()) {
        for (const meta of COMPOSER_TRACKS) {
          if (comp.mutedTracks?.[meta.id]) continue;
          const row = comp.tracks[meta.id];
          const pitchIdx = row ? row[stepIdx] : -1;
          if (pitchIdx >= 0 && pitchIdx <= 4) {
            this.scheduleTrackNote(
              ctx,
              meta.id,
              comp.scale,
              pitchIdx,
              this.nextNoteTime,
              stepDur,
              this.volumeScale
            );
          }
        }
      }

      if (this.onStepCallback) {
        const visualStep = stepIdx;
        const delayMs = Math.max(0, (this.nextNoteTime - ctx.currentTime) * 1000);
        window.setTimeout(() => {
          if (this.playing && this.onStepCallback) {
            this.onStepCallback(visualStep);
          }
        }, delayMs);
      }

      this.nextNoteTime += stepDur;
      this.currentStep = (this.currentStep + 1) % COMPOSER_STEP_COUNT;
    }
  }

  public playSingleNote(
    trackId: ComposerTrackId,
    scaleId: ComposerScaleId,
    pitchIdx: number
  ): void {
    if (this.isMutedFn()) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    this.scheduleTrackNote(ctx, trackId, scaleId, pitchIdx, ctx.currentTime + 0.005, 0.34, 1.0);
  }

  private getFreq(trackId: ComposerTrackId, scaleId: ComposerScaleId, pitchIdx: number): number {
    const scale = COMPOSER_SCALES[scaleId] ?? COMPOSER_SCALES.d_major;
    const idx = Math.max(0, Math.min(4, Math.floor(pitchIdx)));
    const base = scale.baseFreqs[idx];
    const trackMeta = COMPOSER_TRACKS.find((t) => t.id === trackId);
    const oct = trackMeta ? trackMeta.octaveOffset : 0;
    return base * Math.pow(2, oct);
  }

  private scheduleTrackNote(
    ctx: AudioContext,
    trackId: ComposerTrackId,
    scaleId: ComposerScaleId,
    pitchIdx: number,
    startTime: number,
    stepDur: number,
    volScale: number
  ): void {
    const freq = this.getFreq(trackId, scaleId, pitchIdx);

    if (trackId === 'strings') {
      // Warm detuned bowed string ensemble
      const dur = Math.max(0.42, stepDur * 2.1);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, startTime);
      filter.Q.setValueAtTime(0.7, startTime);

      const gain = ctx.createGain();
      const peak = 0.055 * volScale;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.08);
      gain.gain.setValueAtTime(peak * 0.8, startTime + dur * 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      filter.connect(gain);
      gain.connect(ctx.destination);

      for (const detune of [-5, 5]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, startTime);
        osc.detune.setValueAtTime(detune, startTime);
        osc.connect(filter);
        osc.start(startTime);
        osc.stop(startTime + dur + 0.03);
      }
      return;
    }

    if (trackId === 'woodwinds') {
      // Expressive flute / clarinet woodwind voice
      const dur = Math.max(0.28, stepDur * 1.45);
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(freq * 3.2, startTime);

      const gain = ctx.createGain();
      const peak = 0.068 * volScale;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.18, startTime);

      osc1.connect(bp);
      osc2.connect(g2);
      g2.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.03);
      osc2.stop(startTime + dur + 0.03);
      return;
    }

    if (trackId === 'brass') {
      // Warm French horn brass swell
      const dur = Math.max(0.38, stepDur * 1.9);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, startTime);
      lp.frequency.exponentialRampToValueAtTime(1450, startTime + 0.12);
      lp.frequency.exponentialRampToValueAtTime(620, startTime + dur);
      lp.Q.setValueAtTime(1.15, startTime);

      const gain = ctx.createGain();
      const peak = 0.052 * volScale;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.065);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.03);
      return;
    }

    if (trackId === 'harp') {
      // Plucked theatrical harp & celesta shimmer
      const dur = Math.max(0.55, stepDur * 2.4);
      const gain = ctx.createGain();
      const peak = 0.064 * volScale;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      const fund = ctx.createOscillator();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(freq, startTime);

      const over = ctx.createOscillator();
      over.type = 'triangle';
      over.frequency.setValueAtTime(freq * 2, startTime);
      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.28, startTime);
      overGain.gain.exponentialRampToValueAtTime(0.01, startTime + dur * 0.45);

      fund.connect(gain);
      over.connect(overGain);
      overGain.connect(gain);
      gain.connect(ctx.destination);

      fund.start(startTime);
      over.start(startTime);
      fund.stop(startTime + dur + 0.03);
      over.stop(startTime + dur * 0.5 + 0.03);
      return;
    }

    // Timpani kettle drum
    const dur = 0.36;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const timpFreq = Math.max(62, Math.min(165, freq));
    osc.frequency.setValueAtTime(timpFreq * 1.45, startTime);
    osc.frequency.exponentialRampToValueAtTime(timpFreq, startTime + 0.12);

    const gain = ctx.createGain();
    const peak = 0.12 * volScale;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  /**
   * Synthesizes one of the 6 configurable Dynamic Stinger presets live via Web Audio API.
   */
  public playDynamicStinger(presetId: StingerPresetId, intensity = 1.0): void {
    if (this.isMutedFn()) return;
    const ctx = this.getCtx();
    if (!ctx) return;

    const t = ctx.currentTime + 0.01;
    const vol = Math.max(0.35, Math.min(1.25, intensity));

    if (presetId === 'velvet_harp') {
      const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
      notes.forEach((f, idx) => {
        const s = t + idx * 0.052;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, s);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(0.075 * vol, s + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 1.05);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 1.1);
      });
      return;
    }

    if (presetId === 'celesta_sparkle') {
      const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
      notes.forEach((f, idx) => {
        const s = t + idx * 0.065;
        const o1 = ctx.createOscillator();
        o1.type = 'sine';
        o1.frequency.setValueAtTime(f, s);
        const o2 = ctx.createOscillator();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(f * 2, s);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(0.07 * vol, s + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.85);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.025 * vol, s);
        o1.connect(g);
        o2.connect(g2);
        g2.connect(g);
        g.connect(ctx.destination);
        o1.start(s);
        o2.start(s);
        o1.stop(s + 0.9);
        o2.stop(s + 0.9);
      });
      return;
    }

    if (presetId === 'clockwork_chime') {
      const bells = [440.0, 554.37, 659.25, 880.0];
      bells.forEach((f, idx) => {
        const s = t + idx * 0.095;
        const o1 = ctx.createOscillator();
        o1.type = 'sine';
        o1.frequency.setValueAtTime(f, s);
        const o2 = ctx.createOscillator();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(f * 2.756, s);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(0.08 * vol, s + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.95);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.02 * vol, s);
        g2.gain.exponentialRampToValueAtTime(0.0001, s + 0.35);
        o1.connect(g);
        o2.connect(g2);
        g2.connect(g);
        g.connect(ctx.destination);
        o1.start(s);
        o2.start(s);
        o1.stop(s + 1.0);
        o2.stop(s + 0.4);
      });
      return;
    }

    if (presetId === 'dramatic_brass') {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, t);
      lp.frequency.exponentialRampToValueAtTime(1900, t + 0.32);
      lp.frequency.exponentialRampToValueAtTime(680, t + 1.15);
      lp.connect(ctx.destination);

      for (const f of [146.83, 220.0, 293.66, 369.99]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.048 * vol, t + 0.16);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
        osc.connect(g);
        g.connect(lp);
        osc.start(t);
        osc.stop(t + 1.25);
      }
      // Subtle timpani roll
      for (let i = 0; i < 3; i++) {
        const s = t + i * 0.11;
        const timp = ctx.createOscillator();
        timp.type = 'sine';
        timp.frequency.setValueAtTime(110, s);
        timp.frequency.exponentialRampToValueAtTime(73.42, s + 0.14);
        const tg = ctx.createGain();
        tg.gain.setValueAtTime(0.0001, s);
        tg.gain.linearRampToValueAtTime((0.08 + i * 0.03) * vol, s + 0.01);
        tg.gain.exponentialRampToValueAtTime(0.0001, s + 0.24);
        timp.connect(tg);
        tg.connect(ctx.destination);
        timp.start(s);
        timp.stop(s + 0.26);
      }
      return;
    }

    // 'golden_fanfare' or 'grand_tutti'
    const isGrand = presetId === 'grand_tutti';
    const dur = isGrand ? 2.2 : 1.45;
    const chord = isGrand
      ? [146.83, 220.0, 293.66, 369.99, 440.0, 587.33, 739.99, 880.0]
      : [196.0, 293.66, 369.99, 440.0, 587.33];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(700, t);
    lp.frequency.exponentialRampToValueAtTime(3200, t + 0.22);
    lp.frequency.exponentialRampToValueAtTime(1100, t + dur);
    lp.connect(ctx.destination);

    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx < 3 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.detune.setValueAtTime(idx % 2 === 0 ? -4 : 4, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime((isGrand ? 0.048 : 0.044) * vol, t + 0.06 + idx * 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });

    // Timpani downbeat
    const timp = ctx.createOscillator();
    timp.type = 'sine';
    timp.frequency.setValueAtTime(146.83, t);
    timp.frequency.exponentialRampToValueAtTime(73.42, t + 0.22);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.linearRampToValueAtTime((isGrand ? 0.2 : 0.14) * vol, t + 0.012);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    timp.connect(tg);
    tg.connect(ctx.destination);
    timp.start(t);
    timp.stop(t + 0.75);
  }
}
