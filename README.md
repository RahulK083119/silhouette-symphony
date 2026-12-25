<div align="center">

<img src="assets/readme-banner.svg" alt="Silhouette Symphony — 52-Act Paper Theatre" width="100%" />

<br />
<br />

<a href="https://rahulk083119.github.io/silhouette-symphony/">
  <img src="https://img.shields.io/badge/▶_Play_Live-GitHub_Pages-f4ca64?style=for-the-badge&labelColor=2c080d" alt="Play Live on GitHub Pages" />
</a>
<img src="https://img.shields.io/badge/YouTube_Playables-SDK_v1_Ready-ff0000?style=for-the-badge&logo=youtube&logoColor=white&labelColor=23140d" alt="YouTube Playables SDK v1" />
<img src="https://img.shields.io/badge/Three.js-0.186.1-ffe69b?style=for-the-badge&logo=threedotjs&logoColor=ffe69b&labelColor=23140d" alt="Three.js 0.186.1" />
<img src="https://img.shields.io/badge/TypeScript-Self_Hosted_ESM-f4ca64?style=for-the-badge&logo=typescript&logoColor=f4ca64&labelColor=23140d" alt="TypeScript Self-Hosted ESM" />

<br />

*Rotate sculptural wooden puppets, guide the theatrical spotlight, and cast intricate shadow silhouettes across 52 handcrafted acts — built with Three.js, Howler.js, GSAP, and Web Audio orchestral synthesis.*

</div>

---

## Live Demo

