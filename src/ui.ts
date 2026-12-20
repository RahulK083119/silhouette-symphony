import EventEmitter from 'eventemitter3';
import { CHAPTERS, LEVELS, STORY_PUPPET_CATALOG, STORY_PUZZLE_ACTS } from './levels';
import {
  BackstageSceneryData,
  CampaignProgress,
  ComposerScaleId,
  ComposerTrackId,
  CustomMusicComposition,
  CustomPuppetDef,
  CustomPuppetJointId,
  CustomPuppetMaterial,
  CustomPuppetPart,
  CutoutShapeId,
  GameMode,
  GraphicsQuality,
  GuestbookEntry,
  GuestbookReactionId,
  GuestbookStampId,
  HatId,
  InstrumentId,
  KeepsakePhoto,
  LeaderboardEntry,
  LevelConfig,
  LobbyPosterState,
  MusicComposerState,
  PaperCutoutDef,
  PhotoFilterId,
  PhotoFrameId,
  PosterMotifId,
  ScarfId,
  ShowPoster,
  SpotlightGelId,
  StingerPresetId,
  StoryPerformance,
  StoryPuppetShapeId,
  TimeAttackLeaderboardEntry,
  VignetteFrameId,
} from './types';
import { SPOTLIGHT_GELS } from './theatre';
import {
  PuppetWorkshopPreview,
  WORKSHOP_JOINTS,
  WORKSHOP_PART_CATALOG,
  WORKSHOP_PRESETS,
  createDraftFromWorkshopPreset,
  createPartFromCatalog,
} from './puppetWorkshop';
import {
  COMPOSER_PRESETS,
  COMPOSER_SCALES,
  COMPOSER_STEP_COUNT,
  COMPOSER_TRACKS,
  STINGER_PRESETS,
  cloneComposition,
  createEmptyTracks,
} from './musicComposer';
import {
  HAT_CATALOG,
  INSTRUMENT_CATALOG,
  SCARF_CATALOG,
  isHatUnlocked,
  isScarfUnlocked,
} from './wardrobe';
import {
  CUTOUT_SHAPES,
  DESIGNER_CANVAS_H,
  DESIGNER_CANVAS_W,
  SCENERY_PALETTE,
  SCENERY_PRESETS,
  SceneryPresetId,
  applyPresetToCanvas,
  drawCutoutPreview2D,
} from './sceneryDesigner';
import { PHOTO_CAMERA_PRESETS, PHOTO_FILTERS, PHOTO_FRAMES, triggerPngDownload } from './photoMode';
import { STORY_TEMPLATES, createDraftFromTemplate } from './storyMode';
import {
  POSTER_BACKGROUNDS,
  POSTER_CANVAS_H,
  POSTER_CANVAS_W,
  POSTER_MOTIFS,
  POSTER_RENDER_SCALE,
  POSTER_SILHOUETTES,
  POSTER_STAMP_COLORS,
  POSTER_TEMPLATES,
  createBlankPosterDraft,
  renderPosterToContext,
  renderPosterToDataUrl,
} from './posterDesigner';
import { LobbyScreeningPlayer } from './lobbyScreening';
import { getCachedSystemLanguage } from './ytPlayables';

function formatLocaleInt(n: number): string {
  const locale = getCachedSystemLanguage() ?? undefined;
  return Math.round(n).toLocaleString(locale);
}

export interface UIEvents {
  start: [mode: GameMode];
  menu: [];
  retry: [];
  rewardTimeContinue: [];
  toggleGuide: [];
  toggleMute: [];
  toggleQuality: [];
  shadowSoftnessChange: [softness: number, commit: boolean];
  selectPuppet: [index: number];
  selectGel: [gel: SpotlightGelId];
  selectVignette: [frame: VignetteFrameId];
  openWorkshop: [];
  closeWorkshop: [];
  workshopSavePuppet: [puppet: CustomPuppetDef];
  workshopDeletePuppet: [id: string];
  workshopPreviewOnStage: [puppet: CustomPuppetDef];
  workshopExitStagePreview: [];
  workshopUseInStory: [puppet: CustomPuppetDef];
  workshopCastInAct5: [puppet: CustomPuppetDef];
  workshopPartSfx: [];
  openComposer: [];
  closeComposer: [];
  composerSave: [comp: CustomMusicComposition];
  composerDelete: [id: string];
  composerSetActive: [id: string | null];
  composerPreviewToggle: [comp: CustomMusicComposition];
  composerLiveUpdate: [comp: CustomMusicComposition];
  composerPreviewNote: [trackId: ComposerTrackId, scaleId: ComposerScaleId, pitchIdx: number];
  composerTestStinger: [presetId: StingerPresetId];
  curtainCallReplay: [];
  curtainCallPhoto: [];
  curtainCallStory: [];
  saveScore: [initials: string];
  openLeaderboard: [];
  openPlaybill: [];
  closePlaybill: [];
  selectLevel: [levelIndex: number];
  openWardrobe: [];
  closeWardrobe: [];
  equipHat: [hat: HatId];
  equipScarf: [scarf: ScarfId];
  toggleInstrument: [instrument: InstrumentId];
  testFoleyProp: [instrument: InstrumentId];
  launchStoryPuzzle: [puzzleId: string, customPuppetId?: string | null];
  openScenery: [];
  closeScenery: [];
  sceneryChanged: [data: BackstageSceneryData];
  sceneryBrushSfx: [];
  sceneryCutoutSfx: [];
  enterPhotoMode: [];
  exitPhotoMode: [];
  selectPhotoFilter: [filter: PhotoFilterId];
  selectPhotoFrame: [frame: PhotoFrameId];
  selectPhotoAngle: [presetId: string];
  snapKeepsake: [];
  exportPostcard: [];
  openGallery: [];
  closeGallery: [];
  deleteKeepsake: [id: string];
  openStoryStudio: [];
  closeStoryStudio: [];
  storyRecordLive: [draft: StoryPerformance, useMic: boolean];
  storyPreview: [draft: StoryPerformance];
  storySaveDraft: [draft: StoryPerformance];
  storyShareDraft: [draft: StoryPerformance];
  storyPlaySaved: [id: string];
  storyShareSaved: [id: string];
  storyShareActive: [];
  storyDeleteSaved: [id: string];
  storyTriggerNextCue: [];
  storyStopRecording: [];
  storyCancelRecording: [];
  storyTogglePause: [];
  storyRestartPlayback: [];
  storyToggleTts: [];
  storyExitPlayback: [];
  storySelectGel: [gel: SpotlightGelId];
  openLobby: [];
  closeLobby: [];
  lobbySavePoster: [poster: ShowPoster, hangSlotIndex: number | null];
  lobbyAssignWallSlot: [slotIndex: number, posterId: string | null];
  lobbyFeaturePoster: [posterId: string];
  lobbyDeletePoster: [posterId: string];
  lobbyPosterSfx: [kind: 'stamp' | 'brush'];
  lobbyApplaudStory: [storyId: string];
  lobbyWatchOnStage: [story: StoryPerformance];
  lobbyScreeningCue: [speaker: string, text: string, ttsEnabled: boolean];
  lobbyScreeningFinish: [];
  openGuestbook: [];
  closeGuestbook: [];
  guestbookSubmit: [
    payload: {
      penName: string;
      rating: number;
      review: string;
      reaction: GuestbookReactionId | null;
      stamp: GuestbookStampId | null;
    }
  ];
  guestbookStampSelect: [];
  guestbookPageTurn: [];
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 20; // r = 20 -> 125.66

type DesignerTool = 'brush' | 'eraser' | 'stamp' | 'freehand';
type DesignerSize = 'small' | 'medium' | 'large';

export class UIController extends EventEmitter<UIEvents> {
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private hudActNum = document.getElementById('hud-act-num')!;
  private hudActTitle = document.getElementById('hud-act-title')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private hudModeLabel = document.getElementById('hud-mode-label')!;
  private hudTaScore = document.getElementById('hud-ta-score')!;
  private hudObstacleAlert = document.getElementById('hud-obstacle-alert')!;

  private hudMatchCard = document.getElementById('hud-match-card')!;
  private ringMatchArc = document.getElementById('ring-match-arc')!;
  private ringLockArc = document.getElementById('ring-lock-arc')!;
  private hudMatchPct = document.getElementById('hud-match-pct')!;
  private hudMatchStatus = document.getElementById('hud-match-status')!;
  private hudHoldBar = document.getElementById('hud-hold-bar')!;

  private btnPlaybill = document.getElementById('btn-playbill')!;
  private btnLobby = document.getElementById('btn-lobby')!;
  private btnStory = document.getElementById('btn-story')!;
  private btnWorkshop = document.getElementById('btn-workshop')!;
  private btnComposer = document.getElementById('btn-composer')!;
  private btnWardrobe = document.getElementById('btn-wardrobe')!;
  private btnScenery = document.getElementById('btn-scenery')!;
  private btnPhoto = document.getElementById('btn-photo')!;

  // Act 5 Cascading Spotlight Cue HUD pill & Curtain Call modal
  private hudSpotlightCue = document.getElementById('hud-spotlight-cue')!;
  private hudSpotlightCueDot = document.getElementById('hud-spotlight-cue-dot')!;
  private hudSpotlightCueText = document.getElementById('hud-spotlight-cue-text')!;
  private storyPuzzleCustomSelect = document.getElementById('story-puzzle-custom-select') as HTMLSelectElement;
  private screenCurtainCall = document.getElementById('screen-curtain-call')!;
  private curtainCallSubtitle = document.getElementById('curtain-call-subtitle')!;
  private curtainCallTime = document.getElementById('curtain-call-time')!;
  private curtainCallEnsemble = document.getElementById('curtain-call-ensemble')!;
  private curtainCallScore = document.getElementById('curtain-call-score')!;

  // Orchestra Pit (Music Composer) modal elements & state
  private screenComposer = document.getElementById('screen-composer')!;
  private composerNameInput = document.getElementById('composer-name-input') as HTMLInputElement;
  private composerPresetRow = document.getElementById('composer-preset-row')!;
  private btnComposerPlay = document.getElementById('btn-composer-play') as HTMLButtonElement;
  private btnComposerActivate = document.getElementById('btn-composer-activate') as HTMLButtonElement;
  private composerBpmSlider = document.getElementById('composer-bpm-slider') as HTMLInputElement;
  private composerBpmVal = document.getElementById('composer-bpm-val')!;
  private composerScaleSelect = document.getElementById('composer-scale-select') as HTMLSelectElement;
  private composerStatusMsg = document.getElementById('composer-status-msg')!;
  private composerStepHeader = document.getElementById('composer-step-header')!;
  private composerTracksContainer = document.getElementById('composer-tracks-container')!;
  private stingerApproachSelect = document.getElementById('stinger-approach') as HTMLSelectElement;
  private stingerLockSelect = document.getElementById('stinger-lock') as HTMLSelectElement;
  private stingerCurtainSelect = document.getElementById('stinger-curtain') as HTMLSelectElement;
  private stingerFinaleSelect = document.getElementById('stinger-finale') as HTMLSelectElement;
  private composerSavedList = document.getElementById('composer-saved-list')!;
  private composerStateCache: MusicComposerState = {
    compositions: COMPOSER_PRESETS.map((p) => cloneComposition(p)),
    activeCompositionId: null,
  };
  private composerDraft: CustomMusicComposition = cloneComposition(COMPOSER_PRESETS[0]);
  private composerPlayheadStep = -1;
  private composerIsPreviewPlaying = false;
  private btnSettings = document.getElementById('btn-settings')!;
  private btnTitleSettings = document.getElementById('btn-title-settings')!;
  private btnQuality = document.getElementById('btn-quality')!;
  private btnTitleQuality = document.getElementById('btn-title-quality')!;
  private btnGuide = document.getElementById('btn-guide')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnMenu = document.getElementById('btn-menu')!;

