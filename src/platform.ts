import {
  BackstageSceneryData,
  CampaignProgress,
  ComposerTrackId,
  CustomMusicComposition,
  CustomPuppetDef,
  CustomPuppetPart,
  CutoutShapeId,
  GraphicsQuality,
  GuestbookEntry,
  GuestbookReactionId,
  GuestbookStampId,
  HatId,
  InstrumentId,
  KeepsakePhoto,
  LeaderboardEntry,
  LobbyPosterState,
  MusicComposerState,
  PaperCutoutDef,
  PhotoFilterId,
  PosterStamp,
  ScarfId,
  ShowPoster,
  SpotlightGelId,
  StoryCueBeat,
  StoryKeyframe,
  StoryPerformance,
  StoryPuppetConfig,
  TimeAttackLeaderboardEntry,
  VignetteFrameId,
} from './types';
import { VALID_STORY_SHAPES, makeDefaultCommunityStories, makeDefaultSampleStory } from './storyMode';
import {
  VALID_POSTER_BACKGROUNDS,
  VALID_POSTER_MOTIFS,
  VALID_POSTER_SILHOUETTES,
  VALID_POSTER_TEMPLATES,
  createDefaultShowPosters,
  renderPosterToDataUrl,
} from './posterDesigner';
import {
  VALID_CUSTOM_JOINTS,
  VALID_CUSTOM_MATERIALS,
  VALID_CUSTOM_PART_KINDS,
  createDefaultCustomPuppets,
} from './puppetWorkshop';
import {
  COMPOSER_STEP_COUNT,
  COMPOSER_TRACKS,
  DEFAULT_STINGERS,
  VALID_COMPOSER_SCALES,
  VALID_STINGER_PRESETS,
  createDefaultMusicComposerState,
} from './musicComposer';
import {
  YT_MAX_SAVE_BYTES_UTF16,
  getUtf16ByteLength,
  isInPlayablesEnv,
  loadCloudSaveRaw,
  logSdkWarning,
  saveCloudSaveRaw,
} from './ytPlayables';

const LEADERBOARD_KEY = 'silhouette_symphony_leaderboard_v1';
const TIME_ATTACK_LB_KEY = 'silhouette_symphony_time_attack_lb_v1';
const BEST_TIME_ATTACK_SCORE_KEY = 'silhouette_symphony_best_ta_score_v1';
const SETTINGS_KEY = 'silhouette_symphony_settings_v1';
const PROGRESS_KEY = 'silhouette_symphony_progress_v1';
const SCENERY_KEY = 'silhouette_symphony_scenery_v1';
const KEEPSAKES_KEY = 'silhouette_symphony_keepsakes_v1';
const STORIES_KEY = 'silhouette_symphony_stories_v1';
const COMMUNITY_STORIES_KEY = 'silhouette_symphony_community_stories_v1';
const POSTERS_KEY = 'silhouette_symphony_lobby_posters_v1';
const CUSTOM_PUPPETS_KEY = 'silhouette_symphony_custom_puppets_v1';
const MUSIC_COMPOSER_KEY = 'silhouette_symphony_music_composer_v1';

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { name: 'LUMEN', timeMs: 68420, dateIso: '2026-01-01' },
  { name: 'VESPR', timeMs: 92150, dateIso: '2026-01-01' },
  { name: 'OMBRA', timeMs: 118900, dateIso: '2026-01-01' },
];

const DEFAULT_TIME_ATTACK_LEADERBOARD: TimeAttackLeaderboardEntry[] = [
  { name: 'MAESTRO', score: 11240, totalTimeMs: 49320, actsCleared: 5, dateIso: '2026-10-18' },
  { name: 'LUMIERE', score: 10380, totalTimeMs: 58140, actsCleared: 5, dateIso: '2026-10-25' },
  { name: 'SOLAIRE', score: 9610, totalTimeMs: 67890, actsCleared: 5, dateIso: '2026-11-04' },
  { name: 'VESPER', score: 8890, totalTimeMs: 76450, actsCleared: 5, dateIso: '2026-11-12' },
  { name: 'OMBRA', score: 7940, totalTimeMs: 88210, actsCleared: 5, dateIso: '2026-11-29' },
  { name: 'MARION', score: 6250, totalTimeMs: 64120, actsCleared: 4, dateIso: '2026-12-03' },
];

const VALID_HATS = new Set<HatId>([
  'none',
  'beret',
  'phantom_mask',
  'tophat',
  'jester',
  'brass_monocle',
  'wizard',
  'starlight_crown',
  'crown',
  'dragon_helm',
]);
const VALID_SCARVES = new Set<ScarfId>([
  'none',
  'crimson',
  'velvet_cape',
  'gold',
  'clockwork_collar',
  'emerald',
  'harlequin_ruff',
  'starlight',
  'phoenix',
]);
const VALID_INSTRUMENTS = new Set<InstrumentId>([
  'brass_chime',
  'marimba',
  'lyre',
  'brass_gong',
  'tambourine',
  'rustling_leaves',
  'creaking_door',
  'wind_chimes',
]);

const DEFAULT_PROGRESS: CampaignProgress = {
  highestUnlockedIndex: 0,
  completedIndices: [],
  bestTimesMs: {},
  equippedHat: 'none',
  equippedScarf: 'none',
  equippedInstruments: ['brass_chime', 'lyre', 'wind_chimes'],
};

const memoryStore = new Map<string, unknown>();
const CLOUD_SAVE_VERSION = 1;
const CLOUD_SAVE_SAFE_BUDGET = YT_MAX_SAVE_BYTES_UTF16 - 128 * 1024;
let cloudInitPromise: Promise<void> | null = null;
let cloudSaveDebounceTimer: number | null = null;
let cloudSaveInFlight: Promise<void> | null = null;
let cloudSavePending = false;

interface CloudSaveEnvelope {
  v: number;
  store: Record<string, unknown>;
}

