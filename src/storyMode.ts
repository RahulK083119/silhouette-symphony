import {
  SpotlightGelId,
  StoryCueBeat,
  StoryKeyframe,
  StoryPerformance,
  StoryPuppetConfig,
  StoryPuppetShapeId,
} from './types';

export interface StoryTemplate {
  id: string;
  label: string;
  title: string;
  spotlightGel: SpotlightGelId;
  puppets: StoryPuppetConfig[];
  cues: Array<{ timeSec: number; speaker: string; text: string }>;
}

export const STORY_TEMPLATES: StoryTemplate[] = [
  {
    id: 'woodland',
    label: 'Moonlit Woodland',
    title: 'The Moon Rabbit & The Fox',
    spotlightGel: 'amber',
    puppets: [
      { shapeId: 'rabbit', label: 'Moon Rabbit', hat: 'beret', scarf: 'crimson' },
      { shapeId: 'fox', label: 'Woodland Fox', hat: 'none', scarf: 'none' },
    ],
    cues: [
      {
        timeSec: 0.4,
        speaker: 'Narrator',
        text: 'Beneath the golden lantern, two woodland shadows meet upon the paper stage.',
      },
      {
        timeSec: 4.5,
        speaker: 'Moon Rabbit',
        text: 'Step softly, Fox—the silver moon rises behind the velvet curtain!',
      },
      {
        timeSec: 9.0,
        speaker: 'Woodland Fox',
        text: 'Then let us bow together before the footlights fade to night.',
      },
    ],
  },
  {
    id: 'dragon',
    label: "Dragon's Overture",
    title: 'The Castle & The Sovereign Wyrm',
    spotlightGel: 'crimson',
    puppets: [
      { shapeId: 'castle', label: 'High Spire', hat: 'none', scarf: 'none' },
      { shapeId: 'dragon_head', label: 'Sky Dragon', hat: 'none', scarf: 'crimson' },
      { shapeId: 'swan', label: 'Silver Swan', hat: 'beret', scarf: 'none' },
    ],
    cues: [
      {
        timeSec: 0.5,
        speaker: 'Narrator',
        text: 'Above the crimson battlements, an ancient shadow unfurls across the sky.',
      },
      {
        timeSec: 4.8,
        speaker: 'Sky Dragon',
        text: 'Who dares summon me with lantern light and brass?',
      },
      {
        timeSec: 9.2,
        speaker: 'Silver Swan',
        text: 'Only a tale of wonder—come dance within the ruby beam!',
      },
    ],
  },
  {
    id: 'voyage',
    label: 'Midnight Voyage',
    title: 'The Starlit Airship',
    spotlightGel: 'sapphire',
    puppets: [
      { shapeId: 'airship', label: 'Dirigible', hat: 'none', scarf: 'none' },
      { shapeId: 'whale', label: 'Sky Whale', hat: 'none', scarf: 'none' },
    ],
    cues: [
      {
        timeSec: 0.4,
        speaker: 'Narrator',
        text: 'Through sapphire clouds, a brass airship drifts beside a singing leviathan.',
      },
      {
        timeSec: 5.0,
        speaker: 'Dirigible',
        text: 'All hands steady the spotlight! We sail past the crescent star.',
      },
      {
        timeSec: 9.5,
        speaker: 'Narrator',
        text: 'And across the parchment sea, their silhouettes glide in quiet harmony.',
      },
    ],
  },
];

