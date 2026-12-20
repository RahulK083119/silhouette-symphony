import { Howl, Howler } from 'howler';
import {
  ComposerScaleId,
  ComposerTrackId,
  CustomMusicComposition,
  StingerPresetId,
} from './types';
import { OrchestralSynthEngine } from './musicComposer';
import { logSdkWarning } from './ytPlayables';

type SfxName =
  | 'lock_chime'
  | 'curtain_swoosh'
  | 'ui_click'
  | 'wood_creak'
  | 'light_whoosh'
  | 'hold_shimmer'
  | 'applause'
  | 'fail_curtain';

export class AudioManager {
  private bgm: Howl | null = null;
  private sfx: Partial<Record<SfxName, Howl>> = {};
  private unlocked = false;
  private muted = false;
  private systemPaused = false;
  private lastCreakMs = 0;
  private lastWhooshMs = 0;
  private lastShimmerMs = 0;
  private lastClothMs = 0;
  private lastFlapMs = 0;
  private lastFloorboardMs = 0;
  private lastChainMs = 0;
  private lastWindChimeMs = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private activeComposition: CustomMusicComposition | null = null;
  private previewingComposer = false;
  private showSynth: OrchestralSynthEngine;
  private previewSynth: OrchestralSynthEngine;

  constructor() {
    this.showSynth = new OrchestralSynthEngine(
      () => this.getAudioCtx(),
      () => this.muted || this.systemPaused || !this.unlocked
    );
    this.previewSynth = new OrchestralSynthEngine(
      () => this.getAudioCtx(),
      () => this.muted || this.systemPaused || !this.unlocked
    );

    this.bgm = new Howl({
      src: ['assets/audio/bgm_theatre.mp3'],
      loop: true,
      volume: 0.34,
      preload: true,
      onloaderror: () => logSdkWarning(),
      onplayerror: () => logSdkWarning(),
    });

    const defs: Array<[SfxName, number]> = [
      ['lock_chime', 0.65],
      ['curtain_swoosh', 0.45],
      ['ui_click', 0.4],
      ['wood_creak', 0.16],
      ['light_whoosh', 0.2],
      ['hold_shimmer', 0.26],
      ['applause', 0.48],
      ['fail_curtain', 0.55],
    ];

    for (const [name, volume] of defs) {
      this.sfx[name] = new Howl({
        src: [`assets/audio/${name}.wav`],
        volume,
        preload: true,
        onloaderror: () => logSdkWarning(),
      });
    }
  }

