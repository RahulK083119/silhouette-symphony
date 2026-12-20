export type GameMode = 'timed' | 'relaxed' | 'time_attack';
export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';
export type SpotlightGelId =
  | 'amber'
  | 'tungsten'
  | 'rose'
  | 'indigo'
  | 'emerald'
  | 'cyan'
  | 'crimson'
  | 'sapphire'
  | 'amethyst';
export type VignetteFrameId =
  | 'none'
  | 'sepia_oval'
  | 'victorian_keyhole'
  | 'ornate_arch'
  | 'film_gate';
export type GraphicsQuality = 'high' | 'ultra';

export type HatId =
  | 'none'
  | 'beret'
  | 'phantom_mask'
  | 'tophat'
  | 'jester'
  | 'brass_monocle'
  | 'wizard'
  | 'starlight_crown'
  | 'crown'
  | 'dragon_helm';
export type ScarfId =
  | 'none'
  | 'crimson'
  | 'velvet_cape'
  | 'gold'
  | 'clockwork_collar'
  | 'emerald'
  | 'harlequin_ruff'
  | 'starlight'
  | 'phoenix';
export type InstrumentId =
  | 'brass_chime'
  | 'marimba'
  | 'lyre'
  | 'brass_gong'
  | 'tambourine'
  | 'rustling_leaves'
  | 'creaking_door'
  | 'wind_chimes';

export type PosterTemplateId = 'gilded_deco' | 'velvet_playbill' | 'starlight_marquee' | 'brass_arch';
export type PosterBackgroundId =
  | 'crimson_velvet'
  | 'midnight_indigo'
  | 'antique_parchment'
  | 'emerald_salon'
  | 'royal_amethyst'
  | 'burnished_gold';
export type PosterMotifId = 'star' | 'moon' | 'crown' | 'music_note' | 'mask' | 'sparkle' | 'curtain_tassel' | 'spotlight_beam';
export type PosterSilhouetteId =
  | 'none'
  | 'rabbit'
  | 'fox'
  | 'swan'
  | 'stag'
  | 'castle'
  | 'owl'
  | 'dragon'
  | 'airship';

export interface PosterStamp {
  id: string;
  motif: PosterMotifId;
  /** Normalized poster canvas coordinates in [0, 1] */
  u: number;
  v: number;
  scale: number;
  color: string;
}

export interface ShowPoster {
  id: string;
  title: string;
  subtitle: string;
  template: PosterTemplateId;
  background: PosterBackgroundId;
  silhouette: PosterSilhouetteId;
  keepsakeDataUrl: string | null;
  showCurtains: boolean;
  showSpotlights: boolean;
  showStars: boolean;
  stamps: PosterStamp[];
  paintDataUrl: string | null;
  renderedDataUrl: string;
  createdIso: string;
}

export interface LobbyPosterState {
  posters: ShowPoster[];
  /** 4 ornate wall frame slots storing poster IDs (or null if empty); slot 0 is featured on the Marquee */
  wallSlots: Array<string | null>;
}

export type GuestbookReactionId =
  | 'standing_ovation'
  | 'mesmerizing_shadows'
  | 'foley_magic'
  | 'encore_please'
  | 'paper_wonder';

export type GuestbookStampId =
  | 'golden_dragon'
  | 'velvet_curtain'
  | 'marquee_star'
  | 'puppeteers_mark'
  | 'encore_wax'
  | 'moon_rabbit';

export interface GuestbookEntry {
  id: string;
  penName: string;
  rating: number; // 1..5
  review: string;
  reaction?: GuestbookReactionId | null;
  stamp?: GuestbookStampId | null;
  showTitle?: string;
  dateIso: string;
  isDefault?: boolean;
}

export type PhotoFilterId =
  | 'classic'
  | 'sepia'
  | 'silver_gelatin'
  | 'technicolor'
  | 'daguerreotype'
  | 'noir'
  | 'golden'
  | 'tintype';

export type PhotoFrameId = 'none' | 'gold_playbill' | 'torn_deckle' | 'vintage_postcard';