function buildCompactCloudPayload(): string {
  const storeObj: Record<string, unknown> = {};
  for (const [k, v] of memoryStore.entries()) {
    storeObj[k] = v;
  }
  const envelope: CloudSaveEnvelope = { v: CLOUD_SAVE_VERSION, store: storeObj };
  let serialized = JSON.stringify(envelope);
  if (getUtf16ByteLength(serialized) <= CLOUD_SAVE_SAFE_BUDGET) {
    return serialized;
  }

  // Progressively trim heavy media blobs if approaching YouTube's 3 MiB save limit
  if (Array.isArray(storeObj[KEEPSAKES_KEY])) {
    const keepsakes = [...(storeObj[KEEPSAKES_KEY] as KeepsakePhoto[])];
    while (keepsakes.length > 0 && getUtf16ByteLength(serialized) > CLOUD_SAVE_SAFE_BUDGET) {
      keepsakes.pop();
      storeObj[KEEPSAKES_KEY] = keepsakes;
      serialized = JSON.stringify(envelope);
    }
  }
  if (getUtf16ByteLength(serialized) > CLOUD_SAVE_SAFE_BUDGET && Array.isArray(storeObj[STORIES_KEY])) {
    storeObj[STORIES_KEY] = (storeObj[STORIES_KEY] as StoryPerformance[]).map((s) => ({
      ...s,
      voiceoverDataUrl: null,
    }));
    serialized = JSON.stringify(envelope);
  }
  if (
    getUtf16ByteLength(serialized) > CLOUD_SAVE_SAFE_BUDGET &&
    Array.isArray(storeObj[COMMUNITY_STORIES_KEY])
  ) {
    storeObj[COMMUNITY_STORIES_KEY] = (storeObj[COMMUNITY_STORIES_KEY] as StoryPerformance[]).map((s) => ({
      ...s,
      voiceoverDataUrl: null,
    }));
    serialized = JSON.stringify(envelope);
  }
  if (
    getUtf16ByteLength(serialized) > CLOUD_SAVE_SAFE_BUDGET &&
    storeObj[SCENERY_KEY] &&
    typeof storeObj[SCENERY_KEY] === 'object'
  ) {
    storeObj[SCENERY_KEY] = {
      ...(storeObj[SCENERY_KEY] as BackstageSceneryData),
      backdropDataUrl: null,
    };
    serialized = JSON.stringify(envelope);
  }
  if (
    getUtf16ByteLength(serialized) > CLOUD_SAVE_SAFE_BUDGET &&
    storeObj[POSTERS_KEY] &&
    typeof storeObj[POSTERS_KEY] === 'object'
  ) {
    const ps = storeObj[POSTERS_KEY] as LobbyPosterState;
    storeObj[POSTERS_KEY] = {
      ...ps,
      posters: Array.isArray(ps.posters)
        ? ps.posters.map((p) => ({
            ...p,
            keepsakeDataUrl: null,
            paintDataUrl: null,
            renderedDataUrl: '',
          }))
        : [],
    };
    serialized = JSON.stringify(envelope);
  }
  return serialized;
}

export async function flushPlatformStorage(): Promise<void> {
  if (cloudSaveDebounceTimer !== null) {
    window.clearTimeout(cloudSaveDebounceTimer);
    cloudSaveDebounceTimer = null;
  }
  if (!isInPlayablesEnv()) return;
  if (cloudSaveInFlight) {
    cloudSavePending = true;
    await cloudSaveInFlight;
    return;
  }
  const runSave = async () => {
    do {
      cloudSavePending = false;
      const payload = buildCompactCloudPayload();
      await saveCloudSaveRaw(payload);
    } while (cloudSavePending);
  };
  cloudSaveInFlight = runSave().finally(() => {
    cloudSaveInFlight = null;
  });
  await cloudSaveInFlight;
}

function scheduleCloudSave(): void {
  if (!isInPlayablesEnv()) return;
  if (cloudSaveDebounceTimer !== null) {
    window.clearTimeout(cloudSaveDebounceTimer);
  }
  cloudSaveDebounceTimer = window.setTimeout(() => {
    cloudSaveDebounceTimer = null;
    void flushPlatformStorage();
  }, 250);
}

export async function initPlatformStorage(): Promise<void> {
  if (!isInPlayablesEnv()) return;
  if (cloudInitPromise) {
    await cloudInitPromise;
    return;
  }
  cloudInitPromise = (async () => {
    const raw = await loadCloudSaveRaw();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<CloudSaveEnvelope> | Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') return;
      const store =
        'store' in parsed && parsed.store && typeof parsed.store === 'object'
          ? (parsed.store as Record<string, unknown>)
          : (parsed as Record<string, unknown>);
      for (const [k, v] of Object.entries(store)) {
        if (k && v !== undefined) {
          memoryStore.set(k, v);
        }
      }
    } catch {
      logSdkWarning();
    }
  })();
  await cloudInitPromise;
}

function safeLocalGet<T>(key: string, fallback: T): T {
  if (!isInPlayablesEnv()) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        return JSON.parse(raw) as T;
      }
    } catch {
      // Sandboxed iframe — use in-memory fallback
    }
  }
  return memoryStore.has(key) ? (memoryStore.get(key) as T) : fallback;
}

function safeLocalSet(key: string, value: unknown): void {
  memoryStore.set(key, value);
  if (isInPlayablesEnv()) {
    scheduleCloudSave();
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore SecurityError in sandboxed iframes
  }
}

async function storageGet<T>(key: string, fallback: T): Promise<T> {
  if (isInPlayablesEnv()) {
    await initPlatformStorage();
    return memoryStore.has(key) ? (memoryStore.get(key) as T) : fallback;
  }
  const pf = window.pillowfort?.storage;
  if (pf) {
    try {
      const result = await Promise.race([
        pf.get<T>(key, fallback),
        new Promise<T>((resolve) => setTimeout(() => resolve(fallback), 800)),
      ]);
      return result ?? fallback;
    } catch {
      return safeLocalGet(key, fallback);
    }
  }
  return safeLocalGet(key, fallback);
}

async function storageSet(key: string, value: unknown): Promise<void> {
  memoryStore.set(key, value);
  if (isInPlayablesEnv()) {
    scheduleCloudSave();
    return;
  }
  const pf = window.pillowfort?.storage;
  if (pf) {
    try {
      await pf.set(key, value);
      return;
    } catch {
      // Fall through to safe local
    }
  }
  safeLocalSet(key, value);
}

