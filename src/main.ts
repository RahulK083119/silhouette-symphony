import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import gsap from 'gsap';

import {
  CHAPTERS,
  LEVELS,
  STAGE,
  STORY_PUZZLE_ACTS,
  PuppetMaterials,
  buildPuppetAssembly,
  buildMovingPieceGroup,
  buildStoryPuppetDefs,
} from './levels';
import { ShadowMatcher } from './shadowMatcher';
import { SPOTLIGHT_GEL_ORDER, TheatreStage } from './theatre';
import { AudioManager } from './audio';
import { UIController } from './ui';
import {
  DEFAULT_GUESTBOOK_ENTRIES,
  flushPlatformStorage,
  initPlatformStorage,
  loadCommunityStories,
  loadCustomPuppets,
  loadGuestbookEntries,
  loadKeepsakes,
  loadLeaderboard,
  loadLobbyPosters,
  loadMusicComposerState,
  loadProgress,
  loadScenery,
  loadSettings,
  loadStoryPerformances,
  loadTimeAttackLeaderboard,
  recordBestTimeAttackScore,
  registerProgressAutoSave,
  saveCommunityStories,
  saveCustomPuppets,
  saveGuestbookEntries,
  saveKeepsakes,
  saveLeaderboardEntry,
  saveLobbyPosters,
  saveMusicComposerState,
  saveProgress,
  saveScenery,
  saveSettings,
  saveStoryPerformances,
  saveTimeAttackLeaderboardEntry,
} from './platform';
import {
  YT_REWARD_EXTRA_TIME_ID,
  fetchSystemLanguage,
  getInitialAudioEnabled,
  installGlobalErrorHandlers,
  isInPlayablesEnv,
  logSdkWarning,
  notifyFirstFrameReady,
  notifyGameReady,
  requestInterstitialAdSafely,
  requestRewardedAdSafely,
  submitHighScore,
  subscribeAudioEnabledChange,
  subscribeSystemPauseResume,
} from './ytPlayables';
import {
  BackstageSceneryData,
  CampaignProgress,
  CustomMusicComposition,
  CustomPuppetDef,
  GameMode,
  GameStateSnapshot,
  GraphicsQuality,
  GuestbookEntry,
  GuestbookReactionId,
  GuestbookStampId,
  HatId,
  InstrumentId,
  KeepsakePhoto,
  LevelConfig,
  LobbyPosterState,
  MusicComposerState,
  PhotoFilterId,
  PhotoFrameId,
  ScarfId,
  ScreenState,
  ShowPoster,
  SpotlightGelId,
  StoryKeyframe,
  StoryModeState,
  StoryPerformance,
  VignetteFrameId,
  WingFlapConfig,
} from './types';
import { createDefaultCustomPuppets } from './puppetWorkshop';
import { cloneComposition, createDefaultMusicComposerState } from './musicComposer';
import { createTheatreProceduralMaps, TheatreProceduralMaps } from './proceduralTextures';
import {
  InstrumentPropRig,
  ScarfRig,
  buildHatMesh,
  buildInstrumentProp,
  buildScarfMesh,
  getNewlyUnlockedItems,
  isHatUnlocked,
  isScarfUnlocked,
  triggerInstrumentResonance,
  updateInstrumentProp,
  updateScarfAnimation,
} from './wardrobe';
import { createEmptyScenery } from './sceneryDesigner';
import {
  PHOTO_CAMERA_PRESETS,
  PhotoFilterShader,
  captureKeepsakeFromCanvas,
  exportShareablePostcard,
  getPhotoFilterIndex,
  triggerPngDownload,
} from './photoMode';
import {
  VoiceoverManager,
  generateAutoKeyframes,
  makeDefaultCommunityStories,
  sampleStoryKeyframes,
} from './storyMode';
import {
  ActiveTimeAttackObstacle,
  TIME_ATTACK_GAUNTLET,
  buildTimeAttackObstacle,
  computeTimeAttackActScore,
  updateTimeAttackObstacle,
} from './timeAttack';

const HOLD_GRACE_SEC = 0.24;
const MAX_LOCK_VEL = 1.95;

interface ActivePuppet {
  id: string;
  root: THREE.Group;
  inner: THREE.Group;
  wireGroup: THREE.Group;
  ringIndicator: THREE.Mesh;
  hatSocket: THREE.Group;
  scarfSocket: THREE.Group;
  scarfRig: ScarfRig | null;
  wingLeftGroup?: THREE.Group;
  wingRightGroup?: THREE.Group;
  wingFlap?: WingFlapConfig;
  wingPhase: number;
  baseX: number;
  baseY: number;
  rotY: number;
  targetRotY: number;
  angVel: number;
  phaseOffset: number;
  // Spring-damper rod & bobbing inertia state
  swayZ: number;
  swayVelZ: number;
  swayX: number;
  swayVelX: number;
  bobY: number;
  bobVelY: number;
  innerLagZ: number;
  innerLagVelZ: number;
}

class SilhouetteSymphonyGame {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private photoFilterPass: ShaderPass;
  private orbitControls: OrbitControls;
  private timer: THREE.Timer;

  private stage: TheatreStage;
  private matcher: ShadowMatcher;
  private audio: AudioManager;
  private ui: UIController;
  private voiceover = new VoiceoverManager();

  private proceduralMaps: TheatreProceduralMaps;
  private puppetMaterials: PuppetMaterials;
  private puppetTextures: THREE.Texture[] = [];
  private maxHwAniso = 8;
  private graphicsQuality: GraphicsQuality = 'ultra';
  private puppets: ActivePuppet[] = [];
  private instrumentRigs: InstrumentPropRig[] = [];
  private lastBrushBucket = new Map<string, number>();
  private movingPieces: Array<{
    group: THREE.Group;
    axis: 'z' | 'y';
    mode: 'oscillate' | 'spin';
    direction: 1 | -1;
    periodSec: number;
    amplitude: number;
    phase: number;
  }> = [];
  private wasAtLightEdge = false;
  private wasNearAlignment = false;
  private floorboardShiftAccum = 0;

  // Game State
  private screen: ScreenState = 'title';
  private mode: GameMode = 'timed';
  private levelIndex = 0;
  private activePuppetIndex = 0;
  private lightY = 1.35;
  private lightVel = 0;
  private matchPercent = 0;
  private displayMatchPercent = 0;
  private holdTimer = 0;
  private holdGraceTimer = 0;
  private displayHoldProgress = 0;
  private isLocked = false;
  private paused = false;
  private systemPaused = false;
  private adShowing = false;
  private contextLost = false;
  private debugPaused = false;
  private ytAudioEnabled = true;
  private userMuted = false;
  private firstFrameNotified = false;
  private initialHydrationReady = false;
  private rewardedContinueUsedThisAct = false;
  private modalOpen: 'none' | 'playbill' | 'wardrobe' | 'scenery' | 'gallery' | 'story' | 'lobby' | 'guestbook' | 'workshop' | 'composer' | 'curtain_call' = 'none';
  private modalOpenedFromBetweenActs = false;
  private workshopStagePreviewActive = false;
  private photoModeActive = false;
  private photoOpenedFromBetweenActs = false;
  private photoFilter: PhotoFilterId = 'classic';
  private photoFrame: PhotoFrameId = 'gold_playbill';
  private timeAttackStageIndex = 0;
  private timeAttackScore = 0;
  private timeAttackObstacles: ActiveTimeAttackObstacle[] = [];
  private obstacleOccluding = false;
  private scenery: BackstageSceneryData = createEmptyScenery();
  private keepsakes: KeepsakePhoto[] = [];
  private activeStoryPuzzle: LevelConfig | null = null;
  private storyCustomPuppetId: string | null = null;
  private lobbyPosters: LobbyPosterState = { posters: [], wallSlots: [null, null, null, null] };
  private guestbookEntries: GuestbookEntry[] = DEFAULT_GUESTBOOK_ENTRIES.map((e) => ({ ...e }));
  private customPuppets: CustomPuppetDef[] = createDefaultCustomPuppets();
  private musicComposerState: MusicComposerState = createDefaultMusicComposerState();
  private spotlightCueIndex = 0;
  private spotlightCueTimer = 0;
  private spotlightCueName: string | null = null;
  private lastAct5SolveMs = 0;
  private isHoveringGuestbookPodium = false;
  private guestbookPromptWorld = new THREE.Vector3();
  private elapsedTime = 0;

  // Pre-show curtain beat timer (driven by stepSimulation for deterministic timing)
  private preCurtainTimer = 0;
  private preCurtainAction: (() => void) | null = null;

  // Story Mode state
  private storyMode: StoryModeState = 'off';
  private savedStories: StoryPerformance[] = [];
  private communityStories: StoryPerformance[] = makeDefaultCommunityStories();
  private storyPlaybackFromLobby = false;
  private activeStory: StoryPerformance | null = null;
  private storyElapsedSec = 0;
  private storyKeyframeAccum = 0;
  private storyRecordedKeyframes: StoryKeyframe[] = [];
  private storyNextCueIndex = 0;
  private storySubtitleHideTimer = 0;
  private storyPlaybackPaused = false;
  private storyPlaybackTtsEnabled = true;
  private storyPlaybackEnded = false;
  private storyMicStatusText = '';
  private storyStageActive = false;

  private levelElapsedSec = 0;
  private timeRemainingSec = 72;
  private totalSolveTimeMs = 0;
  private solvedCount = 0;

  private showGuide = true;
  private spotlightGel: SpotlightGelId = 'amber';
  private vignetteFrame: VignetteFrameId = 'none';
  private shadowSoftness = 0.45;
  private progress: CampaignProgress = {
    highestUnlockedIndex: 0,
    completedIndices: [],
    bestTimesMs: {},
    equippedHat: 'none',
    equippedScarf: 'none',
    equippedInstruments: ['brass_chime', 'lyre'],
  };

  private matchCheckAccum = 0;
  private pendingNextActTimeout: number | null = null;
  private baseCameraZ = 5.05;
  private pointerNdcX = 0;
  private pointerNdcY = 0;

  // Input state
  private isDragging = false;
  private lastPointerPos = { x: 0, y: 0 };
  private totalDragDist = 0;
  private keysDown = new Set<string>();
  private raycaster = new THREE.Raycaster();
  private prevGamepadSwitch = false;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

    this.graphicsQuality = 'ultra';

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    const initialPixelRatio = this.computePixelRatio(this.graphicsQuality);
    this.renderer.setPixelRatio(initialPixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.maxHwAniso = Math.min(16, Math.max(1, this.renderer.capabilities.getMaxAnisotropy()));
    const initAniso = this.graphicsQuality === 'ultra' ? this.maxHwAniso : Math.min(8, this.maxHwAniso);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x130907);
    this.scene.fog = new THREE.FogExp2(0x180b08, 0.036);