export type CutoutShapeId = 'tree' | 'star' | 'cloud' | 'arch' | 'lantern' | 'moon' | 'freehand';

export interface PaperCutoutDef {
  id: string;
  shape: CutoutShapeId;
  /** Normalized stage backdrop coordinates in [0, 1] */
  u: number;
  v: number;
  /** Uniform scale multiplier (0.5 .. 1.8) */
  scale: number;
  /** Hex color string e.g. "#265942" */
  color: string;
  /** Optional freehand normalized polygon points relative to (u, v) in [-0.25, 0.25] */
  points?: Array<[number, number]>;
}

export interface BackstageSceneryData {
  backdropDataUrl: string | null;
  cutouts: PaperCutoutDef[];
  presetId?: string;
}

export interface KeepsakePhoto {
  id: string;
  dataUrl: string;
  actNumber: number;
  actTitle: string;
  filter: PhotoFilterId;
  dateIso: string;
}

export type PrimitiveKind = 'sphere' | 'box' | 'cylinder' | 'cone' | 'capsule' | 'torus' | 'gear';

export interface PuppetPartDef {
  kind: PrimitiveKind;
  /** Desired 2D position (u, v) on the puppet's reference plane at the target pose */
  u: number;
  v: number;
  /** Depth offset along the spotlight ray for 3D sculptural parallax */
  dz: number;
  /** Dimensions before perspective compensation: [sx, sy, sz] */
  scale: [number, number, number];
  /** Local euler rotation in radians [rx, ry, rz] */
  rot?: [number, number, number];
  /** Material flavor */
  mat?: 'wood' | 'darkWood' | 'brass';
  /** Optional wing side for articulated flapping wings (Grand Finale & winged acts) */
  wingSide?: 'left' | 'right';
}

export interface WingFlapConfig {
  /** Period of one full wing flap cycle in seconds */
  periodSec: number;
  /** Max flap angle in radians (around Z axis from wing root) */
  amplitude: number;
  /** Wing root offset [u, v] in puppet plane */
  leftPivot: [number, number];
  rightPivot: [number, number];
}

export type CustomPuppetPartKind =
  | 'torso'
  | 'head'
  | 'wing'
  | 'tail'
  | 'horn'
  | 'crescent'
  | 'limb'
  | 'diamond'
  | 'ring'
  | 'rod';

export type CustomPuppetJointId =
  | 'hub'
  | 'head'
  | 'left_wing'
  | 'right_wing'
  | 'tail'
  | 'free';

export type CustomPuppetMaterial = 'wood' | 'darkWood' | 'paper' | 'brass';

export interface CustomPuppetPart {
  id: string;
  kind: CustomPuppetPartKind;
  label: string;
  joint: CustomPuppetJointId;
  u: number;
  v: number;
  dz: number;
  sx: number;
  sy: number;
  rotZ: number;
  mat: CustomPuppetMaterial;
}

export interface CustomPuppetDef {
  id: string;
  name: string;
  createdIso: string;
  parts: CustomPuppetPart[];
}

export interface PuppetAssemblyDef {
  id: string;
  label: string;
  /** World pivot center [x, y, z] */
  pivot: [number, number, number];
  /** Solution Y rotation in radians */
  targetRotY: number;
  /** Starting Y rotation in radians */
  startRotY: number;
  /** Optional subtle X tilt */
  tiltX?: number;
  /** Optional animated flapping wings on this puppet */
  wingFlap?: WingFlapConfig;
  /** Parts making up the silhouette */
  parts: PuppetPartDef[];
  /** Optional custom workshop puppet parts (overrides standard parts when non-empty) */
  customParts?: CustomPuppetPart[];
  /** Optional uniform scale for custom workshop puppet parts */
  customScale?: number;
}