export async function loadLeaderboard(): Promise<LeaderboardEntry[]> {
  const raw = await storageGet<unknown>(LEADERBOARD_KEY, null);
  if (!Array.isArray(raw)) {
    return DEFAULT_LEADERBOARD.map((e) => ({ ...e }));
  }
  const valid: LeaderboardEntry[] = raw
    .filter(
      (item): item is LeaderboardEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as LeaderboardEntry).name === 'string' &&
        Number.isFinite((item as LeaderboardEntry).timeMs) &&
        (item as LeaderboardEntry).timeMs > 0
    )
    .map((item) => ({
      name: item.name.slice(0, 8).toUpperCase(),
      timeMs: Math.round(item.timeMs),
      dateIso: typeof item.dateIso === 'string' ? item.dateIso : '',
    }));

  if (valid.length === 0) {
    return DEFAULT_LEADERBOARD.map((e) => ({ ...e }));
  }
  valid.sort((a, b) => a.timeMs - b.timeMs);
  return valid.slice(0, 8);
}

export async function saveLeaderboardEntry(
  name: string,
  timeMs: number
): Promise<LeaderboardEntry[]> {
  const cleanName =
    name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9 _-]/g, '')
      .slice(0, 6) || 'ART';
  const current = await loadLeaderboard();
  current.push({
    name: cleanName,
    timeMs: Math.max(1, Math.round(timeMs)),
    dateIso: new Date().toISOString().slice(0, 10),
  });
  current.sort((a, b) => a.timeMs - b.timeMs);
  const trimmed = current.slice(0, 8);
  await storageSet(LEADERBOARD_KEY, trimmed);
  return trimmed;
}

export async function loadTimeAttackLeaderboard(): Promise<TimeAttackLeaderboardEntry[]> {
  let raw = await storageGet<unknown>(TIME_ATTACK_LB_KEY, null);
  if (!Array.isArray(raw)) {
    raw = safeLocalGet<unknown>(TIME_ATTACK_LB_KEY, null);
  }
  if (!Array.isArray(raw)) {
    return DEFAULT_TIME_ATTACK_LEADERBOARD.map((e) => ({ ...e }));
  }
  const valid: TimeAttackLeaderboardEntry[] = raw
    .filter(
      (item): item is TimeAttackLeaderboardEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as TimeAttackLeaderboardEntry).name === 'string' &&
        Number.isFinite((item as TimeAttackLeaderboardEntry).score) &&
        (item as TimeAttackLeaderboardEntry).score > 0
    )
    .map((item) => ({
      name: item.name.slice(0, 10).toUpperCase(),
      score: Math.round(item.score),
      totalTimeMs: Number.isFinite(item.totalTimeMs) && item.totalTimeMs > 0 ? Math.round(item.totalTimeMs) : 60000,
      actsCleared: Number.isFinite(item.actsCleared) ? Math.max(1, Math.min(5, Math.round(item.actsCleared))) : 5,
      dateIso: typeof item.dateIso === 'string' ? item.dateIso : '',
    }));

  if (valid.length === 0) {
    return DEFAULT_TIME_ATTACK_LEADERBOARD.map((e) => ({ ...e }));
  }
  valid.sort((a, b) => b.score - a.score || a.totalTimeMs - b.totalTimeMs);
  return valid.slice(0, 10);
}

export async function loadBestTimeAttackScore(): Promise<number> {
  const raw = await storageGet<unknown>(BEST_TIME_ATTACK_SCORE_KEY, 0);
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
}

export async function recordBestTimeAttackScore(score: number): Promise<number> {
  const intScore = Math.max(0, Math.round(score));
  const prev = await loadBestTimeAttackScore();
  const best = Math.max(prev, intScore);
  if (best > prev) {
    safeLocalSet(BEST_TIME_ATTACK_SCORE_KEY, best);
    await storageSet(BEST_TIME_ATTACK_SCORE_KEY, best);
  }
  return best;
}

export async function saveTimeAttackLeaderboardEntry(
  name: string,
  score: number,
  totalTimeMs: number,
  actsCleared: number
): Promise<TimeAttackLeaderboardEntry[]> {
  const cleanName =
    name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9 _-]/g, '')
      .slice(0, 8) || 'ART';
  const current = await loadTimeAttackLeaderboard();
  current.push({
    name: cleanName,
    score: Math.max(1, Math.round(score)),
    totalTimeMs: Math.max(1, Math.round(totalTimeMs)),
    actsCleared: Math.max(0, Math.min(5, Math.round(actsCleared))),
    dateIso: new Date().toISOString().slice(0, 10),
  });
  current.sort((a, b) => b.score - a.score || a.totalTimeMs - b.totalTimeMs);
  const trimmed = current.slice(0, 10);
  safeLocalSet(TIME_ATTACK_LB_KEY, trimmed);
  await storageSet(TIME_ATTACK_LB_KEY, trimmed);
  return trimmed;
}

const VALID_GELS = new Set<SpotlightGelId>([
  'amber',
  'tungsten',
  'rose',
  'indigo',
  'emerald',
  'cyan',
  'crimson',
  'sapphire',
  'amethyst',
]);
const VALID_VIGNETTES = new Set<VignetteFrameId>([
  'none',
  'sepia_oval',
  'victorian_keyhole',
  'ornate_arch',
  'film_gate',
]);
const VALID_QUALITY = new Set<GraphicsQuality>(['high', 'ultra']);

export interface UserSettings {
  muted: boolean;
  showGuide: boolean;
  spotlightGel: SpotlightGelId;
  vignetteFrame: VignetteFrameId;
  graphicsQuality: GraphicsQuality;
  shadowSoftness: number;
}