  // Floating Lighting Studio & Stage Settings drawer + Vintage Vignette overlay
  private vintageVignetteOverlay = document.getElementById('vintage-vignette-overlay')!;
  private settingsDrawer = document.getElementById('settings-drawer')!;
  private btnSettingsClose = document.getElementById('btn-settings-close')!;
  private settingsGelVal = document.getElementById('settings-gel-val')!;
  private settingsGelBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#settings-gel-grid .settings-gel-btn')
  );
  private settingsVignetteVal = document.getElementById('settings-vignette-val')!;
  private settingsVignetteBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#settings-vignette-grid .settings-vignette-btn')
  );
  private sliderShadowSoftness = document.getElementById('slider-shadow-softness') as HTMLInputElement;
  private shadowSoftnessVal = document.getElementById('shadow-softness-val')!;
  private shadowPresetBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#shadow-softness-presets .settings-preset-btn')
  );
  private btnSettingsQuality = document.getElementById('btn-settings-quality')!;
  private btnSettingsGuide = document.getElementById('btn-settings-guide')!;
  private btnSettingsMute = document.getElementById('btn-settings-mute')!;

  // Custom Puppet Designer Workshop elements & state
  private screenWorkshop = document.getElementById('screen-workshop')!;
  private workshopStageBar = document.getElementById('workshop-stage-bar')!;
  private workshopStageName = document.getElementById('workshop-stage-name')!;
  private workshopPreviewCanvas = document.getElementById('workshop-preview-canvas') as HTMLCanvasElement;
  private workshopRotSlider = document.getElementById('workshop-rot-slider') as HTMLInputElement;
  private workshopRotVal = document.getElementById('workshop-rot-val')!;
  private btnWorkshopSpin = document.getElementById('btn-workshop-spin') as HTMLButtonElement;
  private workshopPresetRow = document.getElementById('workshop-preset-row')!;
  private workshopSavedCount = document.getElementById('workshop-saved-count')!;
  private workshopSavedList = document.getElementById('workshop-saved-list')!;
  private workshopNameInput = document.getElementById('workshop-name-input') as HTMLInputElement;
  private workshopStatusMsg = document.getElementById('workshop-status-msg')!;
  private workshopPartPalette = document.getElementById('workshop-part-palette')!;
  private workshopPartsStrip = document.getElementById('workshop-parts-strip')!;
  private workshopInspector = document.getElementById('workshop-inspector')!;
  private workshopJointRow = document.getElementById('workshop-joint-row')!;
  private workshopMatBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#workshop-mat-row [data-wmat]')
  );
  private wSliderU = document.getElementById('wslider-u') as HTMLInputElement;
  private wSliderV = document.getElementById('wslider-v') as HTMLInputElement;
  private wSliderSx = document.getElementById('wslider-sx') as HTMLInputElement;
  private wSliderSy = document.getElementById('wslider-sy') as HTMLInputElement;
  private wSliderRot = document.getElementById('wslider-rot') as HTMLInputElement;
  private wSliderDz = document.getElementById('wslider-dz') as HTMLInputElement;
  private wValU = document.getElementById('wval-u')!;
  private wValV = document.getElementById('wval-v')!;
  private wValSx = document.getElementById('wval-sx')!;
  private wValSy = document.getElementById('wval-sy')!;
  private wValRot = document.getElementById('wval-rot')!;
  private wValDz = document.getElementById('wval-dz')!;
  private workshopPreview: PuppetWorkshopPreview | null = null;
  private workshopDraft: CustomPuppetDef = createDraftFromWorkshopPreset(WORKSHOP_PRESETS[0]);
  private workshopSelectedPartId: string | null = null;
  private customPuppetsCache: CustomPuppetDef[] = [];

  private puppetSwitcher = document.getElementById('puppet-switcher')!;
  private puppetTabs: HTMLButtonElement[] = [];
  private gelSwatches = Array.from(document.querySelectorAll<HTMLButtonElement>('#gel-bar .gel-swatch'));
  private hudHint = document.getElementById('hud-hint')!;

  private actBanner = document.getElementById('act-banner')!;
  private bannerTitle = document.getElementById('banner-title')!;
  private bannerSub = document.getElementById('banner-sub')!;
  private bannerUnlock = document.getElementById('banner-unlock')!;
  private bannerWardrobeStrip = document.getElementById('banner-wardrobe-strip')!;

  private screenTitle = document.getElementById('screen-title')!;
  private screenPlaybill = document.getElementById('screen-playbill')!;
  private screenStory = document.getElementById('screen-story')!;
  private screenWardrobe = document.getElementById('screen-wardrobe')!;
  private screenLobby = document.getElementById('screen-lobby')!;
  private screenGuestbook = document.getElementById('screen-guestbook')!;
  private screenScenery = document.getElementById('screen-scenery')!;
  private screenGallery = document.getElementById('screen-gallery')!;
  private screenLeaderboard = document.getElementById('screen-leaderboard')!;
  private screenEnd = document.getElementById('screen-end')!;
  private lbTbody = document.getElementById('lb-tbody')!;

  // Theatre Guestbook & 3D Podium Prompt elements
  private guestbookPodiumPrompt = document.getElementById('guestbook-podium-prompt') as HTMLButtonElement;
  private lobbyGuestbookTeaser = document.getElementById('lobby-guestbook-teaser')!;
  private gbSummaryBadge = document.getElementById('gb-summary-badge')!;
  private gbEntriesList = document.getElementById('gb-entries-list')!;
  private gbPageIndicator = document.getElementById('gb-page-indicator')!;
  private btnGbPrev = document.getElementById('btn-gb-prev') as HTMLButtonElement;
  private btnGbNext = document.getElementById('btn-gb-next') as HTMLButtonElement;
  private gbPenNameInput = document.getElementById('gb-pen-name') as HTMLInputElement;
  private gbReviewInput = document.getElementById('gb-review-input') as HTMLTextAreaElement;
  private gbCharCount = document.getElementById('gb-char-count')!;
  private gbRatingCaption = document.getElementById('gb-rating-caption')!;
  private gbStatusMsg = document.getElementById('gb-status-msg')!;
  private gbStarBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('#gb-star-picker .gb-star-btn'));
  private gbReactionBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('#gb-reaction-row .gb-reaction-pill'));
  private gbStampPicker = document.getElementById('gb-stamp-picker')!;
  private gbStampSelectedName = document.getElementById('gb-stamp-selected-name')!;
  private gbEntriesCache: GuestbookEntry[] = [];
  private gbCurrentPage = 0;
  private gbSelectedRating = 5;
  private gbSelectedReaction: GuestbookReactionId | null = 'standing_ovation';
  private gbSelectedStamp: GuestbookStampId | null = 'golden_dragon';
  private gbFreshEntryId: string | null = null;

  // Theatre Lobby, Community Screenings & Marquee Poster Designer elements
  private btnLobbyTabWall = document.getElementById('btn-lobby-tab-wall')!;
  private btnLobbyTabScreenings = document.getElementById('btn-lobby-tab-screenings')!;
  private btnLobbyTabDesigner = document.getElementById('btn-lobby-tab-designer')!;
  private lobbyPanelWall = document.getElementById('lobby-panel-wall')!;
  private lobbyPanelScreenings = document.getElementById('lobby-panel-screenings')!;
  private lobbyPanelDesigner = document.getElementById('lobby-panel-designer')!;
  private lobbyScreeningsCount = document.getElementById('lobby-screenings-count')!;
  private lobbyScreeningTeaser = document.getElementById('lobby-screening-teaser')!;
  private lobbyScreeningCanvas = document.getElementById('lobby-screening-canvas') as HTMLCanvasElement;
  private lobbyScreeningList = document.getElementById('lobby-screening-list')!;
  private screeningNowTitle = document.getElementById('screening-now-title')!;
  private screeningNowMeta = document.getElementById('screening-now-meta')!;
  private screeningApplauseCount = document.getElementById('screening-applause-count')!;
  private btnScreeningPlayPause = document.getElementById('btn-screening-play-pause')!;
  private btnScreeningTts = document.getElementById('btn-screening-tts')!;
  private screeningPlayer: LobbyScreeningPlayer | null = null;
  private screeningTtsEnabled = true;
  private communityStoriesCache: StoryPerformance[] = [];
  private activeScreeningStoryId: string | null = null;
  private lobbyMarqueeTitle = document.getElementById('lobby-marquee-title')!;
  private lobbyMarqueeSub = document.getElementById('lobby-marquee-sub')!;
  private lobbyWallGrid = document.getElementById('lobby-wall-grid')!;
  private lobbyArchiveStrip = document.getElementById('lobby-archive-strip')!;
  private lobbyInspectBox = document.getElementById('lobby-inspect-box')!;
  private lobbyInspectImg = document.getElementById('lobby-inspect-img') as HTMLImageElement;
  private lobbyInspectPosterId: string | null = null;
  private lobbyStateCache: LobbyPosterState = { posters: [], wallSlots: [null, null, null, null] };
  private lobbyCompletedActs = new Set<number>();
  private lobbyKeepsakes: KeepsakePhoto[] = [];

  private posterPreviewCanvas = document.getElementById('poster-preview-canvas') as HTMLCanvasElement;
  private posterPreviewCtx: CanvasRenderingContext2D;
  private posterPaintCanvas: HTMLCanvasElement;
  private posterPaintCtx: CanvasRenderingContext2D;
  private posterHasPaint = false;
  private posterIsPainting = false;
  private posterLastPaintPt: { x: number; y: number } | null = null;
  private posterTool: 'stamp' | 'brush' = 'stamp';
  private posterMotif: PosterMotifId = 'star';
  private posterStampColor = POSTER_STAMP_COLORS[0].hex;
  private posterTitleInput = document.getElementById('poster-title-input') as HTMLInputElement;
  private posterSubtitleInput = document.getElementById('poster-subtitle-input') as HTMLInputElement;
  private posterTemplateRow = document.getElementById('poster-template-row')!;
  private posterBgRow = document.getElementById('poster-bg-row')!;
  private posterSilhouetteRow = document.getElementById('poster-silhouette-row')!;
  private posterKeepsakeWrap = document.getElementById('poster-keepsake-wrap')!;
  private posterKeepsakeRow = document.getElementById('poster-keepsake-row')!;
  private posterMotifRow = document.getElementById('poster-motif-row')!;
  private posterStampColorRow = document.getElementById('poster-stamp-color-row')!;
  private posterChkCurtains = document.getElementById('poster-chk-curtains') as HTMLInputElement;
  private posterChkSpotlights = document.getElementById('poster-chk-spotlights') as HTMLInputElement;
  private posterChkStars = document.getElementById('poster-chk-stars') as HTMLInputElement;
  private posterSlotSelect = document.getElementById('poster-slot-select') as HTMLSelectElement;
  private posterDesignerTip = document.getElementById('poster-designer-tip')!;
  private posterDraft: ShowPoster = createBlankPosterDraft();
  private posterKeepsakeImg: HTMLImageElement | null = null;

  // Story Mode Studio & Live HUD elements
  private btnStoryTabCreate = document.getElementById('btn-story-tab-create')!;
  private btnStoryTabPuzzles = document.getElementById('btn-story-tab-puzzles')!;
  private btnStoryTabSaved = document.getElementById('btn-story-tab-saved')!;
  private storyPanelCreate = document.getElementById('story-panel-create')!;
  private storyPanelPuzzles = document.getElementById('story-panel-puzzles')!;
  private storyPanelSaved = document.getElementById('story-panel-saved')!;
  private storyPuzzleGrid = document.getElementById('story-puzzle-grid')!;
  private storyBestTimesMs: Record<string, number> = {};
  private storyTitleInput = document.getElementById('story-title-input') as HTMLInputElement;
  private storyStudioGelSwatches = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#story-studio-gel-bar .gel-swatch')
  );
  private storyTemplateRow = document.getElementById('story-template-row')!;
  private storyCastList = document.getElementById('story-cast-list')!;
  private storyCueList = document.getElementById('story-cue-list')!;
  private storyChkTts = document.getElementById('story-chk-tts') as HTMLInputElement;
  private storyChkMic = document.getElementById('story-chk-mic') as HTMLInputElement;
  private storySavedList = document.getElementById('story-saved-list')!;
  private btnStoryAddPuppet = document.getElementById('btn-story-add-puppet') as HTMLButtonElement;

  private storyHud = document.getElementById('story-hud')!;
  private storyHudKicker = document.getElementById('story-hud-kicker')!;
  private storyHudTitle = document.getElementById('story-hud-title')!;
  private storyHudSub = document.getElementById('story-hud-sub')!;
  private storyRecControls = document.getElementById('story-rec-controls')!;
  private storyPlayControls = document.getElementById('story-play-controls')!;
  private btnStoryPlayPause = document.getElementById('btn-story-play-pause')!;
  private btnStoryTtsToggle = document.getElementById('btn-story-tts-toggle')!;
  private storySubtitle = document.getElementById('story-subtitle')!;
  private storySubSpeaker = document.getElementById('story-sub-speaker')!;
  private storySubText = document.getElementById('story-sub-text')!;
  private storyProgressFill = document.getElementById('story-progress-fill')!;
  private storyStageControls = document.getElementById('story-stage-controls')!;
  private storyStageHint = document.getElementById('story-stage-hint')!;
  private storyPuppetSwitcher = document.getElementById('story-puppet-switcher')!;
  private storyPuppetTabs: HTMLButtonElement[] = [];
  private storyGelSwatches = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#story-gel-bar .gel-swatch')
  );
  private storyDraft: StoryPerformance = createDraftFromTemplate(STORY_TEMPLATES[0]);
  private storyCompletedActs = 0;

  private playbillChapterTabs = document.getElementById('playbill-chapter-tabs')!;
  private playbillChapterDesc = document.getElementById('playbill-chapter-desc')!;
  private playbillLevelGrid = document.getElementById('playbill-level-grid')!;
  private selectedPlaybillChapter = 0;

  private wardrobeProgressLabel = document.getElementById('wardrobe-progress-label')!;
  private wardrobeHatGrid = document.getElementById('wardrobe-hat-grid')!;
  private wardrobeScarfGrid = document.getElementById('wardrobe-scarf-grid')!;
  private wardrobeInstrumentGrid = document.getElementById('wardrobe-instrument-grid')!;
  private wardrobeFoleyGrid = document.getElementById('wardrobe-foley-grid')!;

  // Backstage Scene Designer state & elements
  private sceneryPaintCanvas = document.getElementById('scenery-paint-canvas') as HTMLCanvasElement;
  private sceneryOverlayCanvas = document.getElementById('scenery-overlay-canvas') as HTMLCanvasElement;
  private sceneryPaintCtx: CanvasRenderingContext2D;
  private sceneryOverlayCtx: CanvasRenderingContext2D;
  private sceneryStatusTip = document.getElementById('scenery-status-tip')!;
  private sceneryTool: DesignerTool = 'brush';
  private scenerySize: DesignerSize = 'medium';
  private sceneryColor = SCENERY_PALETTE[0].hex;
  private sceneryStampShape: CutoutShapeId = 'tree';
  private sceneryCutouts: PaperCutoutDef[] = [];
  private sceneryPresetId = 'blank';
  private isPainting = false;
  private lastPaintPt: { x: number; y: number } | null = null;
  private freehandPts: Array<{ x: number; y: number }> = [];
  private sceneryHasPaint = false;

  // Photo Mode & Gallery elements
  private photoFlash = document.getElementById('photo-flash')!;
  private photoToast = document.getElementById('photo-toast')!;
  private photoHud = document.getElementById('photo-hud')!;
  private photoFramePreview = document.getElementById('photo-frame-preview')!;
  private photoAngleRow = document.getElementById('photo-angle-row')!;
  private photoFilterRow = document.getElementById('photo-filter-row')!;
  private photoFrameRow = document.getElementById('photo-frame-row')!;
  private btnPhotoGallery = document.getElementById('btn-photo-gallery')!;
  private galleryGrid = document.getElementById('gallery-grid')!;
  private photoToastTimer: number | null = null;

  // Leaderboard modal tabs & caches
  private lbHeading = document.getElementById('lb-heading')!;
  private lbSubtitle = document.getElementById('lb-subtitle')!;
  private lbThead = document.getElementById('lb-thead')!;
  private btnLbTabTa = document.getElementById('btn-lb-tab-ta')!;
  private btnLbTabTimed = document.getElementById('btn-lb-tab-timed')!;
  private lbActiveTab: 'time_attack' | 'timed' = 'time_attack';
  private lbTimedCache: LeaderboardEntry[] = [];
  private lbTimeAttackCache: TimeAttackLeaderboardEntry[] = [];

  private endKicker = document.getElementById('end-kicker')!;
  private endTitle = document.getElementById('end-title')!;
  private endStat = document.getElementById('end-stat')!;
  private endDesc = document.getElementById('end-desc')!;
  private endInitialsWrap = document.getElementById('end-initials-wrap')!;
  private inputInitials = document.getElementById('input-initials') as HTMLInputElement;
  private btnSaveScore = document.getElementById('btn-save-score')!;
  private endLbTable = document.getElementById('end-lb-table')!;
  private endLbThead = document.getElementById('end-lb-thead')!;
  private endLbTbody = document.getElementById('end-lb-tbody')!;
  private btnEndPhoto = document.getElementById('btn-end-photo')!;
  private btnEndRewardTime = document.getElementById('btn-end-reward-time') as HTMLButtonElement | null;
  private btnRetry = document.getElementById('btn-retry')!;

  private currentThreshold = 90;
  private bannerTimeout: number | null = null;

  constructor() {
    super();

    this.sceneryPaintCtx = this.sceneryPaintCanvas.getContext('2d')!;
    this.sceneryOverlayCtx = this.sceneryOverlayCanvas.getContext('2d')!;
    this.posterPreviewCtx = this.posterPreviewCanvas.getContext('2d')!;
    this.posterPaintCanvas = document.createElement('canvas');
    this.posterPaintCanvas.width = POSTER_CANVAS_W * POSTER_RENDER_SCALE;
    this.posterPaintCanvas.height = POSTER_CANVAS_H * POSTER_RENDER_SCALE;
    this.posterPaintCtx = this.posterPaintCanvas.getContext('2d')!;
    this.posterPaintCtx.setTransform(POSTER_RENDER_SCALE, 0, 0, POSTER_RENDER_SCALE, 0, 0);

    document.getElementById('btn-start-timed')!.addEventListener('click', () => {
      this.emit('start', 'timed');
    });
    document.getElementById('btn-start-time-attack')!.addEventListener('click', () => {
      this.emit('start', 'time_attack');
    });
    document.getElementById('btn-start-relaxed')!.addEventListener('click', () => {
      this.emit('start', 'relaxed');
    });
    document.getElementById('btn-open-playbill')!.addEventListener('click', () => {
      this.emit('openPlaybill');
    });
    document.getElementById('btn-open-lobby')!.addEventListener('click', () => {
      this.emit('openLobby');
    });
    document.getElementById('btn-open-story')!.addEventListener('click', () => {
      this.emit('openStoryStudio');
    });
    document.getElementById('btn-open-workshop')!.addEventListener('click', () => {
      this.emit('openWorkshop');
    });
    document.getElementById('btn-open-composer')!.addEventListener('click', () => {
      this.emit('openComposer');
    });
    document.getElementById('btn-story-open-workshop')!.addEventListener('click', () => {
      this.emit('openWorkshop');
    });
    document.getElementById('btn-story-open-composer')!.addEventListener('click', () => {
      this.emit('openComposer');
    });
    document.getElementById('btn-story-puzzles-workshop')!.addEventListener('click', () => {
      this.emit('openWorkshop');
    });
    document.getElementById('btn-story-puzzles-composer')!.addEventListener('click', () => {
      this.emit('openComposer');
    });
    document.getElementById('btn-open-wardrobe')!.addEventListener('click', () => {
      this.emit('openWardrobe');
    });
    document.getElementById('btn-open-scenery')!.addEventListener('click', () => {
      this.emit('openScenery');
    });
    document.getElementById('btn-open-gallery')!.addEventListener('click', () => {
      this.emit('openGallery');
    });
    document.getElementById('btn-open-leaderboard')!.addEventListener('click', () => {
      this.emit('openLeaderboard');
    });
    this.btnLbTabTa.addEventListener('click', () => {
      this.setLeaderboardModalTab('time_attack');
    });
    this.btnLbTabTimed.addEventListener('click', () => {
      this.setLeaderboardModalTab('timed');
    });
    document.getElementById('btn-lb-play-ta')!.addEventListener('click', () => {
      this.screenLeaderboard.classList.remove('visible');
      this.emit('start', 'time_attack');
    });
    document.getElementById('btn-lb-close')!.addEventListener('click', () => {
      this.screenLeaderboard.classList.remove('visible');
      this.screenTitle.classList.add('visible');
    });

    document.getElementById('btn-playbill-close')!.addEventListener('click', () => {
      this.emit('closePlaybill');
    });
    document.getElementById('btn-playbill-time-attack')!.addEventListener('click', () => {
      this.screenPlaybill.classList.remove('visible');
      this.emit('start', 'time_attack');
    });
    document.getElementById('btn-playbill-finale')!.addEventListener('click', () => {
      this.emit('selectLevel', LEVELS.length - 1);
    });
    this.btnEndPhoto.addEventListener('click', () => {
      this.screenEnd.classList.remove('visible');
      this.emit('enterPhotoMode');
    });

    document.getElementById('btn-wardrobe-close')!.addEventListener('click', () => {
      this.emit('closeWardrobe');
    });
    document.getElementById('btn-banner-wardrobe')!.addEventListener('click', () => {
      this.hideActBanner();
      this.emit('openWardrobe');
    });
    document.getElementById('btn-banner-scenery')!.addEventListener('click', () => {
      this.hideActBanner();
      this.emit('openScenery');
    });
    document.getElementById('btn-banner-photo')!.addEventListener('click', () => {
      this.hideActBanner();
      this.emit('enterPhotoMode');
    });

    this.btnPlaybill.addEventListener('click', () => this.emit('openPlaybill'));
    this.btnLobby.addEventListener('click', () => this.emit('openLobby'));
    this.btnStory.addEventListener('click', () => this.emit('openStoryStudio'));
    this.btnWorkshop.addEventListener('click', () => this.emit('openWorkshop'));
    this.btnComposer.addEventListener('click', () => this.emit('openComposer'));
    this.btnWardrobe.addEventListener('click', () => this.emit('openWardrobe'));
    this.btnScenery.addEventListener('click', () => this.emit('openScenery'));
    this.btnPhoto.addEventListener('click', () => this.emit('enterPhotoMode'));
    this.btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleSettingsDrawer();
    });
    this.btnTitleSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleSettingsDrawer();
    });
    this.btnSettingsClose.addEventListener('click', () => this.closeSettingsDrawer());
    this.btnQuality.addEventListener('click', () => this.emit('toggleQuality'));
    this.btnTitleQuality.addEventListener('click', () => this.emit('toggleQuality'));
    this.btnSettingsQuality.addEventListener('click', () => this.emit('toggleQuality'));
    this.btnGuide.addEventListener('click', () => this.emit('toggleGuide'));
    this.btnSettingsGuide.addEventListener('click', () => this.emit('toggleGuide'));
    this.btnMute.addEventListener('click', () => this.emit('toggleMute'));
    this.btnSettingsMute.addEventListener('click', () => this.emit('toggleMute'));
    this.btnMenu.addEventListener('click', () => {
      this.closeSettingsDrawer();
      this.emit('menu');
    });

    for (const btn of this.settingsGelBtns) {
      btn.addEventListener('click', () => {
        const gel = btn.dataset.settingsGel as SpotlightGelId | undefined;
        if (gel) this.emit('selectGel', gel);
      });
    }
    for (const btn of this.settingsVignetteBtns) {
      btn.addEventListener('click', () => {
        const frame = btn.dataset.vignette as VignetteFrameId | undefined;
        if (frame) this.emit('selectVignette', frame);
      });
    }

    this.sliderShadowSoftness.addEventListener('input', () => {
      const val = Math.max(0, Math.min(100, Number(this.sliderShadowSoftness.value))) / 100;
      this.updateShadowSoftnessDisplay(val);
      this.emit('shadowSoftnessChange', val, false);
    });
    this.sliderShadowSoftness.addEventListener('change', () => {
      const val = Math.max(0, Math.min(100, Number(this.sliderShadowSoftness.value))) / 100;
      this.updateShadowSoftnessDisplay(val);
      this.emit('shadowSoftnessChange', val, true);
    });
    for (const btn of this.shadowPresetBtns) {
      btn.addEventListener('click', () => {
        const pct = Number(btn.dataset.softness ?? '45');
        const val = Math.max(0, Math.min(100, pct)) / 100;
        this.setShadowSoftness(val);
        this.emit('shadowSoftnessChange', val, true);
      });
    }
    document.addEventListener('pointerdown', (e) => {
      if (!this.settingsDrawer.classList.contains('visible')) return;
      const target = e.target as Node | null;
      if (
        target &&
        !this.settingsDrawer.contains(target) &&
        target !== this.btnSettings &&
        target !== this.btnTitleSettings
      ) {
        this.closeSettingsDrawer();
      }
    });

    for (const btn of this.gelSwatches) {
      btn.addEventListener('click', () => {
        const gel = btn.dataset.gel as SpotlightGelId | undefined;
        if (gel) this.emit('selectGel', gel);
      });
    }

    this.btnSaveScore.addEventListener('click', () => {
      this.emit('saveScore', this.inputInitials.value);
      this.endInitialsWrap.style.display = 'none';
    });

    document.getElementById('btn-retry')!.addEventListener('click', () => {
      this.emit('retry');
    });
    this.btnEndRewardTime?.addEventListener('click', () => {
      this.emit('rewardTimeContinue');
    });
    document.getElementById('btn-end-guestbook')!.addEventListener('click', () => {
      this.emit('openGuestbook');
    });
    document.getElementById('btn-end-menu')!.addEventListener('click', () => {
      this.emit('menu');
    });
    document.getElementById('btn-open-guestbook')!.addEventListener('click', () => {
      this.emit('openGuestbook');
    });
    document.getElementById('btn-lobby-open-guestbook')!.addEventListener('click', () => {
      this.emit('openGuestbook');
    });
    this.guestbookPodiumPrompt.addEventListener('click', () => {
      this.emit('openGuestbook');
    });

    this.initSceneryDesignerUI();
    this.initPhotoModeUI();
    this.initStoryStudioUI();
    this.initLobbyUI();
    this.initGuestbookUI();
    this.initPuppetWorkshopUI();
    this.initMusicComposerUI();
    this.initCurtainCallUI();
  }

  private initSceneryDesignerUI(): void {
    // Tool buttons
    const toolBtns = Array.from(
      document.querySelectorAll<HTMLButtonElement>('#scenery-tool-row .tool-pill')
    );
    for (const btn of toolBtns) {
      btn.addEventListener('click', () => {
        const t = btn.dataset.tool as DesignerTool | undefined;
        if (!t) return;
        this.sceneryTool = t;
        toolBtns.forEach((b) => b.classList.toggle('selected', b === btn));
        this.updateSceneryTip();
      });
    }

    // Brush size / cutout scale buttons
    const sizeBtns = Array.from(
      document.querySelectorAll<HTMLButtonElement>('#scenery-size-row .tool-pill')
    );
    for (const btn of sizeBtns) {
      btn.addEventListener('click', () => {
        const s = btn.dataset.size as DesignerSize | undefined;
        if (!s) return;
        this.scenerySize = s;
        sizeBtns.forEach((b) => b.classList.toggle('selected', b === btn));
      });
    }

    // Palette swatches
    const palRow = document.getElementById('scenery-palette-row')!;
    palRow.innerHTML = '';
    SCENERY_PALETTE.forEach((swatch, idx) => {
      const btn = document.createElement('button');
      btn.className = `color-swatch${idx === 0 ? ' selected' : ''}`;
      btn.style.background = swatch.hex;
      btn.title = swatch.name;
      btn.setAttribute('aria-label', swatch.name);
      btn.addEventListener('click', () => {
        this.sceneryColor = swatch.hex;
        palRow.querySelectorAll('.color-swatch').forEach((el) => el.classList.toggle('selected', el === btn));
      });
      palRow.appendChild(btn);
    });

    // Cutout shape picker
    const cutoutRow = document.getElementById('scenery-cutout-row')!;
    cutoutRow.innerHTML = '';
    CUTOUT_SHAPES.forEach((shape, idx) => {
      const btn = document.createElement('button');
      btn.className = `tool-pill${idx === 0 ? ' selected' : ''}`;
      btn.textContent = `${shape.icon} ${shape.label}`;
      btn.addEventListener('click', () => {
        this.sceneryStampShape = shape.id;
        this.sceneryTool = 'stamp';
        toolBtns.forEach((b) => b.classList.toggle('selected', b.dataset.tool === 'stamp'));
        cutoutRow.querySelectorAll('.tool-pill').forEach((el) => el.classList.toggle('selected', el === btn));
        this.updateSceneryTip();
      });
      cutoutRow.appendChild(btn);
    });

    // Presets
    const presetRow = document.getElementById('scenery-preset-row')!;
    presetRow.innerHTML = '';
    for (const preset of SCENERY_PRESETS) {
      const btn = document.createElement('button');
      btn.className = 'tool-pill';
      btn.textContent = preset.label;
      btn.addEventListener('click', () => {
        this.applySceneryPreset(preset.id);
      });
      presetRow.appendChild(btn);
    }

    document.getElementById('btn-scenery-undo-cutout')!.addEventListener('click', () => {
      if (this.sceneryCutouts.length > 0) {
        this.sceneryCutouts.pop();
        this.redrawSceneryOverlay();
        this.emitSceneryUpdate();
      }
    });

    document.getElementById('btn-scenery-clear-cutouts')!.addEventListener('click', () => {
      this.sceneryCutouts = [];
      this.redrawSceneryOverlay();
      this.emitSceneryUpdate();
    });

    document.getElementById('btn-scenery-clear-all')!.addEventListener('click', () => {
      this.applySceneryPreset('blank');
    });

    document.getElementById('btn-scenery-close')!.addEventListener('click', () => {
      this.emit('closeScenery');
    });

    // Canvas pointer interaction for Brush, Eraser, Cutout Stamp, and Freehand Cutout
    const getCanvasPos = (e: PointerEvent) => {
      const rect = this.sceneryPaintCanvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * DESIGNER_CANVAS_W,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * DESIGNER_CANVAS_H,
      };
    };

    const getBrushRadius = (): number => {
      if (this.scenerySize === 'small') return 6;
      if (this.scenerySize === 'large') return 26;
      return 14;
    };

    const getCutoutScale = (): number => {
      if (this.scenerySize === 'small') return 0.72;
      if (this.scenerySize === 'large') return 1.42;
      return 1.05;
    };

    const strokeSegment = (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const ctx = this.sceneryPaintCtx;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = getBrushRadius() * 2;
      if (this.sceneryTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = this.sceneryColor;
        ctx.globalAlpha = 0.88;
      }
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
      this.sceneryHasPaint = true;
    };

    this.sceneryPaintCanvas.addEventListener('pointerdown', (e) => {
      const pt = getCanvasPos(e);
      this.sceneryPaintCanvas.setPointerCapture(e.pointerId);

      if (this.sceneryTool === 'stamp') {
        const u = Math.max(0.03, Math.min(0.97, pt.x / DESIGNER_CANVAS_W));
        const v = Math.max(0.03, Math.min(0.97, pt.y / DESIGNER_CANVAS_H));
        this.sceneryCutouts.push({
          id: `cut_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          shape: this.sceneryStampShape,
          u,
          v,
          scale: getCutoutScale(),
          color: this.sceneryColor,
        });
        if (this.sceneryCutouts.length > 32) {
          this.sceneryCutouts.shift();
        }
        this.redrawSceneryOverlay();
        this.emit('sceneryCutoutSfx');
        this.emitSceneryUpdate();
        return;
      }

      if (this.sceneryTool === 'freehand') {
        this.isPainting = true;
        this.freehandPts = [pt];
        this.redrawSceneryOverlay();
        return;
      }

      // Brush or eraser
      this.isPainting = true;
      this.lastPaintPt = pt;
      strokeSegment(pt, { x: pt.x + 0.1, y: pt.y + 0.1 });
      this.emit('sceneryBrushSfx');
    });

    this.sceneryPaintCanvas.addEventListener('pointermove', (e) => {
      if (!this.isPainting) return;
      const pt = getCanvasPos(e);
      if (this.sceneryTool === 'freehand') {
        const prev = this.freehandPts[this.freehandPts.length - 1];
        if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 8) {
          this.freehandPts.push(pt);
          this.redrawSceneryOverlay();
        }
        return;
      }
      if (this.lastPaintPt) {
        strokeSegment(this.lastPaintPt, pt);
        this.lastPaintPt = pt;
        this.emit('sceneryBrushSfx');
      }
    });

    const finishPointer = (e: PointerEvent) => {
      if (!this.isPainting) return;
      this.isPainting = false;
      this.lastPaintPt = null;
      if (this.sceneryPaintCanvas.hasPointerCapture(e.pointerId)) {
        this.sceneryPaintCanvas.releasePointerCapture(e.pointerId);
      }

      if (this.sceneryTool === 'freehand' && this.freehandPts.length >= 3) {
        // Compute centroid and relative normalized polygon points
        let sumX = 0;
        let sumY = 0;
        for (const p of this.freehandPts) {
          sumX += p.x;
          sumY += p.y;
        }
        const cx = sumX / this.freehandPts.length;
        const cy = sumY / this.freehandPts.length;
        const u = Math.max(0.03, Math.min(0.97, cx / DESIGNER_CANVAS_W));
        const v = Math.max(0.03, Math.min(0.97, cy / DESIGNER_CANVAS_H));

        // Subsample to <= 32 vertices for crisp 3D extrusion
        const step = Math.max(1, Math.floor(this.freehandPts.length / 28));
        const relPts: Array<[number, number]> = [];
        for (let i = 0; i < this.freehandPts.length; i += step) {
          const p = this.freehandPts[i];
          relPts.push([
            (p.x - cx) / DESIGNER_CANVAS_W,
            (p.y - cy) / DESIGNER_CANVAS_H,
          ]);
        }
        if (relPts.length >= 3) {
          this.sceneryCutouts.push({
            id: `free_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            shape: 'freehand',
            u,
            v,
            scale: 1.0,
            color: this.sceneryColor,
            points: relPts,
          });
          if (this.sceneryCutouts.length > 32) {
            this.sceneryCutouts.shift();
          }
          this.emit('sceneryCutoutSfx');
        }
        this.freehandPts = [];
        this.redrawSceneryOverlay();
        this.emitSceneryUpdate();
        return;
      }

      this.freehandPts = [];
      this.emitSceneryUpdate();
    };

    this.sceneryPaintCanvas.addEventListener('pointerup', finishPointer);
    this.sceneryPaintCanvas.addEventListener('pointercancel', finishPointer);

    this.redrawSceneryOverlay();
  }

  private updateSceneryTip(): void {
    if (this.sceneryTool === 'stamp') {
      this.sceneryStatusTip.textContent =
        'Click anywhere on the parchment to place a 3D paper cutout prop! Wing/border cutouts pop out in 3D relief.';
    } else if (this.sceneryTool === 'freehand') {
      this.sceneryStatusTip.textContent =
        'Drag to sketch a closed outline — releasing turns your drawing into a custom 3D paper cutout!';
    } else if (this.sceneryTool === 'eraser') {
      this.sceneryStatusTip.textContent = 'Drag across painted backdrop strokes to reveal warm parchment beneath.';
    } else {
      this.sceneryStatusTip.textContent =
        'Paint custom backdrop scenery or stamp 3D paper cutouts. The dashed center stays bright so shadows remain crisp and fair.';
    }
  }

  private applySceneryPreset(presetId: SceneryPresetId): void {
    this.sceneryPresetId = presetId;
    this.sceneryCutouts = applyPresetToCanvas(this.sceneryPaintCtx, presetId);
    this.sceneryHasPaint = presetId !== 'blank';
    this.redrawSceneryOverlay();
    this.emit('sceneryCutoutSfx');
    this.emitSceneryUpdate();
  }

  private redrawSceneryOverlay(): void {
    const ctx = this.sceneryOverlayCtx;
    ctx.clearRect(0, 0, DESIGNER_CANVAS_W, DESIGNER_CANVAS_H);

    // Subtle dashed safe-zone oval indicating where cast shadows are matched
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(36, 20, 12, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(
      DESIGNER_CANVAS_W * 0.5,
      DESIGNER_CANVAS_H * 0.5,
      DESIGNER_CANVAS_W * 0.25,
      DESIGNER_CANVAS_H * 0.33,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(36, 20, 12, 0.42)';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SHADOW ZONE', DESIGNER_CANVAS_W * 0.5, DESIGNER_CANVAS_H * 0.5 + 4);
    ctx.restore();

    // Draw all placed paper cutouts
    for (const c of this.sceneryCutouts) {
      drawCutoutPreview2D(ctx, c);
    }

    // Draw active freehand outline preview
    if (this.freehandPts.length >= 2) {
      ctx.save();
      ctx.strokeStyle = this.sceneryColor;
      ctx.fillStyle = this.sceneryColor;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      this.freehandPts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.stroke();
      ctx.restore();
    }
  }

  private emitSceneryUpdate(): void {
    const backdropDataUrl = this.sceneryHasPaint
      ? this.sceneryPaintCanvas.toDataURL('image/png')
      : null;
    this.emit('sceneryChanged', {
      backdropDataUrl,
      cutouts: this.sceneryCutouts.map((c) => ({ ...c })),
      presetId: this.sceneryPresetId,
    });
  }

  public hydrateSceneryDesigner(data: BackstageSceneryData): void {
    this.sceneryCutouts = data.cutouts.map((c) => ({ ...c }));
    this.sceneryPresetId = data.presetId ?? 'blank';
    this.sceneryPaintCtx.clearRect(0, 0, DESIGNER_CANVAS_W, DESIGNER_CANVAS_H);
    if (data.backdropDataUrl) {
      this.sceneryHasPaint = true;
      const img = new Image();
      img.onload = () => {
        this.sceneryPaintCtx.clearRect(0, 0, DESIGNER_CANVAS_W, DESIGNER_CANVAS_H);
        this.sceneryPaintCtx.drawImage(img, 0, 0, DESIGNER_CANVAS_W, DESIGNER_CANVAS_H);
      };
      img.src = data.backdropDataUrl;
    } else {
      this.sceneryHasPaint = false;
    }
    this.redrawSceneryOverlay();
  }

  private initPhotoModeUI(): void {
    // Camera angle preset pills
    this.photoAngleRow.innerHTML = '';
    PHOTO_CAMERA_PRESETS.forEach((preset, idx) => {
      const btn = document.createElement('button');
      btn.className = `tool-pill${idx === 0 ? ' selected' : ''}`;
      btn.textContent = preset.label;
      btn.dataset.angle = preset.id;
      btn.addEventListener('click', () => {
        this.photoAngleRow
          .querySelectorAll('.tool-pill')
          .forEach((el) => el.classList.toggle('selected', el === btn));
        this.emit('selectPhotoAngle', preset.id);
      });
      this.photoAngleRow.appendChild(btn);
    });

    // Vintage filter pills
    this.photoFilterRow.innerHTML = '';
    PHOTO_FILTERS.forEach((f, idx) => {
      const btn = document.createElement('button');
      btn.className = `tool-pill${idx === 0 ? ' selected' : ''}`;
      btn.textContent = f.label;
      btn.dataset.filter = f.id;
      btn.addEventListener('click', () => {
        this.setActivePhotoFilter(f.id);
        this.emit('selectPhotoFilter', f.id);
      });
      this.photoFilterRow.appendChild(btn);
    });

    // Snapshot frame overlay pills
    this.photoFrameRow.innerHTML = '';
    PHOTO_FRAMES.forEach((fr, idx) => {
      const btn = document.createElement('button');
      btn.className = `tool-pill${idx === 0 ? ' selected' : ''}`;
      btn.textContent = fr.label;
      btn.dataset.frame = fr.id;
      btn.addEventListener('click', () => {
        this.setActivePhotoFrame(fr.id);
        this.emit('selectPhotoFrame', fr.id);
      });
      this.photoFrameRow.appendChild(btn);
    });

    document.getElementById('btn-photo-hide-ui')!.addEventListener('click', () => {
      this.togglePhotoChromeHidden();
    });
    document.getElementById('btn-photo-show-ui')!.addEventListener('click', () => {
      this.setPhotoChromeHidden(false);
    });
    this.btnPhotoGallery.addEventListener('click', () => {
      this.emit('openGallery');
    });
    document.getElementById('btn-photo-exit')!.addEventListener('click', () => {
      this.emit('exitPhotoMode');
    });
    document.getElementById('btn-photo-snap')!.addEventListener('click', () => {
      this.emit('snapKeepsake');
    });
    document.getElementById('btn-photo-postcard')!.addEventListener('click', () => {
      this.emit('exportPostcard');
    });
    document.getElementById('btn-gallery-close')!.addEventListener('click', () => {
      this.emit('closeGallery');
    });
  }

  public showPhotoMode(
    activeFilter: PhotoFilterId,
    activeFrame: PhotoFrameId,
    keepsakeCount: number
  ): void {
    this.hideActBanner();
    document.getElementById('game-container')?.classList.add('photo-active');
    this.hudTop.classList.remove('visible');
    this.hudBottom.classList.remove('visible');
    this.hudObstacleAlert.classList.remove('visible');
    this.screenTitle.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.setActivePhotoFilter(activeFilter);
    this.setActivePhotoFrame(activeFrame);
    this.updatePhotoGalleryBadge(keepsakeCount);
    this.photoHud.classList.remove('ui-hidden');
    this.photoHud.classList.add('visible');
  }

  public hidePhotoMode(restorePlayingHud: boolean): void {
    document.getElementById('game-container')?.classList.remove('photo-active');
    this.photoHud.classList.remove('visible');
    this.photoHud.classList.remove('ui-hidden');
    if (restorePlayingHud) {
      this.hudTop.classList.add('visible');
      this.hudBottom.classList.add('visible');
    }
  }

  public setActivePhotoFilter(filter: PhotoFilterId): void {
    this.photoFilterRow.querySelectorAll<HTMLButtonElement>('.tool-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.filter === filter);
    });
  }

  public setActivePhotoFrame(frame: PhotoFrameId): void {
    this.photoFramePreview.dataset.frame = frame;
    this.photoFrameRow.querySelectorAll<HTMLButtonElement>('.tool-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.frame === frame);
    });
  }

  public togglePhotoChromeHidden(): void {
    this.photoHud.classList.toggle('ui-hidden');
  }

  public setPhotoChromeHidden(hidden: boolean): void {
    this.photoHud.classList.toggle('ui-hidden', hidden);
  }

  public triggerCameraFlash(toastMessage: string): void {
    this.photoFlash.classList.add('flash');
    window.setTimeout(() => {
      this.photoFlash.classList.remove('flash');
    }, 55);

    this.photoToast.textContent = toastMessage;
    this.photoToast.classList.add('show');
    if (this.photoToastTimer !== null) {
      window.clearTimeout(this.photoToastTimer);
    }
    this.photoToastTimer = window.setTimeout(() => {
      this.photoToast.classList.remove('show');
      this.photoToastTimer = null;
    }, 2100);
  }

  public updatePhotoGalleryBadge(count: number): void {
    this.btnPhotoGallery.textContent = count > 0 ? `Gallery (${count})` : 'Gallery';
  }

  public showSceneryModal(): void {
    this.hideActBanner();
    this.screenTitle.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenScenery.classList.add('visible');
  }

  public hideSceneryModal(): void {
    this.screenScenery.classList.remove('visible');
  }

  public showGalleryModal(photos: KeepsakePhoto[]): void {
    this.hideActBanner();
    this.renderGallery(photos);
    this.screenTitle.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenGallery.classList.add('visible');
  }

  public hideGalleryModal(): void {
    this.screenGallery.classList.remove('visible');
  }

  public renderGallery(photos: KeepsakePhoto[]): void {
    this.updatePhotoGalleryBadge(photos.length);
    this.galleryGrid.innerHTML = '';
    if (photos.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'gallery-empty';
      empty.style.gridColumn = '1 / -1';
      empty.textContent =
        'No keepsake snapshots yet! Press P or click Photo during any act to frame your shadow and snap a keepsake.';
      this.galleryGrid.appendChild(empty);
      return;
    }

    for (const photo of photos) {
      const card = document.createElement('div');
      card.className = 'gallery-card';
      card.innerHTML = `
        <img src="${photo.dataUrl}" alt="Act ${photo.actNumber}: ${photo.actTitle}">
        <div class="gallery-card-body">
          <div class="gallery-card-title">Act ${photo.actNumber}: ${photo.actTitle}</div>
          <div class="gallery-card-meta">${photo.filter} · ${photo.dateIso}</div>
          <div class="gallery-card-actions">
            <button class="tool-pill" data-action="download">Save PNG</button>
            <button class="tool-pill" data-action="delete">Delete</button>
          </div>
        </div>
      `;
      card.querySelector('[data-action="download"]')!.addEventListener('click', () => {
        triggerPngDownload(
          photo.dataUrl,
          `silhouette-symphony-act-${String(photo.actNumber).padStart(2, '0')}.jpg`
        );
      });
      card.querySelector('[data-action="delete"]')!.addEventListener('click', () => {
        this.emit('deleteKeepsake', photo.id);
      });
      this.galleryGrid.appendChild(card);
    }
  }

  public showTitle(): void {
    document.getElementById('game-container')?.classList.remove('photo-active');
    this.hudTop.classList.remove('visible');
    this.hudBottom.classList.remove('visible');
    this.hudSpotlightCue.classList.remove('visible');
    this.hudObstacleAlert.classList.remove('visible');
    this.hudTaScore.classList.remove('show');
    this.photoHud.classList.remove('visible');
    this.storyHud.classList.remove('visible');
    this.screenEnd.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenStory.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.lobbyInspectBox.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenWorkshop.classList.remove('visible');
    this.screenComposer.classList.remove('visible');
    this.screenCurtainCall.classList.remove('visible');
    this.actBanner.classList.remove('visible');
    this.screenTitle.classList.add('visible');
  }

  public showPlaying(): void {
    document.getElementById('game-container')?.classList.remove('photo-active');
    this.screenTitle.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenStory.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.screenGuestbook.classList.remove('visible');
    this.lobbyInspectBox.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenWorkshop.classList.remove('visible');
    this.screenComposer.classList.remove('visible');
    this.screenCurtainCall.classList.remove('visible');
    this.screenEnd.classList.remove('visible');
    this.photoHud.classList.remove('visible');
    this.storyHud.classList.remove('visible');
    this.hudTop.classList.add('visible');
    this.hudBottom.classList.add('visible');
  }

  public showLeaderboardModal(
    timedEntries: LeaderboardEntry[],
    taEntries: TimeAttackLeaderboardEntry[] = [],
    initialTab: 'time_attack' | 'timed' = 'time_attack'
  ): void {
    this.lbTimedCache = timedEntries;
    this.lbTimeAttackCache = taEntries;
    this.setLeaderboardModalTab(initialTab);
    this.screenTitle.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenLeaderboard.classList.add('visible');
  }

  private setLeaderboardModalTab(tab: 'time_attack' | 'timed'): void {
    this.lbActiveTab = tab;
    const isTa = tab === 'time_attack';
    this.btnLbTabTa.classList.toggle('selected', isTa);
    this.btnLbTabTimed.classList.toggle('selected', !isTa);
    if (isTa) {
      this.lbHeading.textContent = 'Time Attack Leaderboard';
      this.lbSubtitle.textContent = 'Top global theatre scores across the 5-Act Time Attack Challenge.';
      this.lbThead.innerHTML = '<tr><th>#</th><th>Puppeteer</th><th>Score</th><th>Time</th></tr>';
      this.renderTimeAttackLeaderboardRows(this.lbTbody, this.lbTimeAttackCache);
    } else {
      this.lbHeading.textContent = 'Fastest Performances';
      this.lbSubtitle.textContent = 'Total Timed Show solve time in milliseconds (fastest first).';
      this.lbThead.innerHTML = '<tr><th>#</th><th>Puppeteer</th><th>Total Time (ms)</th></tr>';
      this.renderLeaderboardRows(this.lbTbody, this.lbTimedCache);
    }
  }

  public showPlaybillModal(progress: CampaignProgress, activeLevelIndex: number): void {
    this.hideActBanner();
    this.selectedPlaybillChapter = LEVELS[activeLevelIndex]?.chapterIndex ?? 0;
    this.renderPlaybill(progress, activeLevelIndex);
    this.screenTitle.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenPlaybill.classList.add('visible');
  }

  public hidePlaybillModal(): void {
    this.screenPlaybill.classList.remove('visible');
  }

  private renderPlaybill(progress: CampaignProgress, activeLevelIndex: number): void {
    const completedSet = new Set(progress.completedIndices);
    this.playbillChapterTabs.innerHTML = '';

    for (const ch of CHAPTERS) {
      const btn = document.createElement('button');
      btn.className = `chapter-tab${ch.index === this.selectedPlaybillChapter ? ' selected' : ''}`;
      const countInCh = ch.endLevel - ch.startLevel + 1;
      let doneInCh = 0;
      for (let i = ch.startLevel; i <= ch.endLevel; i++) {
        if (completedSet.has(i)) doneInCh++;
      }
      btn.textContent = `${ch.name} (${doneInCh}/${countInCh})`;
      btn.addEventListener('click', () => {
        this.selectedPlaybillChapter = ch.index;
        this.renderPlaybill(progress, activeLevelIndex);
      });
      this.playbillChapterTabs.appendChild(btn);
    }

    const chapter = CHAPTERS[this.selectedPlaybillChapter] ?? CHAPTERS[0];
    this.playbillChapterDesc.textContent = `${chapter.roman}: ${chapter.subtitle}`;

    this.playbillLevelGrid.innerHTML = '';
    for (let i = chapter.startLevel; i <= chapter.endLevel; i++) {
      const lvl = LEVELS[i];
      const unlocked = i <= progress.highestUnlockedIndex || Boolean(lvl.isGrandFinale);
      const completed = completedSet.has(i);
      const card = document.createElement('button');
      card.className = `level-card${!unlocked ? ' locked' : ''}${completed ? ' completed' : ''}${i === activeLevelIndex ? ' current' : ''}`;
      card.disabled = !unlocked;

      const badge = lvl.isGrandFinale
        ? 'FINALE'
        : `${lvl.puppets.length}P${lvl.movingPiece ? ' · CW' : ''}`;
      const statusMark = completed ? '★' : unlocked ? '▶' : '🔒';
      const bestMs = progress.bestTimesMs[lvl.id];
      const bestText = bestMs ? `${(bestMs / 1000).toFixed(1)}s` : `${Math.round(lvl.matchThreshold)}% lock`;

      card.innerHTML = `
        <div class="level-card-top">
          <span>#${lvl.levelNumber} · ${badge}</span>
          <span>${statusMark}</span>
        </div>
        <div class="level-card-title">${lvl.title}</div>
        <div class="level-card-meta">${unlocked ? bestText : 'Locked'}</div>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          this.emit('selectLevel', i);
        });
      }
      this.playbillLevelGrid.appendChild(card);
    }
  }

  public showWardrobeModal(progress: CampaignProgress): void {
    this.hideActBanner();
    this.renderWardrobe(progress);
    this.screenTitle.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.screenWardrobe.classList.add('visible');
  }

  public hideWardrobeModal(): void {
    this.screenWardrobe.classList.remove('visible');
  }

  public renderWardrobe(progress: CampaignProgress): void {
    const completedCount = progress.completedIndices.length;
    this.wardrobeProgressLabel.textContent = `${completedCount} / ${LEVELS.length} Acts cleared · Accessories & musical props keep shadows 100% fair.`;

    this.wardrobeHatGrid.innerHTML = '';
    for (const item of HAT_CATALOG) {
      const unlocked = isHatUnlocked(item.id, completedCount);
      const equipped = progress.equippedHat === item.id;
      const btn = document.createElement('button');
      btn.className = `wardrobe-card${equipped ? ' equipped' : ''}${!unlocked ? ' locked' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span class="wardrobe-swatch" style="background:${item.swatchColor};"></span>
        <span class="wardrobe-info">
          <div class="wardrobe-name">${item.name}</div>
          <div class="wardrobe-sub">${equipped ? 'Equipped' : unlocked ? item.description : `Clear ${item.unlockActsRequired} ${item.unlockActsRequired === 1 ? 'Act' : 'Acts'}`}</div>
        </span>
      `;
      if (unlocked) {
        btn.addEventListener('click', () => this.emit('equipHat', item.id));
      }
      this.wardrobeHatGrid.appendChild(btn);
    }

    this.wardrobeScarfGrid.innerHTML = '';
    for (const item of SCARF_CATALOG) {
      const unlocked = isScarfUnlocked(item.id, completedCount);
      const equipped = progress.equippedScarf === item.id;
      const btn = document.createElement('button');
      btn.className = `wardrobe-card${equipped ? ' equipped' : ''}${!unlocked ? ' locked' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span class="wardrobe-swatch" style="background:${item.swatchColor};"></span>
        <span class="wardrobe-info">
          <div class="wardrobe-name">${item.name}</div>
          <div class="wardrobe-sub">${equipped ? 'Equipped' : unlocked ? item.description : `Clear ${item.unlockActsRequired} ${item.unlockActsRequired === 1 ? 'Act' : 'Acts'}`}</div>
        </span>
      `;
      if (unlocked) {
        btn.addEventListener('click', () => this.emit('equipScarf', item.id));
      }
      this.wardrobeScarfGrid.appendChild(btn);
    }

    const equippedSet = new Set(progress.equippedInstruments ?? []);
    this.wardrobeInstrumentGrid.innerHTML = '';
    this.wardrobeFoleyGrid.innerHTML = '';
    for (const item of INSTRUMENT_CATALOG) {
      const active = equippedSet.has(item.id);
      if (item.category === 'foley') {
        const wrap = document.createElement('div');
        wrap.className = 'foley-card-wrap';

        const btn = document.createElement('button');
        btn.className = `wardrobe-card${active ? ' equipped' : ''}`;
        btn.dataset.instrument = item.id;
        btn.innerHTML = `
          <span class="wardrobe-swatch instrument-swatch" style="background:${item.swatchColor};">${item.icon}</span>
          <span class="wardrobe-info">
            <div class="wardrobe-name">${item.name}</div>
            <div class="wardrobe-sub">${active ? 'On Stage · Click to Remove' : item.description}</div>
          </span>
        `;
        btn.addEventListener('click', () => this.emit('toggleInstrument', item.id));

        const testBtn = document.createElement('button');
        testBtn.className = 'foley-test-btn';
        testBtn.type = 'button';
        testBtn.textContent = 'Test';
        testBtn.title = `Preview ${item.name} Foley sound`;
        testBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.emit('testFoleyProp', item.id);
        });

        wrap.appendChild(btn);
        wrap.appendChild(testBtn);
        this.wardrobeFoleyGrid.appendChild(wrap);
      } else {
        const btn = document.createElement('button');
        btn.className = `wardrobe-card${active ? ' equipped' : ''}`;
        btn.dataset.instrument = item.id;
        btn.innerHTML = `
          <span class="wardrobe-swatch instrument-swatch" style="background:${item.swatchColor};">${item.icon}</span>
          <span class="wardrobe-info">
            <div class="wardrobe-name">${item.name}</div>
            <div class="wardrobe-sub">${active ? 'On Stage · Click to Remove' : item.description}</div>
          </span>
        `;
        btn.addEventListener('click', () => this.emit('toggleInstrument', item.id));
        this.wardrobeInstrumentGrid.appendChild(btn);
      }
    }
  }

  public updateLevelMeta(level: LevelConfig, _index: number, total: number, mode: GameMode): void {
    const ch = CHAPTERS[level.chapterIndex];
    this.currentThreshold = level.matchThreshold;
    this.hudActNum.textContent =
      mode === 'time_attack'
        ? `TIME ATTACK · ACT ${_index + 1} OF ${total}`
        : level.isStoryPuzzle
          ? level.isGrandFinale
            ? `${level.actRoman} · STORY`
            : `${level.actRoman} OF ${STORY_PUZZLE_ACTS.length} · STORY`
          : level.isGrandFinale
            ? `GRAND FINALE · ACT ${level.levelNumber}/${total}`
            : `${ch ? ch.roman : 'ACT'} · ${level.levelNumber} OF ${total}`;
    this.hudActTitle.textContent = level.title;
    this.hudModeLabel.textContent =
      mode === 'time_attack' ? 'TIME ATTACK' : mode === 'timed' ? 'TIMED' : 'RELAXED';
    this.hudTaScore.classList.toggle('show', mode === 'time_attack');
    if (mode !== 'time_attack') {
      this.hudObstacleAlert.classList.remove('visible');
    }

    // Dynamically build 1, 2, or 3 puppet switcher tabs
    this.puppetSwitcher.innerHTML = '';
    this.puppetTabs = [];

    const hasWingFlap = level.puppets.some((p) => Boolean(p.wingFlap));
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;

    if (level.puppets.length > 1) {
      this.puppetSwitcher.classList.add('show');
      level.puppets.forEach((p, idx) => {
        const tab = document.createElement('button');
        tab.className = `puppet-tab${idx === 0 ? ' selected' : ''}`;
        tab.textContent = p.label;
        tab.addEventListener('click', () => this.emit('selectPuppet', idx));
        this.puppetSwitcher.appendChild(tab);
        this.puppetTabs.push(tab);
      });
      const hasSpinningGears =
        level.movingPiece?.mode === 'spin' ||
        Boolean(level.extraMovingPieces && level.extraMovingPieces.length > 0);
      if (hasWingFlap) {
        this.hudHint.innerHTML = isTouch
          ? '<strong>Drag ↔</strong> Rotate · <strong>Drag ↕</strong> Light · Time the <strong>Flapping Wings</strong>'
          : '<strong>Drag ↔</strong> Rotate · <strong>Drag ↕</strong> Light · <strong>1/2/3 or Tab</strong> Switch · <strong>P</strong> Photo Mode';
      } else if (hasSpinningGears) {
        this.hudHint.innerHTML = isTouch
          ? '<strong>Drag ↔</strong> Rotate · <strong>Drag ↕</strong> Light · Align with <strong>Clockwork Gears</strong>'
          : '<strong>Drag ↔</strong> Rotate · <strong>Drag ↕</strong> Light · <strong>1/2/3 or Tab</strong> Switch · Align <strong>Clockwork Gears</strong>';
      } else {
        this.hudHint.innerHTML = isTouch
          ? '<strong>Drag ↔</strong> Rotate · <strong>Drag ↕</strong> Light · <strong>Tap Puppet</strong> Switch'
          : '<strong>Drag ↔</strong> Rotate · <strong>Drag ↕</strong> Light · <strong>1/2/3 or Tab</strong> Switch · <strong>P</strong> Photo Mode';
      }
    } else {
      this.puppetSwitcher.classList.remove('show');
      this.hudHint.innerHTML = level.movingPiece
        ? `<strong>Drag ↔</strong> Rotate · <strong>Drag ↕</strong> Light · Time the <strong>Clockwork Swing</strong> · <strong>P</strong> Photo`
        : `<strong>Drag ↔</strong> Rotate Puppet · <strong>Drag ↕</strong> Move Spotlight · Hold <strong>${Math.round(level.matchThreshold)}%</strong> · <strong>P</strong> Photo`;
    }
    this.setActivePuppetTab(0);
  }

  public setActivePuppetTab(index: number): void {
    this.puppetTabs.forEach((tab, idx) => {
      tab.classList.toggle('selected', idx === index);
    });
  }

  private static readonly VIGNETTE_LABELS: Record<VignetteFrameId, string> = {
    none: 'None',
    sepia_oval: 'Soft Sepia Oval',
    victorian_keyhole: 'Victorian Keyhole',
    ornate_arch: 'Ornate Arch',
    film_gate: 'Film Gate',
  };

  public setSpotlightGel(gel: SpotlightGelId): void {
    for (const btn of this.gelSwatches) {
      btn.classList.toggle('selected', btn.dataset.gel === gel);
    }
    for (const btn of this.settingsGelBtns) {
      btn.classList.toggle('selected', btn.dataset.settingsGel === gel);
    }
    const palette = SPOTLIGHT_GELS[gel];
    this.settingsGelVal.textContent = palette ? palette.label : 'Warm Amber';
  }

  public setVignetteFrame(frame: VignetteFrameId): void {
    this.vintageVignetteOverlay.dataset.frame = frame;
    this.vintageVignetteOverlay.classList.toggle('active', frame !== 'none');
    for (const btn of this.settingsVignetteBtns) {
      btn.classList.toggle('selected', btn.dataset.vignette === frame);
    }
    this.settingsVignetteVal.textContent = UIController.VIGNETTE_LABELS[frame] ?? 'None';
  }

  public updateTimer(seconds: number, mode: GameMode): void {
    const s = Math.max(0, seconds);
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    const tenths = Math.floor((s % 1) * 10);
    this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
    const urgent = (mode === 'timed' || mode === 'time_attack') && s <= 12;
    this.hudTimer.classList.toggle('urgent', urgent);
  }

  public updateTimeAttackScore(score: number): void {
    this.hudTaScore.textContent = `SCORE: ${formatLocaleInt(score)}`;
  }

  public setObstacleAlertVisible(visible: boolean, label = 'Obstacle Passing · Time Your Lock!'): void {
    this.hudObstacleAlert.textContent = label;
    this.hudObstacleAlert.classList.toggle('visible', visible);
  }

  public updateMatch(matchPercent: number, holdProgress: number, isLocked: boolean): void {
    const clampedPct = Math.max(0, Math.min(100, matchPercent));
    const clampedHold = Math.max(0, Math.min(1, holdProgress));
    const pct = Math.round(clampedPct);
    this.hudMatchPct.textContent = `${pct}%`;

    const matchOffset = RING_CIRCUMFERENCE * (1 - clampedPct / 100);
    this.ringMatchArc.setAttribute('stroke-dashoffset', matchOffset.toFixed(2));

    const lockOffset = RING_CIRCUMFERENCE * (1 - clampedHold);
    this.ringLockArc.setAttribute('stroke-dashoffset', lockOffset.toFixed(2));
    this.hudHoldBar.style.width = `${(clampedHold * 100).toFixed(1)}%`;

    const locking = clampedHold > 0.02 || isLocked;
    this.hudMatchCard.classList.toggle('locking', locking);

    if (isLocked) {
      this.hudMatchStatus.textContent = 'Locked in Gold!';
    } else if (clampedHold > 0.05 || clampedPct >= this.currentThreshold - 0.5) {
      this.hudMatchStatus.textContent = 'Hold Still...';
    } else if (clampedPct >= this.currentThreshold - 14) {
      this.hudMatchStatus.textContent = 'Almost There!';
    } else {
      this.hudMatchStatus.textContent = `Align ${Math.round(this.currentThreshold)}% to Lock`;
    }
  }

  public setGuideActive(active: boolean): void {
    this.btnGuide.classList.toggle('active', active);
    this.btnGuide.textContent = active ? 'Guide: On' : 'Guide: Off';
    this.btnSettingsGuide.classList.toggle('active', active);
    this.btnSettingsGuide.textContent = active ? 'Guide: On' : 'Guide: Off';
  }

  public setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'Sound';
    this.btnMute.classList.toggle('active', !muted);
    this.btnSettingsMute.textContent = muted ? 'Muted' : 'Sound';
    this.btnSettingsMute.classList.toggle('active', !muted);
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    const isUltra = quality === 'ultra';
    this.btnQuality.textContent = isUltra ? 'Ultra 8K' : 'High';
    this.btnQuality.classList.toggle('active', isUltra);
    this.btnTitleQuality.textContent = isUltra ? 'Quality: Ultra 8K' : 'Quality: High';
    this.btnSettingsQuality.textContent = isUltra ? 'Ultra 8K' : 'High';
    this.btnSettingsQuality.classList.toggle('active', isUltra);
    document.body.classList.toggle('quality-ultra', isUltra);
  }

  private updateShadowSoftnessDisplay(softness: number): void {
    const pct = Math.round(Math.max(0, Math.min(1, softness)) * 100);
    const label =
      pct <= 22 ? 'Crisp' : pct <= 58 ? 'Balanced' : pct <= 84 ? 'Soft' : 'Dreamy';
    this.shadowSoftnessVal.textContent = `${pct}% · ${label}`;
    this.shadowPresetBtns.forEach((btn) => {
      const targetPct = Number(btn.dataset.softness ?? '-1');
      btn.classList.toggle('selected', Math.abs(targetPct - pct) <= 6);
    });
  }

  public setShadowSoftness(softness: number): void {
    const clamped = Math.max(0, Math.min(1, softness));
    const pct = Math.round(clamped * 100);
    this.sliderShadowSoftness.value = String(pct);
    this.updateShadowSoftnessDisplay(clamped);
  }

  public toggleSettingsDrawer(): void {
    const nextOpen = !this.settingsDrawer.classList.contains('visible');
    this.settingsDrawer.classList.toggle('visible', nextOpen);
    this.btnSettings.classList.toggle('active', nextOpen);
  }

  public closeSettingsDrawer(): void {
    this.settingsDrawer.classList.remove('visible');
    this.btnSettings.classList.remove('active');
  }

  public isSettingsDrawerOpen(): boolean {
    return this.settingsDrawer.classList.contains('visible');
  }

  public showActBanner(
    title: string,
    solveMs: number,
    unlockedItems: string[] = [],
    progress?: CampaignProgress
  ): void {
    this.bannerTitle.textContent = title;
    this.bannerSub.textContent = `Solved in ${formatLocaleInt(solveMs)} ms`;
    if (unlockedItems.length > 0) {
      this.bannerUnlock.textContent = `Unlocked! ${unlockedItems.join(' · ')}`;
      this.bannerUnlock.classList.add('show');
    } else {
      this.bannerUnlock.classList.remove('show');
    }

    // Quick between-acts puppet dress-up strip (latest unlocked hats & costumes)
    this.bannerWardrobeStrip.innerHTML = '';
    if (progress) {
      const completed = progress.completedIndices.length;
      const unlockedHats = HAT_CATALOG.filter((h) => h.id !== 'none' && completed >= h.unlockActsRequired);
      const unlockedCostumes = SCARF_CATALOG.filter((s) => s.id !== 'none' && completed >= s.unlockActsRequired);
      const quickHats = unlockedHats.slice(-2);
      const quickCostumes = unlockedCostumes.slice(-2);

      for (const h of quickHats) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `banner-wardrobe-chip${progress.equippedHat === h.id ? ' equipped' : ''}`;
        chip.innerHTML = `<span class="banner-wardrobe-dot" style="background:${h.swatchColor};"></span>${this.escapeHtml(h.name)}`;
        chip.addEventListener('click', () => {
          this.emit('equipHat', h.id);
          chip.classList.add('equipped');
        });
        this.bannerWardrobeStrip.appendChild(chip);
      }
      for (const s of quickCostumes) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `banner-wardrobe-chip${progress.equippedScarf === s.id ? ' equipped' : ''}`;
        chip.innerHTML = `<span class="banner-wardrobe-dot" style="background:${s.swatchColor};"></span>${this.escapeHtml(s.name)}`;
        chip.addEventListener('click', () => {
          this.emit('equipScarf', s.id);
          chip.classList.add('equipped');
        });
        this.bannerWardrobeStrip.appendChild(chip);
      }
      this.bannerWardrobeStrip.classList.toggle('show', quickHats.length + quickCostumes.length > 0);
    } else {
      this.bannerWardrobeStrip.classList.remove('show');
    }

    this.actBanner.classList.add('visible');

    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      this.actBanner.classList.remove('visible');
    }, unlockedItems.length > 0 ? 3200 : 2500);
  }

  public hideActBanner(): void {
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = null;
    }
    this.actBanner.classList.remove('visible');
  }

  public showEndScreen(params: {
    victory: boolean;
    mode: GameMode;
    totalSolveMs: number;
    actTitle: string;
    leaderboard: LeaderboardEntry[];
    timeAttackLeaderboard?: TimeAttackLeaderboardEntry[];
    timeAttackScore?: number;
    timeAttackActsCleared?: number;
    timeAttackTotalStages?: number;
    highlightMs?: number;
    canOfferRewardContinue?: boolean;
  }): void {
    this.hudTop.classList.remove('visible');
    this.hudBottom.classList.remove('visible');
    this.hudObstacleAlert.classList.remove('visible');
    this.photoHud.classList.remove('visible');
    this.actBanner.classList.remove('visible');

    if (this.btnEndRewardTime) {
      this.btnEndRewardTime.disabled = false;
      this.btnEndRewardTime.textContent = 'Watch Ad: +25s Encore';
      this.btnEndRewardTime.style.display = params.canOfferRewardContinue ? 'inline-flex' : 'none';
    }

    if (params.mode === 'time_attack') {
      const score = Math.round(params.timeAttackScore ?? 0);
      const cleared = params.timeAttackActsCleared ?? 0;
      const totalStages = params.timeAttackTotalStages ?? 5;
      const secsStr = `${(params.totalSolveMs / 1000).toFixed(1)}s`;
      this.btnRetry.textContent = 'Retry Time Attack';
      this.btnEndPhoto.style.display = params.victory ? 'inline-flex' : 'none';

      if (params.victory) {
        this.endKicker.textContent = 'Time Attack Complete';
        this.endTitle.textContent = 'Standing Ovation!';
        this.endStat.textContent = `${formatLocaleInt(score)} PTS · ${secsStr}`;
        this.endDesc.textContent = `Cleared all ${totalStages} acts past moving shadow obstacles! Submit your initials to the global leaderboard.`;
      } else {
        this.endKicker.textContent = 'Spotlight Faded';
        this.endTitle.textContent = 'Time Expired';
        this.endStat.textContent =
          score > 0
            ? `${formatLocaleInt(score)} PTS · ${cleared}/${totalStages} Acts`
            : `${params.actTitle} · 0/${totalStages} Acts`;
        this.endDesc.textContent =
          score > 0
            ? 'The shrinking spotlight dimmed before the final lock. Submit your score or jump right back in!'
            : 'The shrinking spotlight dimmed before the silhouette locked. Time the moving obstacles and try again!';
      }

      this.endInitialsWrap.style.display = score > 0 ? 'block' : 'none';
      this.endLbTable.style.display = 'table';
      this.endLbThead.innerHTML = '<tr><th>#</th><th>Puppeteer</th><th>Score</th><th>Time</th></tr>';
      this.renderTimeAttackLeaderboardRows(this.endLbTbody, params.timeAttackLeaderboard ?? []);
    } else if (params.victory) {
      this.btnRetry.textContent = 'Encore (Play Again)';
      this.btnEndPhoto.style.display = 'inline-flex';
      this.endKicker.textContent = 'Grand Finale Complete';
      this.endTitle.textContent = 'Standing Ovation!';
      this.endStat.textContent = `${formatLocaleInt(params.totalSolveMs)} ms`;
      this.endDesc.textContent =
        params.mode === 'timed'
          ? 'The Sovereign Dragon took flight! Sign the Playbill to record your performance.'
          : 'The Sovereign Dragon took flight in Relaxed Mode! Try Timed Mode to enter the Playbill.';
      this.endInitialsWrap.style.display = params.mode === 'timed' ? 'block' : 'none';
      this.endLbTable.style.display = 'table';
      this.endLbThead.innerHTML = '<tr><th>#</th><th>Puppeteer</th><th>Total Time (ms)</th></tr>';
      this.renderLeaderboardRows(this.endLbTbody, params.leaderboard, params.highlightMs);
    } else {
      this.btnRetry.textContent = 'Encore (Play Again)';
      this.btnEndPhoto.style.display = 'none';
      this.endKicker.textContent = 'Curtain Fall';
      this.endTitle.textContent = 'Time Expired';
      this.endStat.textContent = params.actTitle;
      this.endDesc.textContent =
        'The spotlight dimmed before the final silhouette locked. Take a bow and try again!';
      this.endInitialsWrap.style.display = 'none';
      this.endLbTable.style.display = 'none';
    }

    this.screenEnd.classList.add('visible');
  }

  public setEndRewardPending(pending: boolean): void {
    if (!this.btnEndRewardTime) return;
    this.btnEndRewardTime.disabled = pending;
    this.btnEndRewardTime.textContent = pending ? 'Loading Encore Ad...' : 'Watch Ad: +25s Encore';
  }

  public hideEndRewardOption(statusMessage?: string): void {
    if (this.btnEndRewardTime) {
      this.btnEndRewardTime.style.display = 'none';
    }
    if (statusMessage) {
      this.endDesc.textContent = statusMessage;
    }
  }

  public updateEndLeaderboard(entries: LeaderboardEntry[], highlightMs?: number): void {
    this.endLbThead.innerHTML = '<tr><th>#</th><th>Puppeteer</th><th>Total Time (ms)</th></tr>';
    this.renderLeaderboardRows(this.endLbTbody, entries, highlightMs);
    this.endInitialsWrap.style.display = 'none';
  }

  public updateEndTimeAttackLeaderboard(
    entries: TimeAttackLeaderboardEntry[],
    highlightScore?: number
  ): void {
    this.endLbThead.innerHTML = '<tr><th>#</th><th>Puppeteer</th><th>Score</th><th>Time</th></tr>';
    this.renderTimeAttackLeaderboardRows(this.endLbTbody, entries, highlightScore);
    this.endInitialsWrap.style.display = 'none';
  }

  private renderLeaderboardRows(
    tbody: HTMLElement,
    entries: LeaderboardEntry[],
    highlightMs?: number
  ): void {
    tbody.innerHTML = '';
    entries.forEach((entry, idx) => {
      const tr = document.createElement('tr');
      if (highlightMs !== undefined && Math.abs(entry.timeMs - highlightMs) < 2) {
        tr.classList.add('highlight');
      }
      tr.innerHTML = `
        <td>${idx + 1}</td>
        <td>${this.escapeHtml(entry.name)}</td>
        <td class="lb-time">${formatLocaleInt(entry.timeMs)} ms</td>
      `;
      tbody.appendChild(tr);
    });
  }

  private renderTimeAttackLeaderboardRows(
    tbody: HTMLElement,
    entries: TimeAttackLeaderboardEntry[],
    highlightScore?: number
  ): void {
    tbody.innerHTML = '';
    entries.forEach((entry, idx) => {
      const tr = document.createElement('tr');
      if (highlightScore !== undefined && Math.abs(entry.score - highlightScore) < 2) {
        tr.classList.add('highlight');
      }
      const timeSec = `${(entry.totalTimeMs / 1000).toFixed(1)}s`;
      tr.innerHTML = `
        <td>${idx + 1}</td>
        <td>${this.escapeHtml(entry.name)}</td>
        <td class="lb-time">${formatLocaleInt(entry.score)}</td>
        <td class="lb-time">${timeSec} (${entry.actsCleared}/5)</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // =========================================================================
  // Story Mode Generator Studio, Saved Tales Playbill & Live Stage HUD
  // =========================================================================

  private initStoryStudioUI(): void {
    // Tab switching
    this.btnStoryTabCreate.addEventListener('click', () => this.setStoryStudioTab('create'));
    this.btnStoryTabPuzzles.addEventListener('click', () => this.setStoryStudioTab('puzzles'));
    this.btnStoryTabSaved.addEventListener('click', () => this.setStoryStudioTab('saved'));

    // Title input
    this.storyTitleInput.addEventListener('input', () => {
      this.storyDraft.title = this.storyTitleInput.value;
    });

    // Spotlight gel swatches inside studio
    for (const btn of this.storyStudioGelSwatches) {
      btn.addEventListener('click', () => {
        const gel = btn.dataset.studioGel as SpotlightGelId | undefined;
        if (!gel) return;
        this.storyDraft.spotlightGel = gel;
        this.syncStudioGelSelection(gel);
      });
    }

    // Live stage gel swatches during recording
    for (const btn of this.storyGelSwatches) {
      btn.addEventListener('click', () => {
        const gel = btn.dataset.storyGel as SpotlightGelId | undefined;
        if (gel) this.emit('storySelectGel', gel);
      });
    }

    // Starter Story Template pills
    this.storyTemplateRow.innerHTML = '';
    for (const tpl of STORY_TEMPLATES) {
      const btn = document.createElement('button');
      btn.className = 'tool-pill';
      btn.textContent = `Template: ${tpl.label}`;
      btn.addEventListener('click', () => {
        this.storyDraft = createDraftFromTemplate(tpl);
        this.renderStoryDraftEditor();
      });
      this.storyTemplateRow.appendChild(btn);
    }

    // Add puppet (up to 3)
    this.btnStoryAddPuppet.addEventListener('click', () => {
      if (this.storyDraft.puppets.length >= 3) return;
      const used = new Set(this.storyDraft.puppets.map((p) => p.shapeId));
      const nextShape =
        STORY_PUPPET_CATALOG.find((c) => !used.has(c.id)) ?? STORY_PUPPET_CATALOG[0];
      this.storyDraft.puppets.push({
        shapeId: nextShape.id,
        label: nextShape.name,
        hat: 'none',
        scarf: 'none',
      });
      this.renderStoryCastList();
    });

    // Add cue beat
    document.getElementById('btn-story-add-cue')!.addEventListener('click', () => {
      const lastTime =
        this.storyDraft.cues.length > 0
          ? this.storyDraft.cues[this.storyDraft.cues.length - 1].timeSec
          : -3.5;
      this.storyDraft.cues.push({
        id: `cue_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        timeSec: Math.round((lastTime + 4.0) * 10) / 10,
        speaker: 'Narrator',
        text: '',
      });
      this.renderStoryCueList();
    });

    this.storyChkTts.addEventListener('change', () => {
      this.storyDraft.useTts = this.storyChkTts.checked;
    });

    // Studio primary actions
    document.getElementById('btn-story-record-live')!.addEventListener('click', () => {
      this.syncDraftInputsBeforeEmit();
      this.emit('storyRecordLive', this.cloneDraft(), this.storyChkMic.checked);
    });

    document.getElementById('btn-story-preview')!.addEventListener('click', () => {
      this.syncDraftInputsBeforeEmit();
      this.emit('storyPreview', this.cloneDraft());
    });

    document.getElementById('btn-story-save-draft')!.addEventListener('click', () => {
      this.syncDraftInputsBeforeEmit();
      this.emit('storySaveDraft', this.cloneDraft());
    });

    document.getElementById('btn-story-share-draft')!.addEventListener('click', () => {
      this.syncDraftInputsBeforeEmit();
      this.emit('storyShareDraft', this.cloneDraft());
    });

    document.getElementById('btn-story-close')!.addEventListener('click', () => {
      this.emit('closeStoryStudio');
    });
    document.getElementById('btn-story-puzzles-close')!.addEventListener('click', () => {
      this.emit('closeStoryStudio');
    });
    document.getElementById('btn-story-saved-close')!.addEventListener('click', () => {
      this.emit('closeStoryStudio');
    });
    document.getElementById('btn-story-new-tale')!.addEventListener('click', () => {
      this.storyDraft = createDraftFromTemplate(STORY_TEMPLATES[0]);
      this.storyDraft.title = 'New Shadow Tale';
      this.renderStoryDraftEditor();
      this.setStoryStudioTab('create');
    });

    // Live Story Stage HUD controls
    document.getElementById('btn-story-trigger-cue')!.addEventListener('click', () => {
      this.emit('storyTriggerNextCue');
    });
    document.getElementById('btn-story-stop-rec')!.addEventListener('click', () => {
      this.emit('storyStopRecording');
    });
    document.getElementById('btn-story-cancel-rec')!.addEventListener('click', () => {
      this.emit('storyCancelRecording');
    });
    this.btnStoryPlayPause.addEventListener('click', () => {
      this.emit('storyTogglePause');
    });
    document.getElementById('btn-story-restart')!.addEventListener('click', () => {
      this.emit('storyRestartPlayback');
    });
    this.btnStoryTtsToggle.addEventListener('click', () => {
      this.emit('storyToggleTts');
    });
    document.getElementById('btn-story-share-lobby')!.addEventListener('click', () => {
      this.emit('storyShareActive');
    });
    document.getElementById('btn-story-exit-play')!.addEventListener('click', () => {
      this.emit('storyExitPlayback');
    });
  }

  private cloneDraft(): StoryPerformance {
    return {
      ...this.storyDraft,
      puppets: this.storyDraft.puppets.map((p) => ({ ...p })),
      cues: this.storyDraft.cues.map((c) => ({ ...c })),
      keyframes: this.storyDraft.keyframes.map((k) => ({ ...k, rots: [...k.rots] })),
    };
  }

  private syncDraftInputsBeforeEmit(): void {
    this.storyDraft.title = this.storyTitleInput.value.trim() || 'Untitled Shadow Tale';
    this.storyDraft.useTts = this.storyChkTts.checked;
    this.storyDraft.cues.sort((a, b) => a.timeSec - b.timeSec);
  }

  private syncStudioGelSelection(gel: SpotlightGelId): void {
    for (const btn of this.storyStudioGelSwatches) {
      btn.classList.toggle('selected', btn.dataset.studioGel === gel);
    }
  }

  public setStoryStudioTab(tab: 'create' | 'puzzles' | 'saved'): void {
    const isCreate = tab === 'create';
    const isPuzzles = tab === 'puzzles';
    const isSaved = tab === 'saved';
    this.btnStoryTabCreate.classList.toggle('selected', isCreate);
    this.btnStoryTabPuzzles.classList.toggle('selected', isPuzzles);
    this.btnStoryTabSaved.classList.toggle('selected', isSaved);
    this.storyPanelCreate.style.display = isCreate ? 'block' : 'none';
    this.storyPanelPuzzles.style.display = isPuzzles ? 'block' : 'none';
    this.storyPanelSaved.style.display = isSaved ? 'block' : 'none';
  }

  public renderStoryPuzzleActs(bestTimesMs: Record<string, number> = this.storyBestTimesMs): void {
    this.storyBestTimesMs = bestTimesMs;
    this.storyPuzzleGrid.innerHTML = '';
    const gelLabels: Record<SpotlightGelId, string> = {
      amber: 'Warm Amber',
      tungsten: 'Classic Tungsten',
      rose: 'Rose Quartz',
      indigo: 'Deep Indigo',
      emerald: 'Emerald Velvet',
      cyan: 'Moonlight Cyan',
      crimson: 'Ruby Crimson',
      sapphire: 'Royal Sapphire',
      amethyst: 'Amethyst Velvet',
    };

    for (const act of STORY_PUZZLE_ACTS) {
      const bestMs = bestTimesMs[act.id];
      const cleared = typeof bestMs === 'number' && Number.isFinite(bestMs);
      const card = document.createElement('div');
      card.className = act.isGrandFinale ? 'story-puzzle-card finale-card' : 'story-puzzle-card';

      const kicker = document.createElement('div');
      kicker.className = 'story-puzzle-kicker';
      kicker.innerHTML = `<span>${act.actRoman}</span><span>${cleared ? `✓ ${(bestMs / 1000).toFixed(1)}s` : `${act.puppets.length} Puppets`}</span>`;
      card.appendChild(kicker);

      const title = document.createElement('div');
      title.className = 'story-puzzle-title';
      title.textContent = act.title;
      card.appendChild(title);

      const desc = document.createElement('div');
      desc.className = 'story-puzzle-desc';
      desc.textContent = act.subtitle;
      card.appendChild(desc);

      const meta = document.createElement('div');
      meta.className = 'story-puzzle-meta';
      const motionTag = act.spotlightCueSequence?.length
        ? 'Cascading Spotlights'
        : act.movingPiece?.mode === 'spin' || (act.extraMovingPieces && act.extraMovingPieces.length > 0)
        ? 'Clockwork Gears'
        : act.movingPiece
        ? 'Moving Pendulum'
        : 'Multi-Align';
      const tags = [
        `${act.puppets.length} Puppets`,
        `${Math.round(act.matchThreshold)}% Lock`,
        motionTag,
        act.storyGel ? gelLabels[act.storyGel] : 'Warm Amber',
      ];
      meta.textContent = tags.join(' · ');
      card.appendChild(meta);

      const playBtn = document.createElement('button');
      playBtn.className = 'theatre-btn primary';
      playBtn.style.marginTop = '4px';
      playBtn.style.padding = '7px 12px';
      playBtn.style.fontSize = '13px';
      playBtn.textContent = act.isGrandFinale
        ? cleared
          ? 'Encore Grand Finale'
          : 'Play Act V Finale'
        : cleared
        ? 'Replay Puzzle Act'
        : 'Play Puzzle Act';
      playBtn.addEventListener('click', () => {
        const customId = this.storyPuzzleCustomSelect.value || null;
        this.emit('launchStoryPuzzle', act.id, customId);
      });
      card.appendChild(playBtn);

      this.storyPuzzleGrid.appendChild(card);
    }
  }

  public showStoryStudioModal(
    stories: StoryPerformance[],
    completedActs: number,
    initialTab: 'create' | 'puzzles' | 'saved' = 'puzzles',
    editStory?: StoryPerformance,
    bestTimesMs?: Record<string, number>
  ): void {
    this.hideActBanner();
    this.storyCompletedActs = completedActs;
    if (bestTimesMs) {
      this.storyBestTimesMs = bestTimesMs;
    }
    if (editStory) {
      this.storyDraft = {
        ...editStory,
        puppets: editStory.puppets.map((p) => ({ ...p })),
        cues: editStory.cues.map((c) => ({ ...c })),
        keyframes: editStory.keyframes.map((k) => ({ ...k, rots: [...k.rots] })),
      };
    }
    this.renderStoryDraftEditor();
    this.renderStoryPuzzleActs(this.storyBestTimesMs);
    this.renderSavedStories(stories);
    this.setStoryStudioTab(initialTab);

    this.screenTitle.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenWorkshop.classList.remove('visible');
    this.screenComposer.classList.remove('visible');
    this.screenCurtainCall.classList.remove('visible');
    this.storyHud.classList.remove('visible');
    this.screenStory.classList.add('visible');
  }

  public hideStoryStudioModal(): void {
    this.screenStory.classList.remove('visible');
  }

  private renderStoryDraftEditor(): void {
    this.storyTitleInput.value = this.storyDraft.title;
    this.syncStudioGelSelection(this.storyDraft.spotlightGel);
    this.storyChkTts.checked = this.storyDraft.useTts;
    this.renderStoryCastList();
    this.renderStoryCueList();
  }

  private renderStoryCastList(): void {
    this.storyCastList.innerHTML = '';
    this.btnStoryAddPuppet.disabled = this.storyDraft.puppets.length >= 3;
    this.btnStoryAddPuppet.style.opacity = this.storyDraft.puppets.length >= 3 ? '0.45' : '1';

    const unlockedHats = HAT_CATALOG.filter((h) => isHatUnlocked(h.id, this.storyCompletedActs));
    const unlockedScarves = SCARF_CATALOG.filter((s) =>
      isScarfUnlocked(s.id, this.storyCompletedActs)
    );

    this.storyDraft.puppets.forEach((p, idx) => {
      const row = document.createElement('div');
      row.className = 'story-cast-row';

      const badge = document.createElement('span');
      badge.className = 'story-slot-badge';
      badge.textContent = `P${idx + 1}`;
      row.appendChild(badge);

      // Shape select (classic troupe + saved Custom Workshop puppets)
      const shapeSel = document.createElement('select');
      shapeSel.className = 'story-select';

      if (this.customPuppetsCache.length > 0) {
        const customGroup = document.createElement('optgroup');
        customGroup.label = 'Custom Workshop Puppets';
        for (const cp of this.customPuppetsCache) {
          const opt = document.createElement('option');
          opt.value = `custom:${cp.id}`;
          opt.textContent = `✦ ${cp.name}`;
          opt.selected = p.customPuppetId === cp.id;
          customGroup.appendChild(opt);
        }
        shapeSel.appendChild(customGroup);
      }

      const classicGroup = document.createElement('optgroup');
      classicGroup.label = 'House Troupe Puppets';
      for (const item of STORY_PUPPET_CATALOG) {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.name;
        opt.selected = !p.customPuppetId && item.id === p.shapeId;
        classicGroup.appendChild(opt);
      }
      shapeSel.appendChild(classicGroup);

      shapeSel.addEventListener('change', () => {
        const val = shapeSel.value;
        if (val.startsWith('custom:')) {
          const cpId = val.slice('custom:'.length);
          const foundCustom = this.customPuppetsCache.find((c) => c.id === cpId);
          p.customPuppetId = cpId;
          p.shapeId = 'rabbit';
          if (foundCustom) {
            p.label = foundCustom.name;
            labelInput.value = foundCustom.name;
          }
        } else {
          const nextId = val as StoryPuppetShapeId;
          p.customPuppetId = undefined;
          p.shapeId = nextId;
          const found = STORY_PUPPET_CATALOG.find((c) => c.id === nextId);
          if (found) {
            p.label = found.name;
            labelInput.value = found.name;
          }
        }
      });
      row.appendChild(shapeSel);

      // Character name input
      const labelInput = document.createElement('input');
      labelInput.className = 'story-input';
      labelInput.type = 'text';
      labelInput.maxLength = 20;
      labelInput.value = p.label;
      labelInput.placeholder = 'Name';
      labelInput.addEventListener('input', () => {
        p.label = labelInput.value;
      });
      row.appendChild(labelInput);

      // Unlocked Hat select
      const hatSel = document.createElement('select');
      hatSel.className = 'story-select';
      hatSel.title = 'Equipped Hat';
      for (const h of unlockedHats) {
        const opt = document.createElement('option');
        opt.value = h.id;
        opt.textContent = h.id === 'none' ? 'No Hat' : h.name;
        opt.selected = h.id === p.hat;
        hatSel.appendChild(opt);
      }
      hatSel.addEventListener('change', () => {
        p.hat = hatSel.value as HatId;
      });
      row.appendChild(hatSel);

      // Unlocked Scarf select
      const scarfSel = document.createElement('select');
      scarfSel.className = 'story-select';
      scarfSel.title = 'Equipped Scarf';
      for (const s of unlockedScarves) {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.id === 'none' ? 'No Scarf' : s.name;
        opt.selected = s.id === p.scarf;
        scarfSel.appendChild(opt);
      }
      scarfSel.addEventListener('change', () => {
        p.scarf = scarfSel.value as ScarfId;
      });
      row.appendChild(scarfSel);

      // Remove puppet button (if > 1)
      const rmBtn = document.createElement('button');
      rmBtn.className = 'tool-pill';
      rmBtn.textContent = '×';
      rmBtn.title = 'Remove puppet';
      rmBtn.disabled = this.storyDraft.puppets.length <= 1;
      rmBtn.style.opacity = this.storyDraft.puppets.length <= 1 ? '0.35' : '1';
      rmBtn.addEventListener('click', () => {
        if (this.storyDraft.puppets.length <= 1) return;
        this.storyDraft.puppets.splice(idx, 1);
        this.renderStoryCastList();
      });
      row.appendChild(rmBtn);

      this.storyCastList.appendChild(row);
    });
  }

  private renderStoryCueList(): void {
    this.storyCueList.innerHTML = '';
    if (this.storyDraft.cues.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'scenery-tip';
      empty.textContent = 'No narration beats yet. Click "+ Add Beat" to script dialogue or narration prompts.';
      this.storyCueList.appendChild(empty);
      return;
    }

    this.storyDraft.cues.forEach((cue, idx) => {
      const row = document.createElement('div');
      row.className = 'story-cue-row';

      const timeInput = document.createElement('input');
      timeInput.className = 'story-input';
      timeInput.type = 'number';
      timeInput.min = '0';
      timeInput.max = '180';
      timeInput.step = '0.5';
      timeInput.value = String(cue.timeSec);
      timeInput.title = 'Cue time (seconds)';
      timeInput.addEventListener('input', () => {
        const val = parseFloat(timeInput.value);
        cue.timeSec = Number.isFinite(val) ? Math.max(0, Math.min(180, val)) : 0;
      });
      row.appendChild(timeInput);

      const spkInput = document.createElement('input');
      spkInput.className = 'story-input';
      spkInput.type = 'text';
      spkInput.maxLength = 22;
      spkInput.value = cue.speaker;
      spkInput.placeholder = 'Speaker';
      spkInput.addEventListener('input', () => {
        cue.speaker = spkInput.value;
      });
      row.appendChild(spkInput);

      const textInput = document.createElement('input');
      textInput.className = 'story-input';
      textInput.type = 'text';
      textInput.maxLength = 220;
      textInput.dataset.field = 'text';
      textInput.value = cue.text;
      textInput.placeholder = 'Enter narration or dialogue line...';
      textInput.addEventListener('input', () => {
        cue.text = textInput.value;
      });
      row.appendChild(textInput);

      const delBtn = document.createElement('button');
      delBtn.className = 'tool-pill';
      delBtn.textContent = '×';
      delBtn.title = 'Remove beat';
      delBtn.addEventListener('click', () => {
        this.storyDraft.cues.splice(idx, 1);
        this.renderStoryCueList();
      });
      row.appendChild(delBtn);

      this.storyCueList.appendChild(row);
    });
  }

  public renderSavedStories(stories: StoryPerformance[]): void {
    this.btnStoryTabSaved.textContent = `Story Playbill (${stories.length})`;
    this.storySavedList.innerHTML = '';

    if (stories.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'gallery-empty';
      empty.style.gridColumn = '1 / -1';
      empty.textContent =
        'No saved tales yet! Script your cast and click "Record Live on Stage" or "Save Tale" to add to your Story Playbill.';
      this.storySavedList.appendChild(empty);
      return;
    }

    for (const story of stories) {
      const card = document.createElement('div');
      card.className = 'saved-tale-card';
      const castNames = story.puppets.map((p) => p.label).join(' · ');
      const voLabel = story.voiceoverDataUrl
        ? 'Mic VO'
        : story.useTts
        ? 'TTS Voice'
        : 'Subtitles';

      const sharedLabel = story.sharedToLobby ? 'Shared in Lobby ✓' : 'Share to Lobby';
      card.innerHTML = `
        <div class="saved-tale-title">${this.escapeHtml(story.title)}</div>
        <div class="saved-tale-meta">${story.durationSec.toFixed(1)}s · ${story.puppets.length}P · ${story.spotlightGel.toUpperCase()} · ${voLabel}</div>
        <div class="saved-tale-cast">Cast: ${this.escapeHtml(castNames)} (${story.cues.length} cues)</div>
        <div class="saved-tale-actions">
          <button class="tool-pill selected" data-act="play">▶ Watch</button>
          <button class="tool-pill${story.sharedToLobby ? ' selected' : ''}" data-act="share">${sharedLabel}</button>
          <button class="tool-pill" data-act="edit">Edit</button>
          <button class="tool-pill" data-act="delete">Delete</button>
        </div>
      `;

      card.querySelector('[data-act="play"]')!.addEventListener('click', () => {
        this.emit('storyPlaySaved', story.id);
      });
      card.querySelector('[data-act="share"]')!.addEventListener('click', () => {
        this.emit('storyShareSaved', story.id);
      });
      card.querySelector('[data-act="edit"]')!.addEventListener('click', () => {
        this.storyDraft = {
          ...story,
          puppets: story.puppets.map((p) => ({ ...p })),
          cues: story.cues.map((c) => ({ ...c })),
          keyframes: story.keyframes.map((k) => ({ ...k, rots: [...k.rots] })),
        };
        this.renderStoryDraftEditor();
        this.setStoryStudioTab('create');
      });
      card.querySelector('[data-act="delete"]')!.addEventListener('click', () => {
        this.emit('storyDeleteSaved', story.id);
      });

      this.storySavedList.appendChild(card);
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  public showStoryStageHud(
    mode: 'recording' | 'playback',
    story: StoryPerformance,
    statusSubtext: string
  ): void {
    this.hudTop.classList.remove('visible');
    this.hudBottom.classList.remove('visible');
    this.screenTitle.classList.remove('visible');
    this.screenStory.classList.remove('visible');
    this.actBanner.classList.remove('visible');

    this.storyHud.classList.remove('recording', 'playback');
    this.storyHud.classList.add('visible', mode);

    this.storyHudTitle.textContent = story.title;
    this.storyHudSub.textContent = statusSubtext;
    this.storyRecControls.style.display = mode === 'recording' ? 'flex' : 'none';
    this.storyPlayControls.style.display = mode === 'playback' ? 'flex' : 'none';
    this.storyStageControls.style.display = mode === 'recording' ? 'flex' : 'none';
    this.storyStageHint.style.display = mode === 'recording' ? 'block' : 'none';
    this.storyProgressFill.style.width = '0%';
    this.hideStorySubtitle();

    // Build puppet tabs for live recording
    this.storyPuppetSwitcher.innerHTML = '';
    this.storyPuppetTabs = [];
    if (story.puppets.length > 1) {
      this.storyPuppetSwitcher.classList.add('show');
      story.puppets.forEach((p, idx) => {
        const tab = document.createElement('button');
        tab.className = `puppet-tab${idx === 0 ? ' selected' : ''}`;
        tab.textContent = p.label;
        tab.addEventListener('click', () => this.emit('selectPuppet', idx));
        this.storyPuppetSwitcher.appendChild(tab);
        this.storyPuppetTabs.push(tab);
      });
    } else {
      this.storyPuppetSwitcher.classList.remove('show');
    }

    this.setStoryStageGel(story.spotlightGel);
    this.setStoryPlaybackTts(story.useTts);
    this.setStoryPlaybackPaused(false);
  }

  public hideStoryStageHud(): void {
    this.storyHud.classList.remove('visible', 'recording', 'playback');
    this.hideStorySubtitle();
  }

  public updateStoryStageTime(
    mode: 'recording' | 'playback',
    elapsedSec: number,
    durationSec: number,
    subtext?: string
  ): void {
    const fmt = (s: number) => {
      const clamped = Math.max(0, s);
      const m = Math.floor(clamped / 60);
      const sec = Math.floor(clamped % 60);
      const tenth = Math.floor((clamped % 1) * 10);
      return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${tenth}`;
    };

    if (mode === 'recording') {
      this.storyHudKicker.textContent = `REC ${fmt(elapsedSec)}`;
    } else {
      this.storyHudKicker.textContent = `PLAYING ${fmt(elapsedSec)} / ${fmt(durationSec)}`;
      const pct = durationSec > 0 ? Math.min(100, (elapsedSec / durationSec) * 100) : 0;
      this.storyProgressFill.style.width = `${pct.toFixed(1)}%`;
    }
    if (subtext !== undefined) {
      this.storyHudSub.textContent = subtext;
    }
  }

  public setStoryActivePuppetTab(index: number): void {
    this.storyPuppetTabs.forEach((tab, idx) => {
      tab.classList.toggle('selected', idx === index);
    });
  }

  public setStoryStageGel(gel: SpotlightGelId): void {
    for (const btn of this.storyGelSwatches) {
      btn.classList.toggle('selected', btn.dataset.storyGel === gel);
    }
  }

  public setStoryPlaybackPaused(paused: boolean): void {
    this.btnStoryPlayPause.textContent = paused ? 'Resume' : 'Pause';
  }

  public setStoryPlaybackTts(enabled: boolean): void {
    this.btnStoryTtsToggle.textContent = enabled ? 'Voice: On' : 'Voice: Off';
    this.btnStoryTtsToggle.classList.toggle('active', enabled);
  }

  public showStorySubtitle(speaker: string, text: string): void {
    if (!text.trim()) {
      this.hideStorySubtitle();
      return;
    }
    this.storySubSpeaker.textContent = speaker || 'Narrator';
    this.storySubText.textContent = text;
    this.storySubtitle.classList.add('show');
  }

  public hideStorySubtitle(): void {
    this.storySubtitle.classList.remove('show');
  }

  // =========================================================================
  // Theatre Lobby & Marquee Poster Designer
  // =========================================================================

  private initLobbyUI(): void {
    this.btnLobbyTabWall.addEventListener('click', () => this.setLobbyTab('wall'));
    this.btnLobbyTabScreenings.addEventListener('click', () => this.setLobbyTab('screenings'));
    this.btnLobbyTabDesigner.addEventListener('click', () => this.setLobbyTab('designer'));

    document.getElementById('btn-lobby-close')!.addEventListener('click', () => {
      this.emit('closeLobby');
    });
    document.getElementById('btn-screening-close')!.addEventListener('click', () => {
      this.emit('closeLobby');
    });
    document.getElementById('btn-screening-back-wall')!.addEventListener('click', () => {
      this.setLobbyTab('wall');
    });
    document.getElementById('btn-lobby-open-screenings')!.addEventListener('click', () => {
      this.setLobbyTab('screenings');
    });
    document.getElementById('btn-screening-record-own')!.addEventListener('click', () => {
      this.screeningPlayer?.stop();
      this.emit('openStoryStudio');
    });
    document.getElementById('btn-poster-back-wall')!.addEventListener('click', () => {
      this.setLobbyTab('wall');
    });
    document.getElementById('btn-lobby-new-poster')!.addEventListener('click', () => {
      this.openPosterInDesigner(createBlankPosterDraft(), this.findPreferredEmptyWallSlot());
    });

    // Initialize interactive 2D Shadow Puppet Projector Screen for Lobby Screenings
    this.screeningPlayer = new LobbyScreeningPlayer(this.lobbyScreeningCanvas, {
      onCue: (speaker, text) => {
        this.emit('lobbyScreeningCue', speaker, text, this.screeningTtsEnabled);
      },
      onFinish: () => {
        this.btnScreeningPlayPause.textContent = 'Replay';
        this.emit('lobbyScreeningFinish');
      },
    });

    this.btnScreeningPlayPause.addEventListener('click', () => {
      if (!this.screeningPlayer) return;
      const nowPlaying = this.screeningPlayer.togglePlayPause();
      this.btnScreeningPlayPause.textContent = nowPlaying ? 'Pause' : 'Play';
    });
    document.getElementById('btn-screening-restart')!.addEventListener('click', () => {
      this.screeningPlayer?.restart();
      this.btnScreeningPlayPause.textContent = 'Pause';
    });
    this.btnScreeningTts.addEventListener('click', () => {
      this.screeningTtsEnabled = !this.screeningTtsEnabled;
      this.btnScreeningTts.textContent = this.screeningTtsEnabled ? 'Voice: On' : 'Voice: Off';
    });
    document.getElementById('btn-screening-applaud')!.addEventListener('click', () => {
      if (this.activeScreeningStoryId) {
        this.emit('lobbyApplaudStory', this.activeScreeningStoryId);
      }
    });
    document.getElementById('btn-screening-stage')!.addEventListener('click', () => {
      const story = this.communityStoriesCache.find((s) => s.id === this.activeScreeningStoryId);
      if (story) {
        this.screeningPlayer?.stop();
        this.emit('lobbyWatchOnStage', story);
      }
    });

    // Title & Subtitle inputs
    this.posterTitleInput.addEventListener('input', () => {
      this.posterDraft.title = this.posterTitleInput.value;
      this.redrawPosterPreview();
    });
    this.posterSubtitleInput.addEventListener('input', () => {
      this.posterDraft.subtitle = this.posterSubtitleInput.value;
      this.redrawPosterPreview();
    });

    // Stage accent checkboxes
    this.posterChkCurtains.addEventListener('change', () => {
      this.posterDraft.showCurtains = this.posterChkCurtains.checked;
      this.redrawPosterPreview();
    });
    this.posterChkSpotlights.addEventListener('change', () => {
      this.posterDraft.showSpotlights = this.posterChkSpotlights.checked;
      this.redrawPosterPreview();
    });
    this.posterChkStars.addEventListener('change', () => {
      this.posterDraft.showStars = this.posterChkStars.checked;
      this.redrawPosterPreview();
    });

    // Template pills
    this.posterTemplateRow.innerHTML = '';
    for (const tpl of POSTER_TEMPLATES) {
      const btn = document.createElement('button');
      btn.className = 'tool-pill';
      btn.dataset.posterTpl = tpl.id;
      btn.textContent = tpl.label;
      btn.title = tpl.description;
      btn.addEventListener('click', () => {
        this.posterDraft.template = tpl.id;
        this.syncPosterDesignerControls();
        this.redrawPosterPreview();
      });
      this.posterTemplateRow.appendChild(btn);
    }

    // Background swatches
    this.posterBgRow.innerHTML = '';
    for (const bg of POSTER_BACKGROUNDS) {
      const btn = document.createElement('button');
      btn.className = 'color-swatch';
      btn.dataset.posterBg = bg.id;
      btn.style.background = `linear-gradient(180deg, ${bg.topColor}, ${bg.botColor})`;
      btn.title = bg.label;
      btn.setAttribute('aria-label', bg.label);
      btn.addEventListener('click', () => {
        this.posterDraft.background = bg.id;
        this.syncPosterDesignerControls();
        this.redrawPosterPreview();
      });
      this.posterBgRow.appendChild(btn);
    }

    // Motif pills
    this.posterMotifRow.innerHTML = '';
    for (const m of POSTER_MOTIFS) {
      const btn = document.createElement('button');
      btn.className = `tool-pill${m.id === this.posterMotif ? ' selected' : ''}`;
      btn.dataset.posterMotif = m.id;
      btn.textContent = `${m.icon} ${m.label}`;
      btn.addEventListener('click', () => {
        this.posterMotif = m.id;
        this.posterTool = 'stamp';
        this.syncPosterToolButtons();
        this.posterMotifRow
          .querySelectorAll('.tool-pill')
          .forEach((el) => el.classList.toggle('selected', el === btn));
      });
      this.posterMotifRow.appendChild(btn);
    }

    // Stamp/brush ink swatches
    this.posterStampColorRow.innerHTML = '';
    POSTER_STAMP_COLORS.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.className = `color-swatch${idx === 0 ? ' selected' : ''}`;
      btn.style.background = c.hex;
      btn.title = c.name;
      btn.setAttribute('aria-label', c.name);
      btn.addEventListener('click', () => {
        this.posterStampColor = c.hex;
        this.posterStampColorRow
          .querySelectorAll('.color-swatch')
          .forEach((el) => el.classList.toggle('selected', el === btn));
      });
      this.posterStampColorRow.appendChild(btn);
    });

    // Stamp / Gold Brush tool toggles
    const posterToolBtns = Array.from(
      document.querySelectorAll<HTMLButtonElement>('[data-poster-tool]')
    );
    for (const btn of posterToolBtns) {
      btn.addEventListener('click', () => {
        const t = btn.dataset.posterTool as 'stamp' | 'brush' | undefined;
        if (!t) return;
        this.posterTool = t;
        this.syncPosterToolButtons();
      });
    }

    document.getElementById('btn-poster-undo-stamp')!.addEventListener('click', () => {
      if (this.posterDraft.stamps.length > 0) {
        this.posterDraft.stamps.pop();
        this.redrawPosterPreview();
      }
    });

    document.getElementById('btn-poster-clear-paint')!.addEventListener('click', () => {
      this.posterPaintCtx.clearRect(0, 0, POSTER_CANVAS_W, POSTER_CANVAS_H);
      this.posterHasPaint = false;
      this.posterDraft.paintDataUrl = null;
      this.redrawPosterPreview();
    });

    // Save actions
    document.getElementById('btn-poster-save-hang')!.addEventListener('click', () => {
      const slot = parseInt(this.posterSlotSelect.value, 10);
      const safeSlot = Number.isInteger(slot) && slot >= 0 && slot <= 3 ? slot : 0;
      const built = this.buildFinalPosterFromDraft();
      this.emit('lobbySavePoster', built, safeSlot);
      this.setLobbyTab('wall');
    });

    document.getElementById('btn-poster-save-only')!.addEventListener('click', () => {
      const built = this.buildFinalPosterFromDraft();
      this.emit('lobbySavePoster', built, null);
      this.setLobbyTab('wall');
    });

    // Inspect Lightbox controls
    document.getElementById('btn-inspect-close')!.addEventListener('click', () => {
      this.lobbyInspectBox.classList.remove('visible');
      this.lobbyInspectPosterId = null;
    });
    this.lobbyInspectBox.addEventListener('click', (e) => {
      if (e.target === this.lobbyInspectBox) {
        this.lobbyInspectBox.classList.remove('visible');
        this.lobbyInspectPosterId = null;
      }
    });
    document.getElementById('btn-inspect-download')!.addEventListener('click', () => {
      const found = this.lobbyStateCache.posters.find((p) => p.id === this.lobbyInspectPosterId);
      if (!found) return;
      const slug = found.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28) || 'show-poster';
      triggerPngDownload(found.renderedDataUrl, `silhouette-symphony-${slug}.jpg`);
    });
    document.getElementById('btn-inspect-edit')!.addEventListener('click', () => {
      const found = this.lobbyStateCache.posters.find((p) => p.id === this.lobbyInspectPosterId);
      this.lobbyInspectBox.classList.remove('visible');
      this.lobbyInspectPosterId = null;
      if (found) {
        const currentSlot = this.lobbyStateCache.wallSlots.indexOf(found.id);
        this.openPosterInDesigner(found, currentSlot >= 0 ? currentSlot : 0);
      }
    });

    // Interactive Poster Canvas (Stamp Motif or Gold Brush)
    const getPosterPos = (e: PointerEvent) => {
      const rect = this.posterPreviewCanvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * POSTER_CANVAS_W,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * POSTER_CANVAS_H,
      };
    };

    const paintPosterStroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const ctx = this.posterPaintCtx;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5;
      ctx.strokeStyle = this.posterStampColor;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
      this.posterHasPaint = true;
      this.redrawPosterPreview();
    };

    this.posterPreviewCanvas.addEventListener('pointerdown', (e) => {
      const pt = getPosterPos(e);
      if (this.posterTool === 'stamp') {
        this.posterDraft.stamps.push({
          id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          motif: this.posterMotif,
          u: Math.max(0.06, Math.min(0.94, pt.x / POSTER_CANVAS_W)),
          v: Math.max(0.06, Math.min(0.94, pt.y / POSTER_CANVAS_H)),
          scale: 0.9,
          color: this.posterStampColor,
        });
        if (this.posterDraft.stamps.length > 32) {
          this.posterDraft.stamps.shift();
        }
        this.emit('lobbyPosterSfx', 'stamp');
        this.redrawPosterPreview();
        return;
      }

      this.posterPreviewCanvas.setPointerCapture(e.pointerId);
      this.posterIsPainting = true;
      this.posterLastPaintPt = pt;
      paintPosterStroke(pt, { x: pt.x + 0.1, y: pt.y + 0.1 });
      this.emit('lobbyPosterSfx', 'brush');
    });

    this.posterPreviewCanvas.addEventListener('pointermove', (e) => {
      if (!this.posterIsPainting || !this.posterLastPaintPt) return;
      const pt = getPosterPos(e);
      paintPosterStroke(this.posterLastPaintPt, pt);
      this.posterLastPaintPt = pt;
      this.emit('lobbyPosterSfx', 'brush');
    });

    const endPosterPaint = (e: PointerEvent) => {
      if (!this.posterIsPainting) return;
      this.posterIsPainting = false;
      this.posterLastPaintPt = null;
      if (this.posterPreviewCanvas.hasPointerCapture(e.pointerId)) {
        this.posterPreviewCanvas.releasePointerCapture(e.pointerId);
      }
    };
    this.posterPreviewCanvas.addEventListener('pointerup', endPosterPaint);
    this.posterPreviewCanvas.addEventListener('pointercancel', endPosterPaint);

    // Ensure initial blank draft controls are synced from startup
    this.syncPosterDesignerControls();
  }

  private syncPosterToolButtons(): void {
    document.querySelectorAll<HTMLButtonElement>('[data-poster-tool]').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.posterTool === this.posterTool);
    });
    this.posterDesignerTip.textContent =
      this.posterTool === 'brush'
        ? 'Drag across the poster to paint freehand gold-leaf flourishes and theatrical accents.'
        : 'Click anywhere on the poster to stamp the selected theatre motif in your chosen ink color.';
  }

  private findPreferredEmptyWallSlot(): number {
    const emptyIdx = this.lobbyStateCache.wallSlots.findIndex((s) => s === null);
    return emptyIdx >= 0 ? emptyIdx : 0;
  }

  public setLobbyTab(tab: 'wall' | 'screenings' | 'designer'): void {
    const isWall = tab === 'wall';
    const isScreenings = tab === 'screenings';
    const isDesigner = tab === 'designer';
    this.btnLobbyTabWall.classList.toggle('selected', isWall);
    this.btnLobbyTabScreenings.classList.toggle('selected', isScreenings);
    this.btnLobbyTabDesigner.classList.toggle('selected', isDesigner);
    this.lobbyPanelWall.style.display = isWall ? 'block' : 'none';
    this.lobbyPanelScreenings.style.display = isScreenings ? 'block' : 'none';
    this.lobbyPanelDesigner.style.display = isDesigner ? 'none' : 'none';
    if (isDesigner) {
      this.lobbyPanelDesigner.style.display = 'block';
      this.syncPosterDesignerControls();
      this.redrawPosterPreview();
    }
    if (isScreenings) {
      this.startActiveCommunityScreening();
    } else {
      this.screeningPlayer?.stop();
    }
  }

  public renderCommunityScreenings(stories: StoryPerformance[], selectId?: string): void {
    this.communityStoriesCache = stories;
    this.lobbyScreeningsCount.textContent = String(stories.length);
    this.lobbyScreeningTeaser.textContent = `${stories.length} shadow puppet ${stories.length === 1 ? 'show' : 'shows'} playing on the Lobby projector screen — watch, applaud, or share your own!`;

    if (selectId && stories.some((s) => s.id === selectId)) {
      this.activeScreeningStoryId = selectId;
    } else if (!this.activeScreeningStoryId || !stories.some((s) => s.id === this.activeScreeningStoryId)) {
      this.activeScreeningStoryId = stories[0]?.id ?? null;
    }

    this.lobbyScreeningList.innerHTML = '';
    for (const story of stories) {
      const isSelected = story.id === this.activeScreeningStoryId;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `screening-card${isSelected ? ' active' : ''}`;
      const author = story.author || 'Guest Puppeteer';
      const badge = story.isCommunitySeed ? 'Community' : 'Your Show';
      const applause = story.applauseCount ?? 0;

      card.innerHTML = `
        <div class="screening-card-head">
          <span class="screening-card-title">${this.escapeHtml(story.title)}</span>
          <span class="screening-badge">${badge}</span>
        </div>
        <div class="screening-card-meta">By ${this.escapeHtml(author)} · ${story.durationSec.toFixed(1)}s · 👏 ${applause}</div>
      `;

      card.addEventListener('click', () => {
        this.activeScreeningStoryId = story.id;
        this.renderCommunityScreenings(this.communityStoriesCache, story.id);
        this.startActiveCommunityScreening();
      });

      this.lobbyScreeningList.appendChild(card);
    }

    const active = stories.find((s) => s.id === this.activeScreeningStoryId) ?? stories[0] ?? null;
    if (active) {
      this.screeningNowTitle.textContent = active.title;
      this.screeningNowMeta.textContent = `By ${active.author || 'Guest Puppeteer'} · ${active.durationSec.toFixed(1)}s · ${active.spotlightGel.toUpperCase()} · ${active.puppets.length}P`;
      this.screeningApplauseCount.textContent = String(active.applauseCount ?? 0);
    }
  }

  private startActiveCommunityScreening(): void {
    const active =
      this.communityStoriesCache.find((s) => s.id === this.activeScreeningStoryId) ??
      this.communityStoriesCache[0] ??
      null;
    if (!active || !this.screeningPlayer) return;
    this.activeScreeningStoryId = active.id;
    this.screeningNowTitle.textContent = active.title;
    this.screeningNowMeta.textContent = `By ${active.author || 'Guest Puppeteer'} · ${active.durationSec.toFixed(1)}s · ${active.spotlightGel.toUpperCase()} · ${active.puppets.length}P`;
    this.screeningApplauseCount.textContent = String(active.applauseCount ?? 0);
    this.screeningPlayer.loadStory(active, true);
    this.btnScreeningPlayPause.textContent = 'Pause';
  }

  public showLobbyModal(
    state: LobbyPosterState,
    completedIndices: number[],
    keepsakes: KeepsakePhoto[],
    initialTab: 'wall' | 'screenings' | 'designer' = 'wall',
    communityStories?: StoryPerformance[],
    selectStoryId?: string
  ): void {
    this.hideActBanner();
    this.lobbyStateCache = state;
    this.lobbyCompletedActs = new Set(completedIndices);
    this.lobbyKeepsakes = keepsakes;
    this.renderLobby(state);
    if (communityStories) {
      this.renderCommunityScreenings(communityStories, selectStoryId);
    }
    this.renderPosterSilhouetteAndKeepsakePickers();
    const existingSlot = state.wallSlots.indexOf(this.posterDraft.id);
    this.posterSlotSelect.value = String(
      existingSlot >= 0 ? existingSlot : this.findPreferredEmptyWallSlot()
    );
    this.syncPosterDesignerControls();
    this.setLobbyTab(initialTab);

    this.screenTitle.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenStory.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenGuestbook.classList.remove('visible');
    this.lobbyInspectBox.classList.remove('visible');
    this.screenLobby.classList.add('visible');
  }

  public hideLobbyModal(): void {
    this.screeningPlayer?.stop();
    this.screenLobby.classList.remove('visible');
    this.lobbyInspectBox.classList.remove('visible');
  }

  public renderLobby(state: LobbyPosterState): void {
    this.lobbyStateCache = state;
    const posterMap = new Map(state.posters.map((p) => [p.id, p]));

    // Update illuminated Marquee header from Wall Slot 0 (Featured Marquee) or first poster
    const featured =
      (state.wallSlots[0] ? posterMap.get(state.wallSlots[0]) : null) ?? state.posters[0] ?? null;
    this.lobbyMarqueeTitle.textContent = featured ? featured.title : 'Silhouette Symphony';
    this.lobbyMarqueeSub.textContent = featured?.subtitle || 'Design a custom show poster to feature on the Grand Marquee';

    // Render 4 ornate brass wall frames
    const slotNames = ['I · MARQUEE', 'II · GALLERY', 'III · GALLERY', 'IV · BOX OFFICE'];
    this.lobbyWallGrid.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const posterId = state.wallSlots[i];
      const poster = posterId ? posterMap.get(posterId) ?? null : null;

      const slotEl = document.createElement('div');
      slotEl.className = 'brass-frame-slot';

      const labelEl = document.createElement('div');
      labelEl.className = 'brass-frame-label';
      labelEl.textContent = slotNames[i];
      slotEl.appendChild(labelEl);

      const lampEl = document.createElement('div');
      lampEl.className = 'brass-frame-lamp';
      lampEl.setAttribute('aria-hidden', 'true');
      slotEl.appendChild(lampEl);

      const frameEl = document.createElement('div');
      frameEl.className = `brass-frame${i === 0 ? ' selected' : ''}`;

      // Animated chasing marquee light bulbs around all 4 borders of each Lobby poster frame
      const bulbsRing = document.createElement('div');
      bulbsRing.className = 'frame-bulbs-ring';
      bulbsRing.setAttribute('aria-hidden', 'true');
      const bulbCoords: Array<[number, number]> = [
        // Top edge (left -> right)
        [6, 2.2], [28, 2.2], [50, 2.2], [72, 2.2], [94, 2.2],
        // Right edge (top -> bottom)
        [97.5, 22], [97.5, 42], [97.5, 62], [97.5, 82],
        // Bottom edge (right -> left)
        [94, 97.8], [72, 97.8], [50, 97.8], [28, 97.8], [6, 97.8],
        // Left edge (bottom -> top)
        [2.5, 82], [2.5, 62], [2.5, 42], [2.5, 22],
      ];
      bulbCoords.forEach(([leftPct, topPct], bIdx) => {
        const bulb = document.createElement('span');
        bulb.className = 'frame-bulb';
        bulb.style.left = `${leftPct}%`;
        bulb.style.top = `${topPct}%`;
        const delay = -((bIdx / bulbCoords.length) * 1.5 + i * 0.22);
        bulb.style.animationDelay = `${delay.toFixed(2)}s`;
        bulbsRing.appendChild(bulb);
      });
      frameEl.appendChild(bulbsRing);

      const inner = document.createElement('div');
      inner.className = 'brass-frame-inner';
      if (poster) {
        const img = document.createElement('img');
        img.src = poster.renderedDataUrl;
        img.alt = poster.title;
        inner.appendChild(img);
        frameEl.addEventListener('click', () => this.openPosterInspect(poster));
      } else {
        const empty = document.createElement('div');
        empty.className = 'brass-frame-empty';
        empty.innerHTML = '<strong>Empty Frame</strong><br>Click to design &amp; hang a poster';
        inner.appendChild(empty);
        frameEl.addEventListener('click', () => {
          this.openPosterInDesigner(createBlankPosterDraft(), i);
        });
      }
      frameEl.appendChild(inner);
      slotEl.appendChild(frameEl);

      const actions = document.createElement('div');
      actions.className = 'brass-frame-actions';
      if (poster) {
        const btnInspect = document.createElement('button');
        btnInspect.className = 'tool-pill';
        btnInspect.textContent = 'Inspect';
        btnInspect.addEventListener('click', () => this.openPosterInspect(poster));
        actions.appendChild(btnInspect);

        const btnEdit = document.createElement('button');
        btnEdit.className = 'tool-pill';
        btnEdit.textContent = 'Edit';
        btnEdit.addEventListener('click', () => this.openPosterInDesigner(poster, i));
        actions.appendChild(btnEdit);

        if (i !== 0) {
          const btnMarquee = document.createElement('button');
          btnMarquee.className = 'tool-pill';
          btnMarquee.textContent = 'Marquee';
          btnMarquee.title = 'Feature on Grand Marquee (Frame I)';
          btnMarquee.addEventListener('click', () => this.emit('lobbyFeaturePoster', poster.id));
          actions.appendChild(btnMarquee);
        }
      } else {
        const btnHangNew = document.createElement('button');
        btnHangNew.className = 'tool-pill';
        btnHangNew.textContent = '+ Design';
        btnHangNew.addEventListener('click', () => {
          this.openPosterInDesigner(createBlankPosterDraft(), i);
        });
        actions.appendChild(btnHangNew);
      }
      slotEl.appendChild(actions);

      this.lobbyWallGrid.appendChild(slotEl);
    }

    // Render Saved Custom Posters Archive Strip
    this.lobbyArchiveStrip.innerHTML = '';
    if (state.posters.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'scenery-tip';
      empty.textContent = 'No saved posters yet. Click "+ Design New Poster" to craft your first showbill!';
      this.lobbyArchiveStrip.appendChild(empty);
      return;
    }

    for (const poster of state.posters) {
      const card = document.createElement('div');
      card.className = 'lobby-archive-card';

      const thumb = document.createElement('img');
      thumb.className = 'lobby-archive-thumb';
      thumb.src = poster.renderedDataUrl;
      thumb.alt = poster.title;
      thumb.style.cursor = 'pointer';
      thumb.addEventListener('click', () => this.openPosterInspect(poster));
      card.appendChild(thumb);

      const title = document.createElement('div');
      title.className = 'lobby-archive-title';
      title.textContent = poster.title;
      title.title = poster.title;
      card.appendChild(title);

      const slotRow = document.createElement('div');
      slotRow.className = 'brass-frame-actions';
      slotRow.style.justifyContent = 'flex-start';

      const sel = document.createElement('select');
      sel.className = 'story-select';
      sel.style.fontSize = '11px';
      sel.style.padding = '2px 4px';
      sel.style.width = '100%';
      sel.innerHTML = `
        <option value="">Hang on wall...</option>
        <option value="0">Hang Frame I (Marquee)</option>
        <option value="1">Hang Frame II</option>
        <option value="2">Hang Frame III</option>
        <option value="3">Hang Frame IV</option>
      `;
      sel.addEventListener('change', () => {
        const idx = parseInt(sel.value, 10);
        if (Number.isInteger(idx) && idx >= 0 && idx <= 3) {
          this.emit('lobbyAssignWallSlot', idx, poster.id);
        }
        sel.value = '';
      });
      card.appendChild(sel);

      const btnEdit = document.createElement('button');
      btnEdit.className = 'tool-pill';
      btnEdit.textContent = 'Edit';
      btnEdit.addEventListener('click', () => {
        const curSlot = state.wallSlots.indexOf(poster.id);
        this.openPosterInDesigner(poster, curSlot >= 0 ? curSlot : this.findPreferredEmptyWallSlot());
      });
      slotRow.appendChild(btnEdit);

      const btnDel = document.createElement('button');
      btnDel.className = 'tool-pill';
      btnDel.textContent = 'Delete';
      btnDel.addEventListener('click', () => this.emit('lobbyDeletePoster', poster.id));
      slotRow.appendChild(btnDel);

      card.appendChild(slotRow);
      this.lobbyArchiveStrip.appendChild(card);
    }
  }

  private openPosterInspect(poster: ShowPoster): void {
    this.lobbyInspectPosterId = poster.id;
    this.lobbyInspectImg.src = poster.renderedDataUrl;
    this.lobbyInspectBox.classList.add('visible');
  }

  private openPosterInDesigner(poster: ShowPoster, targetWallSlot = 0): void {
    this.posterDraft = {
      ...poster,
      stamps: poster.stamps.map((s) => ({ ...s })),
    };
    this.posterSlotSelect.value = String(Math.max(0, Math.min(3, targetWallSlot)));

    // Restore paint layer if present
    this.posterPaintCtx.clearRect(0, 0, POSTER_CANVAS_W, POSTER_CANVAS_H);
    this.posterHasPaint = Boolean(poster.paintDataUrl);
    if (poster.paintDataUrl) {
      const img = new Image();
      img.onload = () => {
        this.posterPaintCtx.clearRect(0, 0, POSTER_CANVAS_W, POSTER_CANVAS_H);
        this.posterPaintCtx.drawImage(img, 0, 0, POSTER_CANVAS_W, POSTER_CANVAS_H);
        this.redrawPosterPreview();
      };
      img.src = poster.paintDataUrl;
    }

    // Restore keepsake image if selected
    this.posterKeepsakeImg = null;
    if (poster.keepsakeDataUrl) {
      const kImg = new Image();
      kImg.onload = () => {
        this.posterKeepsakeImg = kImg;
        this.redrawPosterPreview();
      };
      kImg.src = poster.keepsakeDataUrl;
    }

    this.syncPosterDesignerControls();
    this.renderPosterSilhouetteAndKeepsakePickers();
    this.setLobbyTab('designer');
    this.redrawPosterPreview();
  }

  private renderPosterSilhouetteAndKeepsakePickers(): void {
    this.posterSilhouetteRow.innerHTML = '';
    for (const s of POSTER_SILHOUETTES) {
      const solved = s.actIndex !== undefined && this.lobbyCompletedActs.has(s.actIndex);
      const selected = !this.posterDraft.keepsakeDataUrl && this.posterDraft.silhouette === s.id;
      const btn = document.createElement('button');
      btn.className = `tool-pill${selected ? ' selected' : ''}`;
      btn.textContent = solved ? `★ ${s.label}` : s.label;
      btn.title = solved ? `${s.label} (Solved Act!)` : s.label;
      btn.addEventListener('click', () => {
        this.posterDraft.silhouette = s.id;
        this.posterDraft.keepsakeDataUrl = null;
        this.posterKeepsakeImg = null;
        this.renderPosterSilhouetteAndKeepsakePickers();
        this.redrawPosterPreview();
      });
      this.posterSilhouetteRow.appendChild(btn);
    }

    if (this.lobbyKeepsakes.length > 0) {
      this.posterKeepsakeWrap.style.display = 'block';
      this.posterKeepsakeRow.innerHTML = '';
      for (const k of this.lobbyKeepsakes.slice(0, 6)) {
        const selected = this.posterDraft.keepsakeDataUrl === k.dataUrl;
        const btn = document.createElement('button');
        btn.className = `tool-pill${selected ? ' selected' : ''}`;
        btn.textContent = `Act ${k.actNumber}: ${k.actTitle}`;
        btn.addEventListener('click', () => {
          this.posterDraft.keepsakeDataUrl = k.dataUrl;
          const img = new Image();
          img.onload = () => {
            this.posterKeepsakeImg = img;
            this.redrawPosterPreview();
          };
          img.src = k.dataUrl;
          this.renderPosterSilhouetteAndKeepsakePickers();
        });
        this.posterKeepsakeRow.appendChild(btn);
      }
    } else {
      this.posterKeepsakeWrap.style.display = 'none';
    }
  }

  private syncPosterDesignerControls(): void {
    this.posterTitleInput.value = this.posterDraft.title;
    this.posterSubtitleInput.value = this.posterDraft.subtitle;
    this.posterChkCurtains.checked = this.posterDraft.showCurtains;
    this.posterChkSpotlights.checked = this.posterDraft.showSpotlights;
    this.posterChkStars.checked = this.posterDraft.showStars;

    this.posterTemplateRow.querySelectorAll<HTMLButtonElement>('.tool-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.posterTpl === this.posterDraft.template);
    });
    this.posterBgRow.querySelectorAll<HTMLButtonElement>('.color-swatch').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.posterBg === this.posterDraft.background);
    });
    this.syncPosterToolButtons();
  }

  private redrawPosterPreview(): void {
    renderPosterToContext(
      this.posterPreviewCtx,
      this.posterDraft,
      this.posterKeepsakeImg,
      this.posterHasPaint ? this.posterPaintCanvas : null
    );
  }

  private buildFinalPosterFromDraft(): ShowPoster {
    const paintDataUrl = this.posterHasPaint ? this.posterPaintCanvas.toDataURL('image/png') : null;
    const cleanTitle = this.posterTitleInput.value.trim() || 'Untitled Show';
    const cleanSub = this.posterSubtitleInput.value.trim();
    const base = {
      ...this.posterDraft,
      title: cleanTitle,
      subtitle: cleanSub,
      stamps: this.posterDraft.stamps.map((s) => ({ ...s })),
      paintDataUrl,
      createdIso: new Date().toISOString().slice(0, 10),
    };
    const renderedDataUrl = renderPosterToDataUrl(
      base,
      this.posterKeepsakeImg,
      this.posterHasPaint ? this.posterPaintCanvas : null
    );
    return {
      ...base,
      renderedDataUrl,
    };
  }

  // ==================== THEATRE GUESTBOOK ====================

  private static readonly GB_RATING_LABELS: Record<number, string> = {
    1: '1/5 · Dim Lantern',
    2: '2/5 · Quiet Matinee',
    3: '3/5 · Charming Show',
    4: '4/5 · Warm Applause!',
    5: '5/5 · Standing Ovation!',
  };

  private static readonly GB_REACTION_LABELS: Record<GuestbookReactionId, string> = {
    standing_ovation: 'Standing Ovation',
    mesmerizing_shadows: 'Mesmerizing Shadows',
    foley_magic: 'Loved the Foley SFX',
    encore_please: 'Encore Please!',
    paper_wonder: 'Pure Paper Magic',
  };

  private static readonly GB_STAMPS: Array<{
    id: GuestbookStampId;
    name: string;
    shortLabel: string;
    bg: string;
    svg: string;
  }> = [
    {
      id: 'golden_dragon',
      name: 'Golden Dragon Seal',
      shortLabel: 'Dragon',
      bg: 'radial-gradient(circle at 35% 30%, #f7d372, #b87a1c 75%, #7c4d0e)',
      svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="#fff0b8" stroke-width="2" stroke-dasharray="3 2"/>
        <circle cx="32" cy="32" r="24" fill="none" stroke="#6b3e08" stroke-width="1.4"/>
        <path d="M21 40c-2-7 2-15 9-18 4-2 10-1 13 3 2 3 1 7-2 9-3 2-7 1-8-2-1-2 1-4 3-4 2 0 3 2 2 3" fill="none" stroke="#fff4cc" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M35 20l6-4-2 7 6 2-7 3" fill="#fff0b8"/>
        <path d="M20 42c6 4 17 4 24-2" fill="none" stroke="#fff0b8" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="38" cy="24" r="1.4" fill="#5e2e06"/>
      </svg>`,
    },
    {
      id: 'velvet_curtain',
      name: 'Velvet Curtain Crest',
      shortLabel: 'Curtain',
      bg: 'radial-gradient(circle at 35% 30%, #c82d42, #7e1424 72%, #4a0a14)',
      svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="#f6cf78" stroke-width="2"/>
        <circle cx="32" cy="32" r="24" fill="none" stroke="#f6cf78" stroke-width="1" stroke-dasharray="2 2"/>
        <path d="M16 18h32v5c-7 2-11 10-12 22h-8c-1-12-5-20-12-22v-5z" fill="#3a0810" opacity="0.55"/>
        <path d="M16 18c2 12 4 20 8 27h-8V18zm32 0c-2 12-4 20-8 27h8V18z" fill="#f6cf78"/>
        <path d="M15 17h34v4H15z" fill="#ffe7a6"/>
        <circle cx="32" cy="33" r="4" fill="#ffe7a6"/>
      </svg>`,
    },
    {
      id: 'marquee_star',
      name: 'Grand Marquee Star',
      shortLabel: 'Marquee',
      bg: 'radial-gradient(circle at 35% 30%, #f0b84a, #9e5a16 74%, #613208)',
      svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="#fff2c4" stroke-width="2"/>
        <circle cx="32" cy="32" r="24.5" fill="none" stroke="#fff2c4" stroke-width="1.5" stroke-dasharray="1.5 4.2" stroke-linecap="round"/>
        <polygon points="32,14 36.8,25.5 49,26.6 39.6,34.8 42.4,47 32,40.4 21.6,47 24.4,34.8 15,26.6 27.2,25.5" fill="#fff5d2" stroke="#6c3a0a" stroke-width="1.2"/>
      </svg>`,
    },
    {
      id: 'puppeteers_mark',
      name: "Puppeteer's Mark",
      shortLabel: 'Puppeteer',
      bg: 'radial-gradient(circle at 35% 30%, #9b6a3b, #5c361a 74%, #381e0c)',
      svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="#f0d090" stroke-width="2"/>
        <line x1="18" y1="20" x2="46" y2="20" stroke="#ffe5a8" stroke-width="3" stroke-linecap="round"/>
        <line x1="32" y1="14" x2="32" y2="25" stroke="#ffe5a8" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="22" y1="20" x2="25" y2="39" stroke="#f0d090" stroke-width="1.3" stroke-dasharray="2 2"/>
        <line x1="42" y1="20" x2="39" y2="39" stroke="#f0d090" stroke-width="1.3" stroke-dasharray="2 2"/>
        <line x1="32" y1="20" x2="32" y2="35" stroke="#f0d090" stroke-width="1.3"/>
        <circle cx="32" cy="36" r="4.5" fill="#ffe5a8"/>
        <path d="M23 47c2-6 16-6 18 0" fill="none" stroke="#ffe5a8" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: 'encore_wax',
      name: 'Encore Wax Seal',
      shortLabel: 'Encore',
      bg: 'radial-gradient(circle at 35% 30%, #b32638, #6e101c 72%, #440810)',
      svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill="none" stroke="#f7cf86" stroke-width="2.2" stroke-dasharray="5 2.5"/>
        <circle cx="32" cy="32" r="22" fill="none" stroke="#f7cf86" stroke-width="1.2"/>
        <path d="M20 42c-4-6-4-14 0-20m24 20c4-6 4-14 0-20" fill="none" stroke="#f7cf86" stroke-width="2" stroke-linecap="round"/>
        <text x="32" y="35.5" text-anchor="middle" fill="#fff0c4" font-family="Spectral, Georgia, serif" font-size="10.5" font-weight="700" letter-spacing="1.2">ENCORE</text>
      </svg>`,
    },
    {
      id: 'moon_rabbit',
      name: 'Moon Rabbit Medallion',
      shortLabel: 'Rabbit',
      bg: 'radial-gradient(circle at 35% 30%, #3a4f8a, #1d2852 74%, #101630)',
      svg: `<svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="#e8d49c" stroke-width="2"/>
        <path d="M39 17a14 14 0 1 0 9 23 11 11 0 1 1-9-23z" fill="#f7e3a8"/>
        <ellipse cx="29" cy="39" rx="6.5" ry="5" fill="#fff6dc"/>
        <circle cx="33" cy="32" r="4" fill="#fff6dc"/>
        <ellipse cx="31" cy="24" rx="1.7" ry="5.5" transform="rotate(-12 31 24)" fill="#fff6dc"/>
        <ellipse cx="35" cy="24" rx="1.7" ry="5.5" transform="rotate(10 35 24)" fill="#fff6dc"/>
        <circle cx="22" cy="39" r="2" fill="#fff6dc"/>
      </svg>`,
    },
  ];

  private getGuestbookStampDef(id: GuestbookStampId | null | undefined) {
    if (!id) return null;
    return UIController.GB_STAMPS.find((s) => s.id === id) ?? null;
  }

  private initGuestbookUI(): void {
    const syncStars = (displayVal: number) => {
      this.gbStarBtns.forEach((btn) => {
        const star = parseInt(btn.dataset.star || '5', 10);
        btn.classList.toggle('lit', star <= displayVal);
      });
      this.gbRatingCaption.textContent =
        UIController.GB_RATING_LABELS[displayVal] ?? '5/5 · Standing Ovation!';
    };

    this.gbStarBtns.forEach((btn) => {
      const star = parseInt(btn.dataset.star || '5', 10);
      btn.addEventListener('mouseenter', () => syncStars(star));
      btn.addEventListener('mouseleave', () => syncStars(this.gbSelectedRating));
      btn.addEventListener('click', () => {
        this.gbSelectedRating = star;
        syncStars(this.gbSelectedRating);
      });
    });
    syncStars(this.gbSelectedRating);

    this.gbReactionBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const reaction = btn.dataset.reaction as GuestbookReactionId | undefined;
        if (!reaction) return;
        this.gbSelectedReaction = this.gbSelectedReaction === reaction ? null : reaction;
        this.gbReactionBtns.forEach((b) =>
          b.classList.toggle('selected', b.dataset.reaction === this.gbSelectedReaction)
        );
      });
    });

    // Populate Commemorative Collector Stamps & Theatrical Seals picker
    this.gbStampPicker.innerHTML = '';
    const stampBtns: HTMLButtonElement[] = [];
    const syncStampSelection = () => {
      const activeDef = this.getGuestbookStampDef(this.gbSelectedStamp);
      this.gbStampSelectedName.textContent = activeDef ? activeDef.name : 'No Seal';
      stampBtns.forEach((b) => {
        const sid = b.dataset.stamp || '';
        const isSel = (sid === '' && this.gbSelectedStamp === null) || sid === this.gbSelectedStamp;
        b.classList.toggle('selected', isSel);
        b.setAttribute('aria-checked', String(isSel));
      });
    };

    for (const st of UIController.GB_STAMPS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gb-stamp-btn';
      btn.dataset.stamp = st.id;
      btn.title = st.name;
      btn.setAttribute('role', 'radio');
      btn.innerHTML = `<span class="gb-stamp-icon-wrap" style="background:${st.bg};">${st.svg}</span><span>${st.shortLabel}</span>`;
      btn.addEventListener('click', () => {
        this.gbSelectedStamp = st.id;
        syncStampSelection();
        this.emit('guestbookStampSelect');
      });
      this.gbStampPicker.appendChild(btn);
      stampBtns.push(btn);
    }

    const noneBtn = document.createElement('button');
    noneBtn.type = 'button';
    noneBtn.className = 'gb-stamp-btn';
    noneBtn.dataset.stamp = '';
    noneBtn.title = 'No Collector Stamp';
    noneBtn.setAttribute('role', 'radio');
    noneBtn.innerHTML = `<span class="gb-stamp-none-icon">—</span><span>No Seal</span>`;
    noneBtn.addEventListener('click', () => {
      this.gbSelectedStamp = null;
      syncStampSelection();
      this.emit('guestbookStampSelect');
    });
    this.gbStampPicker.appendChild(noneBtn);
    stampBtns.push(noneBtn);
    syncStampSelection();

    this.gbReviewInput.addEventListener('input', () => {
      this.gbCharCount.textContent = `${this.gbReviewInput.value.length}/180`;
      if (this.gbStatusMsg.textContent) {
        this.gbStatusMsg.textContent = '';
        this.gbStatusMsg.classList.remove('ok');
      }
    });

    this.btnGbPrev.addEventListener('click', () => {
      if (this.gbCurrentPage > 0) {
        this.gbCurrentPage--;
        this.emit('guestbookPageTurn');
        this.animateGuestbookPageRender();
      }
    });

    this.btnGbNext.addEventListener('click', () => {
      const totalPages = Math.max(1, Math.ceil(this.gbEntriesCache.length / 3));
      if (this.gbCurrentPage < totalPages - 1) {
        this.gbCurrentPage++;
        this.emit('guestbookPageTurn');
        this.animateGuestbookPageRender();
      }
    });

    document.getElementById('btn-gb-submit')!.addEventListener('click', () => {
      const penName = this.gbPenNameInput.value.trim();
      let review = this.gbReviewInput.value.trim();
      if (!penName) {
        this.gbStatusMsg.classList.remove('ok');
        this.gbStatusMsg.textContent = 'Please sign an arcade or pen name first.';
        this.gbPenNameInput.focus();
        return;
      }
      if (!review && this.gbSelectedReaction) {
        review = `${UIController.GB_REACTION_LABELS[this.gbSelectedReaction]} — what a memorable evening at the paper theatre!`;
      }
      if (!review) {
        this.gbStatusMsg.classList.remove('ok');
        this.gbStatusMsg.textContent = 'Write a short review or pick a quick reaction.';
        this.gbReviewInput.focus();
        return;
      }

      this.emit('guestbookSubmit', {
        penName: penName.slice(0, 24),
        rating: this.gbSelectedRating,
        review: review.slice(0, 180),
        reaction: this.gbSelectedReaction,
        stamp: this.gbSelectedStamp,
      });

      this.gbReviewInput.value = '';
      this.gbCharCount.textContent = '0/180';
      this.gbStatusMsg.classList.add('ok');
      const stampDef = this.getGuestbookStampDef(this.gbSelectedStamp);
      this.gbStatusMsg.textContent = stampDef
        ? `Signed & stamped with the ${stampDef.name}!`
        : 'Signed & sealed in the Theatre Guestbook!';
    });

    document.getElementById('btn-gb-close')!.addEventListener('click', () => {
      this.emit('closeGuestbook');
    });

    document.getElementById('btn-gb-to-lobby')!.addEventListener('click', () => {
      this.emit('openLobby');
    });
  }

  private animateGuestbookPageRender(): void {
    this.gbEntriesList.classList.add('turning');
    window.setTimeout(() => {
      this.renderGuestbookPage();
      this.gbEntriesList.classList.remove('turning');
    }, 110);
  }

  public showGuestbookModal(entries: GuestbookEntry[]): void {
    this.hideActBanner();
    this.closeSettingsDrawer();
    this.gbCurrentPage = 0;
    this.gbStatusMsg.textContent = '';
    this.gbStatusMsg.classList.remove('ok');
    this.renderGuestbookEntries(entries);

    this.screenTitle.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenStory.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenGallery.classList.remove('visible');
    this.screenLeaderboard.classList.remove('visible');
    this.screenEnd.classList.remove('visible');
    this.lobbyInspectBox.classList.remove('visible');
    this.screenGuestbook.classList.add('visible');
  }

  public hideGuestbookModal(): void {
    this.screenGuestbook.classList.remove('visible');
  }

  public renderGuestbookEntries(entries: GuestbookEntry[], freshEntryId?: string): void {
    this.gbEntriesCache = entries;
    if (freshEntryId) {
      this.gbFreshEntryId = freshEntryId;
      this.gbCurrentPage = 0;
    }

    const count = entries.length;
    const avg =
      count > 0
        ? (entries.reduce((sum, e) => sum + e.rating, 0) / count).toFixed(1)
        : '5.0';
    this.gbSummaryBadge.textContent = `★ ${avg} · ${count} Signature${count === 1 ? '' : 's'}`;
    this.lobbyGuestbookTeaser.textContent = `★ ${avg} average across ${count} audience review${count === 1 ? '' : 's'} — sign your pen name after seeing a show.`;

    this.renderGuestbookPage();
  }

  private renderGuestbookPage(): void {
    const pageSize = 3;
    const totalPages = Math.max(1, Math.ceil(this.gbEntriesCache.length / pageSize));
    this.gbCurrentPage = Math.max(0, Math.min(totalPages - 1, this.gbCurrentPage));
    const start = this.gbCurrentPage * pageSize;
    const pageItems = this.gbEntriesCache.slice(start, start + pageSize);

    this.gbEntriesList.innerHTML = '';
    pageItems.forEach((entry, idx) => {
      const card = document.createElement('div');
      card.className = `gb-entry-card${entry.id === this.gbFreshEntryId ? ' fresh' : ''}`;

      const row = document.createElement('div');
      row.className = 'gb-entry-row';

      const content = document.createElement('div');
      content.className = 'gb-entry-content';

      const top = document.createElement('div');
      top.className = 'gb-entry-top';

      const author = document.createElement('div');
      author.className = 'gb-entry-author';
      author.textContent = entry.penName;
      top.appendChild(author);

      const stars = document.createElement('div');
      stars.className = 'gb-entry-stars';
      stars.setAttribute('aria-label', `${entry.rating} out of 5 stars`);
      stars.textContent = '★'.repeat(entry.rating) + '☆'.repeat(5 - entry.rating);
      top.appendChild(stars);
      content.appendChild(top);

      const text = document.createElement('div');
      text.className = 'gb-entry-text';
      text.textContent = `"${entry.review}"`;
      content.appendChild(text);

      const meta = document.createElement('div');
      meta.className = 'gb-entry-meta';

      const leftMeta = document.createElement('div');
      if (entry.reaction && UIController.GB_REACTION_LABELS[entry.reaction]) {
        const tag = document.createElement('span');
        tag.className = 'gb-reaction-tag';
        tag.textContent = UIController.GB_REACTION_LABELS[entry.reaction];
        leftMeta.appendChild(tag);
      } else if (entry.showTitle) {
        leftMeta.textContent = entry.showTitle;
      }
      meta.appendChild(leftMeta);

      const rightMeta = document.createElement('span');
      rightMeta.textContent = entry.showTitle ? `${entry.showTitle} · ${entry.dateIso}` : entry.dateIso;
      meta.appendChild(rightMeta);

      content.appendChild(meta);
      row.appendChild(content);

      // Render commemorative collector stamp / theatrical seal next to the review
      const stampDef = this.getGuestbookStampDef(entry.stamp);
      if (stampDef) {
        const stampEl = document.createElement('div');
        stampEl.className = 'gb-entry-stamp';
        stampEl.title = stampDef.name;
        stampEl.setAttribute('aria-label', stampDef.name);
        stampEl.style.background = stampDef.bg;
        const tilt = [-6, 4, -3][idx % 3];
        stampEl.style.setProperty('--stamp-tilt', `${tilt}deg`);
        stampEl.innerHTML = stampDef.svg;
        row.appendChild(stampEl);
      }

      card.appendChild(row);
      this.gbEntriesList.appendChild(card);
    });

    this.gbPageIndicator.textContent = `Page ${this.gbCurrentPage + 1} of ${totalPages}`;
    this.btnGbPrev.disabled = this.gbCurrentPage <= 0;
    this.btnGbNext.disabled = this.gbCurrentPage >= totalPages - 1;
  }

  public updateGuestbookPodiumPrompt(visible: boolean, screenX: number, screenY: number, hovered: boolean): void {
    this.guestbookPodiumPrompt.classList.toggle('visible', visible);
    if (!visible) return;
    this.guestbookPodiumPrompt.classList.toggle('hovered', hovered);
    this.guestbookPodiumPrompt.style.left = `${Math.round(screenX)}px`;
    this.guestbookPodiumPrompt.style.top = `${Math.round(screenY)}px`;
  }

  // ===========================================================================
  // Custom Puppet Designer Workshop UI
  // ===========================================================================
  private initPuppetWorkshopUI(): void {
    // Starter Blueprints
    this.workshopPresetRow.innerHTML = '';
    for (const preset of WORKSHOP_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-pill';
      btn.textContent = preset.name;
      btn.addEventListener('click', () => {
        this.workshopDraft = createDraftFromWorkshopPreset(preset);
        this.workshopSelectedPartId = this.workshopDraft.parts[0]?.id ?? null;
        this.workshopStatusMsg.textContent = `Loaded blueprint: ${preset.name}`;
        this.renderWorkshopEditor();
        this.emit('workshopPartSfx');
      });
      this.workshopPresetRow.appendChild(btn);
    }
    const blankBtn = document.createElement('button');
    blankBtn.type = 'button';
    blankBtn.className = 'tool-pill';
    blankBtn.textContent = 'Blank Rig';
    blankBtn.addEventListener('click', () => {
      this.workshopDraft = {
        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: 'Original Puppet',
        createdIso: new Date().toISOString().slice(0, 10),
        parts: [createPartFromCatalog('torso')],
      };
      this.workshopSelectedPartId = this.workshopDraft.parts[0].id;
      this.workshopStatusMsg.textContent = 'Started a fresh wooden joint rig.';
      this.renderWorkshopEditor();
      this.emit('workshopPartSfx');
    });
    this.workshopPresetRow.appendChild(blankBtn);

    // Add Part Palette
    this.workshopPartPalette.innerHTML = '';
    for (const item of WORKSHOP_PART_CATALOG) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'workshop-part-btn';
      btn.innerHTML = `<span class="workshop-part-icon">${item.icon}</span><span>${item.label}</span>`;
      btn.title = `Add ${item.label} to puppet`;
      btn.addEventListener('click', () => {
        if (this.workshopDraft.parts.length >= 24) {
          this.workshopStatusMsg.textContent = 'Max 24 parts reached on this rig.';
          return;
        }
        const next = createPartFromCatalog(item.kind);
        // Subtle offset when adding multiple parts of the same kind so they don't stack invisibly
        const sameCount = this.workshopDraft.parts.filter((p) => p.kind === item.kind).length;
        if (sameCount > 0) {
          next.u = Math.max(-0.78, Math.min(0.78, next.u + (sameCount % 2 === 1 ? 0.14 : -0.14)));
          next.dz = Math.max(-0.24, Math.min(0.24, -next.dz));
        }
        this.workshopDraft.parts.push(next);
        this.workshopSelectedPartId = next.id;
        this.workshopStatusMsg.textContent = `Attached ${item.label} to ${this.getJointLabel(next.joint)}.`;
        this.renderWorkshopEditor();
        this.emit('workshopPartSfx');
      });
      this.workshopPartPalette.appendChild(btn);
    }

    // Joint Snap buttons
    this.workshopJointRow.innerHTML = '';
    for (const j of WORKSHOP_JOINTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-pill';
      btn.dataset.wjoint = j.id;
      btn.textContent = j.label;
      btn.addEventListener('click', () => {
        const part = this.getSelectedWorkshopPart();
        if (!part) return;
        part.joint = j.id;
        if (j.id !== 'free') {
          part.u = j.u;
          part.v = j.v;
        }
        this.renderWorkshopEditor();
        this.emit('workshopPartSfx');
      });
      this.workshopJointRow.appendChild(btn);
    }

    // Material buttons
    for (const btn of this.workshopMatBtns) {
      btn.addEventListener('click', () => {
        const part = this.getSelectedWorkshopPart();
        const mat = btn.dataset.wmat as CustomPuppetMaterial | undefined;
        if (!part || !mat) return;
        part.mat = mat;
        this.renderWorkshopEditor();
        this.emit('workshopPartSfx');
      });
    }

    // Transform sliders
    const bindSlider = (
      slider: HTMLInputElement,
      apply: (part: CustomPuppetPart, rawVal: number) => void
    ) => {
      slider.addEventListener('input', () => {
        const part = this.getSelectedWorkshopPart();
        if (!part) return;
        apply(part, Number(slider.value));
        this.syncWorkshopInspectorReadouts(part);
        this.refreshWorkshopPreview();
      });
    };
    bindSlider(this.wSliderU, (p, v) => {
      p.u = Math.round(v) / 100;
    });
    bindSlider(this.wSliderV, (p, v) => {
      p.v = Math.round(v) / 100;
    });
    bindSlider(this.wSliderSx, (p, v) => {
      p.sx = Math.round(v) / 100;
    });
    bindSlider(this.wSliderSy, (p, v) => {
      p.sy = Math.round(v) / 100;
    });
    bindSlider(this.wSliderRot, (p, v) => {
      p.rotZ = (v * Math.PI) / 180;
    });
    bindSlider(this.wSliderDz, (p, v) => {
      p.dz = Math.round(v) / 100;
    });

    // Preview rotation slider & Auto-Spin
    this.workshopRotSlider.addEventListener('input', () => {
      const deg = Number(this.workshopRotSlider.value);
      this.workshopRotVal.textContent = `${Math.round(deg)}°`;
      if (this.workshopPreview) {
        this.workshopPreview.setAutoSpin(false);
        this.btnWorkshopSpin.classList.remove('selected');
        this.workshopPreview.setRotationDegrees(deg);
      }
    });
    this.btnWorkshopSpin.addEventListener('click', () => {
      if (!this.workshopPreview) return;
      const next = !this.workshopPreview.isAutoSpin();
      this.workshopPreview.setAutoSpin(next);
      this.btnWorkshopSpin.classList.toggle('selected', next);
    });

    // Name input
    this.workshopNameInput.addEventListener('input', () => {
      this.workshopDraft.name = this.workshopNameInput.value;
    });

    // Duplicate, Mirror & Remove & Clear
    document.getElementById('btn-workshop-duplicate')!.addEventListener('click', () => {
      const part = this.getSelectedWorkshopPart();
      if (!part) return;
      if (this.workshopDraft.parts.length >= 24) {
        this.workshopStatusMsg.textContent = 'Max 24 parts reached on this rig.';
        return;
      }
      const copy: CustomPuppetPart = {
        ...part,
        id: `part_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        u: Math.max(-0.8, Math.min(0.8, part.u + 0.08)),
        v: Math.max(-0.8, Math.min(0.8, part.v + 0.06)),
        dz: Math.max(-0.26, Math.min(0.26, -part.dz)),
      };
      this.workshopDraft.parts.push(copy);
      this.workshopSelectedPartId = copy.id;
      this.workshopStatusMsg.textContent = `Duplicated ${part.label}.`;
      this.renderWorkshopEditor();
      this.emit('workshopPartSfx');
    });

    document.getElementById('btn-workshop-mirror')!.addEventListener('click', () => {
      const part = this.getSelectedWorkshopPart();
      if (!part) return;
      if (this.workshopDraft.parts.length >= 24) {
        this.workshopStatusMsg.textContent = 'Max 24 parts reached on this rig.';
        return;
      }
      const mirroredJoint: CustomPuppetJointId =
        part.joint === 'left_wing'
          ? 'right_wing'
          : part.joint === 'right_wing'
          ? 'left_wing'
          : part.joint;
      const copy: CustomPuppetPart = {
        ...part,
        id: `part_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        u: -part.u,
        dz: -part.dz,
        rotZ: -part.rotZ,
        joint: mirroredJoint,
      };
      this.workshopDraft.parts.push(copy);
      this.workshopSelectedPartId = copy.id;
      this.workshopStatusMsg.textContent = `Mirrored ${part.label} across center axis.`;
      this.renderWorkshopEditor();
      this.emit('workshopPartSfx');
    });

    document.getElementById('btn-workshop-remove-part')!.addEventListener('click', () => {
      const idx = this.workshopDraft.parts.findIndex((p) => p.id === this.workshopSelectedPartId);
      if (idx < 0) return;
      const removed = this.workshopDraft.parts.splice(idx, 1)[0];
      this.workshopSelectedPartId =
        this.workshopDraft.parts[Math.max(0, idx - 1)]?.id ?? null;
      this.workshopStatusMsg.textContent = `Removed ${removed.label}.`;
      this.renderWorkshopEditor();
      this.emit('workshopPartSfx');
    });

    document.getElementById('btn-workshop-clear')!.addEventListener('click', () => {
      const torso = createPartFromCatalog('torso');
      this.workshopDraft.parts = [torso];
      this.workshopSelectedPartId = torso.id;
      this.workshopStatusMsg.textContent = 'Cleared rig back to central torso.';
      this.renderWorkshopEditor();
      this.emit('workshopPartSfx');
    });

    // Save, Stage Preview, Cast in Act 5, Use in Story Studio, Close
    document.getElementById('btn-workshop-save')!.addEventListener('click', () => {
      const puppet = this.buildNormalizedWorkshopDraft();
      if (!puppet) return;
      this.emit('workshopSavePuppet', puppet);
      this.workshopStatusMsg.textContent = `Saved "${puppet.name}"! Ready for Stage, Act V & Story Studio.`;
    });

    document.getElementById('btn-workshop-stage-preview')!.addEventListener('click', () => {
      const puppet = this.buildNormalizedWorkshopDraft();
      if (!puppet) return;
      this.emit('workshopSavePuppet', puppet);
      this.emit('workshopPreviewOnStage', puppet);
    });

    document.getElementById('btn-workshop-cast-act5')!.addEventListener('click', () => {
      const puppet = this.buildNormalizedWorkshopDraft();
      if (!puppet) return;
      this.emit('workshopSavePuppet', puppet);
      this.emit('workshopCastInAct5', puppet);
    });

    document.getElementById('btn-workshop-use-story')!.addEventListener('click', () => {
      const puppet = this.buildNormalizedWorkshopDraft();
      if (!puppet) return;
      this.emit('workshopSavePuppet', puppet);
      this.emit('workshopUseInStory', puppet);
    });

    document.getElementById('btn-workshop-close')!.addEventListener('click', () => {
      this.emit('closeWorkshop');
    });

    document.getElementById('btn-workshop-back-edit')!.addEventListener('click', () => {
      this.emit('openWorkshop');
    });
    document.getElementById('btn-workshop-exit-preview')!.addEventListener('click', () => {
      this.emit('workshopExitStagePreview');
    });
  }

  private getJointLabel(joint: CustomPuppetJointId): string {
    return WORKSHOP_JOINTS.find((j) => j.id === joint)?.label ?? 'Center Joint';
  }

  private getSelectedWorkshopPart(): CustomPuppetPart | null {
    if (!this.workshopSelectedPartId) return null;
    return this.workshopDraft.parts.find((p) => p.id === this.workshopSelectedPartId) ?? null;
  }

  private buildNormalizedWorkshopDraft(): CustomPuppetDef | null {
    if (this.workshopDraft.parts.length === 0) {
      this.workshopStatusMsg.textContent = 'Add at least one wooden or paper part first.';
      return null;
    }
    const cleanName = this.workshopNameInput.value.trim().slice(0, 32) || 'Original Puppet';
    this.workshopDraft.name = cleanName;
    this.workshopNameInput.value = cleanName;
    return {
      id: this.workshopDraft.id,
      name: cleanName,
      createdIso: new Date().toISOString().slice(0, 10),
      parts: this.workshopDraft.parts.map((p) => ({ ...p })),
    };
  }

  public setCustomPuppets(puppets: CustomPuppetDef[]): void {
    this.customPuppetsCache = puppets.map((p) => ({
      ...p,
      parts: p.parts.map((part) => ({ ...part })),
    }));
    this.renderWorkshopSavedList();
    this.syncStoryPuzzleCustomSelect();
    // Refresh Story Studio cast dropdowns if open
    if (this.screenStory.classList.contains('visible')) {
      this.renderStoryCastList();
    }
  }

  private syncStoryPuzzleCustomSelect(): void {
    const prev = this.storyPuzzleCustomSelect.value;
    this.storyPuzzleCustomSelect.innerHTML = '';
    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Default Ensemble Cast';
    this.storyPuzzleCustomSelect.appendChild(defaultOpt);

    for (const cp of this.customPuppetsCache) {
      const opt = document.createElement('option');
      opt.value = cp.id;
      opt.textContent = `★ ${cp.name} (Workshop)`;
      this.storyPuzzleCustomSelect.appendChild(opt);
    }

    if (prev && this.customPuppetsCache.some((p) => p.id === prev)) {
      this.storyPuzzleCustomSelect.value = prev;
    }
  }

  public addCustomPuppetToStoryDraft(puppet: CustomPuppetDef): void {
    const entry = {
      shapeId: 'rabbit' as StoryPuppetShapeId,
      customPuppetId: puppet.id,
      label: puppet.name,
      hat: 'none' as HatId,
      scarf: 'none' as ScarfId,
    };
    if (this.storyDraft.puppets.length < 3) {
      this.storyDraft.puppets.push(entry);
    } else {
      this.storyDraft.puppets[0] = entry;
    }
    this.renderStoryCastList();
  }

  public showWorkshopModal(puppets: CustomPuppetDef[]): void {
    this.closeSettingsDrawer();
    this.screenTitle.classList.remove('visible');
    this.screenStory.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.screenGuestbook.classList.remove('visible');
    this.screenComposer.classList.remove('visible');
    this.screenCurtainCall.classList.remove('visible');
    this.screenWorkshop.classList.add('visible');

    this.setCustomPuppets(puppets);
    if (!this.workshopSelectedPartId && this.workshopDraft.parts.length > 0) {
      this.workshopSelectedPartId = this.workshopDraft.parts[0].id;
    }
    this.workshopStatusMsg.textContent = '';

    if (!this.workshopPreview) {
      try {
        this.workshopPreview = new PuppetWorkshopPreview(this.workshopPreviewCanvas, (deg) => {
          this.workshopRotSlider.value = String(deg);
          this.workshopRotVal.textContent = `${deg}°`;
        });
      } catch {
        this.workshopPreview = null;
      }
    }

    this.renderWorkshopEditor();
    if (this.workshopPreview) {
      requestAnimationFrame(() => {
        this.workshopPreview?.resize();
        this.workshopPreview?.start();
      });
    }
  }

  public hideWorkshopModal(): void {
    this.screenWorkshop.classList.remove('visible');
    this.workshopPreview?.stop();
  }

  public showWorkshopStageBar(puppetName: string): void {
    this.workshopStageName.textContent = `Stage Preview: ${puppetName}`;
    this.workshopStageBar.classList.add('visible');
    this.hudMatchCard.style.visibility = 'hidden';
  }

  public hideWorkshopStageBar(): void {
    this.workshopStageBar.classList.remove('visible');
    this.hudMatchCard.style.visibility = '';
  }

  private refreshWorkshopPreview(): void {
    this.workshopPreview?.setPuppet(this.workshopDraft.parts, this.workshopSelectedPartId);
  }

  private renderWorkshopEditor(): void {
    this.workshopNameInput.value = this.workshopDraft.name;

    // Render connected parts chips
    this.workshopPartsStrip.innerHTML = '';
    for (const part of this.workshopDraft.parts) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `workshop-part-chip${part.id === this.workshopSelectedPartId ? ' selected' : ''}`;
      chip.textContent = `${part.label}`;
      chip.addEventListener('click', () => {
        this.workshopSelectedPartId = part.id;
        this.renderWorkshopEditor();
      });
      this.workshopPartsStrip.appendChild(chip);
    }

    const sel = this.getSelectedWorkshopPart();
    this.workshopInspector.style.opacity = sel ? '1' : '0.45';
    this.workshopInspector.style.pointerEvents = sel ? 'auto' : 'none';

    if (sel) {
      this.workshopJointRow.querySelectorAll<HTMLButtonElement>('[data-wjoint]').forEach((btn) => {
        btn.classList.toggle('selected', btn.dataset.wjoint === sel.joint);
      });
      this.workshopMatBtns.forEach((btn) => {
        btn.classList.toggle('selected', btn.dataset.wmat === sel.mat);
      });
      this.wSliderU.value = String(Math.round(sel.u * 100));
      this.wSliderV.value = String(Math.round(sel.v * 100));
      this.wSliderSx.value = String(Math.round(sel.sx * 100));
      this.wSliderSy.value = String(Math.round(sel.sy * 100));
      this.wSliderRot.value = String(Math.round((sel.rotZ * 180) / Math.PI));
      this.wSliderDz.value = String(Math.round(sel.dz * 100));
      this.syncWorkshopInspectorReadouts(sel);
    }

    this.renderWorkshopSavedList();
    this.refreshWorkshopPreview();
  }

  private syncWorkshopInspectorReadouts(part: CustomPuppetPart): void {
    this.wValU.textContent = part.u.toFixed(2);
    this.wValV.textContent = part.v.toFixed(2);
    this.wValSx.textContent = part.sx.toFixed(2);
    this.wValSy.textContent = part.sy.toFixed(2);
    this.wValRot.textContent = `${Math.round((part.rotZ * 180) / Math.PI)}°`;
    this.wValDz.textContent = part.dz.toFixed(2);
  }

  private renderWorkshopSavedList(): void {
    this.workshopSavedCount.textContent = `${this.customPuppetsCache.length} Saved`;
    this.workshopSavedList.innerHTML = '';
    if (this.customPuppetsCache.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'workshop-saved-sub';
      empty.textContent = 'No saved custom puppets yet. Craft one and click Save Puppet!';
      this.workshopSavedList.appendChild(empty);
      return;
    }

    for (const puppet of this.customPuppetsCache) {
      const row = document.createElement('div');
      row.className = `workshop-saved-row${puppet.id === this.workshopDraft.id ? ' active' : ''}`;

      const meta = document.createElement('div');
      meta.className = 'workshop-saved-meta';
      const name = document.createElement('div');
      name.className = 'workshop-saved-name';
      name.textContent = puppet.name;
      const sub = document.createElement('div');
      sub.className = 'workshop-saved-sub';
      sub.textContent = `${puppet.parts.length} parts · ${puppet.createdIso}`;
      meta.appendChild(name);
      meta.appendChild(sub);
      row.appendChild(meta);

      const actions = document.createElement('div');
      actions.className = 'workshop-saved-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'tool-pill';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => {
        this.workshopDraft = {
          ...puppet,
          parts: puppet.parts.map((p) => ({ ...p })),
        };
        this.workshopSelectedPartId = this.workshopDraft.parts[0]?.id ?? null;
        this.workshopStatusMsg.textContent = `Editing "${puppet.name}"`;
        this.renderWorkshopEditor();
      });
      actions.appendChild(editBtn);

      const stageBtn = document.createElement('button');
      stageBtn.type = 'button';
      stageBtn.className = 'tool-pill selected';
      stageBtn.textContent = 'Stage';
      stageBtn.addEventListener('click', () => {
        this.emit('workshopPreviewOnStage', puppet);
      });
      actions.appendChild(stageBtn);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'tool-pill';
      delBtn.textContent = '×';
      delBtn.title = 'Delete custom puppet';
      delBtn.addEventListener('click', () => {
        this.emit('workshopDeletePuppet', puppet.id);
      });
      actions.appendChild(delBtn);

      row.appendChild(actions);
      this.workshopSavedList.appendChild(row);
    }
  }

  // ===========================================================================
  // Act 5 Cascading Spotlight Cue HUD Pill & Curtain Call Celebration Modal
  // ===========================================================================
  public updateSpotlightCuePill(visible: boolean, cueName?: string, gelId?: SpotlightGelId): void {
    this.hudSpotlightCue.classList.toggle('visible', visible);
    if (!visible) return;
    this.hudSpotlightCueText.textContent = `Spotlight Cue: ${cueName ?? 'Overture Gold'}`;
    if (gelId) {
      const palette = SPOTLIGHT_GELS[gelId];
      if (palette) {
        const hex = `#${palette.beamColor.toString(16).padStart(6, '0')}`;
        this.hudSpotlightCueDot.style.background = hex;
        this.hudSpotlightCueDot.style.color = hex;
      }
    }
  }

  private initCurtainCallUI(): void {
    document.getElementById('btn-curtain-call-replay')!.addEventListener('click', () => {
      this.hideCurtainCall();
      this.emit('curtainCallReplay');
    });
    document.getElementById('btn-curtain-call-photo')!.addEventListener('click', () => {
      this.hideCurtainCall();
      this.emit('curtainCallPhoto');
    });
    document.getElementById('btn-curtain-call-composer')!.addEventListener('click', () => {
      this.hideCurtainCall();
      this.emit('openComposer');
    });
    document.getElementById('btn-curtain-call-story')!.addEventListener('click', () => {
      this.hideCurtainCall();
      this.emit('curtainCallStory');
    });
  }

  public showCurtainCall(opts: {
    solveMs: number;
    ensembleLabel: string;
    scoreName: string;
    customPuppetName?: string | null;
  }): void {
    this.hideActBanner();
    this.curtainCallTime.textContent = `${(opts.solveMs / 1000).toFixed(1)}s`;
    this.curtainCallEnsemble.textContent = opts.ensembleLabel;
    this.curtainCallScore.textContent = opts.scoreName;
    this.curtainCallSubtitle.textContent = opts.customPuppetName
      ? `Bravo! Your custom puppet "${opts.customPuppetName}" starred in The Grand Shadow Symphony beneath cascading theatrical spotlights!`
      : 'Bravo! You conducted The Grand Shadow Symphony beneath cascading theatrical spotlights to a standing ovation!';
    this.screenCurtainCall.classList.add('visible');
  }

  public hideCurtainCall(): void {
    this.screenCurtainCall.classList.remove('visible');
  }

  // ===========================================================================
  // Orchestra Pit: Musical Composition Studio UI
  // ===========================================================================
  private initMusicComposerUI(): void {
    // Starter orchestral presets + Clear
    this.composerPresetRow.innerHTML = '';
    for (const preset of COMPOSER_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-pill';
      btn.textContent = preset.name;
      btn.addEventListener('click', () => {
        this.composerDraft = cloneComposition(preset);
        this.composerDraft.id = `score_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        this.composerStatusMsg.textContent = `Loaded preset: ${preset.name}`;
        this.renderComposerEditor();
        this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
      });
      this.composerPresetRow.appendChild(btn);
    }
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'tool-pill';
    clearBtn.textContent = 'Clear Grid';
    clearBtn.addEventListener('click', () => {
      this.composerDraft.tracks = createEmptyTracks();
      this.composerStatusMsg.textContent = 'Cleared all orchestral tracks.';
      this.renderComposerEditor();
      this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
    });
    this.composerPresetRow.appendChild(clearBtn);

    // Populate Stinger dropdowns
    const stingerSelects: Array<[HTMLSelectElement, keyof CustomMusicComposition['stingers']]> = [
      [this.stingerApproachSelect, 'approachSwell'],
      [this.stingerLockSelect, 'lockFanfare'],
      [this.stingerCurtainSelect, 'curtainRise'],
      [this.stingerFinaleSelect, 'finaleChord'],
    ];
    for (const [sel, key] of stingerSelects) {
      sel.innerHTML = '';
      for (const preset of STINGER_PRESETS) {
        const opt = document.createElement('option');
        opt.value = preset.id;
        opt.textContent = preset.label;
        sel.appendChild(opt);
      }
      sel.addEventListener('change', () => {
        this.composerDraft.stingers[key] = sel.value as StingerPresetId;
        this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
      });
    }

    // Test Stinger buttons
    document.querySelectorAll<HTMLButtonElement>('[data-test-stinger]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.testStinger as keyof CustomMusicComposition['stingers'] | undefined;
        if (!key) return;
        this.emit('composerTestStinger', this.composerDraft.stingers[key]);
      });
    });

    // Name, BPM, Scale
    this.composerNameInput.addEventListener('input', () => {
      this.composerDraft.name = this.composerNameInput.value;
    });
    this.composerBpmSlider.addEventListener('input', () => {
      const bpm = Number(this.composerBpmSlider.value);
      this.composerDraft.bpm = bpm;
      this.composerBpmVal.textContent = `${bpm} BPM`;
      this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
    });
    this.composerScaleSelect.addEventListener('change', () => {
      this.composerDraft.scale = this.composerScaleSelect.value as ComposerScaleId;
      this.renderComposerGrid();
      this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
    });

    // Transport & Save / Activate / House BGM / Close
    this.btnComposerPlay.addEventListener('click', () => {
      this.emit('composerPreviewToggle', this.buildNormalizedComposerDraft());
    });

    document.getElementById('btn-composer-save')!.addEventListener('click', () => {
      const comp = this.buildNormalizedComposerDraft();
      this.emit('composerSave', comp);
      this.composerStatusMsg.textContent = `Saved "${comp.name}" to Orchestra Pit!`;
    });

    this.btnComposerActivate.addEventListener('click', () => {
      const comp = this.buildNormalizedComposerDraft();
      this.emit('composerSave', comp);
      this.emit('composerSetActive', comp.id);
      this.composerStatusMsg.textContent = `"${comp.name}" is now your active show theme & stinger set!`;
    });

    document.getElementById('btn-composer-house-bgm')!.addEventListener('click', () => {
      this.emit('composerSetActive', null);
      this.composerStatusMsg.textContent = 'Restored Classic House Orchestra theme.';
    });

    document.getElementById('btn-composer-close')!.addEventListener('click', () => {
      this.emit('closeComposer');
    });
  }

  private buildNormalizedComposerDraft(): CustomMusicComposition {
    const cleanName = this.composerNameInput.value.trim().slice(0, 36) || 'Original Overture';
    this.composerDraft.name = cleanName;
    this.composerNameInput.value = cleanName;
    return {
      ...cloneComposition(this.composerDraft),
      createdIso: new Date().toISOString().slice(0, 10),
    };
  }

  public setMusicComposerState(state: MusicComposerState): void {
    this.composerStateCache = {
      compositions: state.compositions.map((c) => cloneComposition(c)),
      activeCompositionId: state.activeCompositionId,
    };
    this.btnComposer.classList.toggle('active', Boolean(state.activeCompositionId));
    this.renderComposerSavedList();
    this.syncComposerActivateButton();
  }

  public setComposerPreviewPlaying(playing: boolean): void {
    this.composerIsPreviewPlaying = playing;
    this.btnComposerPlay.textContent = playing ? 'Stop Preview' : 'Play Preview';
    if (!playing) {
      this.setComposerPlayhead(-1);
    }
  }

  public setComposerPlayhead(step: number): void {
    this.composerPlayheadStep = step;
    const stepHeaders = this.composerStepHeader.querySelectorAll<HTMLElement>('.composer-step-num');
    stepHeaders.forEach((el, idx) => {
      el.classList.toggle('playhead', idx === step);
    });
    const cells = this.composerTracksContainer.querySelectorAll<HTMLElement>('.composer-cell');
    cells.forEach((cell) => {
      const s = Number(cell.dataset.step);
      cell.classList.toggle('playhead', s === step);
    });
  }

  public showComposerModal(state: MusicComposerState): void {
    this.closeSettingsDrawer();
    this.screenTitle.classList.remove('visible');
    this.screenStory.classList.remove('visible');
    this.screenPlaybill.classList.remove('visible');
    this.screenWardrobe.classList.remove('visible');
    this.screenScenery.classList.remove('visible');
    this.screenLobby.classList.remove('visible');
    this.screenGuestbook.classList.remove('visible');
    this.screenWorkshop.classList.remove('visible');
    this.screenCurtainCall.classList.remove('visible');
    this.screenComposer.classList.add('visible');

    this.setMusicComposerState(state);
    const active = state.activeCompositionId
      ? state.compositions.find((c) => c.id === state.activeCompositionId)
      : state.compositions[0];
    if (active) {
      this.composerDraft = cloneComposition(active);
    }
    this.composerStatusMsg.textContent = state.activeCompositionId
      ? `Active Show Score: "${active?.name ?? 'Custom Score'}"`
      : 'Currently playing: Classic House Orchestra';
    this.renderComposerEditor();
  }

  public hideComposerModal(): void {
    this.screenComposer.classList.remove('visible');
    this.setComposerPreviewPlaying(false);
  }

  private renderComposerEditor(): void {
    this.composerNameInput.value = this.composerDraft.name;
    this.composerBpmSlider.value = String(this.composerDraft.bpm);
    this.composerBpmVal.textContent = `${this.composerDraft.bpm} BPM`;
    this.composerScaleSelect.value = this.composerDraft.scale;

    this.stingerApproachSelect.value = this.composerDraft.stingers.approachSwell;
    this.stingerLockSelect.value = this.composerDraft.stingers.lockFanfare;
    this.stingerCurtainSelect.value = this.composerDraft.stingers.curtainRise;
    this.stingerFinaleSelect.value = this.composerDraft.stingers.finaleChord;

    this.renderComposerGrid();
    this.renderComposerSavedList();
    this.syncComposerActivateButton();
  }

  private syncComposerActivateButton(): void {
    const isActive = this.composerStateCache.activeCompositionId === this.composerDraft.id;
    this.btnComposerActivate.textContent = isActive ? '★ Active Show Theme' : 'Use for Shows';
    this.btnComposerActivate.classList.toggle('active', isActive);
  }

  private renderComposerGrid(): void {
    const scaleMeta = COMPOSER_SCALES[this.composerDraft.scale] ?? COMPOSER_SCALES.d_major;

    // Step numbers header
    this.composerStepHeader.innerHTML = '';
    const corner = document.createElement('div');
    corner.className = 'tool-section-label';
    corner.style.marginBottom = '0';
    corner.textContent = 'Instrument';
    this.composerStepHeader.appendChild(corner);

    for (let s = 0; s < COMPOSER_STEP_COUNT; s++) {
      const num = document.createElement('div');
      num.className = `composer-step-num${s % 4 === 0 ? ' measure-start' : ''}${
        s === this.composerPlayheadStep ? ' playhead' : ''
      }`;
      num.textContent = String(s + 1);
      this.composerStepHeader.appendChild(num);
    }

    // Track rows
    this.composerTracksContainer.innerHTML = '';
    for (const track of COMPOSER_TRACKS) {
      const isMuted = Boolean(this.composerDraft.mutedTracks?.[track.id]);
      const row = document.createElement('div');
      row.className = `composer-track-row${isMuted ? ' muted' : ''}`;

      const labelBox = document.createElement('div');
      labelBox.className = 'composer-track-label';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = track.shortLabel;
      titleSpan.style.borderLeft = `3px solid ${track.accentColor}`;
      titleSpan.style.paddingLeft = '6px';
      labelBox.appendChild(titleSpan);

      const muteBtn = document.createElement('button');
      muteBtn.type = 'button';
      muteBtn.className = `composer-mute-btn${isMuted ? ' is-muted' : ''}`;
      muteBtn.textContent = isMuted ? 'OFF' : 'ON';
      muteBtn.title = isMuted ? `Unmute ${track.label}` : `Mute ${track.label}`;
      muteBtn.addEventListener('click', () => {
        if (!this.composerDraft.mutedTracks) this.composerDraft.mutedTracks = {};
        this.composerDraft.mutedTracks[track.id] = !isMuted;
        this.renderComposerGrid();
        this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
      });
      labelBox.appendChild(muteBtn);
      row.appendChild(labelBox);

      const stepsArr = this.composerDraft.tracks[track.id];
      for (let s = 0; s < COMPOSER_STEP_COUNT; s++) {
        const pitch = stepsArr[s] ?? -1;
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `composer-cell${Math.floor(s / 4) % 2 === 1 ? ' measure-alt' : ''}${
          s === this.composerPlayheadStep ? ' playhead' : ''
        }`;
        cell.dataset.step = String(s);
        cell.title =
          pitch >= 0
            ? `${track.label} · Beat ${s + 1}: ${scaleMeta.noteNames[pitch]} (Click to raise pitch, Right-click to clear)`
            : `${track.label} · Beat ${s + 1}: Rest (Click to add note)`;

        if (pitch >= 0) {
          const bar = document.createElement('div');
          bar.className = 'composer-cell-bar';
          bar.style.background = track.accentColor;
          bar.style.height = `${38 + pitch * 14}%`;
          cell.appendChild(bar);

          const noteSpan = document.createElement('span');
          noteSpan.className = 'composer-cell-note';
          noteSpan.textContent = scaleMeta.noteNames[pitch];
          cell.appendChild(noteSpan);
        }

        cell.addEventListener('click', () => {
          const cur = stepsArr[s] ?? -1;
          const next = cur >= 4 ? -1 : cur + 1;
          stepsArr[s] = next;
          this.renderComposerGrid();
          if (next >= 0) {
            this.emit('composerPreviewNote', track.id, this.composerDraft.scale, next);
          }
          this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
        });

        cell.addEventListener('contextmenu', (ev) => {
          ev.preventDefault();
          stepsArr[s] = -1;
          this.renderComposerGrid();
          this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
        });

        row.appendChild(cell);
      }

      this.composerTracksContainer.appendChild(row);
    }
  }

  private renderComposerSavedList(): void {
    this.composerSavedList.innerHTML = '';
    for (const comp of this.composerStateCache.compositions) {
      const isActive = this.composerStateCache.activeCompositionId === comp.id;
      const chip = document.createElement('div');
      chip.className = `composer-saved-chip${isActive ? ' is-active' : ''}`;

      const nameBtn = document.createElement('button');
      nameBtn.type = 'button';
      nameBtn.textContent = `${isActive ? '★ ' : ''}${comp.name} (${comp.bpm} BPM)`;
      nameBtn.title = 'Load score into editor';
      nameBtn.addEventListener('click', () => {
        this.composerDraft = cloneComposition(comp);
        this.composerStatusMsg.textContent = `Loaded "${comp.name}"`;
        this.renderComposerEditor();
        if (this.composerIsPreviewPlaying) {
          this.emit('composerLiveUpdate', this.buildNormalizedComposerDraft());
        }
      });
      chip.appendChild(nameBtn);

      const useBtn = document.createElement('button');
      useBtn.type = 'button';
      useBtn.textContent = isActive ? 'Active' : 'Use';
      useBtn.title = 'Play this score during shows';
      useBtn.addEventListener('click', () => {
        this.emit('composerSetActive', comp.id);
        this.composerStatusMsg.textContent = `Now playing "${comp.name}" for your shows!`;
      });
      chip.appendChild(useBtn);

      if (this.composerStateCache.compositions.length > 1) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.textContent = '×';
        delBtn.title = 'Delete score';
        delBtn.addEventListener('click', () => {
          this.emit('composerDelete', comp.id);
        });
        chip.appendChild(delBtn);
      }

      this.composerSavedList.appendChild(chip);
    }
  }
}