export function makeDefaultSampleStory(): StoryPerformance {
  const keyframes: StoryKeyframe[] = [];
  const totalSec = 13.0;
  const steps = 65;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * totalSec;
    const p = i / steps;
    const rot0 = -0.85 + Math.sin(p * Math.PI * 2.2) * 0.95 + p * 0.85;
    const rot1 = 0.95 - Math.cos(p * Math.PI * 1.8) * 0.85;
    const lightY = 1.25 + Math.sin(p * Math.PI * 2) * 0.38;
    const gel: SpotlightGelId = p < 0.35 ? 'amber' : p < 0.72 ? 'amethyst' : 'amber';
    keyframes.push({
      t: Math.round(t * 100) / 100,
      rots: [Math.round(rot0 * 1000) / 1000, Math.round(rot1 * 1000) / 1000],
      lightY: Math.round(lightY * 1000) / 1000,
      activePuppet: p < 0.5 ? 0 : 1,
      gel,
    });
  }

  return {
    id: 'sample_moon_rabbit_aria',
    title: "The Moon Rabbit's Aria",
    createdIso: '2026-01-01',
    spotlightGel: 'amber',
    puppets: [
      { shapeId: 'rabbit', label: 'Moon Rabbit', hat: 'beret', scarf: 'crimson' },
      { shapeId: 'owl', label: 'Night Owl', hat: 'none', scarf: 'none' },
    ],
    cues: [
      {
        id: 'cue_s1',
        timeSec: 0.4,
        speaker: 'Narrator',
        text: 'Welcome to the Story Theatre! Watch our wooden puppets perform beneath the lantern.',
      },
      {
        id: 'cue_s2',
        timeSec: 4.4,
        speaker: 'Moon Rabbit',
        text: 'Look how the amethyst gel paints the parchment sky!',
      },
      {
        id: 'cue_s3',
        timeSec: 8.8,
        speaker: 'Night Owl',
        text: 'Now it is your turn—script and record your own shadow tale!',
      },
    ],
    keyframes,
    durationSec: totalSec,
    voiceoverDataUrl: null,
    useTts: true,
    author: 'House Troupe',
    sharedToLobby: false,
    applauseCount: 18,
  };
}