export async function loadSettings(): Promise<UserSettings> {
  const raw = await storageGet<Partial<UserSettings> | null>(SETTINGS_KEY, null);
  const gel = raw?.spotlightGel && VALID_GELS.has(raw.spotlightGel) ? raw.spotlightGel : 'amber';
  const vignetteFrame =
    raw?.vignetteFrame && VALID_VIGNETTES.has(raw.vignetteFrame) ? raw.vignetteFrame : 'none';
  const defaultQuality: GraphicsQuality = 'ultra';
  const quality =
    raw?.graphicsQuality && VALID_QUALITY.has(raw.graphicsQuality)
      ? raw.graphicsQuality
      : defaultQuality;
  const shadowSoftness =
    typeof raw?.shadowSoftness === 'number' && Number.isFinite(raw.shadowSoftness)
      ? Math.max(0, Math.min(1, raw.shadowSoftness))
      : 0.45;
  return {
    muted: Boolean(raw?.muted),
    showGuide: raw?.showGuide !== false,
    spotlightGel: gel,
    vignetteFrame,
    graphicsQuality: quality,
    shadowSoftness,
  };
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  safeLocalSet(SETTINGS_KEY, settings);
  await storageSet(SETTINGS_KEY, settings);
}

export async function loadProgress(maxLevelIndex: number): Promise<CampaignProgress> {
  const raw = await storageGet<Partial<CampaignProgress> | null>(PROGRESS_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PROGRESS,
      completedIndices: [],
      bestTimesMs: {},
    };
  }
  const highest = Number.isFinite(raw.highestUnlockedIndex)
    ? Math.max(0, Math.min(maxLevelIndex, Math.floor(raw.highestUnlockedIndex!)))
    : 0;
  const completed = Array.isArray(raw.completedIndices)
    ? Array.from(
        new Set(
          raw.completedIndices.filter(
            (n): n is number => Number.isInteger(n) && n >= 0 && n <= maxLevelIndex
          )
        )
      ).sort((a, b) => a - b)
    : [];
  const bestTimesMs: Record<string, number> = {};
  if (raw.bestTimesMs && typeof raw.bestTimesMs === 'object') {
    for (const [k, v] of Object.entries(raw.bestTimesMs)) {
      if (Number.isFinite(v) && v > 0) {
        bestTimesMs[k] = Math.round(v);
      }
    }
  }
  const equippedHat = raw.equippedHat && VALID_HATS.has(raw.equippedHat) ? raw.equippedHat : 'none';
  const equippedScarf =
    raw.equippedScarf && VALID_SCARVES.has(raw.equippedScarf) ? raw.equippedScarf : 'none';
  const equippedInstruments: InstrumentId[] = Array.isArray(raw.equippedInstruments)
    ? Array.from(
        new Set(
          raw.equippedInstruments.filter((id): id is InstrumentId => VALID_INSTRUMENTS.has(id))
        )
      )
    : [...DEFAULT_PROGRESS.equippedInstruments];

  return {
    highestUnlockedIndex: highest,
    completedIndices: completed,
    bestTimesMs,
    equippedHat,
    equippedScarf,
    equippedInstruments,
  };
}

export async function saveProgress(progress: CampaignProgress): Promise<void> {
  await storageSet(PROGRESS_KEY, progress);
}

export function registerProgressAutoSave(getSnapshot: () => CampaignProgress): () => void {
  const pf = window.pillowfort?.storage;
  if (pf?.onAutoSave) {
    return pf.onAutoSave(
      () => ({
        [PROGRESS_KEY]: getSnapshot(),
      }),
      { intervalMs: 12000 }
    );
  }
  return () => {};
}

const VALID_SHAPES = new Set<CutoutShapeId>([
  'tree',
  'star',
  'cloud',
  'arch',
  'lantern',
  'moon',
  'freehand',
]);

export async function loadScenery(): Promise<BackstageSceneryData> {
  const raw = await storageGet<Partial<BackstageSceneryData> | null>(SCENERY_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return { backdropDataUrl: null, cutouts: [], presetId: 'blank' };
  }
  const backdropDataUrl =
    typeof raw.backdropDataUrl === 'string' && raw.backdropDataUrl.startsWith('data:image/')
      ? raw.backdropDataUrl
      : null;
  const cutouts: PaperCutoutDef[] = Array.isArray(raw.cutouts)
    ? raw.cutouts
        .filter(
          (c): c is PaperCutoutDef =>
            Boolean(c) &&
            typeof c === 'object' &&
            typeof (c as PaperCutoutDef).id === 'string' &&
            VALID_SHAPES.has((c as PaperCutoutDef).shape) &&
            Number.isFinite((c as PaperCutoutDef).u) &&
            Number.isFinite((c as PaperCutoutDef).v)
        )
        .slice(0, 36)
        .map((c) => ({
          id: c.id,
          shape: c.shape,
          u: Math.max(0.02, Math.min(0.98, c.u)),
          v: Math.max(0.02, Math.min(0.98, c.v)),
          scale: Number.isFinite(c.scale) ? Math.max(0.4, Math.min(2.0, c.scale)) : 1.0,
          color: typeof c.color === 'string' ? c.color : '#265c44',
          points: Array.isArray(c.points)
            ? c.points
                .filter(
                  (pt): pt is [number, number] =>
                    Array.isArray(pt) &&
                    pt.length === 2 &&
                    Number.isFinite(pt[0]) &&
                    Number.isFinite(pt[1])
                )
                .slice(0, 64)
            : undefined,
        }))
    : [];
  return {
    backdropDataUrl,
    cutouts,
    presetId: typeof raw.presetId === 'string' ? raw.presetId : undefined,
  };
}

export async function saveScenery(data: BackstageSceneryData): Promise<void> {
  await storageSet(SCENERY_KEY, data);
}

const VALID_FILTERS = new Set<PhotoFilterId>([
  'classic',
  'sepia',
  'silver_gelatin',
  'technicolor',
  'daguerreotype',
  'noir',
  'golden',
  'tintype',
]);

