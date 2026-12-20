/**
 * YouTube Playables SDK integration layer for Silhouette Symphony.
 *
 * All accesses to global `ytgame` are guarded so the game runs cleanly both
 * inside the YouTube Playables environment (where `ytgame.IN_PLAYABLES_ENV`
 * is true) and when served locally (where the SDK script runs as a no-op or
 * may be absent offline). Never overrides `window.ytgame`.
 */

export const YT_REWARD_EXTRA_TIME_ID = 'extra-spotlight-time-25s';
export const YT_MAX_SAVE_BYTES_UTF16 = 3 * 1024 * 1024; // 3 MiB hard SDK limit

let firstFrameSent = false;
let gameReadySent = false;
let cachedSystemLanguage: string | null = null;
let lastHealthErrorMs = 0;
let lastHealthWarningMs = 0;
let globalErrorHandlersInstalled = false;

export function isYtSdkPresent(): boolean {
  return typeof ytgame !== 'undefined';
}

export function isInPlayablesEnv(): boolean {
  return typeof ytgame !== 'undefined' && Boolean(ytgame.IN_PLAYABLES_ENV);
}

/**
 * Notifies YouTube that the first rendered frame is visible.
 * Guaranteed to run at most once and always before `notifyGameReady()`.
 */
export function notifyFirstFrameReady(): void {
  if (firstFrameSent) return;
  firstFrameSent = true;
  if (typeof ytgame !== 'undefined' && typeof ytgame.game?.firstFrameReady === 'function') {
    try {
      ytgame.game.firstFrameReady();
    } catch {
      // Ignore in non-Playables / offline environments
    }
  }
}

/**
 * Notifies YouTube that the game is fully interactive and past any loading phase.
 * Ensures `firstFrameReady()` has been dispatched first.
 */
export function notifyGameReady(): void {
  if (gameReadySent) return;
  if (!firstFrameSent) {
    notifyFirstFrameReady();
  }
  gameReadySent = true;
  if (typeof ytgame !== 'undefined' && typeof ytgame.game?.gameReady === 'function') {
    try {
      ytgame.game.gameReady();
    } catch {
      // Ignore in non-Playables / offline environments
    }
  }
}

export function getInitialAudioEnabled(): boolean {
  if (typeof ytgame !== 'undefined' && typeof ytgame.system?.isAudioEnabled === 'function') {
    try {
      return Boolean(ytgame.system.isAudioEnabled());
    } catch {
      return true;
    }
  }
  return true;
}

export function subscribeAudioEnabledChange(callback: (isAudioEnabled: boolean) => void): () => void {
  if (typeof ytgame !== 'undefined' && typeof ytgame.system?.onAudioEnabledChange === 'function') {
    try {
      return ytgame.system.onAudioEnabledChange((enabled) => {
        callback(Boolean(enabled));
      });
    } catch {
      return () => {};
    }
  }
  return () => {};
}

export function subscribeSystemPauseResume(
  onPause: () => void,
  onResume: () => void
): () => void {
  const unsubs: Array<() => void> = [];
  if (typeof ytgame !== 'undefined' && ytgame.system) {
    try {
      if (typeof ytgame.system.onPause === 'function') {
        unsubs.push(ytgame.system.onPause(onPause));
      }
      if (typeof ytgame.system.onResume === 'function') {
        unsubs.push(ytgame.system.onResume(onResume));
      }
    } catch {
      // Ignore
    }
  }
  return () => {
    for (const unsub of unsubs) {
      try {
        unsub();
      } catch {
        // Ignore
      }
    }
  };
}

/**
 * Fetches the user's BCP-47 language tag from YouTube (`ytgame.system.getLanguage()`).
 * Stored strictly in memory (never persisted to cloud save and never read from `navigator`).
 */
export async function fetchSystemLanguage(): Promise<string | null> {
  if (typeof ytgame === 'undefined' || typeof ytgame.system?.getLanguage !== 'function') {
    return cachedSystemLanguage;
  }
  try {
    const tag = await ytgame.system.getLanguage();
    if (typeof tag === 'string' && tag.trim().length > 0) {
      cachedSystemLanguage = tag.trim();
      try {
        document.documentElement.lang = cachedSystemLanguage;
      } catch {
        // Ignore DOM errors
      }
      return cachedSystemLanguage;
    }
  } catch {
    logSdkWarning();
  }
  return cachedSystemLanguage;
}

export function getCachedSystemLanguage(): string | null {
  return cachedSystemLanguage;
}