export function makeDefaultCommunityStories(): StoryPerformance[] {
  // 1. The Lantern Fox's Waltz
  const kf1: StoryKeyframe[] = [];
  const dur1 = 13.5;
  for (let i = 0; i <= 68; i++) {
    const p = i / 68;
    const t = Math.round(p * dur1 * 100) / 100;
    const rot0 = Math.round((-0.75 + Math.sin(p * Math.PI * 2.4) * 0.92 + p * 0.5) * 1000) / 1000;
    const rot1 = Math.round((0.68 - Math.cos(p * Math.PI * 2.0) * 0.78) * 1000) / 1000;
    const lightY = Math.round((1.28 + Math.sin(p * Math.PI * 2.2) * 0.36) * 1000) / 1000;
    const gel: SpotlightGelId = p < 0.35 ? 'amber' : p < 0.7 ? 'emerald' : 'amber';
    kf1.push({ t, rots: [rot0, rot1], lightY, activePuppet: p < 0.5 ? 0 : 1, gel });
  }

  // 2. Clockwork Owl at Midnight
  const kf2: StoryKeyframe[] = [];
  const dur2 = 13.0;
  for (let i = 0; i <= 65; i++) {
    const p = i / 65;
    const t = Math.round(p * dur2 * 100) / 100;
    const rot0 = Math.round((Math.sin(p * Math.PI * 3.0) * 0.85) * 1000) / 1000;
    const rot1 = Math.round((-0.4 + Math.cos(p * Math.PI * 1.4) * 0.45) * 1000) / 1000;
    const lightY = Math.round((1.45 - Math.cos(p * Math.PI * 2) * 0.42) * 1000) / 1000;
    const gel: SpotlightGelId = p < 0.45 ? 'sapphire' : 'amethyst';
    kf2.push({ t, rots: [rot0, rot1], lightY, activePuppet: p < 0.6 ? 0 : 1, gel });
  }

  // 3. The Sky Whale's Lullaby
  const kf3: StoryKeyframe[] = [];
  const dur3 = 14.0;
  for (let i = 0; i <= 70; i++) {
    const p = i / 70;
    const t = Math.round(p * dur3 * 100) / 100;
    const rot0 = Math.round((-0.55 + Math.sin(p * Math.PI * 1.8) * 0.72) * 1000) / 1000;
    const rot1 = Math.round((0.5 + Math.sin(p * Math.PI * 2.6 + 0.8) * 0.82) * 1000) / 1000;
    const lightY = Math.round((1.22 + Math.sin(p * Math.PI * 1.6) * 0.4) * 1000) / 1000;
    const gel: SpotlightGelId = p < 0.38 ? 'sapphire' : p < 0.72 ? 'crimson' : 'amber';
    kf3.push({ t, rots: [rot0, rot1], lightY, activePuppet: p < 0.48 ? 0 : 1, gel });
  }

  return [
    {
      id: 'comm_lantern_fox_waltz',
      title: "The Lantern Fox's Waltz",
      author: 'Clara Moreau',
      createdIso: '2026-11-12',
      spotlightGel: 'amber',
      puppets: [
        { shapeId: 'fox', label: 'Lantern Fox', hat: 'phantom_mask', scarf: 'velvet_cape' },
        { shapeId: 'swan', label: 'Silver Swan', hat: 'starlight_crown', scarf: 'gold' },
      ],
      cues: [
        {
          id: 'c1_1',
          timeSec: 0.4,
          speaker: 'Narrator',
          text: 'At twilight, a masked fox bows beneath the amber footlights.',
        },
        {
          id: 'c1_2',
          timeSec: 4.8,
          speaker: 'Lantern Fox',
          text: 'May I have this dance before the emerald lantern fades?',
        },
        {
          id: 'c1_3',
          timeSec: 9.2,
          speaker: 'Silver Swan',
          text: 'Only if our shadows meet upon the golden paper screen!',
        },
      ],
      keyframes: kf1,
      durationSec: dur1,
      voiceoverDataUrl: null,
      useTts: true,
      sharedToLobby: true,
      applauseCount: 42,
      isCommunitySeed: true,
    },
    {
      id: 'comm_clockwork_owl',
      title: 'Clockwork Owl at Midnight',
      author: 'Prof. Alastair Quill',
      createdIso: '2026-11-24',
      spotlightGel: 'sapphire',
      puppets: [
        { shapeId: 'owl', label: 'Clockwork Owl', hat: 'brass_monocle', scarf: 'clockwork_collar' },
        { shapeId: 'castle', label: 'Bell Tower', hat: 'none', scarf: 'none' },
      ],
      cues: [
        {
          id: 'c2_1',
          timeSec: 0.5,
          speaker: 'Narrator',
          text: 'High atop the sapphire spire, brass gears begin to chime twelve.',
        },
        {
          id: 'c2_2',
          timeSec: 4.6,
          speaker: 'Clockwork Owl',
          text: 'One turn of the rod, one breath of light—the midnight watch begins!',
        },
        {
          id: 'c2_3',
          timeSec: 8.9,
          speaker: 'Narrator',
          text: 'And the amethyst moon guards the sleeping paper theatre.',
        },
      ],
      keyframes: kf2,
      durationSec: dur2,
      voiceoverDataUrl: null,
      useTts: true,
      sharedToLobby: true,
      applauseCount: 31,
      isCommunitySeed: true,
    },
    {
      id: 'comm_sky_whale_lullaby',
      title: "The Sky Whale's Lullaby",
      author: 'Pip & Marigold',
      createdIso: '2026-12-03',
      spotlightGel: 'sapphire',
      puppets: [
        { shapeId: 'whale', label: 'Star Whale', hat: 'none', scarf: 'starlight' },
        { shapeId: 'airship', label: 'Brass Airship', hat: 'jester', scarf: 'crimson' },
      ],
      cues: [
        {
          id: 'c3_1',
          timeSec: 0.5,
          speaker: 'Narrator',
          text: 'Through clouds of velvet indigo, a great whale hums to a drifting airship.',
        },
        {
          id: 'c3_2',
          timeSec: 5.0,
          speaker: 'Brass Airship',
          text: 'Raise the lantern high! We are sailing straight into the ruby dawn!',
        },
        {
          id: 'c3_3',
          timeSec: 9.8,
          speaker: 'Star Whale',
          text: 'Follow my shadow home, little vessel of wood and brass.',
        },
      ],
      keyframes: kf3,
      durationSec: dur3,
      voiceoverDataUrl: null,
      useTts: true,
      sharedToLobby: true,
      applauseCount: 54,
      isCommunitySeed: true,
    },
  ];
}