- **GitHub Pages**: [https://rahulk083119.github.io/silhouette-symphony/](https://rahulk083119.github.io/silhouette-symphony/)
- **YouTube Playables Package**: [`Silhouette Symphony.zip`](Silhouette%20Symphony.zip) (root `index.html`, self-hosted `dist/bundle.js`, zero external CDN dependencies)

---

## Theatrical Features & Modes

| Mode / Studio | Highlights |
| :--- | :--- |
| **52-Act Campaign** *(Timed & Relaxed)* | Five progressive chapters of wooden & brass shadow puzzles with multi-puppet ensembles, oscillating pendulums, and interlocking clockwork gears. |
| **Time Attack Challenge** | 5-stage speed gauntlet (`TIME_ATTACK_GAUNTLET`) with drifting paper clouds, swinging pendulums, sliding stage flats, shrinking spotlight urgency, and integer high-score leaderboards. |
| **Story Theatre Studio** | Direct custom puppet shows with multi-beat dialogue cues, Web Speech TTS / mic voiceover recording, and 5 dedicated Story Puzzle Acts culminating in the Grand Curtain Call. |
| **Puppet Workshop** | Sculpt custom articulated 3D wooden/brass/paper puppets with live 3D shadow preview and bring them onto the main stage. |
| **Orchestra Pit Composer** | Live Web Audio 5-track sequencer (`strings`, `woodwinds`, `brass`, `harp`, `timpani`) with dynamic threshold stingers that swell as alignment approaches lock-in. |
| **Wardrobe & Backstage** | Unlockable hats, animated cloth scarves, stage instruments, custom paper-cutout scenery, show poster designer, Theatre Lobby screenings, Guestbook, and Photo & Postcard mode. |

### Campaign Chapters

| Chapter | Title | Acts | Focus |
| :---: | :--- | :---: | :--- |
| **I** | Woodland Fables | `1 – 10` | Single-puppet shadows & warm spotlight mastery |
| **II** | Royal Menagerie | `11 – 25` | Dual-puppet ensembles & gentle clockwork motion |
| **III** | Clockwork & Stars | `26 – 38` | Precision multi-object alignments & swinging pendulums |
| **IV** | Myth & Legend | `39 – 51` | Three-puppet masterpieces & rhythmic moving parts |
| **V** | Grand Finale | `52` | The Sovereign Dragon with articulated flapping wings |

---

## Controls

| Action | Mouse / Touch | Keyboard |
| :--- | :--- | :--- |
| **Rotate Puppet** | Drag Left / Right | `A` / `D` or `←` / `→` |
| **Raise / Lower Spotlight** | Drag Up / Down | `W` / `S` or `↑` / `↓` |
| **Switch Active Puppet** | Click puppet / HUD pill | `Tab` / `Q` / `E` |
| **Lighting & Settings** | Top-right Studio Drawer | Spotlight gels, vignette frames, shadow penumbra |

---

## YouTube Playables SDK Integration

All YouTube Playables SDK requirements, recommended integrations, monetization hooks, and CSP constraints are wired cleanly through [`src/ytPlayables.ts`](src/ytPlayables.ts), [`src/ytgame.d.ts`](src/ytgame.d.ts), and [`src/platform.ts`](src/platform.ts).

<details>
<summary><strong>SDK Checklist &amp; Implementation Matrix</strong> (click to expand)</summary>

| Capability | API Used | Implementation Details |
| :--- | :--- | :--- |
| **SDK Bootstrap** | `https://www.youtube.com/game_api/v1` | Loaded as the very first `<script>` in `<head>` of [`index.html`](index.html), before `dist/bundle.js`. |
| **CSP Self-Hosting** | `'self'` bundle | Removed external `cdn.jsdelivr.net` importmap; bundled `three@0.186.1`, `three/addons/*`, `howler`, `gsap`, and `eventemitter3` directly into [`dist/bundle.js`](dist/bundle.js) (`~1.26 MB`). Converts `data:audio/` voiceovers to `blob:` URLs. |
| **Environment Guard** | `ytgame.IN_PLAYABLES_ENV` | Checked before Playables-only cloud save & score calls; runs safely as a no-op locally. Never overrides `window.ytgame`. |
| **Frame & Ready Signals** | `firstFrameReady()`, `gameReady()` | `firstFrameReady()` fires right after frame 1 `composer.render()`; `gameReady()` fires once after frame 1 and initial cloud hydration finish. |
| **Audio Sync** | `isAudioEnabled()`, `onAudioEnabledChange()` | Initializes mute state from `ytgame.system.isAudioEnabled()` in Playables and syncs `Howler`, `OrchestralSynthEngine`, `VoiceoverManager`, and UI toggles on changes. |
| **Pause / Resume** | `onPause()`, `onResume()` | Pauses simulation, GSAP timeline, voiceover, and Web Audio context, and immediately flushes cloud save on `onPause`; resets `THREE.Timer` delta on `onResume`. |
| **Cloud Save** | `loadData()`, `saveData()` | Unifies all 12 game storage keys into a single well-formed UTF-16 JSON envelope (`< 3 MiB` budget with progressive media pruning if needed). |
| **Locale** | `getLanguage()` | Reads YouTube's BCP-47 tag into memory (`document.documentElement.lang` and `Intl` formatting); never stored in cloud save. |
| **High Score** | `sendScore({ value })` | Submits integer `timeAttackScore` (clamped to `MAX_SAFE_INTEGER`) on Time Attack act clears and run completion, synced with persisted `bestTimeAttackScore` in cloud save. |
| **Certification Guards** | Responsive & Privacy | Disables automatic `navigator.clipboard.write` inside `IN_PLAYABLES_ENV`; responsive HUD layout verified at desktop (`1280x720`) and mobile portrait (`390x844`). |
| **Health Telemetry** | `logError()`, `logWarning()` | Rate-limited reporting on uncaught `error` / `unhandledrejection`, `webglcontextlost`, audio load errors, and cloud save errors. |
| **Interstitial Ads** | `requestInterstitialAd()` | Called at natural pauses (Retry after Game Over/Victory and every 3rd Campaign act transition while curtains are closed), pausing audio & simulation. |
| **Rewarded Ads** | `requestRewardedAd('extra-spotlight-time-25s')` | Player-initiated **Watch Ad: +25s Encore** button on Time Expired in Timed / Time Attack modes (once per act). |

</details>

---

## Architecture

```mermaid
flowchart LR
  HTML["index.html<br/>(game_api/v1 first)"] --> Main["src/main.ts<br/>SilhouetteSymphonyGame"]
  Main --> YT["src/ytPlayables.ts<br/>Lifecycle · Audio · Ads · Health"]
  Main --> Platform["src/platform.ts<br/>Unified Cloud Save & Storage"]
  Platform --> YT
  Main --> Theatre["src/theatre.ts<br/>3D Proscenium & Lighting"]
  Main --> Matcher["src/shadowMatcher.ts<br/>Offscreen Silhouette Matching"]
  Main --> Audio["src/audio.ts<br/>Howler + OrchestralSynthEngine"]
  Main --> UI["src/ui.ts<br/>HUD · Studios · Overlays"]
```

---

## Project Structure

```text
silhouette-symphony/
├── index.html                  # Root Playables entry (game_api/v1 loaded first)
├── dist/
│   └── bundle.js               # Self-hosted minified ESM bundle (Three.js, Howler, GSAP, EventEmitter3)
├── src/
│   ├── main.ts                 # Core 3D game loop, physics, modes & Playables lifecycle
│   ├── ytPlayables.ts          # YouTube Playables SDK wrapper (ads, lifecycle, health, score)
│   ├── ytgame.d.ts             # Official YouTube Playables TypeScript definitions
│   ├── platform.ts             # Unified cloud save (< 3 MiB UTF-16) & localStorage fallback
│   ├── theatre.ts              # 3D theatre stage, velvet curtains, spotlights & gels
│   ├── shadowMatcher.ts        # Real-time offscreen silhouette comparison
│   ├── audio.ts                # Howler SFX/BGM + procedural Foley & system pause handling
│   ├── musicComposer.ts        # 5-track Web Audio orchestral sequencer & stingers
│   ├── levels.ts               # 52 Campaign acts + 5 Story Puzzle acts
│   ├── timeAttack.ts           # 5-stage obstacle gauntlet & scoring
│   ├── storyMode.ts            # Story Theatre director, keyframes & blob voiceover
│   ├── puppetWorkshop.ts       # Custom 3D puppet builder
│   ├── sceneryDesigner.ts      # Backstage paper cutout designer
│   ├── posterDesigner.ts       # Playbill & lobby marquee poster canvas studio
│   ├── photoMode.ts            # Orbit camera, shader filters & postcard export
│   ├── wardrobe.ts             # Unlockable hats, cloth scarves & instruments
│   ├── ui.ts                   # HUD, modals, leaderboards & rewarded-ad UI
│   └── types.ts                # Shared TypeScript interfaces
├── assets/
│   ├── audio/                  # BGM (.mp3) and theatrical Foley SFX (.wav)
│   ├── fonts/                  # Local Spectral & Space Mono TTF fonts
│   ├── sprites/                # Audience silhouettes
│   └── textures/               # Carved wood, velvet curtain, stage floor & paper PBR maps
├── Silhouette Symphony.zip     # Ready-to-upload YouTube Playables archive
└── LICENSES.txt                # Third-party open-source notices
```

---

## Local Testing & Certification

Serve the repository root over HTTP (required for ES modules and assets):

```bash
npx serve .
```

To test against YouTube Playables' **Content Security Policy** and SDK lifecycle locally, open Chrome DevTools header overrides or upload [`Silhouette Symphony.zip`](Silhouette%20Symphony.zip) directly to the [YouTube Playables Test Suite](https://developers.google.com/youtube/gaming/playables/test_suite).

> **Test Suite Status:** Verified against the live GitHub Pages deployment with **6/6 MUST** checks passing (`game_api/v1` first-script order, `603.07 KiB` initial bundle `< 30 MiB`, `firstFrameReady` before `gameReady`, `gameReady` in `4.726s` `< 5s`, cloud save `< 3 MiB`, and `25.24 MiB` JS heap `< 512 MiB`).