export async function loadKeepsakes(): Promise<KeepsakePhoto[]> {
  const raw = await storageGet<unknown>(KEEPSAKES_KEY, null);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is KeepsakePhoto =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as KeepsakePhoto).id === 'string' &&
        typeof (item as KeepsakePhoto).dataUrl === 'string' &&
        (item as KeepsakePhoto).dataUrl.startsWith('data:image/')
    )
    .slice(0, 12)
    .map((item) => ({
      id: item.id,
      dataUrl: item.dataUrl,
      actNumber: Number.isFinite(item.actNumber) ? item.actNumber : 1,
      actTitle: typeof item.actTitle === 'string' ? item.actTitle : 'Theatre Act',
      filter: VALID_FILTERS.has(item.filter) ? item.filter : 'classic',
      dateIso: typeof item.dateIso === 'string' ? item.dateIso : '',
    }));
}

export async function saveKeepsakes(photos: KeepsakePhoto[]): Promise<void> {
  await storageSet(KEEPSAKES_KEY, photos.slice(0, 12));
}

function sanitizeStoryPerformance(raw: unknown): StoryPerformance | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<StoryPerformance>;
  if (typeof s.id !== 'string' || !s.id) return null;

  const puppets: StoryPuppetConfig[] = Array.isArray(s.puppets)
    ? s.puppets
        .filter(
          (p): p is StoryPuppetConfig =>
            Boolean(p) && typeof p === 'object' && VALID_STORY_SHAPES.has(p.shapeId)
        )
        .slice(0, 3)
        .map((p, idx) => ({
          shapeId: p.shapeId,
          customPuppetId:
            typeof p.customPuppetId === 'string' && p.customPuppetId.trim()
              ? p.customPuppetId.trim().slice(0, 64)
              : undefined,
          label: typeof p.label === 'string' && p.label.trim() ? p.label.trim().slice(0, 22) : `Puppet ${idx + 1}`,
          hat: VALID_HATS.has(p.hat) ? p.hat : 'none',
          scarf: VALID_SCARVES.has(p.scarf) ? p.scarf : 'none',
        }))
    : [];

  if (puppets.length === 0) return null;

  const cues: StoryCueBeat[] = Array.isArray(s.cues)
    ? s.cues
        .filter(
          (c): c is StoryCueBeat =>
            Boolean(c) &&
            typeof c === 'object' &&
            typeof c.text === 'string' &&
            Number.isFinite(c.timeSec)
        )
        .slice(0, 24)
        .map((c, idx) => ({
          id: typeof c.id === 'string' && c.id ? c.id : `cue_${idx}`,
          timeSec: Math.max(0, Math.min(180, Math.round(c.timeSec * 100) / 100)),
          speaker: typeof c.speaker === 'string' && c.speaker.trim() ? c.speaker.trim().slice(0, 24) : 'Narrator',
          text: c.text.slice(0, 240),
        }))
        .sort((a, b) => a.timeSec - b.timeSec)
    : [];

  const keyframes: StoryKeyframe[] = Array.isArray(s.keyframes)
    ? s.keyframes
        .filter(
          (k): k is StoryKeyframe =>
            Boolean(k) &&
            typeof k === 'object' &&
            Number.isFinite(k.t) &&
            Array.isArray(k.rots) &&
            Number.isFinite(k.lightY)
        )
        .slice(0, 1200)
        .map((k) => ({
          t: Math.max(0, Math.round(k.t * 100) / 100),
          rots: k.rots.slice(0, 3).map((r) => (Number.isFinite(r) ? Math.round(r * 1000) / 1000 : 0)),
          lightY: Math.max(-0.2, Math.min(2.8, Math.round(k.lightY * 1000) / 1000)),
          activePuppet: Number.isInteger(k.activePuppet) ? Math.max(0, Math.min(2, k.activePuppet)) : 0,
          gel: VALID_GELS.has(k.gel) ? k.gel : 'amber',
        }))
    : [];

  const voiceoverDataUrl =
    typeof s.voiceoverDataUrl === 'string' && s.voiceoverDataUrl.startsWith('data:audio/')
      ? s.voiceoverDataUrl
      : null;

  return {
    id: s.id,
    title: typeof s.title === 'string' && s.title.trim() ? s.title.trim().slice(0, 48) : 'Untitled Shadow Tale',
    createdIso: typeof s.createdIso === 'string' ? s.createdIso : new Date().toISOString().slice(0, 10),
    spotlightGel: s.spotlightGel && VALID_GELS.has(s.spotlightGel) ? s.spotlightGel : 'amber',
    puppets,
    cues,
    keyframes,
    durationSec: Number.isFinite(s.durationSec) && s.durationSec! > 1 ? Math.min(180, s.durationSec!) : 12,
    voiceoverDataUrl,
    useTts: s.useTts !== false,
    author: typeof s.author === 'string' && s.author.trim() ? s.author.trim().slice(0, 28) : undefined,
    sharedToLobby: Boolean(s.sharedToLobby),
    applauseCount: Number.isFinite(s.applauseCount) && s.applauseCount! >= 0 ? Math.floor(s.applauseCount!) : 0,
    isCommunitySeed: Boolean(s.isCommunitySeed),
  };
}

export async function loadStoryPerformances(): Promise<StoryPerformance[]> {
  let raw = await storageGet<unknown>(STORIES_KEY, null);
  if (!Array.isArray(raw)) {
    raw = safeLocalGet<unknown>(STORIES_KEY, null);
  }
  if (!Array.isArray(raw)) {
    return [makeDefaultSampleStory()];
  }
  const valid = raw
    .map((item) => sanitizeStoryPerformance(item))
    .filter((item): item is StoryPerformance => item !== null)
    .slice(0, 16);
  return valid;
}

export async function saveStoryPerformances(stories: StoryPerformance[]): Promise<void> {
  const trimmed = stories.slice(0, 16);
  // Persist to both localStorage (if allowed) and window.pillowfort.storage
  const compactForStorage = trimmed.map((s) => ({
    ...s,
    // Keep voiceover if within safe storage size (~420KB), otherwise omit oversized audio blob from persistent store
    voiceoverDataUrl:
      s.voiceoverDataUrl && s.voiceoverDataUrl.length <= 420_000 ? s.voiceoverDataUrl : null,
  }));
  safeLocalSet(STORIES_KEY, compactForStorage);
  await storageSet(STORIES_KEY, compactForStorage);
}