  private getAudioCtx(): AudioContext | null {
    if (this.muted || this.systemPaused) return null;
    const ctx = Howler.ctx as AudioContext | undefined;
    if (!ctx || ctx.state !== 'running') return null;
    return ctx;
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-tinted noise for organic cloth & wood friction
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 2.2));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    if (!this.systemPaused && Howler.ctx && Howler.ctx.state === 'suspended') {
      Howler.ctx.resume().catch(() => {});
    }
    this.syncBackgroundMusic();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(this.muted || this.systemPaused);
    if (this.muted || this.systemPaused) {
      if (this.bgm && this.bgm.playing()) this.bgm.pause();
      this.showSynth.stop();
      this.previewSynth.stop();
    } else {
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        Howler.ctx.resume().catch(() => {});
      }
      this.syncBackgroundMusic();
    }
  }

  public setSystemPaused(paused: boolean): void {
    if (this.systemPaused === paused) return;
    this.systemPaused = paused;
    Howler.mute(this.muted || this.systemPaused);
    if (paused) {
      if (this.bgm && this.bgm.playing()) this.bgm.pause();
      this.showSynth.stop();
      this.previewSynth.stop();
      if (Howler.ctx && Howler.ctx.state === 'running') {
        Howler.ctx.suspend().catch(() => {});
      }
    } else {
      if (!this.muted && Howler.ctx && Howler.ctx.state === 'suspended') {
        Howler.ctx.resume().catch(() => {});
      }
      this.syncBackgroundMusic();
    }
  }

  private syncBackgroundMusic(): void {
    if (this.muted || this.systemPaused || !this.unlocked || this.previewingComposer) {
      if (this.bgm && this.bgm.playing()) this.bgm.pause();
      if (this.showSynth.isPlaying()) this.showSynth.stop();
      return;
    }
    if (this.activeComposition) {
      if (this.bgm && this.bgm.playing()) this.bgm.pause();
      if (!this.showSynth.isPlaying()) {
        this.showSynth.start(this.activeComposition, 0.78);
      } else {
        this.showSynth.updateCompositionLive(this.activeComposition);
      }
    } else {
      if (this.showSynth.isPlaying()) this.showSynth.stop();
      if (this.bgm && !this.bgm.playing()) {
        this.bgm.play();
      }
    }
  }

  public setActiveComposition(comp: CustomMusicComposition | null): void {
    this.activeComposition = comp;
    if (this.showSynth.isPlaying()) {
      if (comp) {
        this.showSynth.updateCompositionLive(comp);
      } else {
        this.showSynth.stop();
      }
    }
    this.syncBackgroundMusic();
  }

  public getActiveComposition(): CustomMusicComposition | null {
    return this.activeComposition;
  }

  public startComposerPreview(
    comp: CustomMusicComposition,
    onStep?: (step: number) => void
  ): void {
    this.unlock();
    this.previewingComposer = true;
    if (this.bgm && this.bgm.playing()) this.bgm.pause();
    if (this.showSynth.isPlaying()) this.showSynth.stop();
    this.previewSynth.setStepListener(onStep ?? null);
    this.previewSynth.start(comp, 0.92);
  }

  public updateComposerPreviewLive(comp: CustomMusicComposition): void {
    if (this.previewSynth.isPlaying()) {
      this.previewSynth.updateCompositionLive(comp);
    }
  }

  public stopComposerPreview(): void {
    this.previewingComposer = false;
    this.previewSynth.setStepListener(null);
    this.previewSynth.stop();
    this.syncBackgroundMusic();
  }

  public isComposerPreviewPlaying(): boolean {
    return this.previewSynth.isPlaying();
  }

  public previewComposerNote(
    trackId: ComposerTrackId,
    scaleId: ComposerScaleId,
    pitchIdx: number
  ): void {
    this.unlock();
    this.previewSynth.playSingleNote(trackId, scaleId, pitchIdx);
  }

  public previewDynamicStinger(presetId: StingerPresetId, intensity = 1.0): void {
    this.unlock();
    this.previewSynth.playDynamicStinger(presetId, intensity);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public play(name: SfxName, rate = 1.0): void {
    if (this.muted || this.systemPaused || !this.unlocked) return;
    const sound = this.sfx[name];
    if (!sound) return;
    const id = sound.play();
    if (rate !== 1.0) {
      sound.rate(rate, id);
    }
  }

  /**
   * Velocity- and angle-responsive procedural wooden creak when rotating puppets.
   * Combines a warm resonant stick-slip wood body tone with subtle dry grain friction.
   */
  public playWoodCreak(angVel = 1.2, angleRad = 0): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    const speed = Math.min(5.0, Math.abs(angVel));
    const minInterval = Math.max(78, 170 - speed * 22);
    if (now - this.lastCreakMs < minInterval) return;
    this.lastCreakMs = now;

    const ctx = this.getAudioCtx();
    if (ctx) {
      const t = ctx.currentTime;
      const dur = 0.065 + Math.min(0.09, speed * 0.018);
      // Angle-modulated wood resonance (gentle pitch shift as the wooden dowel turns)
      const angleFactor = 0.88 + 0.24 * Math.sin(angleRad * 2.3);
      const baseFreq = (195 + speed * 42 + Math.random() * 28) * angleFactor;
      const vol = Math.min(0.14, 0.035 + speed * 0.022);

      // 1. Resonant stick-slip wood tone
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (0.76 + Math.random() * 0.14), t + dur);

      const woodBody = ctx.createBiquadFilter();
      woodBody.type = 'bandpass';
      woodBody.frequency.setValueAtTime(baseFreq * 2.1, t);
      woodBody.Q.setValueAtTime(4.8, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(woodBody);
      woodBody.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);

      // 2. Dry wooden rod micro-friction noise burst
      const noise = ctx.createBufferSource();
      noise.buffer = this.ensureNoiseBuffer(ctx);
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(680 + speed * 140, t);
      nFilter.Q.setValueAtTime(2.6, t);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, t);
      nGain.gain.linearRampToValueAtTime(vol * 0.65, t + 0.01);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.85);

      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t, Math.random() * 0.5, dur);
    }

    // Softly layer the organic sampled creak on brisk turns
    if (speed > 0.85) {
      this.play('wood_creak', 0.9 + Math.min(0.24, speed * 0.05) + Math.random() * 0.08);
    }
  }

  /**
   * Subtle, warm low-mid creaking wooden floorboards when shifting puppets,
   * adjusting stance between rods, or moving the spotlight carriage.
   */
  public playFloorboardCreak(intensity = 0.6, pan = 0): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    const clamped = Math.max(0.2, Math.min(1.0, intensity));
    const minInterval = Math.max(290, 480 - clamped * 160);
    if (now - this.lastFloorboardMs < minInterval) return;
    this.lastFloorboardMs = now;

    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const dur = 0.22 + clamped * 0.14 + Math.random() * 0.06;
    const baseFreq = 84 + Math.random() * 44;

    // 1. Warm seasoned stage-pine groan (low-mid stick-slip oscillator through wood resonance)
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (0.78 + Math.random() * 0.08), t + dur * 0.58);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (0.88 + Math.random() * 0.1), t + dur);

    const bodyBp = ctx.createBiquadFilter();
    bodyBp.type = 'bandpass';
    bodyBp.frequency.setValueAtTime(220 + Math.random() * 110, t);
    bodyBp.frequency.exponentialRampToValueAtTime(175 + Math.random() * 80, t + dur);
    bodyBp.Q.setValueAtTime(5.2, t);

    const bodyLp = ctx.createBiquadFilter();
    bodyLp.type = 'lowpass';
    bodyLp.frequency.setValueAtTime(680, t);

    const gain = ctx.createGain();
    const peak = 0.022 + clamped * 0.026;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.035);
    gain.gain.setValueAtTime(peak * 0.72, t + dur * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(bodyBp);
    bodyBp.connect(bodyLp);
    bodyLp.connect(gain);

    const connectOut = (node: AudioNode) => {
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(Math.max(-0.65, Math.min(0.65, pan)), t);
        node.connect(p);
        p.connect(ctx.destination);
      } else {
        node.connect(ctx.destination);
      }
    };

    connectOut(gain);
    osc.start(t);
    osc.stop(t + dur + 0.02);

    // 2. Two micro wood-grain flex ticks along the plank
    const noiseBuf = this.ensureNoiseBuffer(ctx);
    const ticks = clamped > 0.55 ? 3 : 2;
    for (let i = 0; i < ticks; i++) {
      const start = t + 0.025 + i * (0.042 + Math.random() * 0.028);
      const tickDur = 0.028;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(480 + Math.random() * 260, start);
      bp.Q.setValueAtTime(3.8, start);

      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, start);
      tg.gain.linearRampToValueAtTime(peak * 0.65, start + 0.006);
      tg.gain.exponentialRampToValueAtTime(0.0001, start + tickDur);

      src.connect(bp);
      bp.connect(tg);
      connectOut(tg);
      src.start(start, Math.random() * 0.5, tickDur + 0.01);
    }
  }

  /**
   * Velocity-sensitive metallic backstage prop chain clinks/rattles when rotating
   * puppets briskly or hauling the vertical theatrical spotlight rigging.
   */
  public playPropChainRattle(velocity = 1.0, pan = 0): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    const speed = Math.max(0.25, Math.min(4.0, Math.abs(velocity)));
    const minInterval = Math.max(125, 270 - speed * 36);
    if (now - this.lastChainMs < minInterval) return;
    this.lastChainMs = now;

    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const norm = Math.min(1, speed / 3.2);
    const linkCount = 2 + Math.floor(norm * 3); // 2..4 delicate metallic links
    const noiseBuf = this.ensureNoiseBuffer(ctx);

    for (let i = 0; i < linkCount; i++) {
      const start = t + i * (0.018 + Math.random() * 0.022);
      const dur = 0.052 + Math.random() * 0.042;
      const baseF = 2350 + Math.random() * 1450;
      const linkGain = (0.012 + norm * 0.024) * (1 - i * 0.14);

      // Inharmonic metallic link pair (1.0 & 1.63 ratio for forged brass/iron chain ring)
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(baseF, start);

      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(baseF * (1.58 + Math.random() * 0.16), start);

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1900, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(linkGain, start + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      o1.connect(hp);
      o2.connect(hp);
      hp.connect(g);

      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(Math.max(-0.7, Math.min(0.7, pan + (Math.random() - 0.5) * 0.25)), start);
        g.connect(p);
        p.connect(ctx.destination);
      } else {
        g.connect(ctx.destination);
      }

      o1.start(start);
      o2.start(start);
      o1.stop(start + dur + 0.01);
      o2.stop(start + dur + 0.01);

      // Crisp 12ms metallic contact click
      const click = ctx.createBufferSource();
      click.buffer = noiseBuf;
      const cBp = ctx.createBiquadFilter();
      cBp.type = 'bandpass';
      cBp.frequency.setValueAtTime(3600 + Math.random() * 1400, start);
      cBp.Q.setValueAtTime(3.2, start);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, start);
      cg.gain.linearRampToValueAtTime(linkGain * 0.85, start + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0001, start + 0.014);

      click.connect(cBp);
      cBp.connect(cg);
      cg.connect(ctx.destination);
      click.start(start, Math.random() * 0.5, 0.02);
    }
  }

  /**
   * Delicate shimmering backstage wind chimes (D-major pentatonic brass/bamboo tubes)
   * when puppets or spotlight settle near alignment or brush past stage edges.
   */
  public playGentleWindChimes(intensity = 0.65, pan = 0): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    if (now - this.lastWindChimeMs < 820) return;
    this.lastWindChimeMs = now;

    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const clamped = Math.max(0.25, Math.min(1.0, intensity));
    // Harmonizes with the theatre's D-major orchestral palette (D5, E5, F#5, A5, B5, D6, E6)
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51];
    const chimeCount = clamped > 0.68 ? 4 : 3;
    const startIdx = Math.floor(Math.random() * (scale.length - chimeCount));

    for (let i = 0; i < chimeCount; i++) {
      const freq = scale[(startIdx + i + (Math.random() > 0.7 ? 1 : 0)) % scale.length];
      const start = t + i * (0.068 + Math.random() * 0.055);
      const dur = 0.95 + Math.random() * 0.55;
      const peak = (0.018 + clamped * 0.024) * (1 - i * 0.12);

      const fund = ctx.createOscillator();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(freq, start);

      // Tubular wind chime inharmonic partial (~2.756x) for authentic brass-tube shimmer
      const partial = ctx.createOscillator();
      partial.type = 'sine';
      partial.frequency.setValueAtTime(freq * 2.756, start);

      const pGain = ctx.createGain();
      pGain.gain.setValueAtTime(peak * 0.22, start);
      pGain.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.42);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      fund.connect(g);
      partial.connect(pGain);
      pGain.connect(g);

      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        const spread = (i / Math.max(1, chimeCount - 1) - 0.5) * 0.7;
        p.pan.setValueAtTime(Math.max(-0.75, Math.min(0.75, pan * 0.5 + spread)), start);
        g.connect(p);
        p.connect(ctx.destination);
      } else {
        g.connect(ctx.destination);
      }

      fund.start(start);
      partial.start(start);
      fund.stop(start + dur + 0.03);
      partial.stop(start + dur * 0.45 + 0.02);
    }
  }

  /**
   * Soft velvety cloth swoosh for switching between puppets or parting curtains.
   */
  public playClothSwoosh(intensity = 0.7, pan = 0): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    if (now - this.lastClothMs < 85) return;
    this.lastClothMs = now;

    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const dur = 0.22 + intensity * 0.18;
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, t);
    bp.frequency.exponentialRampToValueAtTime(1180 + intensity * 420, t + dur * 0.42);
    bp.frequency.exponentialRampToValueAtTime(420, t + dur);
    bp.Q.setValueAtTime(1.4, t);

    const shelf = ctx.createBiquadFilter();
    shelf.type = 'lowpass';
    shelf.frequency.setValueAtTime(2400, t);

    const gain = ctx.createGain();
    const peak = Math.min(0.22, 0.09 + intensity * 0.1);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + dur * 0.26);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp);
    bp.connect(shelf);
    shelf.connect(gain);

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.6, Math.min(0.6, pan)), t);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      gain.connect(ctx.destination);
    }

    src.start(t, Math.random() * 0.3, dur + 0.04);
  }

  /**
   * Subtle low air-whoosh for the Grand Finale dragon's rhythmic flapping wings.
   */
  public playWingFlap(): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    if (now - this.lastFlapMs < 950) return;
    this.lastFlapMs = now;

    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const dur = 0.36;
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);

    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(160, t);
    lp.frequency.exponentialRampToValueAtTime(340, t + 0.14);
    lp.frequency.exponentialRampToValueAtTime(120, t + dur);
    lp.Q.setValueAtTime(1.1, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.11);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    src.start(t, Math.random() * 0.3, dur + 0.05);
  }

  private preShowGain: GainNode | null = null;
  private preShowNodes: AudioNode[] = [];
  private preShowStopTimer: number | null = null;

  /**
   * Procedural Web Audio pre-show theatre atmosphere played during the brief
   * pre-curtain beat: soft audience murmurs, paper program rustling, and
   * subtle wooden seat creaks, fading smoothly as the curtains part.
   */
  public playPreShowAmbience(durationSec = 1.65): void {
    this.stopPreShowAmbience(0.12);
    if (this.muted || !this.unlocked) return;

    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t);
    master.gain.linearRampToValueAtTime(1.0, t + 0.24);
    master.gain.setValueAtTime(1.0, t + Math.max(0.3, durationSec - 0.52));
    master.gain.linearRampToValueAtTime(0.0001, t + durationSec + 0.1);
    master.connect(ctx.destination);

    this.preShowGain = master;
    this.preShowNodes = [master];
    const noiseBuf = this.ensureNoiseBuffer(ctx);

    const routePan = (node: AudioNode, panVal: number, startT: number) => {
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, panVal)), startT);
        node.connect(p);
        p.connect(master);
        this.preShowNodes.push(p);
      } else {
        node.connect(master);
      }
    };

    // 1. Soft audience murmurs (4 overlapping warm formant-filtered vocal beds)
    const murmurCount = 4;
    for (let i = 0; i < murmurCount; i++) {
      const start = t + i * 0.14 + Math.random() * 0.08;
      const dur = Math.min(durationSec - (start - t) + 0.05, 0.72 + Math.random() * 0.45);
      if (dur <= 0.18) continue;

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      const fBase = 285 + Math.random() * 210;
      f1.frequency.setValueAtTime(fBase, start);
      f1.frequency.exponentialRampToValueAtTime(fBase * (0.88 + Math.random() * 0.28), start + dur);
      f1.Q.setValueAtTime(4.0, start);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(980, start);

      const g = ctx.createGain();
      const peak = 0.026 + Math.random() * 0.014;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + dur * 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      src.connect(f1);
      f1.connect(lp);
      lp.connect(g);
      routePan(g, (i / (murmurCount - 1) - 0.5) * 1.3 + (Math.random() - 0.5) * 0.25, start);

      src.start(start, Math.random() * 0.4, dur + 0.04);
      this.preShowNodes.push(src, f1, lp, g);
    }

    // 2. Paper playbill / program rustling (staggered crisp high-bandpass crinkled bursts)
    const rustleTimes = [0.16, 0.46, 0.78, 1.06];
    for (const rOffset of rustleTimes) {
      if (rOffset >= durationSec - 0.25) continue;
      const start = t + rOffset + Math.random() * 0.07;
      const dur = 0.14 + Math.random() * 0.12;

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2450 + Math.random() * 1450, start);
      bp.frequency.exponentialRampToValueAtTime(3400 + Math.random() * 1100, start + dur * 0.5);
      bp.Q.setValueAtTime(2.2, start);

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1650, start);

      const g = ctx.createGain();
      const peak = 0.022 + Math.random() * 0.015;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + dur * 0.22);
      g.gain.linearRampToValueAtTime(peak * 0.42, start + dur * 0.52);
      g.gain.linearRampToValueAtTime(peak * 0.78, start + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      src.connect(bp);
      bp.connect(hp);
      hp.connect(g);
      routePan(g, (Math.random() - 0.5) * 1.4, start);

      src.start(start, Math.random() * 0.5, dur + 0.03);
      this.preShowNodes.push(src, bp, hp, g);
    }

    // 3. Subtle wooden theatre seat creaks (low-mid resonant wood groans as audience settles)
    const creakOffsets = [0.22, 0.74];
    for (let cIdx = 0; cIdx < creakOffsets.length; cIdx++) {
      const cOff = creakOffsets[cIdx];
      if (cOff >= durationSec - 0.35) continue;
      const start = t + cOff + Math.random() * 0.09;
      const dur = 0.22 + Math.random() * 0.14;

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const baseF = 128 + Math.random() * 58;
      osc.frequency.setValueAtTime(baseF, start);
      osc.frequency.exponentialRampToValueAtTime(baseF * (0.78 + Math.random() * 0.12), start + dur * 0.65);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.92, start + dur);

      const woodBp = ctx.createBiquadFilter();
      woodBp.type = 'bandpass';
      woodBp.frequency.setValueAtTime(baseF * 2.4, start);
      woodBp.Q.setValueAtTime(5.6, start);

      const g = ctx.createGain();
      const peak = 0.024 + Math.random() * 0.012;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(woodBp);
      woodBp.connect(g);
      routePan(g, cIdx === 0 ? -0.55 : 0.52, start);

      osc.start(start);
      osc.stop(start + dur + 0.02);
      this.preShowNodes.push(osc, woodBp, g);
    }

    if (this.preShowStopTimer !== null) {
      window.clearTimeout(this.preShowStopTimer);
    }
    this.preShowStopTimer = window.setTimeout(() => {
      this.preShowStopTimer = null;
      this.preShowGain = null;
      this.preShowNodes = [];
    }, Math.round((durationSec + 0.2) * 1000));
  }

  /**
   * Smoothly fades out any active pre-show theatre ambience as the curtains part.
   */
  public stopPreShowAmbience(fadeSec = 0.45): void {
    if (this.preShowStopTimer !== null) {
      window.clearTimeout(this.preShowStopTimer);
      this.preShowStopTimer = null;
    }
    const master = this.preShowGain;
    const ctx = this.getAudioCtx();
    if (master && ctx) {
      try {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.linearRampToValueAtTime(0.0001, now + Math.max(0.05, fadeSec));
      } catch {
        // Ignore WebAudio scheduling edge cases
      }
    }
    this.preShowGain = null;
    this.preShowNodes = [];
  }

  public playCurtainTransition(): void {
    this.stopPreShowAmbience(0.42);
    this.play('curtain_swoosh');
    this.playClothSwoosh(1.0, 0);
    if (this.activeComposition) {
      this.showSynth.playDynamicStinger(this.activeComposition.stingers.curtainRise, 0.72);
    }
  }

  public playWardrobeEquip(): void {
    this.playClothSwoosh(0.65, 0.15);
    this.play('ui_click', 1.22);
  }

  public playLightWhoosh(): void {
    const now = performance.now();
    if (now - this.lastWhooshMs < 180) return;
    this.lastWhooshMs = now;
    this.play('light_whoosh', 0.95 + Math.random() * 0.12);
  }

  public playHoldShimmer(progress: number): void {
    const now = performance.now();
    if (now - this.lastShimmerMs < 360) return;
    this.lastShimmerMs = now;
    this.play('hold_shimmer', 0.9 + progress * 0.35);
  }

  private murmurTimer = 2.5;
  private foleyRestlessTimer = 4.2;
  private lastOohMs = 0;
  private lastGaspMs = 0;
  private lastWhisperMs = 0;
  private lastSeatShiftMs = 0;
  private lastCheerMs = 0;
  private lastUrgencyTickMs = 0;
  private lastBrushMs = 0;
  private prevOohTier = 0;
  private peakNearMatch = 0;
  private prevMatchSample = 0;
  private fluctuationAccum = 0;
  private prolongedLowSec = 0;
  private wasObstacleBlocking = false;

  /**
   * Resets audience excitement & reaction foley state when a new act begins.
   */
  public resetAudienceState(): void {
    this.prevOohTier = 0;
    this.peakNearMatch = 0;
    this.prevMatchSample = 0;
    this.fluctuationAccum = 0;
    this.prolongedLowSec = 0;
    this.wasObstacleBlocking = false;
    this.murmurTimer = 2.0 + Math.random() * 2.0;
    this.foleyRestlessTimer = 3.8 + Math.random() * 2.4;
  }

  /**
   * Call during active puzzle play. Orchestrates contextual front-row audience foley:
   * - Subtle whispers, program rustling & seat-shifting when match % is low or fluctuating during prolonged rotations
   * - Soft whispered "ooohs" as match % climbs above 72% and 83%
   * - Audible collective gasps when slipping away from 80%–89% or when a moving obstacle blocks a close shadow
   */
  public updateAudienceAmbient(
    dt: number,
    matchPercent: number,
    isActivelyAdjusting: boolean,
    threshold = 90,
    isObstacleBlocking = false
  ): { gasped: boolean } {
    if (this.muted || !this.unlocked) {
      return { gasped: false };
    }

    const now = performance.now();
    let gasped = false;

    // Track match fluctuation & prolonged low-match effort
    const deltaMatch = Math.abs(matchPercent - this.prevMatchSample);
    this.prevMatchSample = matchPercent;
    this.fluctuationAccum = this.fluctuationAccum * Math.exp(-dt * 1.4) + deltaMatch;

    if (matchPercent < 62 && isActivelyAdjusting) {
      this.prolongedLowSec += dt;
    } else if (matchPercent >= 74) {
      this.prolongedLowSec = Math.max(0, this.prolongedLowSec - dt * 1.8);
    }

    // 1. Subtle whispers, program rustling & wooden seat-shifting during difficult/prolonged rotations
    const restlessRate =
      (isActivelyAdjusting ? 1.25 : 0.6) *
      (this.prolongedLowSec > 3.0 || this.fluctuationAccum > 14 ? 1.55 : 0.85);
    this.foleyRestlessTimer -= dt * restlessRate;
    if (this.foleyRestlessTimer <= 0 && matchPercent < threshold - 12) {
      const roll = Math.random();
      if (roll < 0.38 && now - this.lastWhisperMs > 4600) {
        this.lastWhisperMs = now;
        this.playAudienceWhisper(0.45 + Math.min(0.45, this.prolongedLowSec * 0.06));
      } else if (roll < 0.72 && now - this.lastSeatShiftMs > 4800) {
        this.lastSeatShiftMs = now;
        this.playProgramRustle(0.55 + Math.random() * 0.35);
      } else if (now - this.lastSeatShiftMs > 4800) {
        this.lastSeatShiftMs = now;
        this.playSeatShiftFoley(0.5 + Math.min(0.45, this.prolongedLowSec * 0.05));
      }
      this.foleyRestlessTimer = 4.2 + Math.random() * 3.6;
    }

    // 2. Occasional soft ambient crowd murmurs while the puppeteer works
    this.murmurTimer -= dt * (isActivelyAdjusting ? 1.35 : 0.75);
    if (this.murmurTimer <= 0) {
      const excitement = Math.max(0, Math.min(1, (matchPercent - 45) / 50));
      this.playAudienceMurmur(excitement);
      this.murmurTimer = 3.4 + Math.random() * 3.4 - excitement * 1.1;
    }

    // 3. Whispered "ooh!" reactions when crossing 72% and 83% thresholds
    const tier = matchPercent >= 83 ? 2 : matchPercent >= 72 ? 1 : 0;
    if (tier > this.prevOohTier) {
      if (now - this.lastOohMs > 2800) {
        this.lastOohMs = now;
        this.playAudienceOoh(tier === 2 ? 0.95 : 0.6);
      }
    }
    if (matchPercent < 62) {
      this.prevOohTier = 0;
    } else if (tier > this.prevOohTier) {
      this.prevOohTier = tier;
    }

    // 4. Audible front-row GASP on near-miss slip (80%–89% then slipping away)
    const nearZoneLow = Math.max(76, threshold - 10);
    if (matchPercent >= nearZoneLow && matchPercent < threshold) {
      this.peakNearMatch = Math.max(this.peakNearMatch, matchPercent);
    } else if (matchPercent >= threshold) {
      // Holding at lock-in — clear near-miss peak unless they slip far out
      this.peakNearMatch = Math.max(this.peakNearMatch, threshold - 1);
    }

    if (this.peakNearMatch >= nearZoneLow && matchPercent <= this.peakNearMatch - 7.5) {
      this.peakNearMatch = 0;
      if (now - this.lastGaspMs > 3600) {
        this.lastGaspMs = now;
        this.playAudienceGasp(0.85);
        gasped = true;
      }
    }

    // 5. Audible GASP when a Time Attack moving obstacle suddenly blocks a close silhouette
    if (isObstacleBlocking && !this.wasObstacleBlocking && matchPercent >= 58) {
      if (now - this.lastGaspMs > 3200) {
        this.lastGaspMs = now;
        this.playAudienceGasp(0.95);
        gasped = true;
      }
    }
    this.wasObstacleBlocking = isObstacleBlocking;

    return { gasped };
  }

  /**
   * Subtle stereo-panned front-row audience whispers during tricky alignments.
   */
  public playAudienceWhisper(intensity = 0.6): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const clamped = Math.max(0.2, Math.min(1.0, intensity));
    const syllables = 2 + (Math.random() > 0.5 ? 1 : 0);
    const basePan = (Math.random() - 0.5) * 1.25;

    for (let i = 0; i < syllables; i++) {
      const start = t + i * (0.14 + Math.random() * 0.08);
      const dur = 0.16 + Math.random() * 0.14;
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);

      // Breathy sibilant whisper formant (high-pass + twin narrow speech formants)
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1150, start);

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      const fBase = 1750 + Math.random() * 950;
      f1.frequency.setValueAtTime(fBase, start);
      f1.frequency.exponentialRampToValueAtTime(fBase * (0.82 + Math.random() * 0.3), start + dur);
      f1.Q.setValueAtTime(4.8, start);

      const g = ctx.createGain();
      const peak = (0.018 + clamped * 0.018) * (0.75 + Math.random() * 0.35);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + dur * 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      src.connect(hp);
      hp.connect(f1);
      f1.connect(g);

      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, basePan + (Math.random() - 0.5) * 0.2)), start);
        g.connect(p);
        p.connect(ctx.destination);
      } else {
        g.connect(ctx.destination);
      }
      src.start(start, Math.random() * 0.5, dur + 0.02);
    }
  }

  /**
   * Subtle paper playbill / program rustling foley from the front row.
   */
  public playProgramRustle(intensity = 0.65): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const clamped = Math.max(0.25, Math.min(1.0, intensity));
    const pan = (Math.random() - 0.5) * 1.4;
    const bursts = 2 + (Math.random() > 0.55 ? 1 : 0);

    for (let i = 0; i < bursts; i++) {
      const start = t + i * (0.09 + Math.random() * 0.08);
      const dur = 0.11 + Math.random() * 0.09;
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2550 + Math.random() * 1450, start);
      bp.frequency.exponentialRampToValueAtTime(3400 + Math.random() * 900, start + dur * 0.55);
      bp.Q.setValueAtTime(2.4, start);

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1700, start);

      const g = ctx.createGain();
      const peak = (0.016 + clamped * 0.018) * (1 - i * 0.16);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + dur * 0.22);
      g.gain.linearRampToValueAtTime(peak * 0.45, start + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      src.connect(bp);
      bp.connect(hp);
      hp.connect(g);
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(pan, start);
        g.connect(p);
        p.connect(ctx.destination);
      } else {
        g.connect(ctx.destination);
      }
      src.start(start, Math.random() * 0.5, dur + 0.02);
    }
  }

  /**
   * Subtle velvet cushion rub + wooden theatre seat creak as audience members shift.
   */
  public playSeatShiftFoley(intensity = 0.6): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const clamped = Math.max(0.25, Math.min(1.0, intensity));
    const pan = (Math.random() - 0.5) * 1.3;
    const connectOut = (node: AudioNode) => {
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(pan, t);
        node.connect(p);
        p.connect(ctx.destination);
      } else {
        node.connect(ctx.destination);
      }
    };

    // 1. Velvet coat / cushion fabric rub
    const rubDur = 0.24 + Math.random() * 0.14;
    const rub = ctx.createBufferSource();
    rub.buffer = this.ensureNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(520 + Math.random() * 180, t);
    lp.Q.setValueAtTime(1.5, t);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, t);
    rg.gain.linearRampToValueAtTime(0.024 * clamped, t + rubDur * 0.35);
    rg.gain.exponentialRampToValueAtTime(0.0001, t + rubDur);
    rub.connect(lp);
    lp.connect(rg);
    connectOut(rg);
    rub.start(t, Math.random() * 0.4, rubDur + 0.02);

    // 2. Soft wooden theatre seat spring/hinge groan
    const creakDur = 0.22 + Math.random() * 0.12;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const baseF = 112 + Math.random() * 48;
    osc.frequency.setValueAtTime(baseF, t + 0.04);
    osc.frequency.exponentialRampToValueAtTime(baseF * 0.81, t + 0.04 + creakDur * 0.65);
    osc.frequency.exponentialRampToValueAtTime(baseF * 0.9, t + 0.04 + creakDur);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(baseF * 2.5, t + 0.04);
    bp.Q.setValueAtTime(5.4, t + 0.04);

    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, t + 0.04);
    cg.gain.linearRampToValueAtTime(0.022 * clamped, t + 0.08);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.04 + creakDur);

    osc.connect(bp);
    bp.connect(cg);
    connectOut(cg);
    osc.start(t + 0.04);
    osc.stop(t + 0.06 + creakDur);
  }

  /**
   * Collective front-row audible gasp when the player slips away from 80%–89%
   * or when a moving Time Attack obstacle blocks the shadow.
   */
  public playAudienceGasp(intensity = 0.85): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const clamped = Math.max(0.35, Math.min(1.0, intensity));
    const voices = 3;

    for (let i = 0; i < voices; i++) {
      const start = t + i * (0.028 + Math.random() * 0.022);
      const dur = 0.26 + Math.random() * 0.09;
      const pan = (i / (voices - 1) - 0.5) * 1.15;

      // Sharp inhaled breath rush (sweeping upward in frequency like an intake of breath)
      const breath = ctx.createBufferSource();
      breath.buffer = this.ensureNoiseBuffer(ctx);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680 + i * 160, start);
      bp.frequency.exponentialRampToValueAtTime(2250 + i * 260, start + dur * 0.72);
      bp.Q.setValueAtTime(2.6, start);

      const g = ctx.createGain();
      const peak = (0.048 + clamped * 0.042) * (i === 1 ? 1.1 : 0.85);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + dur * 0.58);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      breath.connect(bp);
      bp.connect(g);

      // Subtle startled vocal "hh-ah!" glottal catch
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const pitch = 275 + i * 68 + Math.random() * 25;
      osc.frequency.setValueAtTime(pitch * 0.9, start);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.32, start + dur * 0.65);

      const vf = ctx.createBiquadFilter();
      vf.type = 'bandpass';
      vf.frequency.setValueAtTime(860 + i * 190, start);
      vf.Q.setValueAtTime(3.8, start);

      const vg = ctx.createGain();
      vg.gain.setValueAtTime(0.0001, start);
      vg.gain.linearRampToValueAtTime(0.024 * clamped, start + dur * 0.45);
      vg.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.92);

      osc.connect(vf);
      vf.connect(vg);

      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(pan, start);
        g.connect(p);
        vg.connect(p);
        p.connect(ctx.destination);
      } else {
        g.connect(ctx.destination);
        vg.connect(ctx.destination);
      }

      breath.start(start, Math.random() * 0.4, dur + 0.03);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  }

  /**
   * Subtle theatrical brass clockwork tick when Time Attack spotlight timer is running low.
   */
  public playSpotlightUrgencyTick(urgency = 0.5): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    const minInterval = urgency > 0.72 ? 480 : 920;
    if (now - this.lastUrgencyTickMs < minInterval) return;
    this.lastUrgencyTickMs = now;

    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const freq = urgency > 0.72 ? 1240 : 940;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.52, t + 0.045);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.038 + urgency * 0.03, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  /**
   * Soft, warm formant-filtered theatre crowd murmur.
   */
  public playAudienceMurmur(excitement = 0.2): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const voices = 2 + (excitement > 0.5 ? 1 : 0);
    for (let i = 0; i < voices; i++) {
      const start = t + i * (0.09 + Math.random() * 0.14);
      const dur = 0.34 + Math.random() * 0.38;
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);

      // Human vocal formant bandpass (warm muffled murmur)
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      const baseF = 310 + Math.random() * 240 + excitement * 110;
      f1.frequency.setValueAtTime(baseF, start);
      f1.frequency.exponentialRampToValueAtTime(baseF * (0.86 + Math.random() * 0.32), start + dur);
      f1.Q.setValueAtTime(4.2, start);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100 + excitement * 450, start);

      const gain = ctx.createGain();
      const peak = (0.022 + excitement * 0.018) * (0.75 + Math.random() * 0.4);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + dur * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      src.connect(f1);
      f1.connect(lp);
      lp.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime((Math.random() - 0.5) * 1.1, start);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      src.start(start, Math.random() * 0.4, dur + 0.04);
    }
  }

  /**
   * Soft whispered audience "ooooh!" / "aaah!" when shadow nears perfection.
   */
  public playAudienceOoh(intensity = 0.7): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const dur = 0.55 + intensity * 0.25;

    // 2 gentle breathy vocal tones sweeping softly from "oo" to "ah"
    const pitches = [245 + Math.random() * 30, 325 + Math.random() * 35];
    pitches.forEach((pitch, idx) => {
      const start = t + idx * 0.06;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch * 0.94, start);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.07, start + dur * 0.48);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.98, start + dur);

      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(420, start);
      formant.frequency.exponentialRampToValueAtTime(760 + intensity * 180, start + dur * 0.55);
      formant.frequency.exponentialRampToValueAtTime(520, start + dur);
      formant.Q.setValueAtTime(3.6, start);

      const gain = ctx.createGain();
      const peak = (0.026 + intensity * 0.018) * (idx === 0 ? 1.0 : 0.75);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + dur * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(formant);
      formant.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(idx === 0 ? -0.38 : 0.38, start);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }

      osc.start(start);
      osc.stop(start + dur + 0.03);
    });

    // Add breathy whispered air halo
    const air = ctx.createBufferSource();
    air.buffer = this.ensureNoiseBuffer(ctx);
    const airBp = ctx.createBiquadFilter();
    airBp.type = 'bandpass';
    airBp.frequency.setValueAtTime(780, t);
    airBp.frequency.exponentialRampToValueAtTime(1150, t + dur * 0.5);
    airBp.Q.setValueAtTime(2.4, t);

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.0001, t);
    airGain.gain.linearRampToValueAtTime(0.028 * intensity, t + dur * 0.25);
    airGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    air.connect(airBp);
    airBp.connect(airGain);
    airGain.connect(ctx.destination);
    air.start(t, Math.random() * 0.3, dur + 0.04);
  }

  /**
   * Roaring act-completion applause bed + enthusiastic hand-clapping chorus + "Bravo!" cheers.
   */
  public playAudienceCheer(isGrandFinale = false): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    if (now - this.lastCheerMs < 950) return;
    this.lastCheerMs = now;

    this.play('applause', isGrandFinale ? 1.04 : 0.98 + Math.random() * 0.06);

    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const swellDur = isGrandFinale ? 2.5 : 1.75;

    // 0. Warm roaring theatre applause crowd bed (stereo bandpass noise swell)
    for (const side of [-0.55, 0.55]) {
      const bed = ctx.createBufferSource();
      bed.buffer = this.ensureNoiseBuffer(ctx);
      bed.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, t);
      bp.frequency.linearRampToValueAtTime(1750, t + swellDur * 0.35);
      bp.frequency.linearRampToValueAtTime(980, t + swellDur);
      bp.Q.setValueAtTime(0.85, t);

      const bg = ctx.createGain();
      const bedPeak = isGrandFinale ? 0.068 : 0.046;
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(bedPeak, t + 0.18);
      bg.gain.setValueAtTime(bedPeak * 0.82, t + swellDur * 0.55);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + swellDur);

      bed.connect(bp);
      bp.connect(bg);
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(side, t);
        bg.connect(p);
        p.connect(ctx.destination);
      } else {
        bg.connect(ctx.destination);
      }
      bed.start(t, Math.random() * 0.4, swellDur + 0.04);
    }

    // 1. Staggered enthusiastic front-row hand-claps across stereo field
    const clapCount = isGrandFinale ? 24 : 15;
    for (let i = 0; i < clapCount; i++) {
      const start = t + 0.04 + i * (0.062 + Math.random() * 0.05);
      const dur = 0.055;
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150 + Math.random() * 950, start);
      bp.Q.setValueAtTime(1.8, start);

      const gain = ctx.createGain();
      const env = Math.sin(((i + 1) / (clapCount + 1)) * Math.PI);
      const peak = (0.052 + env * 0.068) * (isGrandFinale ? 1.2 : 1.0);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      src.connect(bp);
      bp.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime((Math.random() - 0.5) * 1.45, start);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      src.start(start, Math.random() * 0.5, dur + 0.02);
    }

    // 2. Warm joyful "Bravo!" / cheering vocal swell
    const cheerVoices = isGrandFinale ? 5 : 3;
    for (let v = 0; v < cheerVoices; v++) {
      const start = t + 0.09 + v * 0.1;
      const dur = 0.65 + Math.random() * 0.35;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const baseP = 280 + v * 58 + Math.random() * 35;
      osc.frequency.setValueAtTime(baseP * 0.88, start);
      osc.frequency.exponentialRampToValueAtTime(baseP * 1.24, start + dur * 0.38);
      osc.frequency.exponentialRampToValueAtTime(baseP * 1.08, start + dur);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(820 + v * 170, start);
      bp.frequency.exponentialRampToValueAtTime(1480 + v * 150, start + dur * 0.45);
      bp.Q.setValueAtTime(3.2, start);

      const gain = ctx.createGain();
      const peak = isGrandFinale ? 0.032 : 0.024;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + dur * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(bp);
      bp.connect(gain);
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime((v / Math.max(1, cheerVoices - 1) - 0.5) * 1.15, start);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      osc.start(start);
      osc.stop(start + dur + 0.03);
    }
  }

  /**
   * Vintage theatrical bellows camera shutter click + brief brass advance whirr.
   */
  public playCameraShutter(): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) {
      this.play('ui_click', 1.35);
      return;
    }

    const t = ctx.currentTime;
    // Two crisp mechanical shutter leaves (open + close click 42ms apart)
    for (const offset of [0, 0.044]) {
      const s = t + offset;
      const noise = ctx.createBufferSource();
      noise.buffer = this.ensureNoiseBuffer(ctx);

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(offset === 0 ? 2400 : 1850, s);
      hp.Q.setValueAtTime(2.0, s);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(offset === 0 ? 0.28 : 0.2, s + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.038);

      noise.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      noise.start(s, Math.random() * 0.4, 0.045);
    }

    // Subtle metallic ping
    const ping = ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1480, t);
    ping.frequency.exponentialRampToValueAtTime(620, t + 0.06);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.06, t);
    pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    ping.connect(pg);
    pg.connect(ctx.destination);
    ping.start(t);
    ping.stop(t + 0.07);
  }

  /**
   * Soft parchment brush dab when painting in Backstage Scene Designer.
   */
  public playBrushStroke(): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    if (now - this.lastBrushMs < 130) return;
    this.lastBrushMs = now;

    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dur = 0.065;
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600 + Math.random() * 500, t);
    bp.Q.setValueAtTime(1.6, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(t, Math.random() * 0.4, dur + 0.02);
  }

  public playCutoutPlace(): void {
    this.playClothSwoosh(0.42, (Math.random() - 0.5) * 0.4);
    this.play('ui_click', 1.18);
  }

  /**
   * Synthesized Web Audio musical instrument & backstage Foley props
   * (chime, marimba, lyre, gong, tambourine, rustling_leaves, creaking_door, wind_chimes)
   * played when tapped or brushed by puppets during performances & Story Mode.
   */
  public playInstrument(
    id:
      | 'brass_chime'
      | 'marimba'
      | 'lyre'
      | 'brass_gong'
      | 'tambourine'
      | 'rustling_leaves'
      | 'creaking_door'
      | 'wind_chimes',
    noteStep = 0,
    intensity = 1.0,
    pan = 0
  ): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) {
      this.play('lock_chime', 0.95 + (noteStep % 5) * 0.06);
      return;
    }

    const t = ctx.currentTime;
    const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99]; // Warm D-major pentatonic
    const freq = scale[Math.abs(noteStep) % scale.length];
    const amp = Math.max(0.15, Math.min(1.0, intensity));

    const out = ctx.createGain();
    out.gain.setValueAtTime(1.0, t);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, pan)), t);
      out.connect(panner);
      panner.connect(ctx.destination);
    } else {
      out.connect(ctx.destination);
    }

    switch (id) {
      case 'brass_chime': {
        const partials: Array<[number, number, number]> = [
          [freq * 2, 0.13 * amp, 1.65],
          [freq * 5.52, 0.055 * amp, 0.95],
          [freq * 8.12, 0.025 * amp, 0.55],
        ];
        for (const [f, peak, dur] of partials) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(peak, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(out);
          osc.start(t);
          osc.stop(t + dur + 0.02);
        }
        break;
      }

      case 'marimba': {
        // Warm woody fundamental + 4th harmonic resonance + crisp mallet click
        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, t);
        const g1 = ctx.createGain();
        g1.gain.setValueAtTime(0.0001, t);
        g1.gain.linearRampToValueAtTime(0.22 * amp, t + 0.005);
        g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        osc1.connect(g1);
        g1.connect(out);
        osc1.start(t);
        osc1.stop(t + 0.45);

        const osc2 = ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 4, t);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.0001, t);
        g2.gain.linearRampToValueAtTime(0.065 * amp, t + 0.003);
        g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        osc2.connect(g2);
        g2.connect(out);
        osc2.start(t);
        osc2.stop(t + 0.11);
        break;
      }

      case 'lyre': {
        // Plucked harp/lyre 2-note shimmer arpeggio
        const notes = [freq, scale[(Math.abs(noteStep) + 2) % scale.length]];
        notes.forEach((nf, i) => {
          const start = t + i * 0.055;
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(nf, start);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(nf * 5.2, start);
          lp.frequency.exponentialRampToValueAtTime(nf * 1.6, start + 0.75);

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(0.14 * amp, start + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 1.05);

          osc.connect(lp);
          lp.connect(g);
          g.connect(out);
          osc.start(start);
          osc.stop(start + 1.1);
        });
        break;
      }

      case 'brass_gong': {
        // Deep shimmering theatre gong + metallic overtone cluster + wash
        const base = 110 + (noteStep % 4) * 14;
        const ratios = [1.0, 1.41, 1.87, 2.53, 3.19];
        ratios.forEach((r, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(base * r, t);
          osc.frequency.exponentialRampToValueAtTime(base * r * 0.985, t + 2.1);

          const g = ctx.createGain();
          const peak = (0.12 / (idx + 1)) * amp;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(peak, t + 0.04 + idx * 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2 - idx * 0.22);

          osc.connect(g);
          g.connect(out);
          osc.start(t);
          osc.stop(t + 2.25);
        });

        // Metallic shimmer noise wash
        const noise = ctx.createBufferSource();
        noise.buffer = this.ensureNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1450, t);
        bp.frequency.exponentialRampToValueAtTime(680, t + 1.6);
        bp.Q.setValueAtTime(1.4, t);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(0.075 * amp, t + 0.06);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.65);
        noise.connect(bp);
        bp.connect(ng);
        ng.connect(out);
        noise.start(t, Math.random() * 0.3, 1.7);
        break;
      }

      case 'tambourine': {
        // Frame drum skin thump + bright brass jingle burst
        const drum = ctx.createOscillator();
        drum.type = 'sine';
        drum.frequency.setValueAtTime(195, t);
        drum.frequency.exponentialRampToValueAtTime(92, t + 0.085);
        const dg = ctx.createGain();
        dg.gain.setValueAtTime(0.0001, t);
        dg.gain.linearRampToValueAtTime(0.18 * amp, t + 0.004);
        dg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        drum.connect(dg);
        dg.connect(out);
        drum.start(t);
        drum.stop(t + 0.14);

        for (const offset of [0, 0.032, 0.068]) {
          const s = t + offset;
          const noise = ctx.createBufferSource();
          noise.buffer = this.ensureNoiseBuffer(ctx);
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(4200 + offset * 8000, s);
          const jg = ctx.createGain();
          jg.gain.setValueAtTime(0.0001, s);
          jg.gain.linearRampToValueAtTime((offset === 0 ? 0.14 : 0.085) * amp, s + 0.004);
          jg.gain.exponentialRampToValueAtTime(0.0001, s + 0.14);
          noise.connect(hp);
          hp.connect(jg);
          jg.connect(out);
          noise.start(s, Math.random() * 0.4, 0.16);
        }
        break;
      }

      case 'rustling_leaves': {
        // Organic woodland foliage rustle: staggered bandpass-filtered noise gusts + crisp dry leaf crackles
        const gustOffsets = [0, 0.055, 0.12, 0.195, 0.28, 0.37];
        gustOffsets.forEach((off, idx) => {
          const start = t + off;
          const dur = 0.18 + (idx % 3) * 0.065;
          const noise = ctx.createBufferSource();
          noise.buffer = this.ensureNoiseBuffer(ctx);

          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          const centerFreq = 2100 + ((noteStep * 310 + idx * 590) % 2600);
          bp.frequency.setValueAtTime(centerFreq, start);
          bp.frequency.exponentialRampToValueAtTime(centerFreq * (idx % 2 === 0 ? 1.32 : 0.72), start + dur);
          bp.Q.setValueAtTime(1.6 + (idx % 3) * 0.55, start);

          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(1100, start);

          const g = ctx.createGain();
          const peak = (0.095 - idx * 0.008) * amp;
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(peak, start + 0.032);
          g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

          noise.connect(bp);
          bp.connect(hp);
          hp.connect(g);
          g.connect(out);
          noise.start(start, (Math.random() * 0.65) % 0.65, dur + 0.02);
        });

        // Crisp paper-dry leaf crackle transients
        for (let c = 0; c < 4; c++) {
          const cs = t + 0.04 + c * 0.095 + Math.random() * 0.025;
          const crackle = ctx.createBufferSource();
          crackle.buffer = this.ensureNoiseBuffer(ctx);
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(4800 + c * 420, cs);
          const cg = ctx.createGain();
          cg.gain.setValueAtTime(0.0001, cs);
          cg.gain.linearRampToValueAtTime(0.055 * amp, cs + 0.004);
          cg.gain.exponentialRampToValueAtTime(0.0001, cs + 0.042);
          crackle.connect(hp);
          hp.connect(cg);
          cg.connect(out);
          crackle.start(cs, Math.random() * 0.5, 0.05);
        }
        break;
      }

      case 'creaking_door': {
        // Expressive backstage wooden hinge stick-slip creak through dual wooden body formants
        const dur = 0.78;
        const variant = noteStep % 3;
        const fStart = variant === 0 ? 78 : variant === 1 ? 94 : 68;
        const fMid = variant === 0 ? 132 : variant === 1 ? 64 : 118;
        const fEnd = variant === 0 ? 52 : variant === 1 ? 108 : 48;

        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(fStart, t);
        osc.frequency.exponentialRampToValueAtTime(fMid, t + 0.28);
        osc.frequency.exponentialRampToValueAtTime(fEnd, t + dur);

        // Stick-slip irregular pitch wobble LFO
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(16 + variant * 4, t);
        lfo.frequency.linearRampToValueAtTime(9, t + dur);
        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(14, t);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.16 * amp, t + 0.06);
        env.gain.setValueAtTime(0.13 * amp, t + 0.34);
        env.gain.linearRampToValueAtTime(0.17 * amp, t + 0.52);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        // Dual woody resonance formants
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.setValueAtTime(480, t);
        f1.frequency.linearRampToValueAtTime(360, t + dur);
        f1.Q.setValueAtTime(7.5, t);

        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.setValueAtTime(1180, t);
        f2.frequency.linearRampToValueAtTime(890, t + dur);
        f2.Q.setValueAtTime(9.0, t);

        osc.connect(f1);
        osc.connect(f2);
        f1.connect(env);
        f2.connect(env);
        env.connect(out);

        osc.start(t);
        lfo.start(t);
        osc.stop(t + dur + 0.03);
        lfo.stop(t + dur + 0.03);

        // Soft wooden door latch thud at the end
        const latchT = t + dur * 0.88;
        const knock = ctx.createOscillator();
        knock.type = 'triangle';
        knock.frequency.setValueAtTime(145, latchT);
        knock.frequency.exponentialRampToValueAtTime(62, latchT + 0.065);
        const kg = ctx.createGain();
        kg.gain.setValueAtTime(0.0001, latchT);
        kg.gain.linearRampToValueAtTime(0.11 * amp, latchT + 0.005);
        kg.gain.exponentialRampToValueAtTime(0.0001, latchT + 0.085);
        knock.connect(kg);
        kg.connect(out);
        knock.start(latchT);
        knock.stop(latchT + 0.1);
        break;
      }

      case 'wind_chimes': {
        // Airy crystalline wind chime cascade with delicate beating partials & soft breeze
        const chimePitches = [1174.66, 1318.51, 1479.98, 1760.0, 1975.53, 2349.32, 2637.02];
        const count = 6;
        for (let i = 0; i < count; i++) {
          const idx = (Math.abs(noteStep) + i * 2) % chimePitches.length;
          const baseF = chimePitches[idx];
          const start = t + i * 0.068 + (i % 2) * 0.018;
          const dur = 1.45 - i * 0.08;

          // Twin slightly detuned sine partials for natural shimmering beat
          for (const detuneRatio of [1.0, 1.0032]) {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(baseF * detuneRatio, start);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, start);
            g.gain.linearRampToValueAtTime(0.048 * amp, start + 0.005);
            g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
            osc.connect(g);
            g.connect(out);
            osc.start(start);
            osc.stop(start + dur + 0.02);
          }

          // Delicate upper metallic overtone
          const ov = ctx.createOscillator();
          ov.type = 'sine';
          ov.frequency.setValueAtTime(baseF * 2.74, start);
          const og = ctx.createGain();
          og.gain.setValueAtTime(0.0001, start);
          og.gain.linearRampToValueAtTime(0.018 * amp, start + 0.004);
          og.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.45);
          ov.connect(og);
          og.connect(out);
          ov.start(start);
          ov.stop(start + dur * 0.48);
        }

        // Gentle breathy breeze swoosh underneath the chimes
        const breeze = ctx.createBufferSource();
        breeze.buffer = this.ensureNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(720, t);
        bp.frequency.exponentialRampToValueAtTime(1280, t + 0.42);
        bp.frequency.exponentialRampToValueAtTime(640, t + 0.95);
        bp.Q.setValueAtTime(2.0, t);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.linearRampToValueAtTime(0.036 * amp, t + 0.24);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.98);
        breeze.connect(bp);
        bp.connect(bg);
        bg.connect(out);
        breeze.start(t, Math.random() * 0.4, 1.02);
        break;
      }
    }
  }

  /**
   * Subtle vintage ledger parchment page-turn sound when opening or flipping Guestbook pages.
   */
  public playPageTurn(): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) {
      this.play('ui_click', 1.12);
      return;
    }

    const t = ctx.currentTime;
    const dur = 0.24;
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, t);
    bp.frequency.exponentialRampToValueAtTime(3600, t + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(1900, t + dur);
    bp.Q.setValueAtTime(1.5, t);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(950, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.095, t + 0.045);
    g.gain.linearRampToValueAtTime(0.055, t + 0.12);
    g.gain.linearRampToValueAtTime(0.08, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp);
    bp.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(t, Math.random() * 0.45, dur + 0.03);
  }

  /**
   * Quill pen-scratch flourish on textured parchment followed by a soft page-settle & chime
   * when submitting a Guestbook signature and review.
   */
  public playGuestbookSign(): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.getAudioCtx();
    if (!ctx) {
      this.play('lock_chime', 1.15);
      return;
    }

    const t = ctx.currentTime;
    // 3 quick organic quill nib scratch strokes across heavy cream paper
    const strokes = [
      { off: 0.0, dur: 0.09, freq: 2900 },
      { off: 0.11, dur: 0.08, freq: 3400 },
      { off: 0.21, dur: 0.12, freq: 2650 },
    ];
    for (const st of strokes) {
      const s = t + st.off;
      const noise = ctx.createBufferSource();
      noise.buffer = this.ensureNoiseBuffer(ctx);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(st.freq, s);
      bp.frequency.exponentialRampToValueAtTime(st.freq * 1.28, s + st.dur * 0.6);
      bp.Q.setValueAtTime(3.2, s);

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1750, s);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.09, s + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, s + st.dur);

      noise.connect(bp);
      bp.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      noise.start(s, Math.random() * 0.5, st.dur + 0.02);
    }

    // Gentle warm brass seal chime right after signing
    const chimeStart = t + 0.31;
    const notes = [587.33, 880.0]; // D5 -> A5 warm theatrical fifth
    notes.forEach((freq, idx) => {
      const s = chimeStart + idx * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, s);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.065, s + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.55);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(s);
      osc.stop(s + 0.6);
    });
  }

  // =========================================================================
  // Dynamic Live Orchestra Reactions & Musical Stingers
  // =========================================================================

  private orchInitialized = false;
  private orchMasterGain: GainNode | null = null;
  private orchStringsGain: GainNode | null = null;
  private orchStringsFilter: BiquadFilterNode | null = null;
  private orchWindsGain: GainNode | null = null;
  private orchBrassGain: GainNode | null = null;
  private orchBrassFilter: BiquadFilterNode | null = null;
  private orchTier = 0;
  private lastStingerMs = 0;
  private timpaniPulseAccum = 0;

  private ensureOrchestraNodes(ctx: AudioContext): boolean {
    if (this.orchInitialized && this.orchMasterGain) return true;
    try {
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.connect(ctx.destination);

      // Gentle shared vibrato LFO for expressive live strings & woodwinds
      const vibLfo = ctx.createOscillator();
      vibLfo.type = 'sine';
      vibLfo.frequency.setValueAtTime(4.8, now);
      const vibDepth = ctx.createGain();
      vibDepth.gain.setValueAtTime(2.6, now);
      vibLfo.connect(vibDepth);
      vibLfo.start(now);

      // Layer 1: Warm Strings Ensemble (D3, A3, F#4 — lush detuned pairs)
      const stringsFilter = ctx.createBiquadFilter();
      stringsFilter.type = 'lowpass';
      stringsFilter.frequency.setValueAtTime(620, now);
      stringsFilter.Q.setValueAtTime(0.8, now);

      const stringsGain = ctx.createGain();
      stringsGain.gain.setValueAtTime(0.0001, now);
      stringsFilter.connect(stringsGain);
      stringsGain.connect(master);

      const stringVoices: Array<[number, number, number]> = [
        [146.83, -4, 0.34], // D3 cello
        [146.83, 4, 0.32],
        [220.0, -5, 0.28],  // A3 viola
        [220.0, 5, 0.28],
        [369.99, -6, 0.24], // F#4 violin
        [369.99, 6, 0.24],
      ];
      for (const [freq, detuneCents, voiceVol] of stringVoices) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detuneCents, now);
        vibDepth.connect(osc.detune);

        const vg = ctx.createGain();
        vg.gain.setValueAtTime(voiceVol * 0.14, now);
        osc.connect(vg);
        vg.connect(stringsFilter);
        osc.start(now);
      }

      // Layer 2: Expressive Woodwinds (A4, D5, E5 airy clarinet/flute choir)
      const windsFilter = ctx.createBiquadFilter();
      windsFilter.type = 'bandpass';
      windsFilter.frequency.setValueAtTime(980, now);
      windsFilter.Q.setValueAtTime(0.75, now);

      const windsGain = ctx.createGain();
      windsGain.gain.setValueAtTime(0.0001, now);
      windsFilter.connect(windsGain);
      windsGain.connect(master);

      const windVoices: Array<[number, OscillatorType, number]> = [
        [440.0, 'triangle', 0.38], // A4
        [587.33, 'sine', 0.34],    // D5
        [659.25, 'sine', 0.22],    // E5 Lydian color
      ];
      for (const [freq, type, voiceVol] of windVoices) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        vibDepth.connect(osc.detune);

        const vg = ctx.createGain();
        vg.gain.setValueAtTime(voiceVol * 0.12, now);
        osc.connect(vg);
        vg.connect(windsFilter);
        osc.start(now);
      }

      // Layer 3: Warm French Horn & Brass Swell (D3 + A3 + D4)
      const brassFilter = ctx.createBiquadFilter();
      brassFilter.type = 'lowpass';
      brassFilter.frequency.setValueAtTime(520, now);
      brassFilter.Q.setValueAtTime(1.1, now);

      const brassGain = ctx.createGain();
      brassGain.gain.setValueAtTime(0.0001, now);
      brassFilter.connect(brassGain);
      brassGain.connect(master);

      const brassVoices: Array<[number, number]> = [
        [146.83, 0.38], // D3 horn
        [220.0, 0.32],  // A3 horn
        [293.66, 0.28], // D4 horn
      ];
      for (const [freq, voiceVol] of brassVoices) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);

        const vg = ctx.createGain();
        vg.gain.setValueAtTime(voiceVol * 0.12, now);
        osc.connect(vg);
        vg.connect(brassFilter);
        osc.start(now);
      }

      this.orchMasterGain = master;
      this.orchStringsGain = stringsGain;
      this.orchStringsFilter = stringsFilter;
      this.orchWindsGain = windsGain;
      this.orchBrassGain = brassGain;
      this.orchBrassFilter = brassFilter;
      this.orchInitialized = true;
      return true;
    } catch {
      return false;
    }
  }

  public getOrchestraTier(): number {
    return this.orchTier;
  }

  public resetOrchestraState(): void {
    this.orchTier = 0;
    this.timpaniPulseAccum = 0;
    this.fadeOutOrchestra(0.28);
  }

  public fadeOutOrchestra(fadeSec = 0.35): void {
    const ctx = this.getAudioCtx();
    if (!ctx || !this.orchMasterGain) return;
    const now = ctx.currentTime;
    const tau = Math.max(0.05, fadeSec * 0.35);
    this.orchMasterGain.gain.setTargetAtTime(0.0001, now, tau);
  }

  /**
   * Continuously swells live orchestral layers (strings, woodwinds, brass/timpani)
   * as shadow match climbs toward the lock-in threshold, and triggers crisp
   * musical stingers when crossing 50%, 75%, and 85%+ tiers.
   */
  public updateOrchestra(
    dt: number,
    matchPercent: number,
    threshold: number,
    isHolding: boolean,
    isActive: boolean
  ): void {
    if (!isActive || this.muted || !this.unlocked) {
      this.fadeOutOrchestra(0.25);
      return;
    }

    const ctx = this.getAudioCtx();
    if (!ctx || !this.ensureOrchestraNodes(ctx)) return;
    if (
      !this.orchMasterGain ||
      !this.orchStringsGain ||
      !this.orchStringsFilter ||
      !this.orchWindsGain ||
      !this.orchBrassGain ||
      !this.orchBrassFilter
    ) {
      return;
    }

    const now = ctx.currentTime;
    const targetPct = Math.max(70, threshold);
    // Normalized climb from 42% -> threshold
    const norm = Math.max(0, Math.min(1, (matchPercent - 42) / (targetPct - 42)));

    // Master swell envelope
    const masterTarget = norm > 0.02 ? 0.16 + norm * 0.72 + (isHolding ? 0.18 : 0) : 0.0001;
    this.orchMasterGain.gain.setTargetAtTime(masterTarget, now, 0.14);

    // Layer 1: Warm Strings (45% -> 90%)
    const stringsLevel = Math.max(0.0001, Math.min(1, (matchPercent - 44) / 38) * 0.78);
    this.orchStringsGain.gain.setTargetAtTime(stringsLevel, now, 0.16);
    this.orchStringsFilter.frequency.setTargetAtTime(520 + norm * 1750, now, 0.18);

    // Layer 2: Expressive Woodwinds (enters smoothly above 64%)
    const windsLevel = Math.max(0.0001, Math.min(1, (matchPercent - 64) / 24) * 0.72);
    this.orchWindsGain.gain.setTargetAtTime(windsLevel, now, 0.18);

    // Layer 3: Subtle Brass Swell (enters above 78% and swells during lock-in hold)
    const brassRaw = Math.max(0, Math.min(1, (matchPercent - 78) / 14));
    const brassLevel = Math.max(0.0001, (brassRaw * 0.58 + (isHolding ? 0.34 : 0)));
    this.orchBrassGain.gain.setTargetAtTime(brassLevel, now, 0.16);
    this.orchBrassFilter.frequency.setTargetAtTime(480 + brassRaw * 1150 + (isHolding ? 480 : 0), now, 0.16);

    // Subtle rhythmic timpani anticipation roll when above 82% or holding at 90%
    if (matchPercent >= 82 || isHolding) {
      const interval = isHolding ? 0.24 : 0.42;
      this.timpaniPulseAccum += dt;
      if (this.timpaniPulseAccum >= interval) {
        this.timpaniPulseAccum = 0;
        this.playSoftTimpaniTap(isHolding ? 0.85 : 0.45);
      }
    } else {
      this.timpaniPulseAccum = 0;
    }

    // Threshold musical stingers with hysteresis so jittering doesn't re-trigger
    const tier3Pct = Math.max(84, targetPct - 5);
    const nextTier =
      matchPercent >= tier3Pct ? 3 : matchPercent >= 75 ? 2 : matchPercent >= 50 ? 1 : 0;

    if (nextTier > this.orchTier) {
      const ms = performance.now();
      if (ms - this.lastStingerMs > 1100) {
        this.lastStingerMs = ms;
        this.playOrchestraStinger(nextTier as 1 | 2 | 3);
      }
      this.orchTier = nextTier;
    } else if (nextTier < this.orchTier) {
      // Hysteresis drop by 8% before resetting tier so crossing back upward feels rewarding
      const resetMargin = 8;
      if (this.orchTier === 3 && matchPercent < tier3Pct - resetMargin) {
        this.orchTier = matchPercent >= 75 ? 2 : matchPercent >= 50 ? 1 : 0;
      } else if (this.orchTier === 2 && matchPercent < 75 - resetMargin) {
        this.orchTier = matchPercent >= 50 ? 1 : 0;
      } else if (this.orchTier === 1 && matchPercent < 50 - resetMargin) {
        this.orchTier = 0;
      }
    }
  }

  private playSoftTimpaniTap(intensity = 0.6): void {
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t); // A2 -> D2 warm timpani thump
    osc.frequency.exponentialRampToValueAtTime(73.42, t + 0.16);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.075 * intensity, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  /**
   * Crisp theatrical musical stingers when crossing 50%, 75%, and 85%+ shadow match thresholds.
   */
  public playOrchestraStinger(tier: 1 | 2 | 3): void {
    if (this.muted || !this.unlocked) return;
    if (tier === 3 && this.activeComposition) {
      this.showSynth.playDynamicStinger(this.activeComposition.stingers.approachSwell, 0.92);
      return;
    }
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;

    if (tier === 1) {
      // 50%: Warm pizzicato string + harp rising fifth (D4 -> A4)
      const notes = [293.66, 440.0];
      notes.forEach((f, idx) => {
        const s = t + idx * 0.08;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, s);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(f * 3.8, s);
        lp.frequency.exponentialRampToValueAtTime(f * 1.4, s + 0.38);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(0.09, s + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.42);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 0.46);
      });
    } else if (tier === 2) {
      // 75%: Woodwind & celesta shimmering triad (F#4 -> A4 -> D5)
      const notes = [369.99, 440.0, 587.33];
      notes.forEach((f, idx) => {
        const s = t + idx * 0.07;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, s);
        const ov = ctx.createOscillator();
        ov.type = 'triangle';
        ov.frequency.setValueAtTime(f * 2, s);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(0.085, s + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.62);

        const ovG = ctx.createGain();
        ovG.gain.setValueAtTime(0.024, s);

        osc.connect(g);
        ov.connect(ovG);
        ovG.connect(g);
        g.connect(ctx.destination);
        osc.start(s);
        ov.start(s);
        osc.stop(s + 0.66);
        ov.stop(s + 0.66);
      });
    } else {
      // 85%+: Anticipation horn swell + soaring celesta arpeggio (A4 -> C#5 -> E5 -> F#5)
      const notes = [440.0, 554.37, 659.25, 739.99];
      notes.forEach((f, idx) => {
        const s = t + idx * 0.055;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, s);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(0.09, s + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.85);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(s);
        osc.stop(s + 0.9);
      });

      // Warm French horn anticipation fifth underneath
      for (const hf of [220.0, 293.66]) {
        const horn = ctx.createOscillator();
        horn.type = 'sawtooth';
        horn.frequency.setValueAtTime(hf, t);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(520, t);
        lp.frequency.exponentialRampToValueAtTime(1400, t + 0.25);
        lp.frequency.exponentialRampToValueAtTime(620, t + 0.72);
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.0001, t);
        hg.gain.linearRampToValueAtTime(0.05, t + 0.14);
        hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.78);
        horn.connect(lp);
        lp.connect(hg);
        hg.connect(ctx.destination);
        horn.start(t);
        horn.stop(t + 0.82);
      }
    }
  }

  /**
   * Triumphant full-orchestra chord flourish when locking in a silhouette at 90%.
   * Combines warm brass fanfare, lush strings, sparkling harp/celesta glissando,
   * and a resonant timpani & cymbal shimmer.
   */
  public playLockInFlourish(isGrandFinale = false): void {
    this.fadeOutOrchestra(0.22);
    if (this.muted || !this.unlocked) return;
    if (this.activeComposition) {
      const preset = isGrandFinale
        ? this.activeComposition.stingers.finaleChord
        : this.activeComposition.stingers.lockFanfare;
      this.showSynth.playDynamicStinger(preset, isGrandFinale ? 1.15 : 1.0);
      return;
    }
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const t = ctx.currentTime;
    const dur = isGrandFinale ? 2.6 : 1.75;

    // 1. Resonant timpani downbeat (D2)
    const timp = ctx.createOscillator();
    timp.type = 'sine';
    timp.frequency.setValueAtTime(146.83, t);
    timp.frequency.exponentialRampToValueAtTime(73.42, t + 0.22);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.linearRampToValueAtTime(isGrandFinale ? 0.24 : 0.18, t + 0.015);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    timp.connect(tg);
    tg.connect(ctx.destination);
    timp.start(t);
    timp.stop(t + 0.8);

    // 2. Full D-major orchestral brass & string chord (D3, A3, D4, F#4, A4, D5)
    const chord = isGrandFinale
      ? [146.83, 220.0, 293.66, 369.99, 440.0, 587.33, 739.99]
      : [146.83, 220.0, 293.66, 369.99, 440.0, 587.33];

    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.setValueAtTime(780, t);
    chordFilter.frequency.exponentialRampToValueAtTime(3400, t + 0.24);
    chordFilter.frequency.exponentialRampToValueAtTime(1150, t + dur);
    chordFilter.connect(ctx.destination);

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx < 3 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.setValueAtTime((idx % 2 === 0 ? -4 : 4), t);

      const g = ctx.createGain();
      const peak = (idx < 3 ? 0.052 : 0.046) * (isGrandFinale ? 1.15 : 1.0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.08 + idx * 0.015);
      g.gain.setValueAtTime(peak * 0.82, t + dur * 0.42);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(g);
      g.connect(chordFilter);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });

    // 3. Sparkling harp / celesta upward fanfare arpeggio
    const arp = isGrandFinale
      ? [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0]
      : [587.33, 739.99, 880.0, 1174.66, 1479.98];
    arp.forEach((freq, idx) => {
      const s = t + 0.04 + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, s);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.085, s + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 1.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(s);
      osc.stop(s + 1.1);
    });

    // 4. Gentle suspended cymbal golden shimmer wash
    const cym = ctx.createBufferSource();
    cym.buffer = this.ensureNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3600, t);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, t);
    cg.gain.linearRampToValueAtTime(isGrandFinale ? 0.08 : 0.052, t + 0.09);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.9);
    cym.connect(hp);
    hp.connect(cg);
    cg.connect(ctx.destination);
    cym.start(t, Math.random() * 0.3, dur);
  }
}