export interface MovingPieceDef {
  pivot: [number, number, number];
  /** Oscillation or rotation axis */
  axis: 'z' | 'y';
  /** Motion mode: 'oscillate' (pendulum swing, default) or 'spin' (continuous rotating clockwork gear) */
  mode?: 'oscillate' | 'spin';
  /** Rotation direction for 'spin' mode (1 = CCW, -1 = CW) */
  direction?: 1 | -1;
  /** Initial phase offset in radians */
  initialPhase?: number;
  /** Period in seconds */
  periodSec: number;
  /** Max angular amplitude in radians (for oscillate mode) */
  amplitude: number;
  /** Target phase (0 = exact alignment at sin(phase) == 0) */
  parts: PuppetPartDef[];
}

export interface ChapterMeta {
  index: number;
  roman: string;
  name: string;
  subtitle: string;
  startLevel: number; // 0-based inclusive
  endLevel: number;   // 0-based inclusive
}

export interface SpotlightCueStep {
  gel: SpotlightGelId;
  cueName: string;
  durationSec: number;
}

export interface LevelConfig {
  id: string;
  levelNumber: number; // 1..52
  chapterIndex: number;
  actRoman: string;
  title: string;
  subtitle: string;
  timeLimitSec: number;
  /** Match threshold percentage required to begin locking (scales by difficulty) */
  matchThreshold: number;
  /** Hold duration in seconds required to lock in */
  holdSec: number;
  targetLightY: number;
  startLightY: number;
  isGrandFinale?: boolean;
  isStoryPuzzle?: boolean;
  storyGel?: SpotlightGelId;
  /** Optional cascading multi-gel spotlight cues for dramatic finale performances (Story Act V) */
  spotlightCueSequence?: SpotlightCueStep[];
  puppets: PuppetAssemblyDef[];
  movingPiece?: MovingPieceDef;
  /** Additional synchronized moving clockwork pieces (e.g. interlocking rotating gears in Story Act IV) */
  extraMovingPieces?: MovingPieceDef[];
}

export interface LeaderboardEntry {
  name: string;
  timeMs: number;
  dateIso: string;
}

export interface TimeAttackLeaderboardEntry {
  name: string;
  score: number;
  totalTimeMs: number;
  actsCleared: number;
  dateIso: string;
}

export interface CampaignProgress {
  highestUnlockedIndex: number; // 0-based max unlocked level index
  completedIndices: number[];
  bestTimesMs: Record<string, number>;
  equippedHat: HatId;
  equippedScarf: ScarfId;
  equippedInstruments: InstrumentId[];
}

export type StoryPuppetShapeId =
  | 'rabbit'
  | 'fox'
  | 'swan'
  | 'stag'
  | 'castle'
  | 'owl'
  | 'raven'
  | 'mushroom'
  | 'teapot'
  | 'bird'
  | 'dragon_head'
  | 'peacock'
  | 'steed'
  | 'whale'
  | 'airship'
  | 'crown';

export interface StoryPuppetConfig {
  shapeId: StoryPuppetShapeId;
  customPuppetId?: string;
  label: string;
  hat: HatId;
  scarf: ScarfId;
}

export interface StoryCueBeat {
  id: string;
  timeSec: number;
  speaker: string;
  text: string;
}

export interface StoryKeyframe {
  t: number;
  rots: number[];
  lightY: number;
  activePuppet: number;
  gel: SpotlightGelId;
}

export interface StoryPerformance {
  id: string;
  title: string;
  createdIso: string;
  spotlightGel: SpotlightGelId;
  puppets: StoryPuppetConfig[];
  cues: StoryCueBeat[];
  keyframes: StoryKeyframe[];
  durationSec: number;
  voiceoverDataUrl?: string | null;
  useTts: boolean;
  author?: string;
  sharedToLobby?: boolean;
  applauseCount?: number;
  isCommunitySeed?: boolean;
}

export type ComposerTrackId = 'strings' | 'woodwinds' | 'brass' | 'harp' | 'timpani';
export type ComposerScaleId = 'd_major' | 'a_minor' | 'g_lydian' | 'c_pentatonic';
export type StingerPresetId =
  | 'golden_fanfare'
  | 'velvet_harp'
  | 'celesta_sparkle'
  | 'dramatic_brass'
  | 'clockwork_chime'
  | 'grand_tutti';