export async function loadCommunityStories(): Promise<StoryPerformance[]> {
  let raw = await storageGet<unknown>(COMMUNITY_STORIES_KEY, null);
  if (!Array.isArray(raw)) {
    raw = safeLocalGet<unknown>(COMMUNITY_STORIES_KEY, null);
  }
  const defaults = makeDefaultCommunityStories();
  if (!Array.isArray(raw)) {
    return defaults;
  }
  const valid = raw
    .map((item) => sanitizeStoryPerformance(item))
    .filter((item): item is StoryPerformance => item !== null)
    .slice(0, 20);
  if (valid.length === 0) {
    return defaults;
  }
  return valid;
}

export async function saveCommunityStories(stories: StoryPerformance[]): Promise<void> {
  const trimmed = stories.slice(0, 20).map((s) => ({
    ...s,
    sharedToLobby: true,
    voiceoverDataUrl:
      s.voiceoverDataUrl && s.voiceoverDataUrl.length <= 360_000 ? s.voiceoverDataUrl : null,
  }));
  safeLocalSet(COMMUNITY_STORIES_KEY, trimmed);
  await storageSet(COMMUNITY_STORIES_KEY, trimmed);
}

function sanitizeShowPoster(raw: unknown): ShowPoster | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<ShowPoster>;
  if (typeof p.id !== 'string' || !p.id) return null;

  const template = p.template && VALID_POSTER_TEMPLATES.has(p.template) ? p.template : 'gilded_deco';
  const background =
    p.background && VALID_POSTER_BACKGROUNDS.has(p.background) ? p.background : 'crimson_velvet';
  const silhouette =
    p.silhouette && VALID_POSTER_SILHOUETTES.has(p.silhouette) ? p.silhouette : 'rabbit';

  const stamps: PosterStamp[] = Array.isArray(p.stamps)
    ? p.stamps
        .filter(
          (st): st is PosterStamp =>
            Boolean(st) &&
            typeof st === 'object' &&
            VALID_POSTER_MOTIFS.has((st as PosterStamp).motif) &&
            Number.isFinite((st as PosterStamp).u) &&
            Number.isFinite((st as PosterStamp).v)
        )
        .slice(0, 32)
        .map((st, idx) => ({
          id: typeof st.id === 'string' && st.id ? st.id : `st_${idx}`,
          motif: st.motif,
          u: Math.max(0.05, Math.min(0.95, st.u)),
          v: Math.max(0.05, Math.min(0.95, st.v)),
          scale: Number.isFinite(st.scale) ? Math.max(0.45, Math.min(1.8, st.scale)) : 1.0,
          color: typeof st.color === 'string' ? st.color : '#f4ca64',
        }))
    : [];

  const keepsakeDataUrl =
    typeof p.keepsakeDataUrl === 'string' && p.keepsakeDataUrl.startsWith('data:image/')
      ? p.keepsakeDataUrl
      : null;
  const paintDataUrl =
    typeof p.paintDataUrl === 'string' && p.paintDataUrl.startsWith('data:image/')
      ? p.paintDataUrl
      : null;

  const base = {
    id: p.id,
    title: typeof p.title === 'string' && p.title.trim() ? p.title.trim().slice(0, 44) : 'Untitled Show',
    subtitle: typeof p.subtitle === 'string' ? p.subtitle.trim().slice(0, 68) : '',
    template,
    background,
    silhouette,
    keepsakeDataUrl,
    showCurtains: p.showCurtains !== false,
    showSpotlights: p.showSpotlights !== false,
    showStars: p.showStars !== false,
    stamps,
    paintDataUrl,
    createdIso: typeof p.createdIso === 'string' ? p.createdIso : new Date().toISOString().slice(0, 10),
  };

  const renderedDataUrl =
    typeof p.renderedDataUrl === 'string' && p.renderedDataUrl.startsWith('data:image/')
      ? p.renderedDataUrl
      : renderPosterToDataUrl(base);

  return {
    ...base,
    renderedDataUrl,
  };
}

export async function loadLobbyPosters(): Promise<LobbyPosterState> {
  let raw = await storageGet<unknown>(POSTERS_KEY, null);
  if (!raw || typeof raw !== 'object') {
    raw = safeLocalGet<unknown>(POSTERS_KEY, null);
  }
  if (!raw || typeof raw !== 'object') {
    const defaults = createDefaultShowPosters();
    return {
      posters: defaults,
      wallSlots: [defaults[0]?.id ?? null, defaults[1]?.id ?? null, null, null],
    };
  }
  const obj = raw as Partial<LobbyPosterState>;
  const posters = Array.isArray(obj.posters)
    ? obj.posters
        .map((item) => sanitizeShowPoster(item))
        .filter((item): item is ShowPoster => item !== null)
        .slice(0, 16)
    : createDefaultShowPosters();

  const idSet = new Set(posters.map((p) => p.id));
  const rawSlots = Array.isArray(obj.wallSlots) ? obj.wallSlots : [];
  const wallSlots: Array<string | null> = [0, 1, 2, 3].map((i) => {
    const id = rawSlots[i];
    return typeof id === 'string' && idSet.has(id) ? id : null;
  });

  if (posters.length > 0 && !wallSlots.some(Boolean)) {
    wallSlots[0] = posters[0].id;
    if (posters[1]) wallSlots[1] = posters[1].id;
  }

  return { posters, wallSlots };
}

export async function saveLobbyPosters(state: LobbyPosterState): Promise<void> {
  const trimmed: LobbyPosterState = {
    posters: state.posters.slice(0, 16),
    wallSlots: [0, 1, 2, 3].map((i) => state.wallSlots[i] ?? null),
  };
  safeLocalSet(POSTERS_KEY, trimmed);
  await storageSet(POSTERS_KEY, trimmed);
}

const GUESTBOOK_KEY = 'silhouette_symphony_guestbook_v1';

const VALID_GUESTBOOK_REACTIONS = new Set<GuestbookReactionId>([
  'standing_ovation',
  'mesmerizing_shadows',
  'foley_magic',
  'encore_please',
  'paper_wonder',
]);