    // Subtle procedural IBL environment so metallic brass & lacquered wood gleam
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = envRT.texture;
    this.scene.environmentIntensity = 0.30;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 40);
    this.camera.position.set(0, 1.25, 5.1);
    this.camera.lookAt(0, 1.22, -1.8);

    // Free 3D OrbitControls (enabled exclusively in Photo Mode)
    this.orbitControls = new OrbitControls(this.camera, this.canvas);
    this.orbitControls.enabled = false;
    this.orbitControls.enableDamping = true;
    this.orbitControls.dampingFactor = 0.08;
    this.orbitControls.minDistance = 1.65;
    this.orbitControls.maxDistance = 8.4;
    this.orbitControls.minPolarAngle = Math.PI * 0.18;
    this.orbitControls.maxPolarAngle = Math.PI * 0.65;
    this.orbitControls.minAzimuthAngle = -Math.PI * 0.44;
    this.orbitControls.maxAzimuthAngle = Math.PI * 0.44;
    this.orbitControls.target.set(0, 1.22, -1.2);

    // HDR Multisampled WebGL2 EffectComposer for ultra-crisp anti-aliased edges & soft bloom
    const msaaSamples = this.renderer.capabilities.isWebGL2 ? 4 : 0;
    const composerTarget = new THREE.WebGLRenderTarget(
      Math.max(1, window.innerWidth),
      Math.max(1, window.innerHeight),
      {
        type: THREE.HalfFloatType,
        samples: msaaSamples,
      }
    );
    this.composer = new EffectComposer(this.renderer, composerTarget);
    this.composer.setPixelRatio(initialPixelRatio);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.21,
      0.48,
      0.88
    );
    this.composer.addPass(this.bloomPass);
    this.photoFilterPass = new ShaderPass(PhotoFilterShader);
    this.composer.addPass(this.photoFilterPass);
    this.composer.addPass(new OutputPass());

    this.timer = new THREE.Timer();

    // Generate high-frequency procedural PBR detail maps (brushed brass, floorboards, woven paper, velvet nap, wood pores)
    this.proceduralMaps = createTheatreProceduralMaps(initAniso);

    // Rich PBR heirloom lacquered wood & brushed antique brass materials for 3D puppets
    const texLoader = new THREE.TextureLoader();
    const puppetWoodColor = texLoader.load('assets/textures/carved_wood.png');
    puppetWoodColor.colorSpace = THREE.SRGBColorSpace;
    puppetWoodColor.wrapS = puppetWoodColor.wrapT = THREE.RepeatWrapping;
    puppetWoodColor.anisotropy = initAniso;
    const puppetWoodNormal = texLoader.load('assets/textures/carved_wood_normal.png');
    puppetWoodNormal.wrapS = puppetWoodNormal.wrapT = THREE.RepeatWrapping;
    puppetWoodNormal.anisotropy = initAniso;
    const puppetWoodRough = texLoader.load('assets/textures/carved_wood_roughness.png');
    puppetWoodRough.wrapS = puppetWoodRough.wrapT = THREE.RepeatWrapping;
    puppetWoodRough.anisotropy = initAniso;
    this.puppetTextures = [puppetWoodColor, puppetWoodNormal, puppetWoodRough];

    this.puppetMaterials = {
      wood: new THREE.MeshPhysicalMaterial({
        map: puppetWoodColor,
        normalMap: puppetWoodNormal,
        normalScale: new THREE.Vector2(0.76, 0.76),
        roughnessMap: puppetWoodRough,
        color: 0x62391f,
        roughness: 0.52,
        metalness: 0.05,
        clearcoat: 0.44,
        clearcoatRoughness: 0.24,
        clearcoatNormalMap: this.proceduralMaps.woodMicroNormal,
        clearcoatNormalScale: new THREE.Vector2(0.35, 0.35),
        envMapIntensity: 0.24,
      }),
      darkWood: new THREE.MeshPhysicalMaterial({
        map: puppetWoodColor,
        normalMap: puppetWoodNormal,
        normalScale: new THREE.Vector2(0.82, 0.82),
        roughnessMap: puppetWoodRough,
        color: 0x331a0f,
        roughness: 0.46,
        metalness: 0.08,
        clearcoat: 0.48,
        clearcoatRoughness: 0.22,
        clearcoatNormalMap: this.proceduralMaps.woodMicroNormal,
        clearcoatNormalScale: new THREE.Vector2(0.35, 0.35),
        envMapIntensity: 0.26,
      }),
      brass: new THREE.MeshPhysicalMaterial({
        color: 0xe8b957,
        normalMap: this.proceduralMaps.brass.normalMap,
        normalScale: new THREE.Vector2(0.36, 0.36),
        roughnessMap: this.proceduralMaps.brass.roughnessMap,
        roughness: 0.28,
        metalness: 0.94,
        clearcoat: 0.48,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.25,
      }),
      highlightBrass: new THREE.MeshPhysicalMaterial({
        color: 0xffe694,
        emissive: 0xffb833,
        emissiveIntensity: 1.55,
        roughness: 0.16,
        metalness: 0.88,
        clearcoat: 0.5,
        envMapIntensity: 1.2,
      }),
    };

    this.matcher = new ShadowMatcher();
    this.stage = new TheatreStage(
      this.scene,
      this.matcher.guideTexture,
      this.proceduralMaps,
      initAniso,
      this.graphicsQuality
    );
    installGlobalErrorHandlers();
    this.audio = new AudioManager();
    this.ui = new UIController();

    this.ytAudioEnabled = getInitialAudioEnabled();
    this.applyEffectiveAudioMute();

    subscribeAudioEnabledChange((enabled) => {
      this.ytAudioEnabled = enabled;
      if (enabled) {
        this.userMuted = false;
      } else {
        this.voiceover.stopSpeech();
        this.voiceover.pauseVoiceover();
      }
      this.applyEffectiveAudioMute();
    });

    subscribeSystemPauseResume(
      () => {
        this.systemPaused = true;
        this.updatePausedState();
        this.audio.setSystemPaused(true);
        this.voiceover.stopSpeech();
        this.voiceover.pauseVoiceover();
        gsap.globalTimeline.pause();
        void flushPlatformStorage();
      },
      () => {
        this.systemPaused = false;
        this.timer.reset();
        this.updatePausedState();
        gsap.globalTimeline.resume();
        this.ytAudioEnabled = getInitialAudioEnabled();
        this.audio.setSystemPaused(this.adShowing);
        this.applyEffectiveAudioMute();
        if (!this.adShowing) {
          this.voiceover.resumeVoiceover(this.audio.isMuted());
        }
      }
    );

    this.ui.setGraphicsQuality(this.graphicsQuality);
    this.ui.setShadowSoftness(this.shadowSoftness);
    this.stage.setShadowSoftness(this.shadowSoftness);

    this.bindUIEvents();
    this.bindInputEvents();
    this.handleResize();
    this.applyPostProcessQualityUniforms();
    window.addEventListener('resize', () => this.handleResize());
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.updatePausedState();
      logSdkWarning();
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.timer.reset();
      this.updatePausedState();
    });

    // Hydrate Playables cloud storage + language + settings + campaign progression
    const hydrationTimeout = window.setTimeout(() => {
      if (!this.initialHydrationReady) {
        this.initialHydrationReady = true;
        this.tryNotifyGameReady();
      }
    }, 2500);

    void fetchSystemLanguage();

    void (async () => {
      try {
        await initPlatformStorage();
        const [s, p] = await Promise.all([
          loadSettings(),
          loadProgress(LEVELS.length - 1),
        ]);
        this.showGuide = s.showGuide;
        this.stage.setGuideVisible(this.showGuide);
        this.ui.setGuideActive(this.showGuide);
        // Inside Playables, startup audio strictly follows ytgame.system.isAudioEnabled()
        if (!isInPlayablesEnv()) {
          this.userMuted = s.muted;
        }
        this.ytAudioEnabled = getInitialAudioEnabled();
        this.applyEffectiveAudioMute();
        this.setSpotlightGel(s.spotlightGel, true);
        this.setVignetteFrame(s.vignetteFrame, false);
        this.setGraphicsQuality(s.graphicsQuality);
        this.setShadowSoftness(s.shadowSoftness, false);

        this.progress = p;
        this.applyWardrobeToActivePuppets();
        this.rebuildInstrumentProps();
      } catch {
        logSdkWarning();
      } finally {
        window.clearTimeout(hydrationTimeout);
        this.initialHydrationReady = true;
        this.tryNotifyGameReady();
      }

      loadScenery().then((sc) => {
        this.scenery = sc;
        this.stage.applyCustomScenery(sc);
        this.ui.hydrateSceneryDesigner(sc);
      });

      loadKeepsakes().then((photos) => {
        this.keepsakes = photos;
        this.ui.updatePhotoGalleryBadge(photos.length);
      });

      loadStoryPerformances().then((stories) => {
        this.savedStories = stories;
        this.ui.renderSavedStories(stories);
      });

      loadCommunityStories().then((stories) => {
        this.communityStories = stories;
        this.ui.renderCommunityScreenings(stories);
      });

      loadLobbyPosters().then((lobby) => {
        this.lobbyPosters = lobby;
        this.ui.renderLobby(lobby);
        this.stage.updateLobbyPosterFrames(lobby);
      });

      loadGuestbookEntries().then((entries) => {
        this.guestbookEntries = entries;
        this.ui.renderGuestbookEntries(entries);
      });

      loadCustomPuppets().then((puppets) => {
        this.customPuppets = puppets;
        this.ui.setCustomPuppets(puppets);
      });

      loadMusicComposerState().then((musicState) => {
        this.musicComposerState = musicState;
        this.ui.setMusicComposerState(musicState);
        const active = musicState.activeCompositionId
          ? musicState.compositions.find((c) => c.id === musicState.activeCompositionId) ?? null
          : null;
        this.audio.setActiveComposition(active);
      });
    })();

    registerProgressAutoSave(() => this.progress);

    // Load Act I behind the live title screen as an atmospheric preview
    this.rebuildInstrumentProps();
    this.loadLevel(0, false);
    this.ui.showTitle();
    this.registerDebugHandle();

    // Kick off render loop
    requestAnimationFrame((t) => this.loop(t));
  }

  private computePixelRatio(quality: GraphicsQuality): number {
    const dpr = window.devicePixelRatio || 1;
    const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    if (quality === 'ultra') {
      return isCoarse ? Math.min(Math.max(dpr, 1.5), 2.25) : Math.min(Math.max(dpr, 1.5), 2.5);
    }
    return Math.min(dpr, 1.5);
  }

  private applyPostProcessQualityUniforms(): void {
    const pr = this.renderer.getPixelRatio();
    const w = Math.max(1, Math.round(window.innerWidth * pr));
    const h = Math.max(1, Math.round(window.innerHeight * pr));
    this.photoFilterPass.uniforms.uResolution.value = { x: w, y: h };
    this.photoFilterPass.uniforms.uClarity.value = this.graphicsQuality === 'ultra' ? 0.24 : 0.12;
    this.photoFilterPass.uniforms.uVignette.value = this.graphicsQuality === 'ultra' ? 0.20 : 0.16;
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const pr = this.computePixelRatio(quality);
    const aniso = quality === 'ultra' ? this.maxHwAniso : Math.min(8, this.maxHwAniso);

    this.renderer.setPixelRatio(pr);
    this.composer.setPixelRatio(pr);
    this.handleResize();

    for (const tex of this.puppetTextures) {
      tex.anisotropy = aniso;
      tex.needsUpdate = true;
    }

    this.stage.setGraphicsQuality(quality, this.maxHwAniso, pr);
    this.applyPostProcessQualityUniforms();
    this.ui.setGraphicsQuality(quality);
  }

  public setShadowSoftness(softness: number, persist = false): void {
    this.shadowSoftness = THREE.MathUtils.clamp(softness, 0, 1);
    this.stage.setShadowSoftness(this.shadowSoftness);
    this.ui.setShadowSoftness(this.shadowSoftness);
    if (persist) {
      this.persistSettings();
    }
  }

  public setVignetteFrame(frame: VignetteFrameId, persist = true): void {
    this.vignetteFrame = frame;
    this.ui.setVignetteFrame(frame);
    if (persist) {
      this.persistSettings();
    }
  }

  private updatePausedState(): void {
    this.paused = this.systemPaused || this.adShowing || this.contextLost || this.debugPaused;
  }

  private applyEffectiveAudioMute(): void {
    const effectiveMuted = !this.ytAudioEnabled || this.userMuted;
    this.audio.setMuted(effectiveMuted);
    this.ui.setMuted(effectiveMuted);
  }

  private enterAdBreak(): void {
    this.adShowing = true;
    this.updatePausedState();
    this.audio.setSystemPaused(true);
    this.voiceover.stopSpeech();
    this.voiceover.pauseVoiceover();
    gsap.globalTimeline.pause();
  }

  private exitAdBreak(): void {
    this.adShowing = false;
    this.timer.reset();
    this.updatePausedState();
    if (!this.systemPaused) {
      gsap.globalTimeline.resume();
      this.ytAudioEnabled = getInitialAudioEnabled();
      this.audio.setSystemPaused(false);
      this.applyEffectiveAudioMute();
      this.voiceover.resumeVoiceover(this.audio.isMuted());
    }
  }

  private tryNotifyGameReady(): void {
    if (this.firstFrameNotified && this.initialHydrationReady) {
      notifyGameReady();
    }
  }

  private persistSettings(): void {
    saveSettings({
      muted: this.userMuted,
      showGuide: this.showGuide,
      spotlightGel: this.spotlightGel,
      vignetteFrame: this.vignetteFrame,
      graphicsQuality: this.graphicsQuality,
      shadowSoftness: this.shadowSoftness,
    });
  }

  private persistProgress(): void {
    saveProgress(this.progress);
  }

  public setSpotlightGel(gel: SpotlightGelId, instant = false): void {
    this.spotlightGel = gel;
    this.stage.setSpotlightGel(gel, instant);
    this.ui.setSpotlightGel(gel);
  }

  private cycleSpotlightGel(): void {
    const idx = SPOTLIGHT_GEL_ORDER.indexOf(this.spotlightGel);
    const next = SPOTLIGHT_GEL_ORDER[(idx + 1) % SPOTLIGHT_GEL_ORDER.length];
    this.setSpotlightGel(next, false);
    this.persistSettings();
  }

  private applyWardrobeToActivePuppets(): void {
    this.puppets.forEach((p, idx) => {
      while (p.hatSocket.children.length > 0) {
        p.hatSocket.remove(p.hatSocket.children[0]);
      }
      while (p.scarfSocket.children.length > 0) {
        p.scarfSocket.remove(p.scarfSocket.children[0]);
      }
      p.scarfRig = null;

      // Dress the primary hero puppet (index 0) so multi-puppet ensembles stay clean and regal
      if (idx === 0) {
        const hatMesh = buildHatMesh(this.progress.equippedHat);
        if (hatMesh) {
          p.hatSocket.add(hatMesh);
        }
        const scarfRig = buildScarfMesh(this.progress.equippedScarf);
        p.scarfRig = scarfRig;
        if (scarfRig) {
          p.scarfSocket.add(scarfRig.group);
        }
      }
    });
  }

  public equipHat(hat: HatId): void {
    if (!isHatUnlocked(hat, this.progress.completedIndices.length)) return;
    this.progress.equippedHat = hat;
    this.applyWardrobeToActivePuppets();
    this.ui.renderWardrobe(this.progress);
    this.audio.playWardrobeEquip();
    this.persistProgress();
  }

  public equipScarf(scarf: ScarfId): void {
    if (!isScarfUnlocked(scarf, this.progress.completedIndices.length)) return;
    this.progress.equippedScarf = scarf;
    this.applyWardrobeToActivePuppets();
    this.ui.renderWardrobe(this.progress);
    this.audio.playWardrobeEquip();
    this.persistProgress();
  }

  private rebuildInstrumentProps(): void {
    while (this.stage.instrumentContainer.children.length > 0) {
      this.stage.instrumentContainer.remove(this.stage.instrumentContainer.children[0]);
    }
    this.instrumentRigs = [];
    const list = this.progress.equippedInstruments ?? [];
    for (const id of list) {
      const rig = buildInstrumentProp(id);
      this.stage.instrumentContainer.add(rig.group);
      this.instrumentRigs.push(rig);
    }
  }

  public toggleInstrument(id: InstrumentId): void {
    const current = new Set(this.progress.equippedInstruments ?? []);
    const adding = !current.has(id);
    if (adding) {
      current.add(id);
    } else {
      current.delete(id);
    }
    this.progress.equippedInstruments = Array.from(current);
    this.rebuildInstrumentProps();
    this.ui.renderWardrobe(this.progress);
    if (adding) {
      this.triggerInstrumentProp(id, 0.95);
    } else {
      this.audio.play('ui_click', 0.92);
    }
    this.persistProgress();
  }

  public testFoleyProp(id: InstrumentId): void {
    const rig = this.instrumentRigs.find((r) => r.id === id);
    if (rig) {
      this.triggerInstrumentProp(id, 1.0);
    } else {
      const pan = id === 'rustling_leaves' ? -0.6 : id === 'creaking_door' ? 0.6 : -0.25;
      this.audio.playInstrument(id, Math.floor(Math.random() * 6), 1.0, pan);
    }
  }

  public triggerInstrumentProp(id: InstrumentId, intensity = 1.0): boolean {
    const rig = this.instrumentRigs.find((r) => r.id === id);
    if (!rig) return false;
    const now = performance.now();
    if (now - rig.lastTriggerMs < 95) return false;
    rig.lastTriggerMs = now;
    const step = rig.noteStep;
    triggerInstrumentResonance(rig, intensity);
    this.audio.playInstrument(id, step, intensity, rig.pan);
    this.stage.applyCurtainWindImpulse(rig.pan >= 0 ? 0.55 : -0.55, 0.25, 0.24 * intensity, rig.pan * 2.2);
    if (intensity >= 0.8) {
      navigator.vibrate?.(12);
    }
    return true;
  }

  private tryTriggerInstrumentAtPointer(clientX: number, clientY: number): boolean {
    if (this.instrumentRigs.length === 0) return false;
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.stage.instrumentContainer.children, true);
    for (const hit of hits) {
      const instId = hit.object.userData?.instrumentId as InstrumentId | undefined;
      if (instId) {
        return this.triggerInstrumentProp(instId, 1.0);
      }
    }
    return false;
  }

  private checkPuppetInstrumentBrush(p: ActivePuppet): void {
    if (this.instrumentRigs.length === 0 || Math.abs(p.angVel) < 0.42) return;
    const bucket = Math.floor(p.rotY / (Math.PI * 0.68));
    const prev = this.lastBrushBucket.get(p.id);
    if (prev === undefined) {
      this.lastBrushBucket.set(p.id, bucket);
      return;
    }
    if (bucket !== prev) {
      this.lastBrushBucket.set(p.id, bucket);
      // Choose an equipped instrument on the side the puppet is sweeping toward
      const sweepDir = p.angVel >= 0 ? 1 : -1;
      const sideMatch = this.instrumentRigs.filter((r) => (sweepDir > 0 ? r.pan >= 0 : r.pan < 0));
      const pool = sideMatch.length > 0 ? sideMatch : this.instrumentRigs;
      const chosen = pool[Math.abs(bucket) % pool.length];
      if (chosen) {
        const now = performance.now();
        if (now - chosen.lastTriggerMs >= 320) {
          this.triggerInstrumentProp(chosen.id, 0.56);
        }
      }
    }
  }

  public openLobby(tab: 'wall' | 'screenings' | 'designer' = 'wall', selectStoryId?: string): void {
    if (this.photoModeActive) {
      this.exitPhotoMode();
    }
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
      this.modalOpenedFromBetweenActs = true;
    } else {
      this.modalOpenedFromBetweenActs = false;
    }
    this.modalOpen = 'lobby';
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.58, 0.65);
    }
    this.ui.showLobbyModal(
      this.lobbyPosters,
      this.progress.completedIndices,
      this.keepsakes,
      tab,
      this.communityStories,
      selectStoryId
    );
  }

  public shareStoryToLobby(story: StoryPerformance): void {
    const shareable: StoryPerformance = {
      ...story,
      author: story.author && story.author !== 'House Troupe' ? story.author : 'You',
      sharedToLobby: true,
      isCommunitySeed: false,
      applauseCount: Math.max(1, story.applauseCount ?? 1),
      keyframes:
        story.keyframes.length > 0
          ? story.keyframes
          : generateAutoKeyframes(story.puppets, story.spotlightGel, story.durationSec),
    };

    // Keep savedStories synced with shared flag
    this.upsertSavedStory(shareable);

    // Upsert into communityStories (at the front so it's immediately featured)
    const idx = this.communityStories.findIndex((s) => s.id === shareable.id);
    if (idx >= 0) {
      shareable.applauseCount = Math.max(shareable.applauseCount ?? 1, this.communityStories[idx].applauseCount ?? 1);
      this.communityStories.splice(idx, 1);
    }
    this.communityStories.unshift(shareable);
    this.communityStories = this.communityStories.slice(0, 20);
    saveCommunityStories(this.communityStories);
    this.ui.renderCommunityScreenings(this.communityStories, shareable.id);

    // If currently in live story playback, exit cleanly before opening Lobby Screenings
    if (this.storyMode === 'playback') {
      this.cancelPreShowCurtain();
      this.stopActiveStoryAudio();
      this.ui.hideStoryStageHud();
      this.storyMode = 'off';
    }
    this.audio.play('lock_chime', 1.15);
    this.openLobby('screenings', shareable.id);
  }

  private applaudCommunityStory(storyId: string): void {
    const target = this.communityStories.find((s) => s.id === storyId);
    if (!target) return;
    target.applauseCount = (target.applauseCount ?? 0) + 1;
    saveCommunityStories(this.communityStories);
    this.ui.renderCommunityScreenings(this.communityStories, storyId);
    this.audio.playAudienceCheer(false);
  }

  private closeLobby(): void {
    this.voiceover.stopSpeech();
    this.modalOpen = 'none';
    this.ui.hideLobbyModal();
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.32, 0.65);
      this.ui.showTitle();
    } else if (this.modalOpenedFromBetweenActs) {
      this.modalOpenedFromBetweenActs = false;
      this.advanceToNextActOrVictory();
    }
  }

  public openGuestbook(): void {
    if (this.photoModeActive) {
      this.exitPhotoMode();
    }
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
      this.modalOpenedFromBetweenActs = true;
    } else if (this.modalOpen !== 'lobby') {
      this.modalOpenedFromBetweenActs = false;
    }
    this.modalOpen = 'guestbook';
    this.isHoveringGuestbookPodium = false;
    this.stage.setGuestbookHover(false);
    this.canvas.style.cursor = '';
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.54, 0.65);
    }
    this.audio.playPageTurn();
    this.ui.showGuestbookModal(this.guestbookEntries);
  }

  private closeGuestbook(): void {
    this.modalOpen = 'none';
    this.ui.hideGuestbookModal();
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.32, 0.65);
      this.ui.showTitle();
    } else if (this.modalOpenedFromBetweenActs) {
      this.modalOpenedFromBetweenActs = false;
      this.advanceToNextActOrVictory();
    }
  }

  private submitGuestbookEntry(payload: {
    penName: string;
    rating: number;
    review: string;
    reaction: GuestbookReactionId | null;
    stamp: GuestbookStampId | null;
  }): void {
    const cfg = this.getActiveLevelConfig();
    const showTitle =
      this.screen === 'playing' || this.screen === 'victory' || this.screen === 'gameover'
        ? cfg.title
        : 'Evening Showcase';
    const entry: GuestbookEntry = {
      id: `gb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      penName: payload.penName.trim().slice(0, 24) || 'Theatre Guest',
      rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
      review: payload.review.trim().slice(0, 180),
      reaction: payload.reaction,
      stamp: payload.stamp,
      showTitle,
      dateIso: new Date().toISOString().slice(0, 10),
    };
    this.guestbookEntries = [entry, ...this.guestbookEntries].slice(0, 48);
    saveGuestbookEntries(this.guestbookEntries);
    this.audio.playGuestbookSign();
    this.ui.renderGuestbookEntries(this.guestbookEntries, entry.id);
  }

  private saveLobbyPoster(poster: ShowPoster, hangSlotIndex: number | null): void {
    const existingIdx = this.lobbyPosters.posters.findIndex((p) => p.id === poster.id);
    if (existingIdx >= 0) {
      this.lobbyPosters.posters[existingIdx] = poster;
    } else {
      this.lobbyPosters.posters.unshift(poster);
    }
    this.lobbyPosters.posters = this.lobbyPosters.posters.slice(0, 16);

    if (hangSlotIndex !== null && hangSlotIndex >= 0 && hangSlotIndex < 4) {
      // Avoid duplicate poster in two frames if moving it to a new slot
      for (let i = 0; i < 4; i++) {
        if (this.lobbyPosters.wallSlots[i] === poster.id) {
          this.lobbyPosters.wallSlots[i] = null;
        }
      }
      this.lobbyPosters.wallSlots[hangSlotIndex] = poster.id;
    }

    saveLobbyPosters(this.lobbyPosters);
    this.ui.renderLobby(this.lobbyPosters);
    this.stage.updateLobbyPosterFrames(this.lobbyPosters);
  }

  private assignLobbyWallSlot(slotIndex: number, posterId: string | null): void {
    if (slotIndex < 0 || slotIndex > 3) return;
    if (posterId) {
      for (let i = 0; i < 4; i++) {
        if (this.lobbyPosters.wallSlots[i] === posterId) {
          this.lobbyPosters.wallSlots[i] = null;
        }
      }
    }
    this.lobbyPosters.wallSlots[slotIndex] = posterId;
    saveLobbyPosters(this.lobbyPosters);
    this.ui.renderLobby(this.lobbyPosters);
    this.stage.updateLobbyPosterFrames(this.lobbyPosters);
  }

  private featureLobbyPoster(posterId: string): void {
    const curSlot = this.lobbyPosters.wallSlots.indexOf(posterId);
    const prevFeatured = this.lobbyPosters.wallSlots[0];
    this.lobbyPosters.wallSlots[0] = posterId;
    if (curSlot > 0) {
      this.lobbyPosters.wallSlots[curSlot] = prevFeatured;
    }
    saveLobbyPosters(this.lobbyPosters);
    this.ui.renderLobby(this.lobbyPosters);
    this.stage.updateLobbyPosterFrames(this.lobbyPosters);
  }

  private deleteLobbyPoster(posterId: string): void {
    this.lobbyPosters.posters = this.lobbyPosters.posters.filter((p) => p.id !== posterId);
    for (let i = 0; i < 4; i++) {
      if (this.lobbyPosters.wallSlots[i] === posterId) {
        this.lobbyPosters.wallSlots[i] = null;
      }
    }
    saveLobbyPosters(this.lobbyPosters);
    this.ui.renderLobby(this.lobbyPosters);
    this.stage.updateLobbyPosterFrames(this.lobbyPosters);
  }

  private openPlaybill(): void {
    this.modalOpen = 'playbill';
    this.ui.showPlaybillModal(this.progress, this.levelIndex);
  }

  private closePlaybill(): void {
    this.modalOpen = 'none';
    this.ui.hidePlaybillModal();
    if (this.screen === 'title') {
      this.ui.showTitle();
    }
  }

  private openWardrobe(): void {
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
      this.modalOpenedFromBetweenActs = true;
    } else {
      this.modalOpenedFromBetweenActs = false;
    }
    this.modalOpen = 'wardrobe';
    // Part curtains slightly more so player can admire their dressed-up 3D puppet live
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.72, 0.65);
    }
    this.ui.showWardrobeModal(this.progress);
  }

  private closeWardrobe(): void {
    this.modalOpen = 'none';
    this.ui.hideWardrobeModal();
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.32, 0.65);
      this.ui.showTitle();
    } else if (this.modalOpenedFromBetweenActs) {
      this.modalOpenedFromBetweenActs = false;
      this.advanceToNextActOrVictory();
    }
  }

  public openSceneryDesigner(): void {
    if (this.photoModeActive) {
      this.exitPhotoMode();
    }
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
      this.modalOpenedFromBetweenActs = true;
    } else {
      this.modalOpenedFromBetweenActs = false;
    }
    this.modalOpen = 'scenery';
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.8, 0.65);
    }
    this.ui.showSceneryModal();
  }

  private closeSceneryDesigner(): void {
    this.modalOpen = 'none';
    this.ui.hideSceneryModal();
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.32, 0.65);
      this.ui.showTitle();
    } else if (this.modalOpenedFromBetweenActs) {
      this.modalOpenedFromBetweenActs = false;
      this.advanceToNextActOrVictory();
    }
  }

  private openGallery(): void {
    this.modalOpen = 'gallery';
    this.ui.showGalleryModal(this.keepsakes);
  }

  private closeGallery(): void {
    this.modalOpen = 'none';
    this.ui.hideGalleryModal();
    if (this.photoModeActive) {
      // Return cleanly to Photo Mode HUD
      return;
    }
    if (this.screen === 'title') {
      this.ui.showTitle();
    }
  }

  // =========================================================================
  // Pre-Show Theatre Atmosphere & Springy Puppet Rod Physics Helpers
  // =========================================================================

  private cancelPreShowCurtain(): void {
    this.preCurtainTimer = 0;
    this.preCurtainAction = null;
    this.audio.stopPreShowAmbience(0.25);
  }

  private schedulePreShowCurtainRise(beatSec: number, onRise: () => void): void {
    this.cancelPreShowCurtain();
    this.audio.playPreShowAmbience(beatSec + 0.55);
    this.preCurtainTimer = Math.max(0.05, beatSec);
    this.preCurtainAction = onRise;
  }

  private applyPuppetDragImpulse(p: ActivePuppet, deltaRot: number, precisionDamp = 0): void {
    const scale = 1 - precisionDamp * 0.82;
    const impulse = THREE.MathUtils.clamp(deltaRot * 4.4, -0.52, 0.52) * scale;
    p.swayVelZ += -impulse * 1.45;
    p.swayVelX += Math.abs(impulse) * 0.28 * (deltaRot >= 0 ? 1 : -1);
    p.bobVelY += Math.min(0.24, Math.abs(deltaRot) * 1.15) * scale;
    p.innerLagVelZ += impulse * 1.1;

    // Gentle air wake from spinning/dragging wooden puppets stirs the red velvet curtains
    const wakeStrength = Math.min(0.32, Math.abs(deltaRot) * 2.1) * scale;
    if (wakeStrength > 0.004) {
      this.stage.applyCurtainWindImpulse(Math.sign(deltaRot), 0.12, wakeStrength, p.baseX);
    }
  }

  private updatePuppetSpringPhysics(
    p: ActivePuppet,
    dt: number,
    precisionDamp: number,
    idleBobScale: number
  ): void {
    const kSwayZ = 28.0;
    const cSwayZ = 4.6 + precisionDamp * 9.5;
    p.swayVelZ += (-kSwayZ * p.swayZ - cSwayZ * p.swayVelZ) * dt;
    p.swayZ = THREE.MathUtils.clamp(p.swayZ + p.swayVelZ * dt, -0.14, 0.14);

    const kSwayX = 22.0;
    const cSwayX = 5.0 + precisionDamp * 8.5;
    p.swayVelX += (-kSwayX * p.swayX - cSwayX * p.swayVelX) * dt;
    p.swayX = THREE.MathUtils.clamp(p.swayX + p.swayVelX * dt, -0.08, 0.08);

    const kBob = 44.0;
    const cBob = 5.4 + precisionDamp * 10.5;
    p.bobVelY += (-kBob * p.bobY - cBob * p.bobVelY) * dt;
    p.bobY = THREE.MathUtils.clamp(p.bobY + p.bobVelY * dt, -0.075, 0.075);

    const kLag = 36.0;
    const cLag = 5.8 + precisionDamp * 8.5;
    p.innerLagVelZ += (-kLag * p.innerLagZ - cLag * p.innerLagVelZ) * dt;
    p.innerLagZ = THREE.MathUtils.clamp(p.innerLagZ + p.innerLagVelZ * dt, -0.09, 0.09);

    const idleBob = Math.sin(this.elapsedTime * 1.65 + p.phaseOffset) * 0.008 * idleBobScale;
    p.root.position.x = p.baseX + p.swayZ * 0.2;
    p.root.position.y = p.baseY + idleBob + p.bobY;
    p.root.rotation.z = p.swayZ;
    p.root.rotation.x = p.swayX;
    // Counter-tilt upper suspension wire slightly so top remains anchored toward overhead fly-rail
    p.wireGroup.rotation.z = -p.swayZ * 0.42;
    p.wireGroup.rotation.x = -p.swayX * 0.42;
    p.inner.rotation.z = p.innerLagZ;
  }

  private resetPuppetSprings(p: ActivePuppet): void {
    p.swayZ = 0;
    p.swayVelZ = 0;
    p.swayX = 0;
    p.swayVelX = 0;
    p.bobY = 0;
    p.bobVelY = 0;
    p.innerLagZ = 0;
    p.innerLagVelZ = 0;
    p.root.position.x = p.baseX;
    p.root.position.y = p.baseY;
    p.root.rotation.z = 0;
    p.root.rotation.x = 0;
    p.wireGroup.rotation.set(0, 0, 0);
    p.inner.rotation.z = 0;
  }

  // =========================================================================
  // Story Mode Generator: Studio, Live Recording & Automated Playback
  // =========================================================================

  public openStoryStudio(
    tab: 'create' | 'puzzles' | 'saved' = 'puzzles',
    editStory?: StoryPerformance
  ): void {
    if (this.photoModeActive) {
      this.exitPhotoMode();
    }
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
      this.modalOpenedFromBetweenActs = true;
    } else {
      this.modalOpenedFromBetweenActs = false;
    }
    this.stopActiveStoryAudio();
    this.cancelPreShowCurtain();
    this.storyMode = 'studio';
    this.modalOpen = 'story';
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.68, 0.65);
    }
    this.ui.showStoryStudioModal(
      this.savedStories,
      this.progress.completedIndices.length,
      tab,
      editStory,
      this.progress.bestTimesMs
    );
  }

  private closeStoryStudio(): void {
    this.stopActiveStoryAudio();
    this.modalOpen = 'none';
    this.storyMode = 'off';
    this.ui.hideStoryStudioModal();
    this.ui.hideStoryStageHud();

    // Restore puzzle level stage if we had loaded custom story puppets
    if (this.storyStageActive) {
      this.storyStageActive = false;
      this.stage.setGuideVisible(this.showGuide);
      this.loadLevel(this.levelIndex, false);
      this.stage.setSpotlightGel(this.spotlightGel, false);
    }

    if (this.screen === 'title') {
      this.stage.animateCurtains(0.32, 0.65);
      this.ui.showTitle();
    } else if (this.screen === 'playing') {
      this.ui.showPlaying();
      if (this.modalOpenedFromBetweenActs) {
        this.modalOpenedFromBetweenActs = false;
        this.advanceToNextActOrVictory();
      }
    }
  }

  private stopActiveStoryAudio(): void {
    this.voiceover.stopSpeech();
    this.voiceover.stopVoiceover();
    this.voiceover.cancelMicRecording();
  }

  public openPuppetWorkshop(): void {
    if (this.photoModeActive) {
      this.exitPhotoMode();
    }
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
      this.modalOpenedFromBetweenActs = true;
    } else if (this.modalOpen !== 'story') {
      this.modalOpenedFromBetweenActs = false;
    }
    this.modalOpen = 'workshop';
    this.ui.hideWorkshopStageBar();
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.62, 0.65);
    }
    this.ui.showWorkshopModal(this.customPuppets);
  }

  private closePuppetWorkshop(): void {
    this.modalOpen = 'none';
    this.ui.hideWorkshopModal();
    if (this.workshopStagePreviewActive) {
      this.exitWorkshopStagePreview();
      return;
    }
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.32, 0.65);
      this.ui.showTitle();
    } else if (this.modalOpenedFromBetweenActs) {
      this.modalOpenedFromBetweenActs = false;
      this.advanceToNextActOrVictory();
    }
  }

  private saveCustomPuppet(puppet: CustomPuppetDef): void {
    const idx = this.customPuppets.findIndex((p) => p.id === puppet.id);
    const copy: CustomPuppetDef = {
      ...puppet,
      parts: puppet.parts.map((part) => ({ ...part })),
    };
    if (idx >= 0) {
      this.customPuppets[idx] = copy;
    } else {
      this.customPuppets.unshift(copy);
    }
    this.customPuppets = this.customPuppets.slice(0, 16);
    saveCustomPuppets(this.customPuppets);
    this.ui.setCustomPuppets(this.customPuppets);
    this.audio.play('lock_chime', 1.08);
  }

  private deleteCustomPuppet(id: string): void {
    this.customPuppets = this.customPuppets.filter((p) => p.id !== id);
    saveCustomPuppets(this.customPuppets);
    this.ui.setCustomPuppets(this.customPuppets);
    this.audio.play('ui_click', 0.85);
  }

  public previewCustomPuppetOnStage(puppet: CustomPuppetDef): void {
    this.modalOpen = 'none';
    this.ui.hideWorkshopModal();
    this.clearPuppets();
    this.workshopStagePreviewActive = true;
    this.activePuppetIndex = 0;
    this.stage.setGuideVisible(false);
    this.stage.animateCurtains(1.0, 0.75);
    this.lightY = 1.32;
    this.lightVel = 0;
    this.stage.setLightHeight(this.lightY);

    const pDef = {
      id: `workshop_stage_${puppet.id}`,
      label: puppet.name,
      pivot: [0, 1.25, STAGE.PUPPET_Z] as [number, number, number],
      targetRotY: 0,
      startRotY: 0.25,
      parts: [],
      customParts: puppet.parts,
      customScale: 1.0,
    };
    const built = buildPuppetAssembly(pDef, 1.32, this.puppetMaterials);
    built.root.rotation.y = pDef.startRotY;
    this.stage.puppetContainer.add(built.root);
    this.puppets.push({
      id: pDef.id,
      root: built.root,
      inner: built.inner,
      wireGroup: built.wireGroup,
      ringIndicator: built.ringIndicator,
      hatSocket: built.hatSocket,
      scarfSocket: built.scarfSocket,
      scarfRig: null,
      wingLeftGroup: built.wingLeftGroup,
      wingRightGroup: built.wingRightGroup,
      wingFlap: built.wingFlap,
      wingPhase: 0,
      baseX: pDef.pivot[0],
      baseY: pDef.pivot[1],
      rotY: pDef.startRotY,
      targetRotY: 0,
      angVel: 0,
      phaseOffset: 0,
      swayZ: 0,
      swayVelZ: 0,
      swayX: 0,
      swayVelX: 0,
      bobY: 0,
      bobVelY: 0,
      innerLagZ: 0,
      innerLagVelZ: 0,
    });
    this.applyWardrobeToActivePuppets();
    this.ui.showWorkshopStageBar(puppet.name);
    this.audio.playClothSwoosh(0.65, 0);
  }

  private exitWorkshopStagePreview(): void {
    this.workshopStagePreviewActive = false;
    this.ui.hideWorkshopStageBar();
    this.stage.setGuideVisible(this.showGuide);
    this.loadLevel(this.levelIndex, false);
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.32, 0.65);
      this.ui.showTitle();
    } else if (this.screen === 'playing') {
      this.ui.showPlaying();
    }
  }

  public openMusicComposer(): void {
    if (this.photoModeActive) {
      this.exitPhotoMode();
    }
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
      this.modalOpenedFromBetweenActs = true;
    } else if (this.modalOpen !== 'story' && this.modalOpen !== 'curtain_call') {
      this.modalOpenedFromBetweenActs = false;
    }
    this.modalOpen = 'composer';
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.62, 0.65);
    }
    this.ui.showComposerModal(this.musicComposerState);
  }

  private closeMusicComposer(): void {
    this.audio.stopComposerPreview();
    this.modalOpen = 'none';
    this.ui.hideComposerModal();
    if (this.screen === 'title') {
      this.stage.animateCurtains(0.32, 0.65);
      this.ui.showTitle();
    } else if (this.modalOpenedFromBetweenActs) {
      this.modalOpenedFromBetweenActs = false;
      this.advanceToNextActOrVictory();
    }
  }

  private saveMusicComposition(comp: CustomMusicComposition): void {
    const copy = cloneComposition(comp);
    const idx = this.musicComposerState.compositions.findIndex((c) => c.id === copy.id);
    if (idx >= 0) {
      this.musicComposerState.compositions[idx] = copy;
    } else {
      this.musicComposerState.compositions.unshift(copy);
    }
    this.musicComposerState.compositions = this.musicComposerState.compositions.slice(0, 16);
    if (this.musicComposerState.activeCompositionId === copy.id) {
      this.audio.setActiveComposition(copy);
    }
    saveMusicComposerState(this.musicComposerState);
    this.ui.setMusicComposerState(this.musicComposerState);
    this.audio.play('lock_chime', 1.1);
  }

  private deleteMusicComposition(id: string): void {
    if (this.musicComposerState.compositions.length <= 1) return;
    this.musicComposerState.compositions = this.musicComposerState.compositions.filter(
      (c) => c.id !== id
    );
    if (this.musicComposerState.activeCompositionId === id) {
      this.musicComposerState.activeCompositionId = null;
      this.audio.setActiveComposition(null);
    }
    saveMusicComposerState(this.musicComposerState);
    this.ui.setMusicComposerState(this.musicComposerState);
    this.audio.play('ui_click', 0.86);
  }

  private setActiveMusicComposition(id: string | null): void {
    const found = id
      ? this.musicComposerState.compositions.find((c) => c.id === id) ?? null
      : null;
    this.musicComposerState.activeCompositionId = found ? found.id : null;
    this.audio.setActiveComposition(found);
    saveMusicComposerState(this.musicComposerState);
    this.ui.setMusicComposerState(this.musicComposerState);
    this.audio.play('ui_click', found ? 1.18 : 0.95);
  }

  private toggleComposerPreview(comp: CustomMusicComposition): void {
    if (this.audio.isComposerPreviewPlaying()) {
      this.audio.stopComposerPreview();
      this.ui.setComposerPreviewPlaying(false);
    } else {
      this.audio.startComposerPreview(comp, (step) => {
        this.ui.setComposerPlayhead(step);
      });
      this.ui.setComposerPreviewPlaying(true);
    }
  }

  private loadStoryCastOnStage(story: StoryPerformance): void {
    this.clearPuppets();
    this.storyStageActive = true;
    this.activePuppetIndex = 0;
    this.stage.setGuideVisible(false);
    this.stage.setSpotlightGel(story.spotlightGel, false);

    const defs = buildStoryPuppetDefs(story.puppets, this.customPuppets);
    const completedActs = this.progress.completedIndices.length;

    defs.forEach((pDef, idx) => {
      const built = buildPuppetAssembly(pDef, 1.32, this.puppetMaterials);
      built.root.rotation.y = pDef.startRotY;
      this.stage.puppetContainer.add(built.root);

      const puppetCfg = story.puppets[idx];
      let scarfRig: ScarfRig | null = null;
      if (puppetCfg) {
        if (isHatUnlocked(puppetCfg.hat, completedActs)) {
          const hatMesh = buildHatMesh(puppetCfg.hat);
          if (hatMesh) built.hatSocket.add(hatMesh);
        }
        if (isScarfUnlocked(puppetCfg.scarf, completedActs)) {
          scarfRig = buildScarfMesh(puppetCfg.scarf);
          if (scarfRig) built.scarfSocket.add(scarfRig.group);
        }
      }

      this.puppets.push({
        id: pDef.id,
        root: built.root,
        inner: built.inner,
        wireGroup: built.wireGroup,
        ringIndicator: built.ringIndicator,
        hatSocket: built.hatSocket,
        scarfSocket: built.scarfSocket,
        scarfRig,
        wingLeftGroup: built.wingLeftGroup,
        wingRightGroup: built.wingRightGroup,
        wingFlap: built.wingFlap,
        wingPhase: 0,
        baseX: pDef.pivot[0],
        baseY: pDef.pivot[1],
        rotY: pDef.startRotY,
        targetRotY: 0,
        angVel: 0,
        phaseOffset: idx * 2.1,
        swayZ: 0,
        swayVelZ: 0,
        swayX: 0,
        swayVelX: 0,
        bobY: 0,
        bobVelY: 0,
        innerLagZ: 0,
        innerLagVelZ: 0,
      });
    });

    this.lightY = 1.32;
    this.stage.setLightHeight(this.lightY);
    this.updatePuppetHighlights();
  }

  private async startStoryRecording(draft: StoryPerformance, useMic: boolean): Promise<void> {
    this.stopActiveStoryAudio();
    this.cancelPreShowCurtain();

    this.activeStory = {
      ...draft,
      cues: draft.cues.map((c) => ({ ...c })).sort((a, b) => a.timeSec - b.timeSec),
      keyframes: [],
      voiceoverDataUrl: null,
    };
    this.storyRecordedKeyframes = [];
    this.storyElapsedSec = 0;
    this.storyKeyframeAccum = 0;
    this.storyNextCueIndex = 0;
    this.storySubtitleHideTimer = 0;
    this.storyMicStatusText = useMic ? 'Starting microphone...' : 'Recording puppet motion & cues';

    this.modalOpen = 'none';
    this.storyMode = 'recording';
    this.loadStoryCastOnStage(this.activeStory);
    this.audio.playCurtainTransition();
    this.stage.animateCurtains(1.0, 0.75);
    this.ui.showStoryStageHud('recording', this.activeStory, this.storyMicStatusText);
    this.recordStoryKeyframeNow();

    if (useMic) {
      const micRes = await this.voiceover.startMicRecording();
      this.storyMicStatusText = micRes.message;
      if (this.storyMode === 'recording') {
        this.ui.updateStoryStageTime('recording', this.storyElapsedSec, 0, this.storyMicStatusText);
      }
    }
  }

  private recordStoryKeyframeNow(): void {
    if (!this.activeStory) return;
    this.storyRecordedKeyframes.push({
      t: Math.round(this.storyElapsedSec * 100) / 100,
      rots: this.puppets.map((p) => Math.round(p.rotY * 1000) / 1000),
      lightY: Math.round(this.lightY * 1000) / 1000,
      activePuppet: this.activePuppetIndex,
      gel: this.stage.getSpotlightGel(),
    });
  }

  private triggerNextRecordingCue(): void {
    if (this.storyMode !== 'recording' || !this.activeStory) return;
    if (this.storyNextCueIndex >= this.activeStory.cues.length) {
      this.ui.showStorySubtitle('Stage Manager', 'All scripted cues delivered! Click Stop & Save when ready.');
      this.storySubtitleHideTimer = 2.6;
      return;
    }
    const cue = this.activeStory.cues[this.storyNextCueIndex];
    cue.timeSec = Math.round(this.storyElapsedSec * 100) / 100;
    this.storyNextCueIndex++;
    this.ui.showStorySubtitle(cue.speaker, cue.text);
    this.storySubtitleHideTimer = 4.0;
    if (!this.voiceover.isMicRecording()) {
      this.voiceover.speakCue(cue.speaker, cue.text, this.activeStory.useTts, this.audio.isMuted());
    }
  }

  private async stopStoryRecording(save: boolean): Promise<void> {
    if (this.storyMode !== 'recording' || !this.activeStory) return;
    this.recordStoryKeyframeNow();
    const micDataUrl = save ? await this.voiceover.stopMicRecording() : null;
    if (!save) {
      this.voiceover.cancelMicRecording();
    }
    this.voiceover.stopSpeech();

    const finishedStory: StoryPerformance = {
      ...this.activeStory,
      createdIso: new Date().toISOString().slice(0, 10),
      durationSec: Math.max(3.5, Math.round(this.storyElapsedSec * 10) / 10),
      keyframes: this.storyRecordedKeyframes,
      voiceoverDataUrl: micDataUrl ?? this.activeStory.voiceoverDataUrl ?? null,
    };

    this.storyMode = 'studio';
    this.ui.hideStoryStageHud();

    if (save) {
      this.upsertSavedStory(finishedStory);
      this.openStoryStudio('saved', finishedStory);
      this.audio.play('lock_chime', 1.08);
    } else {
      this.openStoryStudio('create', this.activeStory);
    }
  }

  private upsertSavedStory(story: StoryPerformance): void {
    const clean: StoryPerformance = {
      ...story,
      keyframes:
        story.keyframes.length > 0
          ? story.keyframes
          : generateAutoKeyframes(story.puppets, story.spotlightGel, story.durationSec),
    };
    const existingIdx = this.savedStories.findIndex((s) => s.id === clean.id);
    if (existingIdx >= 0) {
      this.savedStories[existingIdx] = clean;
    } else {
      this.savedStories.unshift(clean);
    }
    this.savedStories = this.savedStories.slice(0, 16);
    saveStoryPerformances(this.savedStories);
    this.ui.renderSavedStories(this.savedStories);
  }

  private startStoryPlayback(story: StoryPerformance): void {
    this.stopActiveStoryAudio();
    this.cancelPreShowCurtain();

    const playable: StoryPerformance = {
      ...story,
      cues: story.cues.map((c) => ({ ...c })).sort((a, b) => a.timeSec - b.timeSec),
      keyframes:
        story.keyframes.length > 0
          ? story.keyframes
          : generateAutoKeyframes(story.puppets, story.spotlightGel, story.durationSec),
    };
    const lastCueTime =
      playable.cues.length > 0 ? playable.cues[playable.cues.length - 1].timeSec + 3.8 : 0;
    const lastKfTime =
      playable.keyframes.length > 0 ? playable.keyframes[playable.keyframes.length - 1].t : 0;
    playable.durationSec = Math.max(4.0, playable.durationSec, lastCueTime, lastKfTime);

    this.activeStory = playable;
    this.storyElapsedSec = 0;
    this.storyNextCueIndex = 0;
    this.storySubtitleHideTimer = 0;
    this.storyPlaybackPaused = false;
    this.storyPlaybackTtsEnabled = playable.useTts;
    this.storyPlaybackEnded = false;

    this.modalOpen = 'none';
    this.storyMode = 'playback';
    this.loadStoryCastOnStage(playable);

    // Apply initial pose immediately behind closed curtains
    const initSample = sampleStoryKeyframes(
      playable.keyframes,
      0,
      this.puppets.length,
      playable.spotlightGel
    );
    this.puppets.forEach((p, idx) => {
      p.rotY = initSample.rots[idx] ?? 0;
      p.root.rotation.y = p.rotY;
    });
    this.lightY = initSample.lightY;
    this.stage.setLightHeight(this.lightY);
    this.stage.setSpotlightGel(initSample.gel, true);

    // Close curtains & play Pre-Show Theatre Atmosphere before curtain rise!
    this.stage.animateCurtains(0.06, 0.3);
    this.ui.showStoryStageHud(
      'playback',
      playable,
      'Audience settling in... Curtains rising shortly'
    );

    this.schedulePreShowCurtainRise(1.15, () => {
      if (this.storyMode !== 'playback' || !this.activeStory) return;
      this.audio.playCurtainTransition();
      this.stage.animateCurtains(1.0, 1.0);
      const subLabel = this.activeStory.voiceoverDataUrl
        ? 'Playing recorded voiceover & subtitles'
        : this.storyPlaybackTtsEnabled
        ? 'Narrated with Web Speech & subtitles'
        : 'Subtitle theatrical playback';
      this.ui.updateStoryStageTime('playback', 0, this.activeStory.durationSec, subLabel);
      if (this.activeStory.voiceoverDataUrl) {
        this.voiceover.playVoiceover(this.activeStory.voiceoverDataUrl, this.audio.isMuted());
      }
    });
  }

  private exitStoryPlayback(): void {
    this.cancelPreShowCurtain();
    this.stopActiveStoryAudio();
    this.ui.hideStoryStageHud();
    if (this.storyPlaybackFromLobby) {
      this.storyPlaybackFromLobby = false;
      this.storyMode = 'off';
      this.openLobby('screenings', this.activeStory?.id);
    } else {
      this.openStoryStudio('saved');
    }
  }

  public enterPhotoMode(): void {
    if (this.photoModeActive) return;
    if (this.modalOpen !== 'none') {
      this.modalOpen = 'none';
      this.ui.hidePlaybillModal();
      this.ui.hideWardrobeModal();
      this.ui.hideSceneryModal();
      this.ui.hideGalleryModal();
      this.ui.hideStoryStudioModal();
      this.ui.hideLobbyModal();
      this.ui.hideGuestbookModal();
    }
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
      this.photoOpenedFromBetweenActs = true;
    } else {
      this.photoOpenedFromBetweenActs = false;
    }

    this.photoModeActive = true;
    this.isDragging = false;
    this.keysDown.clear();
    this.orbitControls.enabled = true;
    this.orbitControls.target.set(0, 1.22, -1.2);
    this.orbitControls.update();

    this.applyPhotoFilterUniforms();
    this.ui.updateGuestbookPodiumPrompt(false, 0, 0, false);
    this.ui.showPhotoMode(this.photoFilter, this.photoFrame, this.keepsakes.length);
  }

  public exitPhotoMode(): void {
    if (!this.photoModeActive) return;
    this.photoModeActive = false;
    this.orbitControls.enabled = false;
    this.photoFilterPass.uniforms.uStrength.value = 0.0;
    this.handleResize();
    this.ui.hidePhotoMode(this.screen === 'playing');
    if (this.screen === 'title') {
      this.ui.showTitle();
    } else if (this.photoOpenedFromBetweenActs) {
      this.photoOpenedFromBetweenActs = false;
      this.advanceToNextActOrVictory();
    }
  }

  public setPhotoFilter(filter: PhotoFilterId): void {
    this.photoFilter = filter;
    this.ui.setActivePhotoFilter(filter);
    if (this.photoModeActive) {
      this.applyPhotoFilterUniforms();
    }
  }

  public setPhotoFrame(frame: PhotoFrameId): void {
    this.photoFrame = frame;
    this.ui.setActivePhotoFrame(frame);
  }

  private applyPhotoFilterUniforms(): void {
    const idx = getPhotoFilterIndex(this.photoFilter);
    this.photoFilterPass.uniforms.uFilter.value = idx;
    this.photoFilterPass.uniforms.uStrength.value = idx === 0 ? 0.0 : 1.0;
  }

  private applyPhotoCameraPreset(presetId: string): void {
    const preset = PHOTO_CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    gsap.to(this.camera.position, {
      x: preset.position[0],
      y: preset.position[1],
      z: preset.position[2],
      duration: 0.55,
      ease: 'power2.out',
    });
    gsap.to(this.orbitControls.target, {
      x: preset.target[0],
      y: preset.target[1],
      z: preset.target[2],
      duration: 0.55,
      ease: 'power2.out',
    });
  }

  private snapKeepsake(): void {
    const cfg = this.getActiveLevelConfig();
    this.audio.playCameraShutter();
    // Render fresh WebGL frame with active filter before capture
    this.composer.render();
    const { fullDataUrl, thumbDataUrl } = captureKeepsakeFromCanvas(
      this.canvas,
      cfg.levelNumber,
      cfg.title,
      this.photoFrame
    );

    const filename = `silhouette-symphony-act-${String(cfg.levelNumber).padStart(2, '0')}.png`;
    triggerPngDownload(fullDataUrl, filename);

    const entry: KeepsakePhoto = {
      id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: thumbDataUrl,
      actNumber: cfg.levelNumber,
      actTitle: cfg.title,
      filter: this.photoFilter,
      dateIso: new Date().toISOString().slice(0, 10),
    };
    this.keepsakes = [entry, ...this.keepsakes].slice(0, 12);
    saveKeepsakes(this.keepsakes);
    this.ui.updatePhotoGalleryBadge(this.keepsakes.length);
    this.ui.triggerCameraFlash(`Keepsake saved · Act ${cfg.levelNumber}: ${cfg.title}`);
  }

  public async exportPostcard(): Promise<void> {
    const cfg = this.getActiveLevelConfig();
    this.audio.playCameraShutter();
    this.composer.render();
    const { thumbDataUrl, copiedToClipboard } = await exportShareablePostcard(
      this.canvas,
      cfg.levelNumber,
      cfg.title,
      this.photoFrame
    );

    const entry: KeepsakePhoto = {
      id: `postcard_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: thumbDataUrl,
      actNumber: cfg.levelNumber,
      actTitle: cfg.title,
      filter: this.photoFilter,
      dateIso: new Date().toISOString().slice(0, 10),
    };
    this.keepsakes = [entry, ...this.keepsakes].slice(0, 12);
    saveKeepsakes(this.keepsakes);
    this.ui.updatePhotoGalleryBadge(this.keepsakes.length);
    this.ui.triggerCameraFlash(
      copiedToClipboard
        ? `Postcard exported & copied · ${cfg.title}`
        : `Postcard PNG downloaded · ${cfg.title}`
    );
  }

  private bindUIEvents(): void {
    this.ui.on('start', (mode) => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.startNewShow(mode, 0);
    });

    this.ui.on('retry', async () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      if (this.screen === 'gameover' || this.screen === 'victory') {
        await requestInterstitialAdSafely({
          onAdStart: () => this.enterAdBreak(),
          onAdEnd: () => this.exitAdBreak(),
        });
      }
      this.startNewShow(this.mode, this.mode === 'time_attack' ? 0 : this.levelIndex);
    });

    this.ui.on('rewardTimeContinue', async () => {
      if (this.screen !== 'gameover' || this.rewardedContinueUsedThisAct) return;
      this.audio.unlock();
      this.audio.play('ui_click');
      this.ui.setEndRewardPending(true);
      const { earned, failed } = await requestRewardedAdSafely(YT_REWARD_EXTRA_TIME_ID, {
        onAdStart: () => this.enterAdBreak(),
        onAdEnd: () => this.exitAdBreak(),
      });
      this.ui.setEndRewardPending(false);
      if (earned) {
        this.rewardedContinueUsedThisAct = true;
        this.timeRemainingSec = 25;
        this.screen = 'playing';
        this.isLocked = false;
        this.holdTimer = 0;
        this.holdGraceTimer = 0;
        this.stage.setSpotlightUrgency(0);
        this.ui.showPlaying();
        this.ui.updateTimer(this.timeRemainingSec, this.mode);
        if (this.mode === 'time_attack') {
          this.ui.updateTimeAttackScore(this.timeAttackScore);
        }
        this.audio.playCurtainTransition();
        this.stage.animateCurtains(1.0, 0.78);
        this.timer.reset();
      } else {
        this.ui.hideEndRewardOption(
          failed
            ? 'Encore ad unavailable right now. Take a bow and retry!'
            : 'Ad closed before reward — take a bow and retry!'
        );
      }
    });

    this.ui.on('menu', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.returnToTitle();
    });

    this.ui.on('toggleGuide', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.showGuide = !this.showGuide;
      this.stage.setGuideVisible(this.showGuide);
      this.ui.setGuideActive(this.showGuide);
      this.persistSettings();
    });

    this.ui.on('toggleMute', () => {
      this.audio.unlock();
      if (!this.ytAudioEnabled) {
        // YouTube system audio is disabled; stay muted
        this.applyEffectiveAudioMute();
        return;
      }
      this.userMuted = !this.userMuted;
      this.applyEffectiveAudioMute();
      if (!this.userMuted) this.audio.play('ui_click');
      this.persistSettings();
    });

    this.ui.on('toggleQuality', () => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.15);
      const next: GraphicsQuality = this.graphicsQuality === 'ultra' ? 'high' : 'ultra';
      this.setGraphicsQuality(next);
      this.persistSettings();
    });

    this.ui.on('shadowSoftnessChange', (softness, commit) => {
      this.audio.unlock();
      if (commit) {
        this.audio.play('ui_click', 0.95 + softness * 0.25);
      }
      this.setShadowSoftness(softness, commit);
    });

    this.ui.on('selectPuppet', (idx) => {
      this.audio.unlock();
      this.selectPuppet(idx);
    });

    this.ui.on('selectGel', (gel) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.12);
      this.setSpotlightGel(gel, false);
      this.persistSettings();
    });

    this.ui.on('selectVignette', (frame) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.04);
      this.setVignetteFrame(frame, true);
    });

    this.ui.on('openWorkshop', () => {
      this.audio.unlock();
      this.audio.playClothSwoosh(0.55, 0);
      this.openPuppetWorkshop();
    });

    this.ui.on('closeWorkshop', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.closePuppetWorkshop();
    });

    this.ui.on('workshopSavePuppet', (puppet) => {
      this.audio.unlock();
      this.saveCustomPuppet(puppet);
    });

    this.ui.on('workshopDeletePuppet', (id) => {
      this.audio.unlock();
      this.deleteCustomPuppet(id);
    });

    this.ui.on('workshopPreviewOnStage', (puppet) => {
      this.audio.unlock();
      this.previewCustomPuppetOnStage(puppet);
    });

    this.ui.on('workshopExitStagePreview', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.exitWorkshopStagePreview();
    });

    this.ui.on('workshopUseInStory', (puppet) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.12);
      this.modalOpen = 'none';
      this.ui.hideWorkshopModal();
      this.ui.addCustomPuppetToStoryDraft(puppet);
      this.openStoryStudio('create');
    });

    this.ui.on('workshopCastInAct5', (puppet) => {
      this.audio.unlock();
      this.audio.play('lock_chime', 1.12);
      this.modalOpen = 'none';
      this.ui.hideWorkshopModal();
      this.launchStoryAct5Finale(puppet.id);
    });

    this.ui.on('workshopPartSfx', () => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.16);
      this.audio.playWoodCreak(0.85, Math.random() * Math.PI * 2);
    });

    this.ui.on('openComposer', () => {
      this.audio.unlock();
      this.audio.playClothSwoosh(0.55, 0);
      this.openMusicComposer();
    });

    this.ui.on('closeComposer', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.closeMusicComposer();
    });

    this.ui.on('composerSave', (comp) => {
      this.audio.unlock();
      this.saveMusicComposition(comp);
    });

    this.ui.on('composerDelete', (id) => {
      this.audio.unlock();
      this.deleteMusicComposition(id);
    });

    this.ui.on('composerSetActive', (id) => {
      this.audio.unlock();
      this.setActiveMusicComposition(id);
    });

    this.ui.on('composerPreviewToggle', (comp) => {
      this.audio.unlock();
      this.toggleComposerPreview(comp);
    });

    this.ui.on('composerLiveUpdate', (comp) => {
      this.audio.updateComposerPreviewLive(comp);
    });

    this.ui.on('composerPreviewNote', (trackId, scaleId, pitchIdx) => {
      this.audio.unlock();
      this.audio.previewComposerNote(trackId, scaleId, pitchIdx);
    });

    this.ui.on('composerTestStinger', (presetId) => {
      this.audio.unlock();
      this.audio.previewDynamicStinger(presetId, 1.0);
    });

    this.ui.on('curtainCallReplay', () => {
      this.audio.unlock();
      this.modalOpen = 'none';
      this.launchStoryAct5Finale(this.storyCustomPuppetId);
    });

    this.ui.on('curtainCallPhoto', () => {
      this.audio.unlock();
      this.modalOpen = 'none';
      this.enterPhotoMode();
    });

    this.ui.on('curtainCallStory', () => {
      this.audio.unlock();
      this.modalOpen = 'none';
      this.activeStoryPuzzle = null;
      this.openStoryStudio('puzzles');
    });

    this.ui.on('openLeaderboard', async () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      const [timedEntries, taEntries] = await Promise.all([
        loadLeaderboard(),
        loadTimeAttackLeaderboard(),
      ]);
      this.ui.showLeaderboardModal(timedEntries, taEntries, 'time_attack');
    });

    this.ui.on('openPlaybill', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.openPlaybill();
    });

    this.ui.on('closePlaybill', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.closePlaybill();
    });

    this.ui.on('selectLevel', (lvlIdx) => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.modalOpen = 'none';
      this.ui.hidePlaybillModal();
      this.startNewShow(this.screen === 'playing' ? this.mode : 'relaxed', lvlIdx);
    });

    this.ui.on('openWardrobe', () => {
      this.audio.unlock();
      this.audio.playClothSwoosh(0.6, 0.2);
      this.openWardrobe();
    });

    this.ui.on('closeWardrobe', () => {
      this.audio.unlock();
      this.audio.playClothSwoosh(0.5, -0.2);
      this.closeWardrobe();
    });

    this.ui.on('equipHat', (hat) => {
      this.audio.unlock();
      this.equipHat(hat);
    });

    this.ui.on('equipScarf', (scarf) => {
      this.audio.unlock();
      this.equipScarf(scarf);
    });

    this.ui.on('toggleInstrument', (inst) => {
      this.audio.unlock();
      this.toggleInstrument(inst);
    });

    this.ui.on('testFoleyProp', (inst) => {
      this.audio.unlock();
      this.testFoleyProp(inst);
    });

    this.ui.on('launchStoryPuzzle', (puzzleId, customPuppetId) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.12);
      this.launchStoryPuzzle(puzzleId, customPuppetId ?? null);
    });

    this.ui.on('openLobby', () => {
      this.audio.unlock();
      this.audio.playClothSwoosh(0.55, 0);
      this.openLobby('wall');
    });

    this.ui.on('closeLobby', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.closeLobby();
    });

    this.ui.on('lobbySavePoster', (poster, hangSlotIndex) => {
      this.audio.unlock();
      this.audio.play('lock_chime', 1.12);
      this.saveLobbyPoster(poster, hangSlotIndex);
    });

    this.ui.on('lobbyAssignWallSlot', (slotIndex, posterId) => {
      this.audio.unlock();
      this.audio.playCutoutPlace();
      this.assignLobbyWallSlot(slotIndex, posterId);
    });

    this.ui.on('lobbyFeaturePoster', (posterId) => {
      this.audio.unlock();
      this.audio.play('lock_chime', 1.18);
      this.featureLobbyPoster(posterId);
    });

    this.ui.on('lobbyDeletePoster', (posterId) => {
      this.audio.unlock();
      this.audio.play('ui_click', 0.88);
      this.deleteLobbyPoster(posterId);
    });

    this.ui.on('lobbyPosterSfx', (kind) => {
      this.audio.unlock();
      if (kind === 'stamp') {
        this.audio.playCutoutPlace();
      } else {
        this.audio.playBrushStroke();
      }
    });

    this.ui.on('openGuestbook', () => {
      this.audio.unlock();
      this.openGuestbook();
    });

    this.ui.on('closeGuestbook', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.closeGuestbook();
    });

    this.ui.on('guestbookSubmit', (payload) => {
      this.audio.unlock();
      this.submitGuestbookEntry(payload);
    });

    this.ui.on('guestbookStampSelect', () => {
      this.audio.unlock();
      this.audio.playCutoutPlace();
    });

    this.ui.on('guestbookPageTurn', () => {
      this.audio.unlock();
      this.audio.playPageTurn();
    });

    this.ui.on('openScenery', () => {
      this.audio.unlock();
      this.audio.playClothSwoosh(0.6, -0.2);
      this.openSceneryDesigner();
    });

    this.ui.on('closeScenery', () => {
      this.audio.unlock();
      this.audio.playClothSwoosh(0.5, 0.2);
      this.closeSceneryDesigner();
    });

    this.ui.on('sceneryChanged', (data) => {
      this.scenery = data;
      this.stage.applyCustomScenery(data);
      saveScenery(data);
    });

    this.ui.on('sceneryBrushSfx', () => {
      this.audio.unlock();
      this.audio.playBrushStroke();
    });

    this.ui.on('sceneryCutoutSfx', () => {
      this.audio.unlock();
      this.audio.playCutoutPlace();
    });

    this.ui.on('enterPhotoMode', () => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.15);
      this.enterPhotoMode();
    });

    this.ui.on('exitPhotoMode', () => {
      this.audio.unlock();
      this.audio.play('ui_click', 0.92);
      this.exitPhotoMode();
    });

    this.ui.on('selectPhotoFilter', (filter) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.1);
      this.setPhotoFilter(filter);
    });

    this.ui.on('selectPhotoFrame', (frame) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.06);
      this.setPhotoFrame(frame);
    });

    this.ui.on('selectPhotoAngle', (presetId) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.05);
      this.applyPhotoCameraPreset(presetId);
    });

    this.ui.on('snapKeepsake', () => {
      this.audio.unlock();
      this.snapKeepsake();
    });

    this.ui.on('exportPostcard', () => {
      this.audio.unlock();
      this.exportPostcard();
    });

    this.ui.on('openGallery', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.openGallery();
    });

    this.ui.on('closeGallery', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.closeGallery();
    });

    this.ui.on('deleteKeepsake', (id) => {
      this.audio.unlock();
      this.audio.play('ui_click', 0.9);
      this.keepsakes = this.keepsakes.filter((p) => p.id !== id);
      saveKeepsakes(this.keepsakes);
      this.ui.renderGallery(this.keepsakes);
    });

    this.ui.on('saveScore', async (initials) => {
      this.audio.unlock();
      this.audio.play('lock_chime', 1.1);
      if (this.mode === 'time_attack') {
        const updated = await saveTimeAttackLeaderboardEntry(
          initials,
          this.timeAttackScore,
          this.totalSolveTimeMs,
          this.solvedCount
        );
        this.ui.updateEndTimeAttackLeaderboard(updated, Math.round(this.timeAttackScore));
      } else {
        const updated = await saveLeaderboardEntry(initials, this.totalSolveTimeMs);
        this.ui.updateEndLeaderboard(updated, Math.round(this.totalSolveTimeMs));
      }
    });

    // Story Mode Generator events
    this.ui.on('openStoryStudio', () => {
      this.audio.unlock();
      this.audio.playClothSwoosh(0.6, 0);
      this.openStoryStudio('puzzles');
    });

    this.ui.on('closeStoryStudio', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.closeStoryStudio();
    });

    this.ui.on('storyRecordLive', (draft, useMic) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.15);
      this.startStoryRecording(draft, useMic);
    });

    this.ui.on('storyPreview', (draft) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.08);
      this.startStoryPlayback(draft);
    });

    this.ui.on('storySaveDraft', (draft) => {
      this.audio.unlock();
      this.audio.play('lock_chime', 1.12);
      this.upsertSavedStory(draft);
      this.ui.setStoryStudioTab('saved');
    });

    this.ui.on('storyShareDraft', (draft) => {
      this.audio.unlock();
      this.shareStoryToLobby(draft);
    });

    this.ui.on('storyPlaySaved', (id) => {
      this.audio.unlock();
      this.storyPlaybackFromLobby = false;
      const found = this.savedStories.find((s) => s.id === id);
      if (found) {
        this.startStoryPlayback(found);
      }
    });

    this.ui.on('storyShareSaved', (id) => {
      this.audio.unlock();
      const found = this.savedStories.find((s) => s.id === id);
      if (found) {
        this.shareStoryToLobby(found);
      }
    });

    this.ui.on('storyShareActive', () => {
      this.audio.unlock();
      if (this.activeStory) {
        this.shareStoryToLobby(this.activeStory);
      }
    });

    this.ui.on('lobbyApplaudStory', (storyId) => {
      this.audio.unlock();
      this.applaudCommunityStory(storyId);
    });

    this.ui.on('lobbyWatchOnStage', (story) => {
      this.audio.unlock();
      this.ui.hideLobbyModal();
      this.modalOpen = 'none';
      this.storyPlaybackFromLobby = true;
      this.startStoryPlayback(story);
    });

    this.ui.on('lobbyScreeningCue', (speaker, text, ttsEnabled) => {
      if (ttsEnabled && !this.audio.isMuted()) {
        this.voiceover.speakCue(speaker, text, true, this.audio.isMuted());
      }
    });

    this.ui.on('lobbyScreeningFinish', () => {
      this.audio.play('lock_chime', 1.05);
    });

    this.ui.on('storyDeleteSaved', (id) => {
      this.audio.unlock();
      this.audio.play('ui_click', 0.88);
      this.savedStories = this.savedStories.filter((s) => s.id !== id);
      saveStoryPerformances(this.savedStories);
      this.ui.renderSavedStories(this.savedStories);
    });

    this.ui.on('storyTriggerNextCue', () => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.14);
      this.triggerNextRecordingCue();
    });

    this.ui.on('storyStopRecording', () => {
      this.audio.unlock();
      this.stopStoryRecording(true);
    });

    this.ui.on('storyCancelRecording', () => {
      this.audio.unlock();
      this.audio.play('ui_click', 0.9);
      this.stopStoryRecording(false);
    });

    this.ui.on('storyTogglePause', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      if (this.storyMode !== 'playback') return;
      this.storyPlaybackPaused = !this.storyPlaybackPaused;
      this.ui.setStoryPlaybackPaused(this.storyPlaybackPaused);
      if (this.storyPlaybackPaused) {
        this.voiceover.pauseVoiceover();
        this.voiceover.stopSpeech();
      } else {
        this.voiceover.resumeVoiceover(this.audio.isMuted());
      }
    });

    this.ui.on('storyRestartPlayback', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      if (this.activeStory) {
        this.startStoryPlayback(this.activeStory);
      }
    });

    this.ui.on('storyToggleTts', () => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.06);
      this.storyPlaybackTtsEnabled = !this.storyPlaybackTtsEnabled;
      this.ui.setStoryPlaybackTts(this.storyPlaybackTtsEnabled);
      if (!this.storyPlaybackTtsEnabled) {
        this.voiceover.stopSpeech();
      }
    });

    this.ui.on('storyExitPlayback', () => {
      this.audio.unlock();
      this.audio.play('ui_click');
      this.exitStoryPlayback();
    });

    this.ui.on('storySelectGel', (gel) => {
      this.audio.unlock();
      this.audio.play('ui_click', 1.12);
      this.stage.setSpotlightGel(gel, false);
      this.ui.setStoryStageGel(gel);
      if (this.storyMode === 'recording') {
        this.recordStoryKeyframeNow();
      }
    });
  }

  private isStageInteractive(): boolean {
    if (this.photoModeActive || this.modalOpen !== 'none') return false;
    if (this.workshopStagePreviewActive) return true;
    if (this.storyMode === 'recording') return true;
    if (this.storyMode !== 'off') return false;
    return this.screen === 'playing' && !this.isLocked;
  }

  private hitTestGuestbookPodium(clientX: number, clientY: number): boolean {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.stage.guestbookPodiumGroup, true);
    return hits.some((h) => Boolean(h.object.userData?.isGuestbookPodium));
  }

  private bindInputEvents(): void {
    const onPointerDown = (e: PointerEvent) => {
      const canInteractGuestbook =
        !this.photoModeActive &&
        this.modalOpen === 'none' &&
        this.storyMode === 'off' &&
        (this.screen === 'playing' || this.screen === 'title');

      if (canInteractGuestbook && this.hitTestGuestbookPodium(e.clientX, e.clientY)) {
        this.audio.unlock();
        this.openGuestbook();
        return;
      }

      const canTapInstruments =
        !this.photoModeActive &&
        (this.modalOpen === 'none' || this.modalOpen === 'wardrobe') &&
        (this.screen === 'playing' ||
          this.storyMode === 'recording' ||
          this.storyMode === 'playback' ||
          this.modalOpen === 'wardrobe');

      if (canTapInstruments) {
        this.audio.unlock();
        if (this.tryTriggerInstrumentAtPointer(e.clientX, e.clientY)) {
          return;
        }
      }

      if (!this.isStageInteractive()) return;
      this.audio.unlock();
      this.isDragging = true;
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      this.totalDragDist = 0;
      this.canvas.setPointerCapture(e.pointerId);

      // Gentle tactile bob impulse when grabbing the puppet rod
      const active = this.puppets[this.activePuppetIndex];
      if (active) {
        const cfg = this.getActiveLevelConfig();
        const nearLock =
          this.storyMode === 'off'
            ? THREE.MathUtils.clamp((this.matchPercent - (cfg.matchThreshold - 14)) / 12, 0, 1)
            : 0;
        active.bobVelY -= 0.14 * (1 - nearLock * 0.85);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      // Subtle theatrical camera parallax tracking
      this.pointerNdcX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.pointerNdcY = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;

      if (
        !this.isDragging &&
        !this.photoModeActive &&
        this.modalOpen === 'none' &&
        this.storyMode === 'off' &&
        (this.screen === 'playing' || this.screen === 'title')
      ) {
        const hovered = this.hitTestGuestbookPodium(e.clientX, e.clientY);
        if (hovered !== this.isHoveringGuestbookPodium) {
          this.isHoveringGuestbookPodium = hovered;
          this.stage.setGuestbookHover(hovered);
          this.canvas.style.cursor = hovered ? 'pointer' : '';
        }
      } else if (this.isHoveringGuestbookPodium) {
        this.isHoveringGuestbookPodium = false;
        this.stage.setGuestbookHover(false);
        this.canvas.style.cursor = '';
      }

      if (!this.isDragging || !this.isStageInteractive()) return;
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      this.totalDragDist += Math.hypot(dx, dy);

      const cfg = this.getActiveLevelConfig();
      const isPuzzle = this.storyMode === 'off';
      const precisionScale =
        isPuzzle && this.matchPercent >= cfg.matchThreshold - 6 ? 0.72 : 1.0;
      const precisionDamp = isPuzzle
        ? THREE.MathUtils.clamp((this.matchPercent - (cfg.matchThreshold - 14)) / 12, 0, 1)
        : 0;

      const active = this.puppets[this.activePuppetIndex];
      if (active && Math.abs(dx) > 0.15) {
        const deltaRot = dx * 0.0082 * precisionScale;
        active.rotY += deltaRot;
        active.angVel = deltaRot * 42;
        this.applyPuppetDragImpulse(active, deltaRot, precisionDamp);
        const pan = THREE.MathUtils.clamp(active.baseX * 0.65, -0.65, 0.65);
        this.audio.playWoodCreak(active.angVel, active.rotY);

        // Subtle wooden floorboard flex as puppeteer shifts across sustained drags
        this.floorboardShiftAccum += Math.abs(deltaRot);
        if (this.floorboardShiftAccum > 0.18) {
          this.floorboardShiftAccum = 0;
          this.audio.playFloorboardCreak(
            0.38 + Math.min(0.52, Math.abs(active.angVel) * 0.16),
            pan
          );
        }

        // Rattling backstage prop chains on brisk puppet rotation
        if (Math.abs(active.angVel) > 1.3) {
          this.audio.playPropChainRattle(Math.abs(active.angVel), pan);
        }
      }

      if (Math.abs(dy) > 0.15) {
        const deltaLight = -dy * 0.0044 * precisionScale;
        this.lightY = THREE.MathUtils.clamp(
          this.lightY + deltaLight,
          STAGE.LIGHT_Y_MIN,
          STAGE.LIGHT_Y_MAX
        );
        this.lightVel = deltaLight * 42;
        this.stage.setLightHeight(this.lightY);
        this.audio.playLightWhoosh();

        // Rattling rigging chains when hauling vertical spotlight carriage
        if (Math.abs(this.lightVel) > 0.32) {
          this.audio.playPropChainRattle(Math.abs(this.lightVel) * 1.45, 0);
        }

        // Subtle floorboard creak when shifting spotlight height
        this.floorboardShiftAccum += Math.abs(deltaLight) * 0.85;
        if (this.floorboardShiftAccum > 0.18) {
          this.floorboardShiftAccum = 0;
          this.audio.playFloorboardCreak(0.44, 0);
        }

        // Gentle wind chimes when spotlight brushes upper/lower stage rail edges
        const atEdge =
          this.lightY <= STAGE.LIGHT_Y_MIN + 0.05 || this.lightY >= STAGE.LIGHT_Y_MAX - 0.05;
        if (atEdge && !this.wasAtLightEdge) {
          this.wasAtLightEdge = true;
          this.audio.playGentleWindChimes(0.55, 0);
        } else if (!atEdge) {
          this.wasAtLightEdge = false;
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }

      // Delicate wind chimes when releasing puppet near silhouette alignment
      if (this.totalDragDist >= 10 && this.storyMode === 'off' && !this.isLocked) {
        const cfg = this.getActiveLevelConfig();
        if (this.matchPercent >= cfg.matchThreshold - 15) {
          const active = this.puppets[this.activePuppetIndex];
          const pan = active ? THREE.MathUtils.clamp(active.baseX * 0.6, -0.6, 0.6) : 0;
          this.audio.playGentleWindChimes(0.68, pan);
        }
      }

      // Tap / Click on a puppet in multi-object levels or Story Recording switches selection
      if (
        this.totalDragDist < 10 &&
        this.puppets.length > 1 &&
        (this.screen === 'playing' || this.storyMode === 'recording')
      ) {
        const rect = this.canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        this.raycaster.setFromCamera(ndc, this.camera);
        const hits = this.raycaster.intersectObjects(this.stage.puppetContainer.children, true);
        for (const hit of hits) {
          const pid = hit.object.userData?.puppetId as string | undefined;
          if (pid) {
            const idx = this.puppets.findIndex((p) => p.id === pid);
            if (idx >= 0) {
              this.selectPuppet(idx);
              break;
            }
          }
        }
      }
    };

    this.canvas.addEventListener('pointerdown', onPointerDown);
    this.canvas.addEventListener('pointermove', onPointerMove);
    this.canvas.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('pointercancel', onPointerUp);

    window.addEventListener('keydown', (e) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';

      if (e.code === 'Escape') {
        if (this.ui.isSettingsDrawerOpen()) {
          this.ui.closeSettingsDrawer();
          return;
        }
        if (this.modalOpen !== 'none') {
          if (this.modalOpen === 'playbill') this.closePlaybill();
          else if (this.modalOpen === 'wardrobe') this.closeWardrobe();
          else if (this.modalOpen === 'scenery') this.closeSceneryDesigner();
          else if (this.modalOpen === 'gallery') this.closeGallery();
          else if (this.modalOpen === 'story') this.closeStoryStudio();
          else if (this.modalOpen === 'lobby') this.closeLobby();
          else if (this.modalOpen === 'guestbook') this.closeGuestbook();
          return;
        }
        if (this.storyMode === 'playback') {
          this.exitStoryPlayback();
          return;
        }
        if (this.storyMode === 'recording') {
          this.stopStoryRecording(false);
          return;
        }
        if (this.photoModeActive) {
          this.exitPhotoMode();
          return;
        }
      }

      if (isTyping) return;

      // Photo Mode shortcuts (P toggles Photo Mode during play; H hides/shows Photo UI)
      if (e.code === 'KeyP' && this.modalOpen === 'none' && this.screen === 'playing' && this.storyMode === 'off') {
        this.audio.unlock();
        if (this.photoModeActive) this.exitPhotoMode();
        else this.enterPhotoMode();
        return;
      }
      if (e.code === 'KeyH' && this.photoModeActive && this.modalOpen === 'none') {
        this.ui.togglePhotoChromeHidden();
        return;
      }

      if (!this.isStageInteractive()) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }
      this.keysDown.add(e.code);

      if ((e.code === 'Tab' || e.code === 'Space') && this.puppets.length > 1) {
        this.audio.unlock();
        this.selectPuppet((this.activePuppetIndex + 1) % this.puppets.length);
      } else if (e.code === 'Digit1' && this.puppets.length >= 1) {
        this.selectPuppet(0);
      } else if (e.code === 'Digit2' && this.puppets.length >= 2) {
        this.selectPuppet(1);
      } else if (e.code === 'Digit3' && this.puppets.length >= 3) {
        this.selectPuppet(2);
      } else if (e.code === 'KeyL') {
        this.audio.unlock();
        this.audio.play('ui_click', 1.12);
        if (this.storyMode === 'recording') {
          const cur = this.stage.getSpotlightGel();
          const next = SPOTLIGHT_GEL_ORDER[(SPOTLIGHT_GEL_ORDER.indexOf(cur) + 1) % SPOTLIGHT_GEL_ORDER.length];
          this.stage.setSpotlightGel(next, false);
          this.ui.setStoryStageGel(next);
          this.recordStoryKeyframeNow();
        } else {
          this.cycleSpotlightGel();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / Math.max(1, h);

    this.camera.aspect = aspect;
    if (aspect < 1.0) {
      this.camera.fov = 56;
      this.baseCameraZ = 6.45;
    } else if (aspect < 1.35) {
      this.camera.fov = 46;
      this.baseCameraZ = 5.55;
    } else {
      this.camera.fov = 42;
      this.baseCameraZ = 5.05;
    }
    if (!this.photoModeActive) {
      this.camera.position.set(0, aspect < 1.35 ? 1.24 : 1.25, this.baseCameraZ);
      this.camera.lookAt(0, 1.22, -1.8);
    }
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }

  public startNewShow(mode: GameMode, startLevelIndex = 0): void {
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
    }
    this.cancelPreShowCurtain();
    this.stopActiveStoryAudio();
    this.storyMode = 'off';
    this.storyStageActive = false;
    this.ui.hideStoryStudioModal();
    this.ui.hideStoryStageHud();

    if (this.photoModeActive) {
      this.photoModeActive = false;
      this.orbitControls.enabled = false;
      this.photoFilterPass.uniforms.uStrength.value = 0.0;
      this.handleResize();
    }
    this.mode = mode;
    this.screen = 'playing';
    this.modalOpen = 'none';
    this.levelIndex = startLevelIndex;
    this.timeAttackStageIndex = 0;
    this.timeAttackScore = 0;
    this.obstacleOccluding = false;
    this.totalSolveTimeMs = 0;
    this.solvedCount = 0;
    this.stage.setSpotlightUrgency(0);
    this.ui.updateTimeAttackScore(0);
    this.ui.setObstacleAlertVisible(false);

    this.ui.showPlaying();
    this.stage.setGuideVisible(this.showGuide);
    this.stage.setSpotlightGel(this.spotlightGel, true);
    if (mode === 'time_attack') {
      this.loadTimeAttackStage(0);
    } else {
      this.loadLevel(startLevelIndex, true);
    }

    // Brief theatrical pre-show ambience (audience murmurs, program rustling, seat creaks)
    // while curtains settle before rising smoothly
    this.stage.animateCurtains(0.08, 0.25);
    this.schedulePreShowCurtainRise(0.75, () => {
      if (this.screen !== 'playing' || this.storyMode !== 'off') return;
      this.audio.playCurtainTransition();
      this.stage.animateCurtains(1.0, 0.95);
    });
  }

  private returnToTitle(): void {
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
    }
    this.cancelPreShowCurtain();
    this.stopActiveStoryAudio();
    this.storyMode = 'off';
    this.ui.hideStoryStudioModal();
    this.ui.hideStoryStageHud();
    this.clearObstacles();
    this.stage.setSpotlightUrgency(0);
    this.ui.setObstacleAlertVisible(false);

    if (this.storyStageActive) {
      this.storyStageActive = false;
      this.stage.setGuideVisible(this.showGuide);
      this.loadLevel(this.levelIndex, false);
      this.stage.setSpotlightGel(this.spotlightGel, false);
    }

    if (this.photoModeActive) {
      this.photoModeActive = false;
      this.orbitControls.enabled = false;
      this.photoFilterPass.uniforms.uStrength.value = 0.0;
      this.handleResize();
    }
    this.screen = 'title';
    this.modalOpen = 'none';
    this.audio.playCurtainTransition();
    this.stage.animateCurtains(0.32, 0.85);
    this.ui.showTitle();
  }

  private clearObstacles(): void {
    while (this.stage.obstacleContainer.children.length > 0) {
      this.stage.obstacleContainer.remove(this.stage.obstacleContainer.children[0]);
    }
    this.timeAttackObstacles = [];
    this.obstacleOccluding = false;
  }

  private clearPuppets(): void {
    while (this.stage.puppetContainer.children.length > 0) {
      this.stage.puppetContainer.remove(this.stage.puppetContainer.children[0]);
    }
    this.puppets = [];
    this.movingPieces = [];
    this.clearObstacles();
  }

  private loadTimeAttackStage(stageIdx: number): void {
    const safeStage = Math.max(0, Math.min(TIME_ATTACK_GAUNTLET.length - 1, stageIdx));
    this.timeAttackStageIndex = safeStage;
    const spec = TIME_ATTACK_GAUNTLET[safeStage];
    const baseLvl = LEVELS[spec.levelIndex] ?? LEVELS[0];
    this.activeStoryPuzzle = null;
    this.storyCustomPuppetId = null;
    this.levelIndex = spec.levelIndex;

    const stageCfg: LevelConfig = {
      ...baseLvl,
      timeLimitSec: spec.timeLimitSec,
    };

    this.stage.setSpotlightUrgency(0);
    this.loadLevelConfig(stageCfg, true);

    // Spawn Time Attack moving shadow obstacles AFTER target mask capture so target silhouette stays 100% clean
    this.clearObstacles();
    for (const obsDef of spec.obstacles) {
      const built = buildTimeAttackObstacle(obsDef);
      updateTimeAttackObstacle(built, 0);
      this.stage.obstacleContainer.add(built.group);
      this.timeAttackObstacles.push(built);
    }

    this.ui.updateLevelMeta(stageCfg, safeStage, TIME_ATTACK_GAUNTLET.length, 'time_attack');
    this.ui.updateTimeAttackScore(this.timeAttackScore);
    this.ui.updateTimer(this.timeRemainingSec, 'time_attack');
    this.recomputeMatchNow();
    this.displayMatchPercent = this.matchPercent;
    this.ui.updateMatch(this.displayMatchPercent, 0, false);
  }

  private getActiveLevelConfig(): LevelConfig {
    return this.activeStoryPuzzle ?? LEVELS[this.levelIndex];
  }

  public launchStoryAct5Finale(customPuppetId: string | null = null): void {
    this.launchStoryPuzzle('story_puzzle_grand_symphony', customPuppetId);
  }

  public launchStoryPuzzle(puzzleId: string, customPuppetId: string | null = null): void {
    const baseAct = STORY_PUZZLE_ACTS.find((a) => a.id === puzzleId) ?? STORY_PUZZLE_ACTS[0];
    if (!baseAct) return;
    this.stopActiveStoryAudio();
    this.cancelPreShowCurtain();
    if (this.pendingNextActTimeout !== null) {
      window.clearTimeout(this.pendingNextActTimeout);
      this.pendingNextActTimeout = null;
    }
    this.modalOpen = 'none';
    this.storyMode = 'off';
    this.storyStageActive = false;
    this.storyCustomPuppetId = customPuppetId;

    // If a custom Workshop puppet is chosen as guest star, substitute it into the center/lead slot!
    const customMatch = customPuppetId
      ? this.customPuppets.find((cp) => cp.id === customPuppetId) ?? null
      : null;
    let act: LevelConfig = baseAct;
    if (customMatch && customMatch.parts.length > 0 && baseAct.puppets.length > 0) {
      const slotIdx = baseAct.puppets.length >= 3 ? 1 : 0;
      act = {
        ...baseAct,
        puppets: baseAct.puppets.map((p, idx) =>
          idx === slotIdx
            ? {
                ...p,
                id: `${p.id}_custom_${customMatch.id}`,
                label: customMatch.name,
                wingFlap: undefined,
                parts: [],
                customParts: customMatch.parts,
                customScale: baseAct.puppets.length >= 3 ? 0.78 : 0.88,
              }
            : p
        ),
      };
    }

    this.activeStoryPuzzle = act;
    this.screen = 'playing';
    this.paused = false;

    this.ui.hideStoryStudioModal();
    this.ui.hideStoryStageHud();
    this.ui.hideCurtainCall();
    this.ui.showPlaying();
    this.stage.setGuideVisible(this.showGuide);

    if (act.storyGel) {
      this.setSpotlightGel(act.storyGel);
    }

    this.loadLevelConfig(act, true);

    this.stage.animateCurtains(0.08, 0.25);
    this.schedulePreShowCurtainRise(0.65, () => {
      if (this.screen !== 'playing' || this.storyMode !== 'off') return;
      this.audio.playCurtainTransition();
      this.stage.animateCurtains(1.0, 0.85);
      if (act.spotlightCueSequence && act.spotlightCueSequence.length > 0) {
        const first = act.spotlightCueSequence[0];
        this.stage.triggerCascadingSpotlightCue(first.gel, 0);
      }
    });
  }

  public loadLevel(index: number, resetTimer: boolean): void {
    const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.activeStoryPuzzle = null;
    this.storyCustomPuppetId = null;
    this.levelIndex = safeIndex;
    this.loadLevelConfig(LEVELS[safeIndex], resetTimer);
  }

  private loadLevelConfig(cfg: LevelConfig, resetTimer: boolean): void {
    this.clearPuppets();
    this.isLocked = false;
    this.holdTimer = 0;
    this.holdGraceTimer = 0;
    this.displayHoldProgress = 0;
    this.matchPercent = 0;
    this.displayMatchPercent = 0;
    this.activePuppetIndex = 0;
    this.levelElapsedSec = 0;
    this.spotlightCueIndex = 0;
    this.spotlightCueTimer = 0;
    if (cfg.spotlightCueSequence && cfg.spotlightCueSequence.length > 0) {
      const firstCue = cfg.spotlightCueSequence[0];
      this.spotlightCueName = firstCue.cueName;
      this.ui.updateSpotlightCuePill(true, firstCue.cueName, firstCue.gel);
    } else {
      this.spotlightCueName = null;
      this.ui.updateSpotlightCuePill(false);
    }
    this.audio.resetAudienceState();
    this.audio.resetOrchestraState();
    this.stage.setAudienceExcitement(0);
    if (resetTimer) {
      this.timeRemainingSec = cfg.timeLimitSec;
      this.rewardedContinueUsedThisAct = false;
    }

    // Build all player-controlled puppets (1, 2, or 3)
    cfg.puppets.forEach((pDef, idx) => {
      const built = buildPuppetAssembly(pDef, cfg.targetLightY, this.puppetMaterials);
      // Set to exact target pose first so we capture the exact 100% target mask
      built.root.rotation.y = pDef.targetRotY;
      this.stage.puppetContainer.add(built.root);
      this.puppets.push({
        id: pDef.id,
        root: built.root,
        inner: built.inner,
        wireGroup: built.wireGroup,
        ringIndicator: built.ringIndicator,
        hatSocket: built.hatSocket,
        scarfSocket: built.scarfSocket,
        scarfRig: null,
        wingLeftGroup: built.wingLeftGroup,
        wingRightGroup: built.wingRightGroup,
        wingFlap: built.wingFlap,
        wingPhase: 0.75,
        baseX: pDef.pivot[0],
        baseY: pDef.pivot[1],
        rotY: pDef.startRotY,
        targetRotY: pDef.targetRotY,
        angVel: 0,
        phaseOffset: idx * 2.1,
        swayZ: 0,
        swayVelZ: 0,
        swayX: 0,
        swayVelX: 0,
        bobY: 0,
        bobVelY: 0,
        innerLagZ: 0,
        innerLagVelZ: 0,
      });
    });

    // Build optional timer-driven moving pieces (pendulums & interlocking clockwork gears)
    const movingDefs = [
      ...(cfg.movingPiece ? [cfg.movingPiece] : []),
      ...(cfg.extraMovingPieces ?? []),
    ];
    for (const mDef of movingDefs) {
      const group = buildMovingPieceGroup(mDef, cfg.targetLightY, this.puppetMaterials);
      group.rotation.set(0, 0, 0); // Phase 0 = exact alignment
      this.stage.puppetContainer.add(group);
      this.movingPieces.push({
        group,
        axis: mDef.axis,
        mode: mDef.mode ?? 'oscillate',
        direction: mDef.direction ?? 1,
        periodSec: mDef.periodSec,
        amplitude: mDef.amplitude,
        phase: mDef.initialPhase ?? 0.9,
      });
    }
    this.wasAtLightEdge = false;
    this.wasNearAlignment = false;
    this.floorboardShiftAccum = 0;

    // Capture exact target silhouette mask (wings at phase 0, movingPiece at 0)
    this.matcher.captureTargetMask(this.renderer, this.stage.puppetContainer, cfg.targetLightY);

    // Attach decorative hats & scarves AFTER capture (they also have castShadow = false)
    this.applyWardrobeToActivePuppets();

    // Move puppets & spotlight to their starting puzzle pose
    for (const p of this.puppets) {
      p.root.rotation.y = p.rotY;
    }
    this.lightY = cfg.startLightY;
    this.stage.setLightHeight(this.lightY);
    this.updatePuppetHighlights();

    this.ui.updateLevelMeta(
      cfg,
      cfg.isStoryPuzzle ? cfg.levelNumber - 1 : this.levelIndex,
      cfg.isStoryPuzzle ? STORY_PUZZLE_ACTS.length : LEVELS.length,
      this.mode
    );
    this.ui.updateTimer(
      this.mode === 'timed' ? this.timeRemainingSec : this.levelElapsedSec,
      this.mode
    );
    this.recomputeMatchNow();
    this.displayMatchPercent = this.matchPercent;
    this.ui.updateMatch(this.displayMatchPercent, 0, false);
  }

  public selectPuppet(index: number): void {
    if (index < 0 || index >= this.puppets.length) return;
    if (index !== this.activePuppetIndex) {
      const pan = this.puppets.length > 1 ? (index / (this.puppets.length - 1)) * 0.9 - 0.45 : 0;
      this.audio.playClothSwoosh(0.75, pan);
      this.audio.playFloorboardCreak(0.42, pan);
      this.audio.play('ui_click', 1.05 + index * 0.08);
      // Gentle playful bob when picking up a different puppet's rod
      const picked = this.puppets[index];
      if (picked) {
        picked.bobVelY += 0.16;
      }
    }
    this.activePuppetIndex = index;
    this.updatePuppetHighlights();
    this.ui.setActivePuppetTab(index);
    this.ui.setStoryActivePuppetTab(index);
  }

  private updatePuppetHighlights(): void {
    const showRings = this.puppets.length > 1 && this.storyMode !== 'playback';
    this.puppets.forEach((p, idx) => {
      p.ringIndicator.visible = showRings && idx === this.activePuppetIndex;
    });
  }

  private recomputeMatchNow(): void {
    const nextMatch = this.matcher.computeMatchPercent(
      this.renderer,
      this.stage.puppetContainer,
      this.lightY,
      this.timeAttackObstacles.length > 0 ? this.stage.obstacleContainer : null
    );
    if (nextMatch >= 0) {
      this.matchPercent = nextMatch;
    }
  }

  private handleKeyboardAndGamepad(dt: number): void {
    if (!this.isStageInteractive()) return;

    let rotInput = 0;
    let lightInput = 0;

    if (this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA')) rotInput -= 1;
    if (this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD')) rotInput += 1;
    if (this.keysDown.has('ArrowUp') || this.keysDown.has('KeyW')) lightInput += 1;
    if (this.keysDown.has('ArrowDown') || this.keysDown.has('KeyS')) lightInput -= 1;

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.abs(ax) > 0.16) rotInput += ax;
      if (Math.abs(ay) > 0.16) lightInput -= ay;
      const switchPressed = Boolean(
        pad.buttons[0]?.pressed || pad.buttons[4]?.pressed || pad.buttons[5]?.pressed
      );
      if (switchPressed && !this.prevGamepadSwitch && this.puppets.length > 1) {
        this.selectPuppet((this.activePuppetIndex + 1) % this.puppets.length);
      }
      this.prevGamepadSwitch = switchPressed;
      break;
    }

    const cfg = this.getActiveLevelConfig();
    const isPuzzle = this.storyMode === 'off';
    const precisionScale =
      isPuzzle && this.matchPercent >= cfg.matchThreshold - 6 ? 0.72 : 1.0;
    const precisionDamp = isPuzzle
      ? THREE.MathUtils.clamp((this.matchPercent - (cfg.matchThreshold - 14)) / 12, 0, 1)
      : 0;

    const active = this.puppets[this.activePuppetIndex];
    if (active && Math.abs(rotInput) > 0.01) {
      const delta = rotInput * 1.85 * precisionScale * dt;
      active.rotY += delta;
      active.angVel = rotInput * 1.85 * precisionScale;
      this.applyPuppetDragImpulse(active, delta, precisionDamp);
      const pan = THREE.MathUtils.clamp(active.baseX * 0.65, -0.65, 0.65);
      this.audio.playWoodCreak(active.angVel, active.rotY);
      this.floorboardShiftAccum += Math.abs(delta);
      if (this.floorboardShiftAccum > 0.16) {
        this.floorboardShiftAccum = 0;
        this.audio.playFloorboardCreak(0.45 + Math.min(0.45, Math.abs(active.angVel) * 0.18), pan);
      }
      if (Math.abs(active.angVel) > 1.25) {
        this.audio.playPropChainRattle(Math.abs(active.angVel), pan);
      }
    }

    if (Math.abs(lightInput) > 0.01) {
      const deltaL = lightInput * 1.12 * precisionScale * dt;
      this.lightY = THREE.MathUtils.clamp(
        this.lightY + deltaL,
        STAGE.LIGHT_Y_MIN,
        STAGE.LIGHT_Y_MAX
      );
      this.lightVel = lightInput * 1.12 * precisionScale;
      this.stage.setLightHeight(this.lightY);
      this.audio.playLightWhoosh();
      this.audio.playPropChainRattle(Math.abs(this.lightVel) * 1.35, 0);
      const atEdge =
        this.lightY <= STAGE.LIGHT_Y_MIN + 0.05 || this.lightY >= STAGE.LIGHT_Y_MAX - 0.05;
      if (atEdge && !this.wasAtLightEdge) {
        this.wasAtLightEdge = true;
        this.audio.playGentleWindChimes(0.55, 0);
      } else if (!atEdge) {
        this.wasAtLightEdge = false;
      }
    }
  }

  private triggerActLockIn(): void {
    if (this.isLocked) return;
    this.isLocked = true;
    const cfg = this.getActiveLevelConfig();
    this.matchPercent = 100;
    this.displayMatchPercent = 100;
    this.holdTimer = cfg.holdSec;
    this.displayHoldProgress = 1;

    const solveMs = Math.round(this.levelElapsedSec * 1000);
    this.totalSolveTimeMs += solveMs;
    this.solvedCount++;
    this.stage.setSpotlightUrgency(0);
    this.ui.setObstacleAlertVisible(false);

    if (this.mode === 'time_attack') {
      const spec = TIME_ATTACK_GAUNTLET[this.timeAttackStageIndex];
      const earned = computeTimeAttackActScore(
        this.timeAttackStageIndex,
        this.timeRemainingSec,
        spec?.timeLimitSec ?? cfg.timeLimitSec
      );
      this.timeAttackScore += earned;
      this.ui.updateTimeAttackScore(this.timeAttackScore);
      void recordBestTimeAttackScore(this.timeAttackScore).then((best) =>
        submitHighScore(best)
      );
    }

    // Update persistent campaign progression & detect newly unlocked hats/scarves
    const prevCompleted = this.progress.completedIndices.length;
    if (!cfg.isStoryPuzzle) {
      if (!this.progress.completedIndices.includes(this.levelIndex)) {
        this.progress.completedIndices.push(this.levelIndex);
        this.progress.completedIndices.sort((a, b) => a - b);
      }
      this.progress.highestUnlockedIndex = Math.max(
        this.progress.highestUnlockedIndex,
        Math.min(LEVELS.length - 1, this.levelIndex + 1)
      );
    }
    const prevBest = this.progress.bestTimesMs[cfg.id];
    if (!prevBest || solveMs < prevBest) {
      this.progress.bestTimesMs[cfg.id] = solveMs;
    }
    const unlockedItems = cfg.isStoryPuzzle
      ? []
      : getNewlyUnlockedItems(prevCompleted, this.progress.completedIndices.length);
    this.persistProgress();

    // Snap puppets, spring rods, flapping wings, & spotlight smoothly to exact solution
    for (const p of this.puppets) {
      p.swayZ = 0;
      p.swayVelZ = 0;
      p.swayX = 0;
      p.swayVelX = 0;
      p.bobY = 0;
      p.bobVelY = 0;
      p.innerLagZ = 0;
      p.innerLagVelZ = 0;
      gsap.to(p.root.rotation, { x: 0, y: p.targetRotY, z: 0, duration: 0.36, ease: 'back.out(1.6)' });
      gsap.to(p.root.position, { x: p.baseX, y: p.baseY, duration: 0.3, ease: 'power2.out' });
      gsap.to(p.wireGroup.rotation, { x: 0, y: 0, z: 0, duration: 0.3, ease: 'power2.out' });
      gsap.to(p.inner.rotation, { z: 0, duration: 0.3, ease: 'power2.out' });
      p.rotY = p.targetRotY;
      if (p.wingLeftGroup) {
        gsap.to(p.wingLeftGroup.rotation, { x: 0, y: 0, z: 0, duration: 0.36, ease: 'power2.out' });
      }
      if (p.wingRightGroup) {
        gsap.to(p.wingRightGroup.rotation, { x: 0, y: 0, z: 0, duration: 0.36, ease: 'power2.out' });
      }
    }
    const lightProxy = { y: this.lightY };
    gsap.to(lightProxy, {
      y: cfg.targetLightY,
      duration: 0.36,
      ease: 'power2.out',
      onUpdate: () => {
        this.lightY = lightProxy.y;
        this.stage.setLightHeight(this.lightY);
      },
    });
    for (const mp of this.movingPieces) {
      if (mp.mode === 'spin' && mp.axis === 'z') {
        const step = (Math.PI * 2) / 5; // 5-fold spoke symmetry matches target mask exactly
        const targetZ = Math.round(mp.group.rotation.z / step) * step;
        gsap.to(mp.group.rotation, {
          x: 0,
          y: 0,
          z: targetZ,
          duration: 0.35,
          ease: 'power2.out',
        });
      } else {
        gsap.to(mp.group.rotation, {
          x: 0,
          y: 0,
          z: 0,
          duration: 0.35,
          ease: 'power2.out',
        });
      }
    }

    // Subtle theatrical camera breath on lock-in
    gsap.fromTo(
      this.camera.position,
      { z: this.baseCameraZ },
      {
        z: this.baseCameraZ - (cfg.isGrandFinale ? 0.22 : 0.14),
        duration: 0.38,
        yoyo: true,
        repeat: 1,
        ease: 'sine.inOut',
      }
    );

    // Golden bloom flash spike + particles + enthusiastic audience cheer & clapping + chime
    gsap.fromTo(
      this.bloomPass,
      { strength: cfg.isGrandFinale ? 0.82 : 0.62 },
      { strength: 0.22, duration: cfg.isGrandFinale ? 1.6 : 1.25, ease: 'power2.out' }
    );
    this.stage.setAudienceExcitement(1.0);
    this.stage.triggerGoldenFlash(Boolean(cfg.isGrandFinale));
    if (cfg.isStoryPuzzle && cfg.isGrandFinale) {
      this.lastAct5SolveMs = solveMs;
      this.stage.triggerFinaleCurtainCallSweep();
      this.spotlightCueName = 'Grand Curtain Call';
      this.ui.updateSpotlightCuePill(true, 'Grand Curtain Call', 'amber');
    }
    this.audio.play('lock_chime', cfg.isGrandFinale ? 0.92 : 1.0);
    this.audio.playLockInFlourish(Boolean(cfg.isGrandFinale));
    this.audio.playAudienceCheer(Boolean(cfg.isGrandFinale));
    this.ui.updateMatch(100, 1, true);
    this.ui.showActBanner(cfg.title, solveMs, unlockedItems, this.progress);

    this.pendingNextActTimeout = window.setTimeout(() => {
      this.pendingNextActTimeout = null;
      if (this.screen !== 'playing' || this.modalOpen !== 'none' || this.photoModeActive || this.storyMode !== 'off') return;
      this.advanceToNextActOrVictory();
    }, unlockedItems.length > 0 ? 3300 : cfg.isStoryPuzzle && cfg.isGrandFinale ? 2700 : 2500);
  }

  private async advanceToNextActOrVictory(): Promise<void> {
    if (this.screen !== 'playing') return;
    const cfg = this.getActiveLevelConfig();

    if (this.activeStoryPuzzle) {
      const curIdx = STORY_PUZZLE_ACTS.findIndex((a) => a.id === this.activeStoryPuzzle?.id);
      if (curIdx >= 0 && curIdx + 1 < STORY_PUZZLE_ACTS.length) {
        const nextAct = STORY_PUZZLE_ACTS[curIdx + 1];
        this.audio.playCurtainTransition();
        this.stage.animateCurtains(0.08, 0.45);
        window.setTimeout(() => {
          if (this.screen !== 'playing' || this.storyMode !== 'off') return;
          this.launchStoryPuzzle(nextAct.id, this.storyCustomPuppetId);
        }, 480);
      } else if (this.activeStoryPuzzle.isGrandFinale) {
        // Memorable Act V Curtain Call celebration!
        this.modalOpen = 'curtain_call';
        this.stage.animateCurtains(0.82, 0.85);
        const activeComp = this.audio.getActiveComposition();
        const customPuppet = this.storyCustomPuppetId
          ? this.customPuppets.find((p) => p.id === this.storyCustomPuppetId) ?? null
          : null;
        this.ui.showCurtainCall({
          solveMs: this.lastAct5SolveMs || Math.round(this.levelElapsedSec * 1000),
          ensembleLabel: `${this.activeStoryPuzzle.puppets.length} Puppets`,
          scoreName: activeComp ? activeComp.name : 'House Orchestra',
          customPuppetName: customPuppet ? customPuppet.name : null,
        });
      } else {
        this.activeStoryPuzzle = null;
        this.audio.playCurtainTransition();
        this.stage.animateCurtains(0.68, 0.75);
        this.openStoryStudio('puzzles');
      }
      return;
    }

    if (this.mode === 'time_attack') {
      if (this.timeAttackStageIndex + 1 < TIME_ATTACK_GAUNTLET.length) {
        this.audio.playCurtainTransition();
        this.stage.animateCurtains(0.08, 0.45);
        window.setTimeout(() => {
          if (this.screen !== 'playing' || this.storyMode !== 'off' || this.mode !== 'time_attack') return;
          this.loadTimeAttackStage(this.timeAttackStageIndex + 1);
          this.schedulePreShowCurtainRise(0.55, () => {
            if (this.screen !== 'playing' || this.storyMode !== 'off') return;
            this.audio.playCurtainTransition();
            this.stage.animateCurtains(1.0, 0.78);
          });
        }, 440);
      } else {
        this.screen = 'victory';
        this.clearObstacles();
        this.stage.setSpotlightUrgency(0);
        this.audio.playCurtainTransition();
        this.stage.animateCurtains(0.32, 0.95);
        void recordBestTimeAttackScore(this.timeAttackScore).then((best) =>
          submitHighScore(best)
        );
        const taLb = await loadTimeAttackLeaderboard();
        this.ui.showEndScreen({
          victory: true,
          mode: 'time_attack',
          totalSolveMs: this.totalSolveTimeMs,
          actTitle: cfg.title,
          leaderboard: [],
          timeAttackLeaderboard: taLb,
          timeAttackScore: this.timeAttackScore,
          timeAttackActsCleared: this.solvedCount,
          timeAttackTotalStages: TIME_ATTACK_GAUNTLET.length,
        });
      }
      return;
    }

    if (this.levelIndex + 1 < LEVELS.length) {
      this.audio.playCurtainTransition();
      this.stage.animateCurtains(0.08, 0.45);
      window.setTimeout(async () => {
        if (this.screen !== 'playing' || this.storyMode !== 'off') return;
        if (this.solvedCount > 0 && this.solvedCount % 3 === 0) {
          await requestInterstitialAdSafely({
            onAdStart: () => this.enterAdBreak(),
            onAdEnd: () => this.exitAdBreak(),
          });
          if (this.screen !== 'playing' || this.storyMode !== 'off') return;
        }
        this.loadLevel(this.levelIndex + 1, true);
        // Brief pre-show ambience beat before the next act's curtains part
        this.schedulePreShowCurtainRise(0.85, () => {
          if (this.screen !== 'playing' || this.storyMode !== 'off') return;
          this.audio.playCurtainTransition();
          this.stage.animateCurtains(1.0, 0.85);
        });
      }, 480);
    } else {
      this.screen = 'victory';
      this.audio.playCurtainTransition();
      this.stage.animateCurtains(0.28, 1.0);
      const lb = await loadLeaderboard();
      this.ui.showEndScreen({
        victory: true,
        mode: this.mode,
        totalSolveMs: this.totalSolveTimeMs,
        actTitle: cfg.title,
        leaderboard: lb,
      });
    }
  }

  private async triggerTimeout(): Promise<void> {
    this.screen = 'gameover';
    this.stage.setSpotlightUrgency(0);
    this.ui.setObstacleAlertVisible(false);
    this.audio.play('fail_curtain');
    this.audio.playCurtainTransition();
    this.stage.animateCurtains(0.05, 1.0);
    if (this.mode === 'time_attack' && this.timeAttackScore > 0) {
      void recordBestTimeAttackScore(this.timeAttackScore).then((best) =>
        submitHighScore(best)
      );
    }
    const cfg = this.getActiveLevelConfig();
    const taLb = this.mode === 'time_attack' ? await loadTimeAttackLeaderboard() : [];
    const canOfferRewardContinue =
      !this.rewardedContinueUsedThisAct &&
      (this.mode === 'timed' || this.mode === 'time_attack');
    this.ui.showEndScreen({
      victory: false,
      mode: this.mode,
      totalSolveMs: this.totalSolveTimeMs,
      actTitle: `${cfg.actRoman} · ${cfg.title}`,
      leaderboard: [],
      timeAttackLeaderboard: taLb,
      timeAttackScore: this.timeAttackScore,
      timeAttackActsCleared: this.solvedCount,
      timeAttackTotalStages: TIME_ATTACK_GAUNTLET.length,
      canOfferRewardContinue,
    });
  }

  private stepStorySimulation(dt: number): void {
    if (!this.activeStory) {
      this.stage.update(dt, 0);
      return;
    }

    if (this.storyMode === 'recording') {
      this.handleKeyboardAndGamepad(dt);
      this.storyElapsedSec += dt;
      this.storyKeyframeAccum += dt;

      if (this.storyKeyframeAccum >= 0.065) {
        this.storyKeyframeAccum = 0;
        this.recordStoryKeyframeNow();
      }

      // Auto-trigger scripted cues if their timestamp passes while recording
      while (
        this.storyNextCueIndex < this.activeStory.cues.length &&
        this.activeStory.cues[this.storyNextCueIndex].timeSec <= this.storyElapsedSec
      ) {
        const cue = this.activeStory.cues[this.storyNextCueIndex];
        this.storyNextCueIndex++;
        this.ui.showStorySubtitle(cue.speaker, cue.text);
        this.storySubtitleHideTimer = 3.8;
        if (!this.voiceover.isMicRecording()) {
          this.voiceover.speakCue(cue.speaker, cue.text, this.activeStory.useTts, this.audio.isMuted());
        }
      }

      if (this.storySubtitleHideTimer > 0) {
        this.storySubtitleHideTimer = Math.max(0, this.storySubtitleHideTimer - dt);
        if (this.storySubtitleHideTimer === 0) {
          this.ui.hideStorySubtitle();
        }
      }

      for (const p of this.puppets) {
        p.root.rotation.y = THREE.MathUtils.lerp(p.root.rotation.y, p.rotY, Math.min(1, dt * 16));
        this.updatePuppetSpringPhysics(p, dt, 0, 1.0);
        this.checkPuppetInstrumentBrush(p);
        updateScarfAnimation(p.scarfRig, this.elapsedTime, p.angVel);
        p.angVel *= Math.exp(-10 * dt);
        if (p.ringIndicator.visible) {
          p.ringIndicator.rotation.z += dt * 1.6;
          const pulse = 1.0 + Math.sin(this.elapsedTime * 4.2) * 0.06;
          p.ringIndicator.scale.set(pulse, pulse, 1);
        }
      }
      for (const rig of this.instrumentRigs) {
        updateInstrumentProp(rig, dt, this.elapsedTime);
      }

      this.ui.updateStoryStageTime('recording', this.storyElapsedSec, 0, this.storyMicStatusText);
      this.stage.update(dt, 0);
      return;
    }

    if (this.storyMode === 'playback') {
      // Wait for pre-show ambience beat before advancing story clock
      if (this.preCurtainTimer > 0) {
        this.stage.update(dt, 0);
        return;
      }

      if (!this.storyPlaybackPaused && !this.storyPlaybackEnded) {
        this.storyElapsedSec += dt;
        const sample = sampleStoryKeyframes(
          this.activeStory.keyframes,
          this.storyElapsedSec,
          this.puppets.length,
          this.activeStory.spotlightGel
        );

        this.puppets.forEach((p, idx) => {
          const nextRot = sample.rots[idx] ?? p.rotY;
          const deltaRot = nextRot - p.rotY;
          p.rotY = nextRot;
          p.angVel = deltaRot / Math.max(0.008, dt);
          if (Math.abs(deltaRot) > 0.002) {
            this.applyPuppetDragImpulse(p, deltaRot * 0.65, 0);
          }
        });

        this.lightY = sample.lightY;
        this.stage.setLightHeight(this.lightY);
        if (sample.gel !== this.stage.getSpotlightGel()) {
          this.stage.setSpotlightGel(sample.gel, false);
        }

        // Fire scripted narration & dialogue cues with subtitles + Web Speech TTS
        while (
          this.storyNextCueIndex < this.activeStory.cues.length &&
          this.activeStory.cues[this.storyNextCueIndex].timeSec <= this.storyElapsedSec
        ) {
          const cue = this.activeStory.cues[this.storyNextCueIndex];
          this.storyNextCueIndex++;
          this.ui.showStorySubtitle(cue.speaker, cue.text);
          const nextCue = this.activeStory.cues[this.storyNextCueIndex];
          const span = nextCue ? Math.max(2.2, nextCue.timeSec - cue.timeSec - 0.25) : 4.2;
          this.storySubtitleHideTimer = Math.min(6.0, span);
          if (!this.activeStory.voiceoverDataUrl) {
            this.voiceover.speakCue(
              cue.speaker,
              cue.text,
              this.storyPlaybackTtsEnabled,
              this.audio.isMuted()
            );
          }
        }

        if (this.storySubtitleHideTimer > 0) {
          this.storySubtitleHideTimer = Math.max(0, this.storySubtitleHideTimer - dt);
          if (this.storySubtitleHideTimer === 0) {
            this.ui.hideStorySubtitle();
          }
        }

        this.ui.updateStoryStageTime('playback', this.storyElapsedSec, this.activeStory.durationSec);

        if (this.storyElapsedSec >= this.activeStory.durationSec) {
          this.storyPlaybackEnded = true;
          this.stage.setAudienceExcitement(1.0);
          this.stage.triggerGoldenFlash(false);
          this.audio.play('lock_chime', 1.0);
          this.audio.playAudienceCheer(false);
          this.ui.showStorySubtitle('Curtain Call', 'Bravo! Click Restart to watch again or Story Studio to direct a new tale.');
        }
      }

      for (const p of this.puppets) {
        p.root.rotation.y = THREE.MathUtils.lerp(p.root.rotation.y, p.rotY, Math.min(1, dt * 16));
        this.updatePuppetSpringPhysics(p, dt, 0, 1.0);
        this.checkPuppetInstrumentBrush(p);
        updateScarfAnimation(p.scarfRig, this.elapsedTime, p.angVel);
        p.angVel *= Math.exp(-10 * dt);
      }
      for (const rig of this.instrumentRigs) {
        updateInstrumentProp(rig, dt, this.elapsedTime);
      }

      this.stage.update(dt, this.storyPlaybackEnded ? 0.35 : 0);
    }
  }

  public stepSimulation(dt: number): void {
    if (this.paused) return;
    this.elapsedTime += dt;

    // Advance pre-show theatre ambience beat timer deterministically
    if (this.preCurtainTimer > 0) {
      this.preCurtainTimer = Math.max(0, this.preCurtainTimer - dt);
      if (this.preCurtainTimer === 0 && this.preCurtainAction) {
        const cb = this.preCurtainAction;
        this.preCurtainAction = null;
        cb();
      }
    }

    // Photo Mode: pause stage simulation, let player freely orbit/pan/zoom the 3D theatre
    if (this.photoModeActive) {
      this.orbitControls.update();
      // Keep pan target cleanly framed inside the theatre proscenium
      this.orbitControls.target.x = THREE.MathUtils.clamp(this.orbitControls.target.x, -1.8, 1.8);
      this.orbitControls.target.y = THREE.MathUtils.clamp(this.orbitControls.target.y, 0.35, 2.35);
      this.orbitControls.target.z = THREE.MathUtils.clamp(this.orbitControls.target.z, -2.2, 0.6);
      this.photoFilterPass.uniforms.uTime.value = this.elapsedTime;
      return;
    }

    // Gentle cinematic camera micro-parallax for dimensional theatre depth
    const targetCamX = this.pointerNdcX * 0.085;
    const targetCamY = 1.25 + this.pointerNdcY * 0.045 + Math.sin(this.elapsedTime * 0.65) * 0.012;
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetCamX, Math.min(1, dt * 4));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetCamY, Math.min(1, dt * 4));
    this.camera.lookAt(0, 1.22, -1.8);

    // Live Story Mode recording or playback
    if (this.storyMode === 'recording' || this.storyMode === 'playback') {
      this.stepStorySimulation(dt);
      return;
    }

    // Gentle idle rotation on title screen or while inspecting Wardrobe / Scenery / Story Studio / Lobby
    if (
      this.screen === 'title' ||
      this.modalOpen === 'wardrobe' ||
      this.modalOpen === 'scenery' ||
      this.modalOpen === 'story' ||
      this.modalOpen === 'lobby'
    ) {
      for (const p of this.puppets) {
        p.rotY += dt * 0.42;
        p.root.rotation.y = p.rotY;
        p.root.position.y = p.baseY + Math.sin(this.elapsedTime * 1.4 + p.phaseOffset) * 0.014;
        updateScarfAnimation(p.scarfRig, this.elapsedTime, 0.42);
      }
      for (const rig of this.instrumentRigs) {
        updateInstrumentProp(rig, dt, this.elapsedTime);
      }
      this.stage.setAudienceExcitement(0);
      this.audio.fadeOutOrchestra(0.25);
      this.stage.update(dt, 0);
      return;
    }

    if (this.screen !== 'playing' || this.modalOpen !== 'none') {
      for (const rig of this.instrumentRigs) {
        updateInstrumentProp(rig, dt, this.elapsedTime);
      }
      this.audio.fadeOutOrchestra(0.25);
      this.stage.update(dt, 0);
      return;
    }

    this.handleKeyboardAndGamepad(dt);

    const cfg = this.getActiveLevelConfig();
    const threshold = cfg.matchThreshold;
    const holdRequired = cfg.holdSec;

    // Smoothly apply puppet rotations, springy rod physics, bobbing inertia, flapping wings & scarf flutter
    let maxVel = Math.abs(this.lightVel);
    this.lightVel *= Math.exp(-10 * dt);
    const precisionDamp = THREE.MathUtils.clamp((this.matchPercent - (threshold - 14)) / 12, 0, 1);
    const bobScale = Math.max(0, 1 - precisionDamp);

    for (const p of this.puppets) {
      p.root.rotation.y = THREE.MathUtils.lerp(p.root.rotation.y, p.rotY, Math.min(1, dt * 16));
      if (!this.isLocked) {
        this.updatePuppetSpringPhysics(p, dt, precisionDamp, bobScale);
        this.checkPuppetInstrumentBrush(p);

        // Rhythmic 3D flapping wings (Grand Finale Dragon, Pegasus, Thunder Hawk)
        if (p.wingFlap && p.wingLeftGroup && p.wingRightGroup) {
          const prevSin = Math.sin(p.wingPhase);
          p.wingPhase += (dt / p.wingFlap.periodSec) * Math.PI * 2;
          const s = Math.sin(p.wingPhase);
          if (prevSin >= 0 && s < 0) {
            this.audio.playWingFlap();
          }
          const flapZ = s * p.wingFlap.amplitude;
          const sweepY = Math.abs(s) * p.wingFlap.amplitude * 0.22;
          p.wingLeftGroup.rotation.z = flapZ;
          p.wingRightGroup.rotation.z = -flapZ;
          p.wingLeftGroup.rotation.y = sweepY;
          p.wingRightGroup.rotation.y = -sweepY;
        }
      }
      updateScarfAnimation(p.scarfRig, this.elapsedTime, p.angVel);

      maxVel = Math.max(maxVel, Math.abs(p.angVel));
      p.angVel *= Math.exp(-10 * dt);
      if (p.ringIndicator.visible) {
        p.ringIndicator.rotation.z += dt * 1.6;
        const pulse = 1.0 + Math.sin(this.elapsedTime * 4.2) * 0.06;
        p.ringIndicator.scale.set(pulse, pulse, 1);
      }
    }
    for (const rig of this.instrumentRigs) {
      updateInstrumentProp(rig, dt, this.elapsedTime);
    }

    // Update timer-driven moving pieces (oscillating pendulums & rotating clockwork gears)
    if (this.movingPieces.length > 0 && !this.isLocked) {
      for (const mp of this.movingPieces) {
        mp.phase += (dt / mp.periodSec) * Math.PI * 2;
        const angle =
          mp.mode === 'spin'
            ? mp.phase * mp.direction
            : Math.sin(mp.phase) * mp.amplitude;
        if (mp.axis === 'z') {
          mp.group.rotation.z = angle;
        } else {
          mp.group.rotation.y = angle;
        }
      }
    }

    // Update Time Attack moving shadow puzzle obstacles & detect beam occlusion
    if (this.timeAttackObstacles.length > 0 && !this.isLocked) {
      let maxOcclusion = 0;
      let occludingLabel = 'Obstacle Passing · Time Your Lock!';
      for (const obs of this.timeAttackObstacles) {
        const occ = updateTimeAttackObstacle(obs, dt);
        if (occ > maxOcclusion) {
          maxOcclusion = occ;
          occludingLabel = `${obs.def.label} Crossing · Time Your Lock!`;
        }
      }
      this.obstacleOccluding = maxOcclusion > 0.35;
      this.ui.setObstacleAlertVisible(this.obstacleOccluding, occludingLabel);
    } else if (this.obstacleOccluding) {
      this.obstacleOccluding = false;
      this.ui.setObstacleAlertVisible(false);
    }

    // Update timers, shrinking spotlight urgency, dynamic audience reactions & smooth hold-to-lock progression
    if (!this.isLocked) {
      this.levelElapsedSec += dt;
      if (this.mode === 'timed' || this.mode === 'time_attack') {
        this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dt);
        this.ui.updateTimer(this.timeRemainingSec, this.mode);

        if (this.mode === 'time_attack') {
          const spec = TIME_ATTACK_GAUNTLET[this.timeAttackStageIndex];
          const limit = spec?.timeLimitSec ?? cfg.timeLimitSec;
          const remainingFrac = this.timeRemainingSec / Math.max(1, limit);
          // Spotlight beam begins narrowing below 58% time remaining and tightens smoothly
          const urgency = remainingFrac < 0.58 ? THREE.MathUtils.clamp((0.58 - remainingFrac) / 0.58, 0, 1) : 0;
          this.stage.setSpotlightUrgency(urgency);
          if (this.timeRemainingSec <= 10 && this.timeRemainingSec > 0) {
            this.audio.playSpotlightUrgencyTick(urgency);
          }
        }

        if (this.timeRemainingSec <= 0) {
          this.triggerTimeout();
          return;
        }
      } else {
        this.ui.updateTimer(this.levelElapsedSec, this.mode);
      }

      // Periodically evaluate offscreen shadow match (every ~45ms)
      this.matchCheckAccum += dt;
      if (this.matchCheckAccum >= 0.045) {
        this.matchCheckAccum = 0;
        this.recomputeMatchNow();
      }

      // Gentle backstage wind chimes when puppets & spotlight settle near alignment
      const nearAlign = this.matchPercent >= threshold - 12 && maxVel < 0.35;
      if (nearAlign && !this.wasNearAlignment) {
        this.wasNearAlignment = true;
        const activeP = this.puppets[this.activePuppetIndex];
        const pan = activeP ? THREE.MathUtils.clamp(activeP.baseX * 0.6, -0.6, 0.6) : 0;
        this.audio.playGentleWindChimes(
          THREE.MathUtils.clamp((this.matchPercent - (threshold - 14)) / 14, 0.45, 0.95),
          pan
        );
      } else if (this.matchPercent < threshold - 18) {
        this.wasNearAlignment = false;
      }

      // Dynamic audience whispers, seat-shifting, program rustling, oohs & near-miss/obstacle gasps
      const excitement = Math.max(0, Math.min(1, (this.matchPercent - 62) / 30));
      this.stage.setAudienceExcitement(excitement);
      const audienceReaction = this.audio.updateAudienceAmbient(
        dt,
        this.matchPercent,
        this.isDragging || maxVel > 0.15,
        threshold,
        this.obstacleOccluding
      );
      if (audienceReaction.gasped) {
        this.stage.triggerAudienceGasp();
      }

      const lockKeep = threshold - 3.0;
      const inLockZone =
        (this.matchPercent >= threshold || (this.holdTimer > 0 && this.matchPercent >= lockKeep)) &&
        maxVel < MAX_LOCK_VEL;

      // Dynamic live orchestra swells (strings, woodwinds, brass/timpani) & threshold stingers
      this.audio.updateOrchestra(dt, this.matchPercent, threshold, inLockZone, !this.isLocked);

      // Act V Grand Shadow Symphony: cascading multi-gel spotlight cues synchronized with progression
      if (cfg.spotlightCueSequence && cfg.spotlightCueSequence.length > 0) {
        const curCue = cfg.spotlightCueSequence[this.spotlightCueIndex % cfg.spotlightCueSequence.length];
        this.spotlightCueTimer += dt;
        if (this.spotlightCueTimer >= curCue.durationSec) {
          this.spotlightCueTimer = 0;
          this.spotlightCueIndex = (this.spotlightCueIndex + 1) % cfg.spotlightCueSequence.length;
          const nextCue = cfg.spotlightCueSequence[this.spotlightCueIndex];
          this.spotlightGel = nextCue.gel;
          this.spotlightCueName = nextCue.cueName;
          this.stage.triggerCascadingSpotlightCue(nextCue.gel, this.spotlightCueIndex);
          this.ui.setSpotlightGel(nextCue.gel);
          this.ui.updateSpotlightCuePill(true, nextCue.cueName, nextCue.gel);
          this.audio.playLightWhoosh();
        }
      }

      if (inLockZone) {
        this.holdGraceTimer = HOLD_GRACE_SEC;
        this.holdTimer = Math.min(holdRequired, this.holdTimer + dt);
        this.audio.playHoldShimmer(this.holdTimer / holdRequired);
        if (this.holdTimer >= holdRequired) {
          this.triggerActLockIn();
        }
      } else if (this.holdGraceTimer > 0 && this.holdTimer > 0) {
        this.holdGraceTimer = Math.max(0, this.holdGraceTimer - dt);
      } else if (this.holdTimer > 0) {
        this.holdTimer = Math.max(0, this.holdTimer - dt * 1.1);
      }

      const smoothAlpha = Math.min(1, dt * 14);
      this.displayMatchPercent = THREE.MathUtils.lerp(
        this.displayMatchPercent,
        this.matchPercent,
        smoothAlpha
      );
      const rawHoldProg = this.holdTimer / holdRequired;
      this.displayHoldProgress = THREE.MathUtils.lerp(
        this.displayHoldProgress,
        rawHoldProg,
        Math.min(1, dt * 18)
      );
      if (!this.isLocked) {
        this.ui.updateMatch(this.displayMatchPercent, this.displayHoldProgress, false);
      }
    }

    this.stage.update(dt, this.displayHoldProgress);

    // Project 3D Guestbook podium prompt button to screen space when stage is visible
    const showPrompt =
      !this.photoModeActive &&
      this.modalOpen === 'none' &&
      this.storyMode === 'off' &&
      this.screen === 'playing' &&
      !this.isLocked;
    if (showPrompt) {
      this.stage.getGuestbookPromptWorldPos(this.guestbookPromptWorld);
      this.guestbookPromptWorld.project(this.camera);
      const rawSx = (this.guestbookPromptWorld.x * 0.5 + 0.5) * window.innerWidth;
      const rawSy = (-this.guestbookPromptWorld.y * 0.5 + 0.5) * window.innerHeight;
      const inFront = this.guestbookPromptWorld.z >= -1 && this.guestbookPromptWorld.z <= 1;
      const sx = Math.max(76, Math.min(window.innerWidth - 68, rawSx));
      const sy = Math.max(78, Math.min(window.innerHeight - 68, rawSy));
      this.ui.updateGuestbookPodiumPrompt(inFront, sx, sy, this.isHoveringGuestbookPodium);
    } else {
      this.ui.updateGuestbookPodiumPrompt(false, 0, 0, false);
    }
  }

  private loop(time: number): void {
    requestAnimationFrame((t) => this.loop(t));
    this.timer.update(time);
    const dt = Math.min(0.05, this.timer.getDelta());
    this.stepSimulation(dt);
    this.composer.render();
    if (!this.firstFrameNotified) {
      this.firstFrameNotified = true;
      notifyFirstFrameReady();
      this.tryNotifyGameReady();
    }
  }

  private getStateSnapshot(): GameStateSnapshot {
    const cfg = this.getActiveLevelConfig();
    const ch = CHAPTERS[cfg.chapterIndex];
    const active = this.puppets[this.activePuppetIndex];
    return {
      screen: this.screen,
      mode: this.mode,
      levelIndex: this.levelIndex,
      levelNumber: cfg.levelNumber,
      totalLevels: LEVELS.length,
      chapterName: ch ? ch.name : 'Theatre',
      levelTitle: cfg.title,
      score:
        this.mode === 'time_attack'
          ? Math.round(this.timeAttackScore)
          : this.solvedCount * 1000 + Math.round(this.matchPercent),
      lives: 1,
      matchPercent: Math.round(this.matchPercent * 10) / 10,
      matchThreshold: cfg.matchThreshold,
      holdProgress: Math.round((this.holdTimer / cfg.holdSec) * 100) / 100,
      activePuppetIndex: this.activePuppetIndex,
      puppetCount: this.puppets.length,
      spotlightGel: this.spotlightGel,
      vignetteFrame: this.vignetteFrame,
      customPuppetCount: this.customPuppets.length,
      equippedHat: this.progress.equippedHat,
      equippedScarf: this.progress.equippedScarf,
      equippedInstruments: [...(this.progress.equippedInstruments ?? [])],
      posterCount: this.lobbyPosters.posters.length,
      unlockedLevelCount: this.progress.highestUnlockedIndex + 1,
      completedLevelCount: this.progress.completedIndices.length,
      timeRemainingSec: Math.round(this.timeRemainingSec * 10) / 10,
      totalSolveTimeMs: Math.round(this.totalSolveTimeMs),
      isLocked: this.isLocked,
      photoModeActive: this.photoModeActive,
      photoFilter: this.photoFilter,
      photoFrame: this.photoFrame,
      timeAttackStageIndex: this.timeAttackStageIndex,
      timeAttackTotalStages: TIME_ATTACK_GAUNTLET.length,
      timeAttackScore: Math.round(this.timeAttackScore),
      obstacleOccluding: this.obstacleOccluding,
      customCutoutCount: this.scenery.cutouts.length,
      keepsakeCount: this.keepsakes.length,
      graphicsQuality: this.graphicsQuality,
      shadowSoftness: Math.round(this.shadowSoftness * 100) / 100,
      storyMode: this.storyMode,
      savedStoryCount: this.savedStories.length,
      communityStoryCount: this.communityStories.length,
      orchestraTier: this.audio.getOrchestraTier(),
      activeStoryPuzzleId: this.activeStoryPuzzle ? this.activeStoryPuzzle.id : null,
      guestbookEntryCount: this.guestbookEntries.length,
      activeCompositionName: this.audio.getActiveComposition()?.name ?? null,
      customMusicActive: Boolean(this.audio.getActiveComposition()),
      spotlightCueName: this.spotlightCueName,
      storyCustomPuppetId: this.storyCustomPuppetId,
      player: {
        rotY: active ? Math.round(active.rotY * 1000) / 1000 : 0,
        lightY: Math.round(this.lightY * 1000) / 1000,
      },
    };
  }

  private registerDebugHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(stepDt);
        }
      },
      pause() {
        self.debugPaused = true;
        self.updatePausedState();
      },
      resume() {
        self.debugPaused = false;
        self.timer.reset();
        self.updatePausedState();
      },
      start(mode: GameMode = 'timed') {
        self.startNewShow(mode, 0);
      },
      startTimeAttack() {
        self.startNewShow('time_attack', 0);
      },
      solveCurrentLevel() {
        const cfg = self.getActiveLevelConfig();
        for (const p of self.puppets) {
          p.rotY = p.targetRotY;
          p.root.rotation.y = p.targetRotY;
          self.resetPuppetSprings(p);
          p.angVel = 0;
          p.wingPhase = 0;
          if (p.wingLeftGroup) p.wingLeftGroup.rotation.set(0, 0, 0);
          if (p.wingRightGroup) p.wingRightGroup.rotation.set(0, 0, 0);
        }
        self.lightY = cfg.targetLightY;
        self.lightVel = 0;
        self.stage.setLightHeight(self.lightY);
        for (const mp of self.movingPieces) {
          mp.phase = 0;
          mp.group.rotation.set(0, 0, 0);
        }
        // Move any Time Attack obstacles clear to the side during debug solve helper
        for (const obs of self.timeAttackObstacles) {
          obs.phase = Math.PI * 0.5;
          updateTimeAttackObstacle(obs, 0);
        }
        self.recomputeMatchNow();
        self.displayMatchPercent = self.matchPercent;
        self.ui.updateMatch(self.displayMatchPercent, self.displayHoldProgress, self.isLocked);
      },
      selectPuppet(index: number) {
        self.selectPuppet(index);
      },
      loadLevel(index: number) {
        self.loadLevel(index, true);
      },
      launchStoryPuzzle(puzzleId: string, customPuppetId?: string | null) {
        self.launchStoryPuzzle(puzzleId, customPuppetId ?? null);
      },
      launchStoryAct5Finale(customPuppetId?: string | null) {
        self.launchStoryAct5Finale(customPuppetId ?? null);
      },
      setSpotlightGel(gel: SpotlightGelId) {
        self.setSpotlightGel(gel, true);
      },
      setVignetteFrame(frame: VignetteFrameId) {
        self.setVignetteFrame(frame, true);
      },
      setGraphicsQuality(quality: GraphicsQuality) {
        self.setGraphicsQuality(quality);
      },
      setShadowSoftness(softness: number) {
        self.setShadowSoftness(softness, true);
      },
      equipHat(hat: HatId) {
        self.equipHat(hat);
      },
      equipScarf(scarf: ScarfId) {
        self.equipScarf(scarf);
      },
      toggleInstrument(instrument: InstrumentId) {
        self.toggleInstrument(instrument);
      },
      triggerInstrument(instrument: InstrumentId) {
        self.triggerInstrumentProp(instrument, 1.0);
      },
      openPlaybill() {
        self.openPlaybill();
      },
      openWardrobe() {
        self.openWardrobe();
      },
      openSceneryDesigner() {
        self.openSceneryDesigner();
      },
      openPuppetWorkshop() {
        self.openPuppetWorkshop();
      },
      openMusicComposer() {
        self.openMusicComposer();
      },
      previewCustomPuppet(id: string) {
        const found = self.customPuppets.find((p) => p.id === id) ?? self.customPuppets[0];
        if (found) {
          self.previewCustomPuppetOnStage(found);
        }
      },
      openStoryStudio() {
        self.openStoryStudio('puzzles');
      },
      openLobby() {
        self.openLobby('wall');
      },
      openLobbyScreenings() {
        self.openLobby('screenings');
      },
      shareStoryToLobby(id: string) {
        const found = self.savedStories.find((s) => s.id === id);
        if (found) {
          self.shareStoryToLobby(found);
        }
      },
      openGuestbook() {
        self.openGuestbook();
      },
      enterPhotoMode() {
        self.enterPhotoMode();
      },
      exitPhotoMode() {
        self.exitPhotoMode();
      },
      setPhotoFilter(filter: PhotoFilterId) {
        self.setPhotoFilter(filter);
      },
      setPhotoFrame(frame: PhotoFrameId) {
        self.setPhotoFrame(frame);
      },
      exportPostcard() {
        return self.exportPostcard();
      },
    };
  }
}

document.fonts.ready.finally(() => {
  new SilhouetteSymphonyGame();
});