export interface DynamicStingerConfig {
  approachSwell: StingerPresetId;
  lockFanfare: StingerPresetId;
  curtainRise: StingerPresetId;
  finaleChord: StingerPresetId;
}

export interface CustomMusicComposition {
  id: string;
  name: string;
  bpm: number;
  scale: ComposerScaleId;
  steps: number;
  tracks: Record<ComposerTrackId, number[]>;
  mutedTracks?: Partial<Record<ComposerTrackId, boolean>>;
  stingers: DynamicStingerConfig;
  createdIso: string;
}

export interface MusicComposerState {
  compositions: CustomMusicComposition[];
  activeCompositionId: string | null;
}

export type StoryModeState = 'off' | 'studio' | 'recording' | 'playback';

export interface GameStateSnapshot {
  screen: ScreenState;
  mode: GameMode;
  levelIndex: number;
  levelNumber: number;
  totalLevels: number;
  chapterName: string;
  levelTitle: string;
  score: number;
  lives: number;
  matchPercent: number;
  matchThreshold: number;
  holdProgress: number;
  activePuppetIndex: number;
  puppetCount: number;
  spotlightGel: SpotlightGelId;
  vignetteFrame: VignetteFrameId;
  customPuppetCount: number;
  equippedHat: HatId;
  equippedScarf: ScarfId;
  equippedInstruments: InstrumentId[];
  posterCount: number;
  unlockedLevelCount: number;
  completedLevelCount: number;
  timeRemainingSec: number;
  totalSolveTimeMs: number;
  isLocked: boolean;
  photoModeActive: boolean;
  photoFilter: PhotoFilterId;
  photoFrame: PhotoFrameId;
  timeAttackStageIndex: number;
  timeAttackTotalStages: number;
  timeAttackScore: number;
  obstacleOccluding: boolean;
  customCutoutCount: number;
  keepsakeCount: number;
  graphicsQuality: GraphicsQuality;
  shadowSoftness: number;
  storyMode: StoryModeState;
  savedStoryCount: number;
  communityStoryCount: number;
  orchestraTier: number;
  activeStoryPuzzleId: string | null;
  guestbookEntryCount: number;
  activeCompositionName: string | null;
  customMusicActive: boolean;
  spotlightCueName: string | null;
  storyCustomPuppetId: string | null;
  player: {
    rotY: number;
    lightY: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(mode?: GameMode): void;
  startTimeAttack(): void;
  solveCurrentLevel(): void;
  selectPuppet(index: number): void;
  loadLevel(index: number): void;
  launchStoryPuzzle(puzzleId: string, customPuppetId?: string | null): void;
  launchStoryAct5Finale(customPuppetId?: string | null): void;
  setSpotlightGel(gel: SpotlightGelId): void;
  setVignetteFrame(frame: VignetteFrameId): void;
  setGraphicsQuality(quality: GraphicsQuality): void;
  setShadowSoftness(softness: number): void;
  equipHat(hat: HatId): void;
  equipScarf(scarf: ScarfId): void;
  toggleInstrument(instrument: InstrumentId): void;
  triggerInstrument(instrument: InstrumentId): void;
  openPlaybill(): void;
  openWardrobe(): void;
  openSceneryDesigner(): void;
  openPuppetWorkshop(): void;
  openMusicComposer(): void;
  previewCustomPuppet(id: string): void;
  openStoryStudio(): void;
  openLobby(): void;
  openLobbyScreenings(): void;
  shareStoryToLobby(id: string): void;
  openGuestbook(): void;
  enterPhotoMode(): void;
  exitPhotoMode(): void;
  setPhotoFilter(filter: PhotoFilterId): void;
  setPhotoFrame(frame: PhotoFrameId): void;
  exportPostcard(): Promise<void>;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T>(key: string, defaultValue?: T): Promise<T>;
        set(key: string, value: unknown): Promise<void>;
        delete(key: string): Promise<void>;
        onAutoSave?: (
          callback: () => Record<string, unknown>,
          options?: { intervalMs?: number }
        ) => () => void;
      };
      gamepad?: {
        setControls?: (config: unknown) => void;
      };
    };
  }
}