const VALID_GUESTBOOK_STAMPS = new Set<GuestbookStampId>([
  'golden_dragon',
  'velvet_curtain',
  'marquee_star',
  'puppeteers_mark',
  'encore_wax',
  'moon_rabbit',
]);

export const DEFAULT_GUESTBOOK_ENTRIES: GuestbookEntry[] = [
  {
    id: 'gb_seed_1',
    penName: 'Lady Evelyn Vane',
    rating: 5,
    review: 'When the lantern dipped and the Moon Rabbit came alive on parchment, the entire balcony gasped in unison. Pure enchantment!',
    reaction: 'standing_ovation',
    stamp: 'moon_rabbit',
    showTitle: 'The Moon Rabbit',
    dateIso: '2026-10-14',
    isDefault: true,
  },
  {
    id: 'gb_seed_2',
    penName: 'Barnaby Finch',
    rating: 5,
    review: 'The wind chimes and rustling leaves backstage gave me goosebumps. Never knew carved wood and golden light could tell such tender stories.',
    reaction: 'foley_magic',
    stamp: 'puppeteers_mark',
    showTitle: 'Midnight Clocktower',
    dateIso: '2026-10-22',
    isDefault: true,
  },
  {
    id: 'gb_seed_3',
    penName: 'Clara Moreau',
    rating: 5,
    review: 'Brought my sketchbook to the front row. The sapphire spotlight gel against the velvet curtains looked like an oil painting come to life.',
    reaction: 'mesmerizing_shadows',
    stamp: 'velvet_curtain',
    showTitle: 'The Celestial Carousel',
    dateIso: '2026-11-03',
    isDefault: true,
  },
  {
    id: 'gb_seed_4',
    penName: 'Prof. Alastair Quill',
    rating: 4,
    review: 'A triumph of optical geometry! Coordinating three puppets under a shifting lamp kept me on the edge of my velvet seat.',
    reaction: 'paper_wonder',
    stamp: 'marquee_star',
    showTitle: 'The Sunken Galleon',
    dateIso: '2026-11-19',
    isDefault: true,
  },
  {
    id: 'gb_seed_5',
    penName: 'Pip & Marigold',
    rating: 5,
    review: 'We cheered so loud during the Dragon finale! Already plotting our own shadow tale for next weekend.',
    reaction: 'encore_please',
    stamp: 'golden_dragon',
    showTitle: 'Grand Finale: Dragon',
    dateIso: '2026-12-01',
    isDefault: true,
  },
];

function sanitizeGuestbookEntry(raw: unknown): GuestbookEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Partial<GuestbookEntry>;
  if (typeof e.id !== 'string' || !e.id) return null;
  const penName = typeof e.penName === 'string' ? e.penName.trim().slice(0, 26) : '';
  const review = typeof e.review === 'string' ? e.review.trim().slice(0, 200) : '';
  if (!penName || !review) return null;
  const rating = Number.isFinite(e.rating) ? Math.max(1, Math.min(5, Math.round(e.rating!))) : 5;
  const reaction =
    e.reaction && VALID_GUESTBOOK_REACTIONS.has(e.reaction) ? e.reaction : null;
  const stamp =
    e.stamp && VALID_GUESTBOOK_STAMPS.has(e.stamp) ? e.stamp : null;
  const showTitle =
    typeof e.showTitle === 'string' && e.showTitle.trim() ? e.showTitle.trim().slice(0, 44) : undefined;
  const dateIso =
    typeof e.dateIso === 'string' && e.dateIso.trim()
      ? e.dateIso.trim().slice(0, 12)
      : new Date().toISOString().slice(0, 10);
  return {
    id: e.id,
    penName,
    rating,
    review,
    reaction,
    stamp,
    showTitle,
    dateIso,
    isDefault: Boolean(e.isDefault),
  };
}

export async function loadGuestbookEntries(): Promise<GuestbookEntry[]> {
  let raw = await storageGet<unknown>(GUESTBOOK_KEY, null);
  if (!Array.isArray(raw)) {
    raw = safeLocalGet<unknown>(GUESTBOOK_KEY, null);
  }
  if (!Array.isArray(raw)) {
    return DEFAULT_GUESTBOOK_ENTRIES.map((e) => ({ ...e }));
  }
  const userEntries = raw
    .map((item) => sanitizeGuestbookEntry(item))
    .filter((item): item is GuestbookEntry => item !== null)
    .slice(0, 48);

  if (userEntries.length === 0) {
    return DEFAULT_GUESTBOOK_ENTRIES.map((e) => ({ ...e }));
  }
  return userEntries;
}

export async function saveGuestbookEntries(entries: GuestbookEntry[]): Promise<void> {
  const trimmed = entries.slice(0, 48);
  safeLocalSet(GUESTBOOK_KEY, trimmed);
  await storageSet(GUESTBOOK_KEY, trimmed);
}

function sanitizeCustomPuppet(raw: unknown): CustomPuppetDef | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<CustomPuppetDef>;
  if (typeof p.id !== 'string' || !p.id.trim()) return null;
  const name = typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 32) : 'Custom Puppet';
  const parts: CustomPuppetPart[] = Array.isArray(p.parts)
    ? p.parts
        .filter(
          (part): part is CustomPuppetPart =>
            Boolean(part) &&
            typeof part === 'object' &&
            VALID_CUSTOM_PART_KINDS.has((part as CustomPuppetPart).kind)
        )
        .slice(0, 24)
        .map((part, idx) => ({
          id: typeof part.id === 'string' && part.id ? part.id : `cp_part_${idx}`,
          kind: part.kind,
          label: typeof part.label === 'string' && part.label.trim() ? part.label.trim().slice(0, 20) : part.kind,
          joint: VALID_CUSTOM_JOINTS.has(part.joint) ? part.joint : 'hub',
          u: Number.isFinite(part.u) ? Math.max(-0.85, Math.min(0.85, part.u)) : 0,
          v: Number.isFinite(part.v) ? Math.max(-0.85, Math.min(0.85, part.v)) : 0,
          dz: Number.isFinite(part.dz) ? Math.max(-0.28, Math.min(0.28, part.dz)) : 0,
          sx: Number.isFinite(part.sx) ? Math.max(0.06, Math.min(0.95, part.sx)) : 0.25,
          sy: Number.isFinite(part.sy) ? Math.max(0.06, Math.min(0.95, part.sy)) : 0.25,
          rotZ: Number.isFinite(part.rotZ) ? Math.max(-Math.PI, Math.min(Math.PI, part.rotZ)) : 0,
          mat: VALID_CUSTOM_MATERIALS.has(part.mat) ? part.mat : 'wood',
        }))
    : [];

  if (parts.length === 0) return null;
  return {
    id: p.id.trim().slice(0, 48),
    name,
    createdIso: typeof p.createdIso === 'string' ? p.createdIso : new Date().toISOString().slice(0, 10),
    parts,
  };
}