export function createDraftFromTemplate(template: StoryTemplate): StoryPerformance {
  const cues: StoryCueBeat[] = template.cues.map((c, idx) => ({
    id: `cue_${Date.now()}_${idx}`,
    timeSec: c.timeSec,
    speaker: c.speaker,
    text: c.text,
  }));
  return {
    id: `story_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: template.title,
    createdIso: new Date().toISOString().slice(0, 10),
    spotlightGel: template.spotlightGel,
    puppets: template.puppets.map((p) => ({ ...p })),
    cues,
    keyframes: [],
    durationSec: Math.max(12, (cues[cues.length - 1]?.timeSec ?? 8) + 4),
    voiceoverDataUrl: null,
    useTts: true,
  };
}

export function generateAutoKeyframes(
  puppets: StoryPuppetConfig[],
  spotlightGel: SpotlightGelId,
  durationSec: number
): StoryKeyframe[] {
  const dur = Math.max(6, durationSec);
  const steps = Math.max(24, Math.round(dur * 5));
  const out: StoryKeyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * dur;
    const p = i / steps;
    const rots = puppets.map((_, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      const val = dir * Math.sin(p * Math.PI * (1.8 + idx * 0.5) + idx * 1.1) * 0.85;
      return Math.round(val * 1000) / 1000;
    });
    const lightY = Math.round((1.3 + Math.sin(p * Math.PI * 2) * 0.34) * 1000) / 1000;
    out.push({
      t: Math.round(t * 100) / 100,
      rots,
      lightY,
      activePuppet: Math.floor(p * puppets.length) % Math.max(1, puppets.length),
      gel: spotlightGel,
    });
  }
  return out;
}

export function sampleStoryKeyframes(
  keyframes: StoryKeyframe[],
  t: number,
  puppetCount: number,
  fallbackGel: SpotlightGelId
): { rots: number[]; lightY: number; activePuppet: number; gel: SpotlightGelId } {
  if (keyframes.length === 0) {
    return {
      rots: new Array(puppetCount).fill(0),
      lightY: 1.32,
      activePuppet: 0,
      gel: fallbackGel,
    };
  }
  if (t <= keyframes[0].t || keyframes.length === 1) {
    const kf = keyframes[0];
    return {
      rots: padRots(kf.rots, puppetCount),
      lightY: kf.lightY,
      activePuppet: kf.activePuppet,
      gel: kf.gel,
    };
  }
  const last = keyframes[keyframes.length - 1];
  if (t >= last.t) {
    return {
      rots: padRots(last.rots, puppetCount),
      lightY: last.lightY,
      activePuppet: last.activePuppet,
      gel: last.gel,
    };
  }

  // Binary search for surrounding keyframes
  let lo = 0;
  let hi = keyframes.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (keyframes[mid].t <= t) lo = mid;
    else hi = mid;
  }

  const a = keyframes[lo];
  const b = keyframes[hi];
  const span = Math.max(0.0001, b.t - a.t);
  const alpha = Math.max(0, Math.min(1, (t - a.t) / span));

  const rotsA = padRots(a.rots, puppetCount);
  const rotsB = padRots(b.rots, puppetCount);
  const rots = rotsA.map((ra, idx) => ra + (rotsB[idx] - ra) * alpha);

  return {
    rots,
    lightY: a.lightY + (b.lightY - a.lightY) * alpha,
    activePuppet: a.activePuppet,
    gel: a.gel,
  };
}

function padRots(rots: number[], count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(Number.isFinite(rots[i]) ? rots[i] : 0);
  }
  return out;
}

export const VALID_STORY_SHAPES = new Set<StoryPuppetShapeId>([
  'rabbit',
  'fox',
  'swan',
  'stag',
  'castle',
  'owl',
  'raven',
  'mushroom',
  'teapot',
  'bird',
  'dragon_head',
  'peacock',
  'steed',
  'whale',
  'airship',
  'crown',
]);

/**
 * Manages Web Speech API text-to-speech narration, optional MediaRecorder
 * microphone voiceover capture, and synced voiceover playback.
 */
export class VoiceoverManager {
  private mediaRecorder: MediaRecorder | null = null;
  private mediaStream: MediaStream | null = null;
  private recordedChunks: Blob[] = [];
  private isRecordingMic = false;
  private playbackAudio: HTMLAudioElement | null = null;
  private playbackObjectUrl: string | null = null;

  public isTtsSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  public isMicSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  public isMicRecording(): boolean {
    return this.isRecordingMic;
  }

  public speakCue(speaker: string, text: string, enabled: boolean, muted: boolean): void {
    if (!enabled || muted || !text.trim() || !this.isTtsSupported()) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.trim());
      const lower = speaker.toLowerCase();
      if (lower.includes('narrator')) {
        utter.rate = 0.96;
        utter.pitch = 0.94;
      } else if (lower.includes('dragon') || lower.includes('stag') || lower.includes('whale')) {
        utter.rate = 0.9;
        utter.pitch = 0.82;
      } else if (lower.includes('rabbit') || lower.includes('swan') || lower.includes('bird')) {
        utter.rate = 1.04;
        utter.pitch = 1.14;
      } else {
        utter.rate = 1.0;
        utter.pitch = 1.04;
      }
      utter.volume = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {
      // Graceful fallback — subtitles remain visible
    }
  }

  public stopSpeech(): void {
    if (!this.isTtsSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }

  public async startMicRecording(): Promise<{ ok: boolean; message: string }> {
    this.stopMicStreamOnly();
    if (!this.isMicSupported()) {
      return { ok: false, message: 'Mic unavailable — using TTS & subtitles' };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;
      this.recordedChunks = [];

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', ''];
      let chosenMime = '';
      for (const m of mimeCandidates) {
        if (!m || MediaRecorder.isTypeSupported(m)) {
          chosenMime = m;
          break;
        }
      }

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime, audioBitsPerSecond: 32000 })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.recordedChunks.push(ev.data);
        }
      };

      this.mediaRecorder = recorder;
      this.isRecordingMic = true;
      recorder.start(250);
      return { ok: true, message: 'Mic voiceover recording' };
    } catch {
      this.stopMicStreamOnly();
      return { ok: false, message: 'Mic permission denied — using TTS & subtitles' };
    }
  }

  public async stopMicRecording(): Promise<string | null> {
    if (!this.mediaRecorder || !this.isRecordingMic) {
      this.stopMicStreamOnly();
      return null;
    }

    const recorder = this.mediaRecorder;
    this.isRecordingMic = false;

    const blob = await new Promise<Blob | null>((resolve) => {
      const finish = () => {
        if (this.recordedChunks.length === 0) {
          resolve(null);
          return;
        }
        resolve(new Blob(this.recordedChunks, { type: recorder.mimeType || 'audio/webm' }));
      };
      recorder.onstop = finish;
      try {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          finish();
        }
      } catch {
        resolve(null);
      }
    });

    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.stopMicStreamOnly();

    if (!blob || blob.size === 0) return null;

    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(typeof reader.result === 'string' ? reader.result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  }

  public cancelMicRecording(): void {
    this.isRecordingMic = false;
    if (this.mediaRecorder) {
      try {
        if (this.mediaRecorder.state !== 'inactive') {
          this.mediaRecorder.stop();
        }
      } catch {
        // Ignore
      }
      this.mediaRecorder = null;
    }
    this.recordedChunks = [];
    this.stopMicStreamOnly();
  }

  private stopMicStreamOnly(): void {
    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore
        }
      }
      this.mediaStream = null;
    }
  }

  public playVoiceover(dataUrl: string | null | undefined, muted: boolean): void {
    this.stopVoiceover();
    if (!dataUrl || muted) return;
    try {
      let srcUrl = dataUrl;
      if (dataUrl.startsWith('data:')) {
        const commaIdx = dataUrl.indexOf(',');
        if (commaIdx !== -1) {
          const meta = dataUrl.slice(5, commaIdx);
          const mime = meta.split(';')[0] || 'audio/webm';
          const b64 = dataUrl.slice(commaIdx + 1);
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) {
            bytes[i] = bin.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: mime });
          this.playbackObjectUrl = URL.createObjectURL(blob);
          srcUrl = this.playbackObjectUrl;
        }
      }
      const audio = new Audio(srcUrl);
      audio.volume = 0.95;
      this.playbackAudio = audio;
      audio.play().catch(() => {});
    } catch {
      // Ignore playback errors
    }
  }

  public pauseVoiceover(): void {
    if (this.playbackAudio && !this.playbackAudio.paused) {
      try {
        this.playbackAudio.pause();
      } catch {
        // Ignore
      }
    }
  }

  public resumeVoiceover(muted: boolean): void {
    if (this.playbackAudio && !muted) {
      this.playbackAudio.play().catch(() => {});
    }
  }

  public stopVoiceover(): void {
    if (this.playbackAudio) {
      try {
        this.playbackAudio.pause();
        this.playbackAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.playbackAudio = null;
    }
    if (this.playbackObjectUrl) {
      try {
        URL.revokeObjectURL(this.playbackObjectUrl);
      } catch {
        // Ignore
      }
      this.playbackObjectUrl = null;
    }
  }
}