export function ensureWellFormedUtf16(input: string): string {
  const maybeWellFormed = input as string & {
    isWellFormed?: () => boolean;
    toWellFormed?: () => string;
  };
  if (typeof maybeWellFormed.isWellFormed === 'function') {
    if (maybeWellFormed.isWellFormed()) {
      return input;
    }
    if (typeof maybeWellFormed.toWellFormed === 'function') {
      return maybeWellFormed.toWellFormed();
    }
  }
  // Fallback lone-surrogate replacement with U+FFFD
  return input.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\uFFFD');
}

export function getUtf16ByteLength(input: string): number {
  return input.length * 2;
}

export async function loadCloudSaveRaw(): Promise<string | null> {
  if (!isInPlayablesEnv() || typeof ytgame.game?.loadData !== 'function') {
    return null;
  }
  try {
    const data = await ytgame.game.loadData();
    return typeof data === 'string' ? data : '';
  } catch {
    logSdkWarning();
    return null;
  }
}

export async function saveCloudSaveRaw(raw: string): Promise<boolean> {
  if (!isInPlayablesEnv() || typeof ytgame.game?.saveData !== 'function') {
    return false;
  }
  const wellFormed = ensureWellFormedUtf16(raw);
  if (getUtf16ByteLength(wellFormed) > YT_MAX_SAVE_BYTES_UTF16) {
    logSdkWarning();
    return false;
  }
  try {
    await ytgame.game.saveData(wellFormed);
    return true;
  } catch {
    logSdkWarning();
    return false;
  }
}

export async function submitHighScore(score: number): Promise<void> {
  if (
    !isInPlayablesEnv() ||
    typeof ytgame.engagement?.sendScore !== 'function' ||
    !Number.isFinite(score)
  ) {
    return;
  }
  const intScore = Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.round(score)));
  try {
    await ytgame.engagement.sendScore({ value: intScore });
  } catch {
    logSdkWarning();
  }
}

export async function openYouTubeContent(id: string, isPlayable = false): Promise<boolean> {
  if (
    !isInPlayablesEnv() ||
    typeof ytgame.engagement?.openYTContent !== 'function' ||
    !id.trim()
  ) {
    return false;
  }
  try {
    await ytgame.engagement.openYTContent({
      id: id.trim(),
      contentType: isPlayable ? 1 : 0,
    });
    return true;
  } catch {
    logSdkWarning();
    return false;
  }
}

export function logSdkError(): void {
  const now = Date.now();
  if (now - lastHealthErrorMs < 2000) return;
  lastHealthErrorMs = now;
  if (typeof ytgame !== 'undefined' && typeof ytgame.health?.logError === 'function') {
    try {
      ytgame.health.logError();
    } catch {
      // Ignore
    }
  }
}

export function logSdkWarning(): void {
  const now = Date.now();
  if (now - lastHealthWarningMs < 2000) return;
  lastHealthWarningMs = now;
  if (typeof ytgame !== 'undefined' && typeof ytgame.health?.logWarning === 'function') {
    try {
      ytgame.health.logWarning();
    } catch {
      // Ignore
    }
  }
}

export function installGlobalErrorHandlers(): void {
  if (globalErrorHandlersInstalled || typeof window === 'undefined') return;
  globalErrorHandlersInstalled = true;
  window.addEventListener('error', () => {
    logSdkError();
  });
  window.addEventListener('unhandledrejection', () => {
    logSdkError();
  });
}

export interface AdLifecycleHooks {
  onAdStart?: () => void;
  onAdEnd?: () => void;
}

export async function requestInterstitialAdSafely(hooks?: AdLifecycleHooks): Promise<boolean> {
  if (typeof ytgame === 'undefined' || typeof ytgame.ads?.requestInterstitialAd !== 'function') {
    return false;
  }
  hooks?.onAdStart?.();
  try {
    await ytgame.ads.requestInterstitialAd();
    return true;
  } catch {
    logSdkWarning();
    return false;
  } finally {
    hooks?.onAdEnd?.();
  }
}

export async function requestRewardedAdSafely(
  rewardId: string,
  hooks?: AdLifecycleHooks
): Promise<{ earned: boolean; failed: boolean }> {
  if (typeof ytgame === 'undefined' || typeof ytgame.ads?.requestRewardedAd !== 'function') {
    return { earned: false, failed: true };
  }
  hooks?.onAdStart?.();
  try {
    const earned = await ytgame.ads.requestRewardedAd(rewardId);
    return { earned: Boolean(earned), failed: false };
  } catch {
    logSdkWarning();
    return { earned: false, failed: true };
  } finally {
    hooks?.onAdEnd?.();
  }
}