export async function loadCustomPuppets(): Promise<CustomPuppetDef[]> {
  let raw = await storageGet<unknown>(CUSTOM_PUPPETS_KEY, null);
  if (!Array.isArray(raw)) {
    raw = safeLocalGet<unknown>(CUSTOM_PUPPETS_KEY, null);
  }
  if (!Array.isArray(raw)) {
    return createDefaultCustomPuppets();
  }
  const valid = raw
    .map((item) => sanitizeCustomPuppet(item))
    .filter((item): item is CustomPuppetDef => item !== null)
    .slice(0, 16);
  return valid.length > 0 ? valid : createDefaultCustomPuppets();
}

export async function saveCustomPuppets(puppets: CustomPuppetDef[]): Promise<void> {
  const trimmed = puppets.slice(0, 16);
  safeLocalSet(CUSTOM_PUPPETS_KEY, trimmed);
  await storageSet(CUSTOM_PUPPETS_KEY, trimmed);
}

function sanitizeComposition(raw: unknown): CustomMusicComposition | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<CustomMusicComposition>;
  if (typeof c.id !== 'string' || !c.id.trim()) return null;
  const name =
    typeof c.name === 'string' && c.name.trim() ? c.name.trim().slice(0, 36) : 'Untitled Score';
  const bpm = Number.isFinite(c.bpm) ? Math.max(64, Math.min(144, Math.round(c.bpm!))) : 96;
  const scale = c.scale && VALID_COMPOSER_SCALES.has(c.scale) ? c.scale : 'd_major';

  const tracks: Record<ComposerTrackId, number[]> = {
    strings: new Array(COMPOSER_STEP_COUNT).fill(-1),
    woodwinds: new Array(COMPOSER_STEP_COUNT).fill(-1),
    brass: new Array(COMPOSER_STEP_COUNT).fill(-1),
    harp: new Array(COMPOSER_STEP_COUNT).fill(-1),
    timpani: new Array(COMPOSER_STEP_COUNT).fill(-1),
  };
  if (c.tracks && typeof c.tracks === 'object') {
    for (const meta of COMPOSER_TRACKS) {
      const arr = (c.tracks as Record<string, unknown>)[meta.id];
      if (Array.isArray(arr)) {
        for (let i = 0; i < COMPOSER_STEP_COUNT; i++) {
          const v = arr[i];
          if (typeof v === 'number' && Number.isInteger(v) && v >= -1 && v <= 4) {
            tracks[meta.id][i] = v;
          }
        }
      }
    }
  }

  const mutedTracks: Partial<Record<ComposerTrackId, boolean>> = {};
  if (c.mutedTracks && typeof c.mutedTracks === 'object') {
    for (const meta of COMPOSER_TRACKS) {
      if ((c.mutedTracks as Record<string, unknown>)[meta.id] === true) {
        mutedTracks[meta.id] = true;
      }
    }
  }

  const st = c.stingers && typeof c.stingers === 'object' ? c.stingers : DEFAULT_STINGERS;
  const stingers = {
    approachSwell: VALID_STINGER_PRESETS.has(st.approachSwell)
      ? st.approachSwell
      : DEFAULT_STINGERS.approachSwell,
    lockFanfare: VALID_STINGER_PRESETS.has(st.lockFanfare)
      ? st.lockFanfare
      : DEFAULT_STINGERS.lockFanfare,
    curtainRise: VALID_STINGER_PRESETS.has(st.curtainRise)
      ? st.curtainRise
      : DEFAULT_STINGERS.curtainRise,
    finaleChord: VALID_STINGER_PRESETS.has(st.finaleChord)
      ? st.finaleChord
      : DEFAULT_STINGERS.finaleChord,
  };

  return {
    id: c.id.trim().slice(0, 48),
    name,
    bpm,
    scale,
    steps: COMPOSER_STEP_COUNT,
    tracks,
    mutedTracks,
    stingers,
    createdIso: typeof c.createdIso === 'string' ? c.createdIso : new Date().toISOString().slice(0, 10),
  };
}

export async function loadMusicComposerState(): Promise<MusicComposerState> {
  let raw = await storageGet<unknown>(MUSIC_COMPOSER_KEY, null);
  if (!raw || typeof raw !== 'object') {
    raw = safeLocalGet<unknown>(MUSIC_COMPOSER_KEY, null);
  }
  if (!raw || typeof raw !== 'object') {
    return createDefaultMusicComposerState();
  }
  const obj = raw as Partial<MusicComposerState>;
  const compositions = Array.isArray(obj.compositions)
    ? obj.compositions
        .map((item) => sanitizeComposition(item))
        .filter((item): item is CustomMusicComposition => item !== null)
        .slice(0, 16)
    : [];
  if (compositions.length === 0) {
    return createDefaultMusicComposerState();
  }
  const activeCompositionId =
    typeof obj.activeCompositionId === 'string' &&
    compositions.some((c) => c.id === obj.activeCompositionId)
      ? obj.activeCompositionId
      : null;
  return { compositions, activeCompositionId };
}

export async function saveMusicComposerState(state: MusicComposerState): Promise<void> {
  const trimmed: MusicComposerState = {
    compositions: state.compositions.slice(0, 16),
    activeCompositionId: state.activeCompositionId,
  };
  safeLocalSet(MUSIC_COMPOSER_KEY, trimmed);
  await storageSet(MUSIC_COMPOSER_KEY, trimmed);
}



