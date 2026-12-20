import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import { STAGE } from './levels';
import { BackstageSceneryData, GraphicsQuality, LobbyPosterState, SpotlightGelId } from './types';
import { build3DPaperCutoutMesh } from './sceneryDesigner';
import { TheatreProceduralMaps } from './proceduralTextures';

export interface SpotlightGelPalette {
  id: SpotlightGelId;
  label: string;
  spotColor: number;
  beamColor: number;
  rimLeftColor: number;
  rimRightColor: number;
  footlightColor: number;
  dustColor: number;
  lensColor: number;
}

export const SPOTLIGHT_GELS: Record<SpotlightGelId, SpotlightGelPalette> = {
  amber: {
    id: 'amber',
    label: 'Warm Amber',
    spotColor: 0xffe4ad,
    beamColor: 0xffc864,
    rimLeftColor: 0xff8c2b,
    rimRightColor: 0xffb84d,
    footlightColor: 0xffa838,
    dustColor: 0xffe08a,
    lensColor: 0xfff0b8,
  },
  tungsten: {
    id: 'tungsten',
    label: 'Classic Tungsten',
    spotColor: 0xfff3dc,
    beamColor: 0xffdfa8,
    rimLeftColor: 0xffc478,
    rimRightColor: 0xffe4b5,
    footlightColor: 0xffcf88,
    dustColor: 0xfff1cc,
    lensColor: 0xfff9ea,
  },
  rose: {
    id: 'rose',
    label: 'Rose Quartz',
    spotColor: 0xffd2e2,
    beamColor: 0xff7eb3,
    rimLeftColor: 0xe84a8a,
    rimRightColor: 0xffa8c8,
    footlightColor: 0xff6fa6,
    dustColor: 0xffb8d4,
    lensColor: 0xffe0ec,
  },
  indigo: {
    id: 'indigo',
    label: 'Deep Indigo',
    spotColor: 0xc8ccff,
    beamColor: 0x5c68ff,
    rimLeftColor: 0x3b38d9,
    rimRightColor: 0x867aff,
    footlightColor: 0x565eff,
    dustColor: 0xaab0ff,
    lensColor: 0xd0d4ff,
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald Velvet',
    spotColor: 0xc8ffda,
    beamColor: 0x2ed982,
    rimLeftColor: 0x12b86a,
    rimRightColor: 0x62f08e,
    footlightColor: 0x2ed17c,
    dustColor: 0x8affbe,
    lensColor: 0xb3ffd2,
  },
  cyan: {
    id: 'cyan',
    label: 'Moonlight Cyan',
    spotColor: 0xc8f6ff,
    beamColor: 0x38d8f5,
    rimLeftColor: 0x1aa4d9,
    rimRightColor: 0x7ef0ff,
    footlightColor: 0x3acdf0,
    dustColor: 0x9cf0ff,
    lensColor: 0xd8faff,
  },
  crimson: {
    id: 'crimson',
    label: 'Ruby Crimson',
    spotColor: 0xffc4cc,
    beamColor: 0xff3b64,
    rimLeftColor: 0xff1e4d,
    rimRightColor: 0xff6b4a,
    footlightColor: 0xff4060,
    dustColor: 0xff8da6,
    lensColor: 0xff9eb2,
  },
  sapphire: {
    id: 'sapphire',
    label: 'Royal Sapphire',
    spotColor: 0xc2e2ff,
    beamColor: 0x3b9eff,
    rimLeftColor: 0x266bff,
    rimRightColor: 0x38d4ff,
    footlightColor: 0x3d9eff,
    dustColor: 0x8fd0ff,
    lensColor: 0xb0dcff,
  },
  amethyst: {
    id: 'amethyst',
    label: 'Amethyst Velvet',
    spotColor: 0xe4c8ff,
    beamColor: 0xaa55ff,
    rimLeftColor: 0x7e29ff,
    rimRightColor: 0xff52b8,
    footlightColor: 0xa659ff,
    dustColor: 0xd6a6ff,
    lensColor: 0xdfb8ff,
  },
};

export const SPOTLIGHT_GEL_ORDER: SpotlightGelId[] = [
  'amber',
  'tungsten',
  'rose',
  'indigo',
  'emerald',
  'cyan',
  'crimson',
  'amethyst',
];

export class TheatreStage {
  public readonly scene: THREE.Scene;
  public readonly puppetContainer: THREE.Group;
  public readonly obstacleContainer: THREE.Group;
  public readonly instrumentContainer: THREE.Group;
  public readonly spotLight: THREE.SpotLight;
  public readonly spotTarget: THREE.Object3D;
  private spotlightUrgency = 0;

  private leftRimSpot!: THREE.SpotLight;
  private rightRimSpot!: THREE.SpotLight;
  private puppetRimLight!: THREE.PointLight;
  private paperBounceLight!: THREE.PointLight;
  private footlightGlow!: THREE.PointLight;
  private footlightBulbMat!: THREE.MeshStandardMaterial;
  private lanternLensMat!: THREE.MeshStandardMaterial;
  private lanternFilamentMat!: THREE.MeshStandardMaterial;
  private currentGel: SpotlightGelId = 'amber';

  private leftCurtain!: THREE.Mesh;
  private rightCurtain!: THREE.Mesh;
  private valanceCurtain!: THREE.Mesh;
  private leftTassel!: THREE.Group;
  private rightTassel!: THREE.Group;
  private curtainOpenAmount = 0.0; // 0 = mostly closed for title drama, 1 = fully parted
  private prevCurtainOpenAmount = 0.32;
  private curtainTween: gsap.core.Tween | null = null;

  // Physics-based velvet curtain cloth sway & wind-gust state (damped spring-mass per curtain)
  private curtainUniforms: Array<{
    uTime: { value: number };
    uBillow: { value: number };
    uSway: { value: number };
    uRipple: { value: number };
    uSide: { value: number };
    uHeight: { value: number };
    uHalfWidth: { value: number };
    uOpenAmount: { value: number };
  }> = [];
  private curtainSprings: Array<{
    billow: number;
    billowVel: number;
    sway: number;
    swayVel: number;
    ripple: number;
    tasselAngle: number;
    tasselVel: number;
    phase: number;
  }> = [
    { billow: 0, billowVel: 0, sway: 0, swayVel: 0, ripple: 0.18, tasselAngle: 0, tasselVel: 0, phase: 0.0 },
    { billow: 0, billowVel: 0, sway: 0, swayVel: 0, ripple: 0.18, tasselAngle: 0, tasselVel: 0, phase: 1.75 },
    { billow: 0, billowVel: 0, sway: 0, swayVel: 0, ripple: 0.12, tasselAngle: 0, tasselVel: 0, phase: 0.9 },
  ];
  private lastLightY = 1.35;
  private shadowSoftness = 0.45;

  private guideMesh!: THREE.Mesh;
  private guideMaterial!: THREE.MeshBasicMaterial;
  private flashRingMesh!: THREE.Mesh;
  private flashRingMat!: THREE.ShaderMaterial;

  private lanternGroup!: THREE.Group;
  private lightConeMesh!: THREE.Mesh;
  private lightConeMat!: THREE.ShaderMaterial;
  private lightCoreConeMesh!: THREE.Mesh;
  private lightCoreConeMat!: THREE.ShaderMaterial;
  private leftWingConeMat!: THREE.ShaderMaterial;
  private rightWingConeMat!: THREE.ShaderMaterial;

  private dustMotes!: THREE.Points;
  private dustMat!: THREE.ShaderMaterial;
  private dustPositions!: Float32Array;
  private dustSeeds!: Float32Array;

  private burstPoints!: THREE.Points;
  private burstPositions!: Float32Array;
  private burstVelocities!: Float32Array;
  private burstLife = 0;

  private audienceMeshes: Array<{
    mesh: THREE.Mesh;
    baseY: number;
    baseZ: number;
    baseScaleX: number;
    baseScaleY: number;
    phase: number;
    cheerOffset: number;
    clapBurst: number;
  }> = [];
  private audienceExcitement = 0;
  private audienceTargetExcitement = 0;

  private paperMat!: THREE.MeshStandardMaterial;
  private paperShadowUniforms = {
    uShadowNear: { value: 1.4 },
    uShadowFar: { value: 7.2 },
    uLightAperture: { value: 0.0038 },
    uShadowUmbraTint: { value: new THREE.Color(0x0c0603) },
    uPaperScatterTint: { value: new THREE.Color(0xff9d3b) },
  };
  private basePaperTexture!: THREE.Texture;
  private customBackdropTexture: THREE.CanvasTexture | null = null;
  private customCutoutsGroup: THREE.Group;
  private customCutoutItems: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  private pendingSceneryData: BackstageSceneryData | null = null;
  private maxAniso = 8;
  private managedTextures: THREE.Texture[] = [];
  private proceduralMaps: TheatreProceduralMaps;

  private tmpSpotDir = new THREE.Vector3();
  private elapsed = 0;
  private currentQuality: GraphicsQuality = 'ultra';

  // 3D Theatre Lobby Proscenium Poster Frames with chasing marquee bulbs & glowing neon trim
  private lobbyBulbMesh!: THREE.InstancedMesh;
  private lobbyBulbMeta: Array<{ frameIndex: number; orderIndex: number; totalInFrame: number }> = [];
  private lobbyBulbTmpColor = new THREE.Color();
  private lobbyNeonMats: THREE.MeshStandardMaterial[] = [];
  private lobbyNeonHaloMats: THREE.MeshBasicMaterial[] = [];
  private lobbyPosterArtMats: THREE.MeshStandardMaterial[] = [];
  private lobbyPosterTextures: Array<THREE.Texture | null> = [null, null];

  // Interactive 3D Theatre Lobby Guestbook Podium alongside the right poster frame
  public readonly guestbookPodiumGroup = new THREE.Group();
  private guestbookLampShadeMat!: THREE.MeshStandardMaterial;
  private guestbookLampHaloMat!: THREE.MeshBasicMaterial;
  private guestbookBeaconRing!: THREE.Mesh;
  private guestbookBeaconMat!: THREE.MeshBasicMaterial;
  private guestbookQuillGroup!: THREE.Group;
  private guestbookHovered = false;
  private guestbookHoverBlend = 0;

  constructor(
    scene: THREE.Scene,
    guideTexture: THREE.Texture,
    proceduralMaps: TheatreProceduralMaps,
    maxAnisotropy = 8,
    initialQuality: GraphicsQuality = 'ultra'
  ) {
    this.scene = scene;
    this.proceduralMaps = proceduralMaps;
    this.currentQuality = initialQuality;
    this.maxAniso = Math.min(16, Math.max(1, maxAnisotropy));
    this.puppetContainer = new THREE.Group();
    this.scene.add(this.puppetContainer);
    this.obstacleContainer = new THREE.Group();
    this.scene.add(this.obstacleContainer);
    this.instrumentContainer = new THREE.Group();
    this.scene.add(this.instrumentContainer);
    this.customCutoutsGroup = new THREE.Group();
    this.scene.add(this.customCutoutsGroup);

    const loader = new THREE.TextureLoader();
    const aniso = this.maxAniso;
    const loadTex = (path: string, srgb: boolean, repeatX = 1, repeatY = 1) => {
      const tex = loader.load(path);
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      if (repeatX !== 1 || repeatY !== 1) {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
      }
      tex.anisotropy = aniso;
      this.managedTextures.push(tex);
      return tex;
    };

    // Load PBR textures (sRGB on diffuse/color only, linear on normal/roughness)
    const paperColor = loader.load('assets/textures/paper_backdrop.png', () => {
      if (this.pendingSceneryData) {
        this.applyCustomScenery(this.pendingSceneryData);
      }
    });
    paperColor.colorSpace = THREE.SRGBColorSpace;
    paperColor.anisotropy = aniso;
    this.managedTextures.push(paperColor);
    this.basePaperTexture = paperColor;
    const paperNormal = loadTex('assets/textures/paper_backdrop_normal.png', false);
    const paperRough = loadTex('assets/textures/paper_backdrop_roughness.png', false);

    const velvetColor = loadTex('assets/textures/velvet_curtain.png', true, 2, 2);
    const velvetNormal = loadTex('assets/textures/velvet_curtain_normal.png', false, 2, 2);
    const velvetRough = loadTex('assets/textures/velvet_curtain_roughness.png', false, 2, 2);

    const woodColor = loadTex('assets/textures/carved_wood.png', true, 1.5, 1.5);
    const woodNormal = loadTex('assets/textures/carved_wood_normal.png', false, 1.5, 1.5);
    const woodRough = loadTex('assets/textures/carved_wood_roughness.png', false, 1.5, 1.5);

    const floorColor = loadTex('assets/textures/stage_floor.png', true, 3, 2);

    // Warm theatrical lighting — tuned for dramatic spotlight cone falloff & rich umber shadows
    const hemi = new THREE.HemisphereLight(0xffdfb0, 0x240e08, 0.28);
    this.scene.add(hemi);

    // Front fill focused on proscenium, velvet curtains & 3D puppets without washing out back paper screen
    const warmFrontFill = new THREE.PointLight(0xffae52, 1.52, 5.2, 2.0);
    warmFrontFill.position.set(0, 2.75, 2.35);
    this.scene.add(warmFrontFill);

    // Subtle apron footlight bounce illuminating bottom of curtains & stage floor (short range so it doesn't wash out backdrop)
    this.footlightGlow = new THREE.PointLight(0xffa838, 1.55, 4.2, 2.0);
    this.footlightGlow.position.set(0, -0.05, 1.25);
    this.scene.add(this.footlightGlow);

    // Dedicated warm rim light behind/above 3D puppets for sculpted lacquer & brass edge highlights
    this.puppetRimLight = new THREE.PointLight(0xffd282, 1.75, 2.75, 2.0);
    this.puppetRimLight.position.set(0, 2.02, -0.78);
    this.scene.add(this.puppetRimLight);

    // Warm ambient bounce light radiating from the illuminated paper screen onto puppet backs & floor
    this.paperBounceLight = new THREE.PointLight(0xffc978, 1.45, 2.9, 2.0);
    this.paperBounceLight.position.set(0, 1.32, -2.02);
    this.scene.add(this.paperBounceLight);

    // Primary shadow-casting theatrical SpotLight with tightened cone & precision 4K/2K shadow frustum
    const shadowRes = initialQuality === 'ultra' ? 4096 : 2048;
    this.spotLight = new THREE.SpotLight(0xffe4ad, 35, 15, Math.PI * 0.245, 0.62, 1.38);
    this.spotLight.position.set(0, 1.35, STAGE.LIGHT_Z);
    this.spotLight.castShadow = true;
    this.spotLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.spotLight.shadow.camera.near = 1.4;
    this.spotLight.shadow.camera.far = 7.2;
    this.spotLight.shadow.bias = initialQuality === 'ultra' ? -0.00016 : -0.00025;
    this.spotLight.shadow.normalBias = initialQuality === 'ultra' ? 0.011 : 0.015;
    this.spotLight.shadow.radius = initialQuality === 'ultra' ? 2.6 : 3.2;

    this.spotTarget = new THREE.Object3D();
    this.spotTarget.position.set(0, STAGE.WALL_CENTER_Y, STAGE.WALL_Z);
    this.scene.add(this.spotTarget);
    this.spotLight.target = this.spotTarget;
    this.scene.add(this.spotLight);

    // Colorful theatrical side rim spotlights aimed at the velvet curtains, floor & puppet rims (short distance so paper shadow stays deep)
    const leftRimTarget = new THREE.Object3D();
    leftRimTarget.position.set(-1.3, 0.55, 0.35);
    this.scene.add(leftRimTarget);

    const rightRimTarget = new THREE.Object3D();
    rightRimTarget.position.set(1.3, 0.55, 0.35);
    this.scene.add(rightRimTarget);

    this.leftRimSpot = new THREE.SpotLight(0xff8c2b, 14.5, 5.4, Math.PI * 0.28, 0.65, 1.9);
    this.leftRimSpot.position.set(-2.55, 2.75, 1.15);
    this.leftRimSpot.target = leftRimTarget;
    this.scene.add(this.leftRimSpot);

    this.rightRimSpot = new THREE.SpotLight(0xffb84d, 14.5, 5.4, Math.PI * 0.28, 0.65, 1.9);
    this.rightRimSpot.position.set(2.55, 2.75, 1.15);
    this.rightRimSpot.target = rightRimTarget;
    this.scene.add(this.rightRimSpot);

    // 1. Paper Screen Backdrop with physically-inspired variable-penumbra PCSS, micro-fiber bump & paper light scattering
    this.paperMat = new THREE.MeshStandardMaterial({
      map: paperColor,
      normalMap: paperNormal,
      normalScale: new THREE.Vector2(0.84, 0.84),
      bumpMap: this.proceduralMaps.paperFiberBump,
      bumpScale: 0.015,
      roughnessMap: paperRough,
      roughness: 0.93,
      metalness: 0.0,
      envMapIntensity: 0.0,
      color: 0xebd3a4,
    });
    this.paperMat.customProgramCacheKey = () => 'paper_screen_pcss_v3_8k';
    this.paperMat.onBeforeCompile = (shader) => {
      shader.uniforms.uShadowNear = this.paperShadowUniforms.uShadowNear;
      shader.uniforms.uShadowFar = this.paperShadowUniforms.uShadowFar;
      shader.uniforms.uLightAperture = this.paperShadowUniforms.uLightAperture;
      shader.uniforms.uShadowUmbraTint = this.paperShadowUniforms.uShadowUmbraTint;
      shader.uniforms.uPaperScatterTint = this.paperShadowUniforms.uPaperScatterTint;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <shadowmap_pars_fragment>',
        `#include <shadowmap_pars_fragment>
        uniform float uShadowNear;
        uniform float uShadowFar;
        uniform float uLightAperture;
        uniform vec3 uShadowUmbraTint;
        uniform vec3 uPaperScatterTint;

        #if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_SPOT_LIGHT_SHADOWS > 0
        float paperDepthToShadowZ( float d ) {
          return ( uShadowFar * ( d - uShadowNear ) ) / ( d * ( uShadowFar - uShadowNear ) );
        }

        // Crisp variable-penumbra PCSS + paper subsurface light bleed using hardware sampler2DShadow.
        // Returns vec3(shadowVisibility, penumbraEdge, subsurfaceBleed).
        vec3 getPaperShadowPCSS(
          sampler2DShadow shadowMap,
          float shadowIntensity,
          float shadowBias,
          vec4 shadowCoord
        ) {
          shadowCoord.xyz /= shadowCoord.w;
          shadowCoord.z += shadowBias;
          bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
          if ( !inFrustum || shadowCoord.z > 1.0 ) {
            return vec3( 1.0, 0.0, 0.0 );
          }

          float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
          float receiverDist = ( uShadowNear * uShadowFar ) / max( 0.0001, uShadowFar - shadowCoord.z * ( uShadowFar - uShadowNear ) );

          // Depth-stratified blocker probe across puppet volume (front=closer to lamp -> softer, back=closer to paper -> crisper)
          float zFront = paperDepthToShadowZ( 2.68 );
          float zMid   = paperDepthToShadowZ( 3.05 );
          float zBack  = paperDepthToShadowZ( 3.45 );

          float searchRadius = uLightAperture * 0.88;
          float blockerDistSum = 0.0;
          float blockerWeight = 0.0;

          for ( int k = 0; k < 8; k ++ ) {
            vec2 offset = vogelDiskSample( k, 8, phi ) * searchRadius;
            vec2 uv = shadowCoord.xy + offset;
            float occFront = 1.0 - texture( shadowMap, vec3( uv, zFront ) );
            float occMid   = 1.0 - texture( shadowMap, vec3( uv, zMid ) );
            float occBack  = 1.0 - texture( shadowMap, vec3( uv, zBack ) );

            float wFront = occFront;
            float wMid   = max( 0.0, occMid - occFront );
            float wBack  = max( 0.0, occBack - occMid );
            float wTot   = wFront + wMid + wBack;
            if ( wTot > 0.01 ) {
              blockerDistSum += wFront * 2.55 + wMid * 3.02 + wBack * 3.48;
              blockerWeight += wTot;
            }
          }

          float avgBlockerDist = blockerWeight > 0.01 ? ( blockerDistSum / blockerWeight ) : 3.02;
          float penumbraRatio = clamp( ( receiverDist - avgBlockerDist ) / max( avgBlockerDist, 0.5 ), 0.24, 1.25 );
          float filterRadius = uLightAperture * penumbraRatio;

          // 24-sample Gaussian-weighted Vogel-disk PCF for ultra-clean optical penumbra
          float shadowSum = 0.0;
          float weightSum = 0.0;
          for ( int j = 0; j < 24; j ++ ) {
            vec2 disk = vogelDiskSample( j, 24, phi );
            float w = exp( -dot( disk, disk ) * 1.65 );
            shadowSum += texture( shadowMap, vec3( shadowCoord.xy + disk * filterRadius, shadowCoord.z ) ) * w;
            weightSum += w;
          }
          float shadow = shadowSum / weightSum;

          // 8-sample wider paper-fiber subsurface scattering probe around the umbra rim
          float scatterRadius = filterRadius * 2.15;
          float wideSum = 0.0;
          for ( int s = 0; s < 8; s ++ ) {
            vec2 sDisk = vogelDiskSample( s, 8, phi + 1.047 );
            wideSum += texture( shadowMap, vec3( shadowCoord.xy + sDisk * scatterRadius, shadowCoord.z ) );
          }
          float wideShadow = wideSum * 0.125;

          float finalShadow = mix( 1.0, shadow, shadowIntensity );
          float penumbraEdge = 4.0 * finalShadow * ( 1.0 - finalShadow );
          float subsurfaceBleed = clamp( wideShadow - finalShadow, 0.0, 1.0 );
          return vec3( finalShadow, penumbraEdge, subsurfaceBleed );
        }
        #endif
        `
      );

      const spotShadowLine =
        'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;';
      const pcssLightsChunk =
        'float paperShadowVis = 1.0;\n' +
        THREE.ShaderChunk.lights_fragment_begin.replace(
          spotShadowLine,
          `#if defined( SHADOWMAP_TYPE_PCF )
            vec3 paperShadowData = ( directLight.visible && receiveShadow ) ? getPaperShadowPCSS( spotShadowMap[ i ], spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, vSpotLightCoord[ i ] ) : vec3( 1.0, 0.0, 0.0 );
            paperShadowVis = min( paperShadowVis, paperShadowData.x );
            // Rich deep warm charcoal/umber umbra + delicate translucent paper-fiber light bleed along penumbra
            vec3 shadowTint = mix( uShadowUmbraTint, vec3( 1.0 ), paperShadowData.x );
            float rimScatter = paperShadowData.z * ( 0.25 + 0.75 * paperShadowData.y );
            vec3 sssGlow = uPaperScatterTint * ( rimScatter * 0.062 + paperShadowData.y * 0.025 );
            directLight.color *= ( shadowTint + sssGlow );
          #else
            ${spotShadowLine}
          #endif`
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_begin>',
        pcssLightsChunk
      );
      // Deepen ambient bounce slightly inside the shadow umbra so the silhouette reads rich & dramatic without flat black
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= mix( 0.14, 1.0, paperShadowVis );`
      );
    };

    const paperWall = new THREE.Mesh(
      new THREE.PlaneGeometry(STAGE.WALL_WIDTH, STAGE.WALL_HEIGHT),
      this.paperMat
    );
    paperWall.position.set(0, STAGE.WALL_CENTER_Y, STAGE.WALL_Z);
    paperWall.receiveShadow = true;
    this.scene.add(paperWall);

    // Subtle Target Silhouette Watermark Guide on Paper Screen
    this.guideMaterial = new THREE.MeshBasicMaterial({
      map: guideTexture,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.guideMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(STAGE.WALL_WIDTH, STAGE.WALL_HEIGHT),
      this.guideMaterial
    );
    this.guideMesh.position.set(0, STAGE.WALL_CENTER_Y, STAGE.WALL_Z + 0.008);
    this.scene.add(this.guideMesh);

    // Golden Lock-In Flash Shader Plane on Paper Screen (multi-ring + starburst glow)
    this.flashRingMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uProgress: { value: 0 },
        uIntensity: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform float uIntensity;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * vec2(1.65, 1.0);
          float d = length(p);
          float ang = atan(p.y, p.x);
          float rays = 0.85 + 0.15 * sin(ang * 12.0 + uProgress * 4.0);
          float ring1 = smoothstep(0.14, 0.0, abs(d - uProgress * 0.98)) * rays;
          float ring2 = smoothstep(0.08, 0.0, abs(d - max(0.0, uProgress - 0.14) * 0.82));
          float core = exp(-d * 3.0) * (1.0 - uProgress * 0.65);
          float alpha = (ring1 * 0.92 + ring2 * 0.55 + core * 0.88) * uIntensity;
          vec3 col = mix(vec3(1.0, 0.76, 0.25), vec3(1.0, 0.97, 0.82), clamp(core + ring2 * 0.4, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.flashRingMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(STAGE.WALL_WIDTH, STAGE.WALL_HEIGHT),
      this.flashRingMat
    );
    this.flashRingMesh.position.set(0, STAGE.WALL_CENTER_Y, STAGE.WALL_Z + 0.015);
    this.scene.add(this.flashRingMesh);

    // 2. Stage Floor & Carved Proscenium Arch
    this.buildStageArchitecture(woodColor, woodNormal, woodRough, floorColor);

    // 3. Animated Velvet Curtains
    this.buildVelvetCurtains(velvetColor, velvetNormal, velvetRough);

    // 4. Visible Brass Spotlight Lantern & Volumetric Beams (Main + Side Wing Gels)
    this.buildSpotlightRig();

    // 5. Volumetric-Lit Stage Dust Motes & Golden Burst Particles
    this.buildParticles();

    // 6. Front-Row 2D Illustrated Audience Silhouettes
    this.buildFrontRowAudience(loader);
  }

  private buildStageArchitecture(
    woodColor: THREE.Texture,
    woodNormal: THREE.Texture,
    woodRough: THREE.Texture,
    floorColor: THREE.Texture
  ): void {
    const woodMat = new THREE.MeshPhysicalMaterial({
      map: woodColor,
      normalMap: woodNormal,
      normalScale: new THREE.Vector2(0.98, 0.98),
      roughnessMap: woodRough,
      roughness: 0.50,
      metalness: 0.06,
      clearcoat: 0.36,
      clearcoatRoughness: 0.28,
      clearcoatNormalMap: this.proceduralMaps.woodMicroNormal,
      clearcoatNormalScale: new THREE.Vector2(0.32, 0.32),
      envMapIntensity: 0.18,
      color: 0x875436,
    });

    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8b856,
      normalMap: this.proceduralMaps.brass.normalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: this.proceduralMaps.brass.roughnessMap,
      roughness: 0.32,
      metalness: 0.94,
      clearcoat: 0.42,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.25,
    });

    const jewelMat = new THREE.MeshPhysicalMaterial({
      color: 0x8f1828,
      emissive: 0x3b060d,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.4,
    });

    // Overhead antique brass theatre fly-rail & pulley wheels for puppet wires
    const flyRail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.2, 24), brassMat);
    flyRail.rotation.z = Math.PI / 2;
    flyRail.position.set(0, 2.74, STAGE.PUPPET_Z);
    this.scene.add(flyRail);

    const pulleyGeom = new THREE.TorusGeometry(0.055, 0.015, 14, 28);
    const pulleyAxleGeom = new THREE.CylinderGeometry(0.014, 0.014, 0.05, 14);
    for (const px of [-0.55, 0, 0.55]) {
      const pulley = new THREE.Mesh(pulleyGeom, brassMat);
      pulley.position.set(px, 2.72, STAGE.PUPPET_Z);
      this.scene.add(pulley);

      const axle = new THREE.Mesh(pulleyAxleGeom, brassMat);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(px, 2.72, STAGE.PUPPET_Z);
      this.scene.add(axle);
    }

    const floorMat = new THREE.MeshPhysicalMaterial({
      map: floorColor,
      normalMap: this.proceduralMaps.floor.normalMap,
      normalScale: new THREE.Vector2(0.88, 0.88),
      roughnessMap: this.proceduralMaps.floor.roughnessMap,
      roughness: 0.62,
      metalness: 0.04,
      clearcoat: 0.24,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.16,
      color: 0xc5986e,
    });

    // Stage floor deck with subtle beveled front edge
    const stageFloor = new THREE.Mesh(new RoundedBoxGeometry(7.2, 0.25, 4.4, 3, 0.025), floorMat);
    stageFloor.position.set(0, -0.42, -0.7);
    stageFloor.receiveShadow = true;
    this.scene.add(stageFloor);

    // Decorative beveled front apron brass trim + micro rivet studs
    const apronTrim = new THREE.Mesh(new RoundedBoxGeometry(7.3, 0.12, 0.14, 3, 0.02), brassMat);
    apronTrim.position.set(0, -0.32, 1.52);
    this.scene.add(apronTrim);

    const rivetGeom = new THREE.SphereGeometry(0.014, 10, 8);
    for (let rx = -2.8; rx <= 2.81; rx += 0.35) {
      const rivet = new THREE.Mesh(rivetGeom, brassMat);
      rivet.position.set(rx, -0.32, 1.592);
      this.scene.add(rivet);
    }

    // Proscenium Left & Right Beveled Pillars
    const pillarGeom = new RoundedBoxGeometry(0.68, 4.1, 0.55, 3, 0.045);
    const leftPillar = new THREE.Mesh(pillarGeom, woodMat);
    leftPillar.position.set(-3.04, 1.45, 0.82);
    this.scene.add(leftPillar);

    const rightPillar = new THREE.Mesh(pillarGeom, woodMat);
    rightPillar.position.set(3.04, 1.45, 0.82);
    this.scene.add(rightPillar);

    // Gilded inner moulding columns with stepped capitals, plinths & decorative banding rings
    const colGeom = new THREE.CylinderGeometry(0.08, 0.1, 3.9, 28);
    const capGeom = new THREE.CylinderGeometry(0.145, 0.1, 0.16, 28);
    const bandRingGeom = new THREE.TorusGeometry(0.094, 0.014, 12, 28);
    const plinthGeom = new RoundedBoxGeometry(0.26, 0.12, 0.26, 2, 0.02);
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(colGeom, brassMat);
      col.position.set(side * 2.68, 1.45, 1.06);
      this.scene.add(col);

      const topCap = new THREE.Mesh(capGeom, brassMat);
      topCap.position.set(side * 2.68, 2.92, 1.06);
      this.scene.add(topCap);

      const topPlinth = new THREE.Mesh(plinthGeom, brassMat);
      topPlinth.position.set(side * 2.68, 3.01, 1.06);
      this.scene.add(topPlinth);

      const baseCap = new THREE.Mesh(capGeom, brassMat);
      baseCap.position.set(side * 2.68, -0.22, 1.06);
      baseCap.rotation.x = Math.PI;
      this.scene.add(baseCap);

      for (const bandY of [0.35, 1.42, 2.48]) {
        const band = new THREE.Mesh(bandRingGeom, brassMat);
        band.rotation.x = Math.PI / 2;
        band.position.set(side * 2.68, bandY, 1.06);
        this.scene.add(band);
      }
    }

    // Top Proscenium Beveled Header Beam & Crown Molding
    const header = new THREE.Mesh(new RoundedBoxGeometry(7.0, 0.72, 0.65, 3, 0.045), woodMat);
    header.position.set(0, 3.28, 0.82);
    this.scene.add(header);

    const headerBrass = new THREE.Mesh(new RoundedBoxGeometry(6.3, 0.09, 0.12, 3, 0.018), brassMat);
    headerBrass.position.set(0, 2.94, 1.12);
    this.scene.add(headerBrass);

    const headerFillet = new THREE.Mesh(new RoundedBoxGeometry(6.5, 0.045, 0.08, 2, 0.012), brassMat);
    headerFillet.position.set(0, 3.05, 1.14);
    this.scene.add(headerFillet);

    // Ornate multi-tiered central gilded proscenium crest medallion
    const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.036, 16, 40), brassMat);
    crestRing.position.set(0, 3.04, 1.16);
    this.scene.add(crestRing);

    const crestInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.016, 12, 32), brassMat);
    crestInnerRing.position.set(0, 3.04, 1.18);
    this.scene.add(crestInnerRing);

    const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 2), jewelMat);
    crestGem.position.set(0, 3.04, 1.19);
    crestGem.scale.set(0.95, 1.22, 0.5);
    this.scene.add(crestGem);

    // Inner Beveled Back Frame around Paper Backdrop + gilded inner slip
    const frameThick = 0.24;
    const topFrame = new THREE.Mesh(
      new RoundedBoxGeometry(STAGE.WALL_WIDTH + frameThick * 2, frameThick, 0.18, 3, 0.025),
      woodMat
    );
    topFrame.position.set(0, STAGE.WALL_CENTER_Y + STAGE.WALL_HEIGHT / 2 + frameThick / 2, STAGE.WALL_Z + 0.04);
    this.scene.add(topFrame);

    const botFrame = new THREE.Mesh(
      new RoundedBoxGeometry(STAGE.WALL_WIDTH + frameThick * 2, frameThick, 0.18, 3, 0.025),
      woodMat
    );
    botFrame.position.set(0, STAGE.WALL_CENTER_Y - STAGE.WALL_HEIGHT / 2 - frameThick / 2, STAGE.WALL_Z + 0.04);
    this.scene.add(botFrame);

    const innerGoldSlipTop = new THREE.Mesh(
      new RoundedBoxGeometry(STAGE.WALL_WIDTH + 0.08, 0.035, 0.06, 2, 0.008),
      brassMat
    );
    innerGoldSlipTop.position.set(0, STAGE.WALL_CENTER_Y + STAGE.WALL_HEIGHT / 2 + 0.01, STAGE.WALL_Z + 0.09);
    this.scene.add(innerGoldSlipTop);

    const innerGoldSlipBot = new THREE.Mesh(
      new RoundedBoxGeometry(STAGE.WALL_WIDTH + 0.08, 0.035, 0.06, 2, 0.008),
      brassMat
    );
    innerGoldSlipBot.position.set(0, STAGE.WALL_CENTER_Y - STAGE.WALL_HEIGHT / 2 - 0.01, STAGE.WALL_Z + 0.09);
    this.scene.add(innerGoldSlipBot);

    // Side dark stage wings so nothing leaks around edges
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x1a0c0a, roughness: 0.95 });
    const leftWing = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), wingMat);
    leftWing.position.set(-3.1, 1.4, -0.8);
    leftWing.rotation.y = Math.PI / 2;
    this.scene.add(leftWing);

    const rightWing = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), wingMat);
    rightWing.position.set(3.1, 1.4, -0.8);
    rightWing.rotation.y = -Math.PI / 2;
    this.scene.add(rightWing);

    // Warm brass footlights along front stage apron with glowing incandescent filaments
    this.footlightBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: 0xffb347,
      emissiveIntensity: 2.85,
      roughness: 0.14,
    });
    const shellGeom = new THREE.SphereGeometry(0.115, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const shellRimGeom = new THREE.TorusGeometry(0.11, 0.012, 10, 24);
    const bulbGeom = new THREE.SphereGeometry(0.044, 16, 16);

    for (let i = -3; i <= 3; i++) {
      const x = i * 0.72;
      const shell = new THREE.Mesh(shellGeom, brassMat);
      shell.position.set(x, -0.29, 1.32);
      shell.rotation.x = -0.35;
      this.scene.add(shell);

      const shellRim = new THREE.Mesh(shellRimGeom, brassMat);
      shellRim.position.set(x, -0.29, 1.32);
      shellRim.rotation.x = Math.PI / 2 - 0.35;
      this.scene.add(shellRim);

      const bulb = new THREE.Mesh(bulbGeom, this.footlightBulbMat);
      bulb.position.set(x, -0.25, 1.28);
      this.scene.add(bulb);
    }

    this.buildLobbyPosterFrames(woodMat, brassMat);
    this.buildLobbyGuestbookPodium(woodMat, brassMat);
  }

  /**
   * Builds two ornate 3D Theatre Lobby poster frames mounted on the left and right
   * proscenium columns, each outfitted with animated chasing marquee light bulbs
   * (single InstancedMesh) and warm glowing neon accent tubes synced with HDR bloom.
   */
  private buildLobbyPosterFrames(
    woodMat: THREE.Material,
    brassMat: THREE.Material
  ): void {
    const frameW = 0.56;
    const frameH = 0.78;
    const artW = 0.42;
    const artH = 0.60;

    // Collect world matrices for all perimeter marquee bulbs across both frames (single InstancedMesh)
    const bulbMatrices: THREE.Matrix4[] = [];
    this.lobbyBulbMeta = [];
    this.lobbyNeonMats = [];
    this.lobbyNeonHaloMats = [];
    this.lobbyPosterArtMats = [];

    const frameConfigs: Array<{ x: number; y: number; z: number; rotY: number; neonHex: number }> = [
      { x: -2.56, y: 1.48, z: 1.24, rotY: 0.24, neonHex: 0xffb347 },
      { x: 2.56, y: 1.48, z: 1.24, rotY: -0.24, neonHex: 0xff9a52 },
    ];

    const bulbDummy = new THREE.Object3D();

    frameConfigs.forEach((cfg, frameIdx) => {
      const frameGroup = new THREE.Group();
      frameGroup.position.set(cfg.x, cfg.y, cfg.z);
      frameGroup.rotation.y = cfg.rotY;
      this.scene.add(frameGroup);

      // Mahogany & gilded brass outer marquee housing
      const backing = new THREE.Mesh(
        new RoundedBoxGeometry(frameW, frameH, 0.06, 2, 0.015),
        woodMat
      );
      backing.castShadow = false;
      backing.receiveShadow = false;
      frameGroup.add(backing);

      const brassTrim = new THREE.Mesh(
        new RoundedBoxGeometry(frameW - 0.04, frameH - 0.04, 0.068, 2, 0.012),
        brassMat
      );
      brassTrim.castShadow = false;
      brassTrim.receiveShadow = false;
      frameGroup.add(brassTrim);

      // Poster artwork canvas (updated live from LobbyPosterState)
      const artMat = new THREE.MeshStandardMaterial({
        color: 0x3a1418,
        emissive: 0x261008,
        emissiveIntensity: 0.35,
        roughness: 0.45,
        metalness: 0.05,
      });
      this.lobbyPosterArtMats.push(artMat);
      const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), artMat);
      artPlane.position.z = 0.038;
      frameGroup.add(artPlane);

      // Glowing warm neon trim tubes framing the poster border (4 thin glass tubes)
      const neonMat = new THREE.MeshStandardMaterial({
        color: 0xfff2cc,
        emissive: new THREE.Color(cfg.neonHex),
        emissiveIntensity: this.currentQuality === 'ultra' ? 2.1 : 1.55,
        roughness: 0.15,
        metalness: 0.05,
      });
      this.lobbyNeonMats.push(neonMat);

      const neonW = artW + 0.036;
      const neonH = artH + 0.036;
      const tubeR = 0.0085;

      const topTube = new THREE.Mesh(new THREE.CylinderGeometry(tubeR, tubeR, neonW, 10), neonMat);
      topTube.rotation.z = Math.PI / 2;
      topTube.position.set(0, neonH / 2, 0.042);
      frameGroup.add(topTube);

      const botTube = new THREE.Mesh(new THREE.CylinderGeometry(tubeR, tubeR, neonW, 10), neonMat);
      botTube.rotation.z = Math.PI / 2;
      botTube.position.set(0, -neonH / 2, 0.042);
      frameGroup.add(botTube);

      const leftTube = new THREE.Mesh(new THREE.CylinderGeometry(tubeR, tubeR, neonH, 10), neonMat);
      leftTube.position.set(-neonW / 2, 0, 0.042);
      frameGroup.add(leftTube);

      const rightTube = new THREE.Mesh(new THREE.CylinderGeometry(tubeR, tubeR, neonH, 10), neonMat);
      rightTube.position.set(neonW / 2, 0, 0.042);
      frameGroup.add(rightTube);

      // Soft additive neon aura plane behind the outer rim for crisp glow in both High & Ultra 8K
      const haloMat = new THREE.MeshBasicMaterial({
        color: cfg.neonHex,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.lobbyNeonHaloMats.push(haloMat);
      const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(frameW + 0.16, frameH + 0.16), haloMat);
      haloPlane.position.z = -0.004;
      frameGroup.add(haloPlane);

      // Perimeter chasing marquee bulbs: 5 top + 6 right + 5 bottom + 6 left = 22 bulbs per frame
      frameGroup.updateMatrixWorld(true);
      const bx = frameW * 0.455;
      const by = frameH * 0.46;
      const localPoints: Array<[number, number]> = [];
      // Top edge (left -> right)
      for (let i = 0; i < 5; i++) {
        localPoints.push([-bx + (i / 4) * (bx * 2), by]);
      }
      // Right edge (top -> bottom, excluding corners)
      for (let i = 1; i <= 5; i++) {
        localPoints.push([bx, by - (i / 6) * (by * 2)]);
      }
      // Bottom edge (right -> left)
      for (let i = 0; i < 5; i++) {
        localPoints.push([bx - (i / 4) * (bx * 2), -by]);
      }
      // Left edge (bottom -> top, excluding corners)
      for (let i = 1; i <= 5; i++) {
        localPoints.push([-bx, -by + (i / 6) * (by * 2)]);
      }

      localPoints.forEach(([px, py], orderIdx) => {
        bulbDummy.position.set(px, py, 0.044);
        bulbDummy.rotation.set(0, 0, 0);
        bulbDummy.scale.setScalar(1);
        bulbDummy.updateMatrix();
        const worldMat = new THREE.Matrix4().multiplyMatrices(frameGroup.matrixWorld, bulbDummy.matrix);
        bulbMatrices.push(worldMat);
        this.lobbyBulbMeta.push({
          frameIndex: frameIdx,
          orderIndex: orderIdx,
          totalInFrame: localPoints.length,
        });
      });
    });

    // Single InstancedMesh for all 40 chasing marquee bulbs (1 draw call)
    const bulbGeo = new THREE.SphereGeometry(0.0145, 10, 8);
    const bulbMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });
    this.lobbyBulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbMatrices.length);
    this.lobbyBulbMesh.castShadow = false;
    this.lobbyBulbMesh.receiveShadow = false;
    bulbMatrices.forEach((mat, i) => {
      this.lobbyBulbMesh.setMatrixAt(i, mat);
      this.lobbyBulbTmpColor.setRGB(1.4, 1.15, 0.65);
      this.lobbyBulbMesh.setColorAt(i, this.lobbyBulbTmpColor);
    });
    this.lobbyBulbMesh.instanceMatrix.needsUpdate = true;
    if (this.lobbyBulbMesh.instanceColor) {
      this.lobbyBulbMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.lobbyBulbMesh);
  }

  /**
   * Builds an interactive vintage 3D Theatre Guestbook podium/stand alongside the right
   * lobby poster frame, complete with an open leather-bound ledger, feather quill,
   * warm glowing brass lectern lamp, and floating golden interactive beacon.
   */
  private buildLobbyGuestbookPodium(
    woodMat: THREE.Material,
    brassMat: THREE.Material
  ): void {
    const podium = this.guestbookPodiumGroup;
    podium.name = 'lobby_guestbook_podium';
    podium.position.set(2.14, -0.295, 1.48);
    podium.rotation.y = -0.44;
    this.scene.add(podium);

    // Weighted stepped mahogany & brass pedestal base
    const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.185, 0.055, 24), woodMat);
    baseFoot.position.y = 0.0275;
    podium.add(baseFoot);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.015, 12, 28), brassMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.058;
    podium.add(baseRing);

    // Turned mahogany central post with brass collar rings
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.72, 20), woodMat);
    post.position.y = 0.42;
    podium.add(post);

    for (const ringY of [0.22, 0.50, 0.75]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.011, 10, 24), brassMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = ringY;
      podium.add(collar);
    }

    // Angled mahogany reading lectern top
    const lecternPivot = new THREE.Group();
    lecternPivot.position.set(0, 0.80, 0.02);
    lecternPivot.rotation.x = 0.46;
    podium.add(lecternPivot);

    const lecternBoard = new THREE.Mesh(
      new RoundedBoxGeometry(0.42, 0.028, 0.30, 2, 0.008),
      woodMat
    );
    lecternPivot.add(lecternBoard);

    const lecternLip = new THREE.Mesh(
      new RoundedBoxGeometry(0.41, 0.022, 0.02, 2, 0.005),
      brassMat
    );
    lecternLip.position.set(0, 0.018, 0.142);
    lecternPivot.add(lecternLip);

    // Open crimson leather-bound vintage Guestbook
    const leatherMat = new THREE.MeshPhysicalMaterial({
      color: 0x6f1622,
      roughness: 0.56,
      metalness: 0.06,
      clearcoat: 0.25,
    });
    const parchmentMat = new THREE.MeshStandardMaterial({
      color: 0xf6e6c2,
      emissive: 0xffe0a0,
      emissiveIntensity: 0.26,
      roughness: 0.85,
      metalness: 0.0,
    });
    const inkLineMat = new THREE.MeshBasicMaterial({ color: 0x5c3c24 });

    const leftCover = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.012, 0.23, 2, 0.004), leatherMat);
    leftCover.position.set(-0.088, 0.02, 0.0);
    leftCover.rotation.z = -0.06;
    lecternPivot.add(leftCover);

    const rightCover = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.012, 0.23, 2, 0.004), leatherMat);
    rightCover.position.set(0.088, 0.02, 0.0);
    rightCover.rotation.z = 0.06;
    lecternPivot.add(rightCover);

    const leftPages = new THREE.Mesh(new RoundedBoxGeometry(0.155, 0.018, 0.21, 2, 0.004), parchmentMat);
    leftPages.position.set(-0.082, 0.032, 0.0);
    leftPages.rotation.z = -0.05;
    lecternPivot.add(leftPages);

    const rightPages = new THREE.Mesh(new RoundedBoxGeometry(0.155, 0.018, 0.21, 2, 0.004), parchmentMat);
    rightPages.position.set(0.082, 0.032, 0.0);
    rightPages.rotation.z = 0.05;
    lecternPivot.add(rightPages);

    // Subtle handwritten signature lines on both open pages
    for (let li = 0; li < 4; li++) {
      const zOff = -0.065 + li * 0.042;
      const lineL = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.002, 0.006), inkLineMat);
      lineL.position.set(-0.082, 0.043, zOff);
      lineL.rotation.z = -0.05;
      lecternPivot.add(lineL);

      const lineR = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.002, 0.006), inkLineMat);
      lineR.position.set(0.082, 0.043, zOff);
      lineR.rotation.z = 0.05;
      lecternPivot.add(lineR);
    }

    // Crimson silk bookmark ribbon draping over the center spine
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.004, 0.14), leatherMat);
    ribbon.position.set(0, 0.038, 0.085);
    lecternPivot.add(ribbon);

    // Brass inkwell + ivory feather quill pen on upper-right corner
    const inkwell = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.021, 0.026, 14), brassMat);
    inkwell.position.set(0.175, 0.026, -0.098);
    lecternPivot.add(inkwell);

    this.guestbookQuillGroup = new THREE.Group();
    this.guestbookQuillGroup.position.set(0.175, 0.038, -0.098);
    this.guestbookQuillGroup.rotation.set(-0.25, 0.2, -0.35);
    lecternPivot.add(this.guestbookQuillGroup);

    const quillShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.16, 8), brassMat);
    quillShaft.position.y = 0.075;
    this.guestbookQuillGroup.add(quillShaft);

    const featherMat = new THREE.MeshStandardMaterial({
      color: 0xfff5dc,
      emissive: 0xffe4a8,
      emissiveIntensity: 0.22,
      roughness: 0.7,
    });
    const featherPlume = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.12, 8), featherMat);
    featherPlume.scale.set(1.0, 1.0, 0.28);
    featherPlume.position.y = 0.14;
    this.guestbookQuillGroup.add(featherPlume);

    // Warm brass lectern lamp arching over the top of the Guestbook
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.19, 10), brassMat);
    lampStem.position.set(0, 0.10, -0.145);
    lampStem.rotation.x = 0.22;
    lecternPivot.add(lampStem);

    const lampHood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, 0.19, 16, 1, false, 0, Math.PI),
      brassMat
    );
    lampHood.rotation.z = Math.PI / 2;
    lampHood.rotation.x = 0.35;
    lampHood.position.set(0, 0.19, -0.105);
    lecternPivot.add(lampHood);

    this.guestbookLampShadeMat = new THREE.MeshStandardMaterial({
      color: 0xfff4d0,
      emissive: 0xffc654,
      emissiveIntensity: 2.35,
      roughness: 0.18,
      metalness: 0.05,
    });
    const lampBulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.16, 14),
      this.guestbookLampShadeMat
    );
    lampBulb.rotation.z = Math.PI / 2;
    lampBulb.position.set(0, 0.178, -0.102);
    lecternPivot.add(lampBulb);

    // Warm additive golden glow halo around the lectern lamp
    this.guestbookLampHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffc858,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const lampHalo = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), this.guestbookLampHaloMat);
    lampHalo.position.set(0, 0.99, 0.08);
    podium.add(lampHalo);

    // Subtle floating golden interactive beacon ring above the book
    this.guestbookBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xffe08a,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.guestbookBeaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.007, 10, 28),
      this.guestbookBeaconMat
    );
    this.guestbookBeaconRing.position.set(0, 1.13, 0.05);
    podium.add(this.guestbookBeaconRing);

    // Generous invisible hit proxy so clicking/tapping the podium is effortless
    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 1.28, 0.46),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
    );
    hitProxy.position.set(0, 0.62, 0.02);
    podium.add(hitProxy);

    // Tag all podium meshes for raycasting
    podium.traverse((obj) => {
      obj.userData.isGuestbookPodium = true;
    });
  }

  public setGuestbookHover(hovered: boolean): void {
    this.guestbookHovered = hovered;
  }

  public getGuestbookPromptWorldPos(out: THREE.Vector3): THREE.Vector3 {
    out.set(0, 1.24, 0.06);
    this.guestbookPodiumGroup.updateMatrixWorld(true);
    return out.applyMatrix4(this.guestbookPodiumGroup.matrixWorld);
  }

  /**
   * Syncs the 3D proscenium Lobby poster frames with the player's featured & gallery posters.
   */
  public updateLobbyPosterFrames(lobby: LobbyPosterState): void {
    if (this.lobbyPosterArtMats.length === 0) return;
    const posterMap = new Map(lobby.posters.map((p) => [p.id, p]));
    const slotIds = [lobby.wallSlots[0], lobby.wallSlots[1]];

    slotIds.forEach((pid, idx) => {
      const mat = this.lobbyPosterArtMats[idx];
      if (!mat) return;
      const poster = (pid ? posterMap.get(pid) : null) ?? lobby.posters[idx] ?? lobby.posters[0] ?? null;
      if (!poster || !poster.renderedDataUrl) {
        mat.map = null;
        mat.emissiveMap = null;
        mat.color.setHex(0x3a1418);
        mat.needsUpdate = true;
        return;
      }
      const img = new Image();
      img.onload = () => {
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = this.maxAniso;
        tex.needsUpdate = true;
        const old = this.lobbyPosterTextures[idx];
        this.lobbyPosterTextures[idx] = tex;
        mat.map = tex;
        mat.emissiveMap = tex;
        mat.color.setHex(0xffffff);
        mat.emissive.setHex(0xffe0b2);
        mat.emissiveIntensity = 0.28;
        mat.needsUpdate = true;
        if (old) old.dispose();
      };
      img.src = poster.renderedDataUrl;
    });
  }

  private buildVelvetCurtains(
    velvetColor: THREE.Texture,
    velvetNormal: THREE.Texture,
    velvetRough: THREE.Texture
  ): void {
    this.curtainUniforms = [];

    const createVelvetClothMaterial = (
      side: number,
      height: number,
      halfWidth: number
    ): THREE.MeshPhysicalMaterial => {
      const uniforms = {
        uTime: { value: 0 },
        uBillow: { value: 0 },
        uSway: { value: 0 },
        uRipple: { value: 0.18 },
        uSide: { value: side },
        uHeight: { value: height },
        uHalfWidth: { value: halfWidth },
        uOpenAmount: { value: 0.32 },
      };
      this.curtainUniforms.push(uniforms);

      const mat = new THREE.MeshPhysicalMaterial({
        map: velvetColor,
        normalMap: velvetNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        bumpMap: this.proceduralMaps.velvetWeaveBump,
        bumpScale: 0.022,
        roughnessMap: velvetRough,
        roughness: 0.84,
        metalness: 0.02,
        sheen: 1.0,
        sheenRoughness: 0.38,
        sheenColor: new THREE.Color(0xf0445c),
        envMapIntensity: 0.06,
        color: 0x941a2b,
        side: THREE.DoubleSide,
      });

      // All three curtains share one compiled WebGL program via customProgramCacheKey
      mat.customProgramCacheKey = () => 'velvet_curtain_cloth_v1';
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = uniforms.uTime;
        shader.uniforms.uBillow = uniforms.uBillow;
        shader.uniforms.uSway = uniforms.uSway;
        shader.uniforms.uRipple = uniforms.uRipple;
        shader.uniforms.uSide = uniforms.uSide;
        shader.uniforms.uHeight = uniforms.uHeight;
        shader.uniforms.uHalfWidth = uniforms.uHalfWidth;
        shader.uniforms.uOpenAmount = uniforms.uOpenAmount;

        shader.vertexShader = shader.vertexShader.replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform float uBillow;
          uniform float uSway;
          uniform float uRipple;
          uniform float uSide;
          uniform float uHeight;
          uniform float uHalfWidth;
          uniform float uOpenAmount;
          `
        );

        shader.vertexShader = shader.vertexShader.replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          float cNormY_n = clamp((position.y + uHeight * 0.5) / max(0.001, uHeight), 0.0, 1.0);
          float cHang_n = pow(1.0 - cNormY_n, 1.55);
          float cInner_n = abs(uSide) > 0.5
            ? (0.32 + 0.68 * clamp((position.x * uSide) / max(0.001, uHalfWidth) * 0.5 + 0.5, 0.0, 1.0))
            : 0.65;
          float cPhaseA_n = position.y * 2.15 - uTime * 1.85 + position.x * 1.45;
          float cPhaseB_n = position.y * 4.2 - uTime * 2.9 - position.x * 2.2;
          float dWaveDx = (cos(cPhaseA_n) * 1.45 * 0.022 - cos(cPhaseB_n) * 2.2 * 0.0085) * uRipple * cHang_n * cInner_n;
          float dWaveDy = (cos(cPhaseA_n) * 2.15 * 0.022 + cos(cPhaseB_n) * 4.2 * 0.0085) * uRipple * cHang_n * cInner_n;
          objectNormal = normalize(objectNormal + vec3(-dWaveDx * 1.8, -dWaveDy * 1.4, 0.0));
          `
        );

        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float cNormY = clamp((position.y + uHeight * 0.5) / max(0.001, uHeight), 0.0, 1.0);
          // Top edge pinned tightly; bottom hem drapes and billows with cloth inertia
          float cHang = pow(1.0 - cNormY, 1.55);
          // Stage-facing inner trailing edge responds more freely than pillar-anchored outer edge
          float cInner = abs(uSide) > 0.5
            ? (0.32 + 0.68 * clamp((position.x * uSide) / max(0.001, uHalfWidth) * 0.5 + 0.5, 0.0, 1.0))
            : 0.65;
          float cPhaseA = position.y * 2.15 - uTime * 1.85 + position.x * 1.45;
          float cPhaseB = position.y * 4.2 - uTime * 2.9 - position.x * 2.2;
          float travelingWave = (sin(cPhaseA) * 0.022 + sin(cPhaseB) * 0.0085) * uRipple;

          // Smooth belly curve for wind billow (peaks slightly below mid-height for heavy velvet)
          float bellyCurve = sin(cNormY * 3.14159) * 0.65 + (1.0 - cNormY) * 0.55;
          float zDisp = (uBillow * bellyCurve + travelingWave) * cHang * cInner;
          // Lateral trailing-edge sweep damped when tightly bunched open
          float lateralFactor = mix(1.0, 0.45, uOpenAmount);
          float xDisp = (uSway * lateralFactor + sin(cPhaseA * 0.7) * 0.008 * uRipple) * cHang * cInner;

          transformed.z += zDisp;
          transformed.x += xDisp;
          `
        );
      };

      return mat;
    };

    const createPleatedCurtain = (
      w: number,
      h: number,
      mat: THREE.MeshPhysicalMaterial
    ): THREE.Mesh => {
      const geom = new THREE.PlaneGeometry(w, h, 56, 32);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const normY = (y + h / 2) / h;
        const drape = 0.40 + 0.60 * (1 - normY);
        const primaryPleat = Math.sin(x * 7.6) * 0.165 * drape;
        const secondaryFold = Math.sin(x * 15.2 + 0.8) * 0.028 * drape;
        const subtleRipple = Math.cos(y * 4.5 + x * 3.2) * 0.009 * drape;
        pos.setZ(i, primaryPleat + secondaryFold + subtleRipple);
      }
      geom.computeVertexNormals();
      const mesh = new THREE.Mesh(geom, mat);
      mesh.receiveShadow = false;
      return mesh;
    };

    const leftVelvetMat = createVelvetClothMaterial(1.0, 3.6, 1.45);
    const rightVelvetMat = createVelvetClothMaterial(-1.0, 3.6, 1.45);
    const valanceVelvetMat = createVelvetClothMaterial(0.0, 0.62, 2.9);

    this.leftCurtain = createPleatedCurtain(2.9, 3.6, leftVelvetMat);
    this.leftCurtain.position.set(-1.45, 1.38, 0.45);
    this.scene.add(this.leftCurtain);

    this.rightCurtain = createPleatedCurtain(2.9, 3.6, rightVelvetMat);
    this.rightCurtain.position.set(1.45, 1.38, 0.45);
    this.scene.add(this.rightCurtain);

    // Top scalloped velvet valance
    this.valanceCurtain = createPleatedCurtain(5.8, 0.62, valanceVelvetMat);
    this.valanceCurtain.position.set(0, 2.86, 0.58);
    this.scene.add(this.valanceCurtain);

    // Gilded braided trim rope along bottom of valance + side curtain tie-back tassels
    const ropeMat = new THREE.MeshPhysicalMaterial({
      color: 0xeec466,
      normalMap: this.proceduralMaps.brass.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.26,
      metalness: 0.86,
      clearcoat: 0.35,
      envMapIntensity: 1.05,
    });
    const valanceTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 5.6, 18), ropeMat);
    valanceTrim.rotation.z = Math.PI / 2;
    valanceTrim.position.set(0, 2.55, 0.65);
    this.scene.add(valanceTrim);

    const fringeBeadGeom = new THREE.SphereGeometry(0.018, 10, 8);
    for (let fx = -2.5; fx <= 2.51; fx += 0.25) {
      const fb = new THREE.Mesh(fringeBeadGeom, ropeMat);
      fb.position.set(fx, 2.515, 0.655);
      this.scene.add(fb);
    }

    const makeTassel = (): THREE.Group => {
      const g = new THREE.Group();
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 12, 24), ropeMat);
      cord.rotation.y = Math.PI / 2;
      g.add(cord);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), ropeMat);
      bead.position.set(0, -0.1, 0.04);
      g.add(bead);
      const fringe = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 18), ropeMat);
      fringe.position.set(0, -0.2, 0.04);
      g.add(fringe);
      return g;
    };

    this.leftTassel = makeTassel();
    this.leftTassel.position.set(-2.35, 1.02, 0.62);
    this.scene.add(this.leftTassel);

    this.rightTassel = makeTassel();
    this.rightTassel.position.set(2.35, 1.02, 0.62);
    this.scene.add(this.rightTassel);

    this.prevCurtainOpenAmount = 0.32;
    this.applyCurtainPosition(0.32); // Slightly parted on title screen to preview stage
  }

  /**
   * Injects a gentle directional wind or air-wake impulse into the velvet stage curtains.
   * @param dirX Horizontal wind direction (-1..1, positive blows right)
   * @param dirY Vertical draft (-1..1, positive is warm rising updraft)
   * @param strength Normalized impulse strength (typically 0.05..1.0)
   * @param sourceX Optional stage X coordinate (-2.5..2.5) to bias left vs. right curtain
   */
  public applyCurtainWindImpulse(
    dirX: number,
    dirY: number,
    strength: number,
    sourceX = 0
  ): void {
    const s = THREE.MathUtils.clamp(strength, 0, 1.4);
    if (s <= 0.001) return;

    // Proximity bias so props/lantern on one side gently stir the closer curtain more
    const leftBias = THREE.MathUtils.clamp(1.0 - (sourceX + 1.4) * 0.22, 0.45, 1.25);
    const rightBias = THREE.MathUtils.clamp(1.0 + (sourceX - 1.4) * 0.22, 0.45, 1.25);

    const left = this.curtainSprings[0];
    const right = this.curtainSprings[1];
    const valance = this.curtainSprings[2];

    if (left) {
      left.swayVel += dirX * s * 0.42 * leftBias;
      left.billowVel += (dirY * 0.28 + Math.abs(dirX) * 0.22) * s * leftBias;
      left.ripple = Math.min(2.1, left.ripple + s * 0.55 * leftBias);
      left.tasselVel += dirX * s * 0.85 * leftBias;
    }
    if (right) {
      right.swayVel += dirX * s * 0.42 * rightBias;
      right.billowVel += (dirY * 0.28 + Math.abs(dirX) * 0.22) * s * rightBias;
      right.ripple = Math.min(2.1, right.ripple + s * 0.55 * rightBias);
      right.tasselVel += dirX * s * 0.85 * rightBias;
    }
    if (valance) {
      valance.billowVel += (dirY * 0.16 + Math.abs(dirX) * 0.1) * s;
      valance.ripple = Math.min(1.5, valance.ripple + s * 0.3);
    }
  }

  private applyCurtainPosition(openAmount: number): void {
    const delta = openAmount - this.prevCurtainOpenAmount;
    this.prevCurtainOpenAmount = openAmount;
    this.curtainOpenAmount = openAmount;

    const scaleX = THREE.MathUtils.lerp(1.0, 0.24, openAmount);
    const offset = THREE.MathUtils.lerp(1.38, 2.52, openAmount);
    this.leftCurtain.scale.x = scaleX;
    this.leftCurtain.position.x = -offset;
    this.rightCurtain.scale.x = scaleX;
    this.rightCurtain.position.x = offset;

    const tasselX = THREE.MathUtils.lerp(1.65, 2.38, openAmount);
    this.leftTassel.position.x = -tasselX;
    this.rightTassel.position.x = tasselX;

    // Scene-transition curtain sweep creates authentic trailing-edge lag & soft billowing
    if (Math.abs(delta) > 0.0005) {
      const sweep = THREE.MathUtils.clamp(delta * 12.0, -0.55, 0.55);
      const left = this.curtainSprings[0];
      const right = this.curtainSprings[1];
      const valance = this.curtainSprings[2];
      if (left) {
        left.swayVel += sweep * 0.48;
        left.billowVel += Math.abs(sweep) * 0.34;
        left.ripple = Math.min(2.2, left.ripple + Math.abs(sweep) * 0.72);
        left.tasselVel += sweep * 1.15;
      }
      if (right) {
        right.swayVel -= sweep * 0.48;
        right.billowVel += Math.abs(sweep) * 0.34;
        right.ripple = Math.min(2.2, right.ripple + Math.abs(sweep) * 0.72);
        right.tasselVel -= sweep * 1.15;
      }
      if (valance) {
        valance.billowVel += Math.abs(sweep) * 0.14;
        valance.ripple = Math.min(1.4, valance.ripple + Math.abs(sweep) * 0.3);
      }
    }
  }

  public animateCurtains(openAmount: number, duration = 1.0): void {
    if (this.curtainTween) {
      this.curtainTween.kill();
      this.curtainTween = null;
    }
    const proxy = { v: this.curtainOpenAmount };
    this.curtainTween = gsap.to(proxy, {
      v: openAmount,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => this.applyCurtainPosition(proxy.v),
      onComplete: () => {
        this.curtainTween = null;
      },
    });
  }

  private createVolumetricConeMaterial(colorHex: number, opacity: number, coreBoost = 1.0): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: opacity },
        uTime: { value: 0 },
        uCoreBoost: { value: coreBoost },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        uniform float uCoreBoost;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.55);
          float axial = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
          // Multi-harmonic animated theatrical god-ray shafts
          float rayA = sin(vUv.x * 25.132 + uTime * 0.42);
          float rayB = sin(vUv.x * 50.265 - uTime * 0.28 + vUv.y * 2.4);
          float rayC = sin(vUv.x * 12.566 + uTime * 0.19);
          float shaft = 0.78 + 0.14 * rayA * rayC + 0.08 * rayB;
          // Forward-scatter intensity boost near the lamp aperture
          float nearGlow = 1.0 + smoothstep(0.55, 0.0, vUv.y) * 0.35;
          float a = fresnel * axial * shaft * nearGlow * uOpacity;
          vec3 col = uColor * uCoreBoost;
          gl_FragColor = vec4(col, a);
        }
      `,
    });
  }

  private buildSpotlightRig(): void {
    this.lanternGroup = new THREE.Group();
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6b658,
      normalMap: this.proceduralMaps.brass.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: this.proceduralMaps.brass.roughnessMap,
      roughness: 0.28,
      metalness: 0.92,
      clearcoat: 0.45,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.2,
    });
    const darkMetal = new THREE.MeshPhysicalMaterial({
      color: 0x261a14,
      roughness: 0.38,
      metalness: 0.78,
      clearcoat: 0.25,
      envMapIntensity: 0.9,
    });
    this.lanternLensMat = new THREE.MeshStandardMaterial({
      color: 0xfff4cc,
      emissive: 0xffe299,
      emissiveIntensity: 1.35,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88,
    });
    this.lanternFilamentMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe8a8,
      emissiveIntensity: 3.4,
      roughness: 0.1,
    });

    // Brass indicator lantern off to the right edge of the proscenium showing light height
    const track = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.9, 18), brassMat);
    track.position.set(2.42, 1.3, 1.15);
    this.scene.add(track);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.28, 28), darkMetal);
    body.rotation.x = Math.PI / 2;
    this.lanternGroup.add(body);

    // Brass cooling louver rings & focusing knob on lantern housing
    const louverGeom = new THREE.TorusGeometry(0.118, 0.008, 10, 28);
    for (const lz of [-0.05, 0.02, 0.09]) {
      const louver = new THREE.Mesh(louverGeom, brassMat);
      louver.position.z = lz;
      this.lanternGroup.add(louver);
    }

    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 16), brassMat);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0.135, 0, 0.02);
    this.lanternGroup.add(knob);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.02, 14, 32), brassMat);
    rim.position.z = -0.14;
    this.lanternGroup.add(rim);

    // Incandescent glowing filament coil behind lens (catches soft HDR bloom)
    const filament = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 10, 24), this.lanternFilamentMat);
    filament.position.z = -0.122;
    this.lanternGroup.add(filament);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 28), this.lanternLensMat);
    lens.position.z = -0.142;
    lens.rotation.y = Math.PI;
    this.lanternGroup.add(lens);

    this.lanternGroup.position.set(2.42, 1.35, 1.15);
    this.scene.add(this.lanternGroup);

    // Dual-layer main volumetric spotlight cone (soft atmospheric outer cone + crisp inner god-ray core)
    this.lightConeMat = this.createVolumetricConeMaterial(0xffd27d, 0.095, 1.0);
    const coneGeom = new THREE.CylinderGeometry(0.28, 2.55, 5.2, 40, 1, true);
    coneGeom.translate(0, -2.6, 0);
    coneGeom.rotateX(-Math.PI / 2);
    this.lightConeMesh = new THREE.Mesh(coneGeom, this.lightConeMat);
    this.lightConeMesh.position.copy(this.spotLight.position);
    this.lightConeMesh.lookAt(this.spotTarget.position);
    this.scene.add(this.lightConeMesh);

    this.lightCoreConeMat = this.createVolumetricConeMaterial(0xffe6a3, 0.055, 1.25);
    const coreGeom = new THREE.CylinderGeometry(0.14, 1.32, 5.0, 32, 1, true);
    coreGeom.translate(0, -2.5, 0);
    coreGeom.rotateX(-Math.PI / 2);
    this.lightCoreConeMesh = new THREE.Mesh(coreGeom, this.lightCoreConeMat);
    this.lightCoreConeMesh.position.copy(this.spotLight.position);
    this.lightCoreConeMesh.lookAt(this.spotTarget.position);
    this.scene.add(this.lightCoreConeMesh);

    // Dual colored wing volumetric spotlight beams from upper proscenium corners
    const wingGeom = new THREE.CylinderGeometry(0.14, 1.45, 4.4, 32, 1, true);
    wingGeom.translate(0, -2.2, 0);
    wingGeom.rotateX(-Math.PI / 2);

    this.leftWingConeMat = this.createVolumetricConeMaterial(0xff9a3c, 0.075, 1.0);
    const leftWingCone = new THREE.Mesh(wingGeom, this.leftWingConeMat);
    leftWingCone.position.set(-2.5, 2.7, 0.95);
    leftWingCone.lookAt(0.35, 0.85, -0.6);
    this.scene.add(leftWingCone);

    this.rightWingConeMat = this.createVolumetricConeMaterial(0xffc864, 0.075, 1.0);
    const rightWingCone = new THREE.Mesh(wingGeom, this.rightWingConeMat);
    rightWingCone.position.set(2.5, 2.7, 0.95);
    rightWingCone.lookAt(-0.35, 0.85, -0.6);
    this.scene.add(rightWingCone);
  }

  private buildParticles(): void {
    // 1. Volumetric-Lit Floating Stage Dust Motes (Custom GLSL ShaderMaterial)
    const dustCount = 400;
    this.dustPositions = new Float32Array(dustCount * 3);
    this.dustSeeds = new Float32Array(dustCount);
    const dustSizes = new Float32Array(dustCount);

    for (let i = 0; i < dustCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 5.2;
      this.dustPositions[i * 3 + 1] = -0.15 + Math.random() * 3.1;
      this.dustPositions[i * 3 + 2] = -2.35 + Math.random() * 3.85;
      this.dustSeeds[i] = Math.random() * Math.PI * 2;
      // Mix of delicate dust specks and fine luminous motes
      dustSizes[i] = 0.42 + Math.pow(Math.random(), 2.4) * 0.95;
    }

    const dustGeom = new THREE.BufferGeometry();
    dustGeom.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    dustGeom.setAttribute('aSeed', new THREE.BufferAttribute(this.dustSeeds, 1));
    dustGeom.setAttribute('aSize', new THREE.BufferAttribute(dustSizes, 1));

    this.dustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpotPos: { value: this.spotLight.position.clone() },
        uSpotDir: { value: new THREE.Vector3(0, 0, -1) },
        uSpotCosOuter: { value: Math.cos(Math.PI * 0.245) },
        uSpotCosInner: { value: Math.cos(Math.PI * 0.115) },
        uBeamColor: { value: new THREE.Color(0xffe08a) },
        uRimColor: { value: new THREE.Color(0xff8c2b) },
        uHoldProgress: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSeed;
        attribute float aSize;
        uniform float uTime;
        uniform vec3 uSpotPos;
        uniform vec3 uSpotDir;
        uniform float uSpotCosOuter;
        uniform float uSpotCosInner;
        uniform float uHoldProgress;
        uniform float uPixelRatio;
        varying float vBeamLit;
        varying float vSeed;
        varying float vRimMix;

        void main() {
          vSeed = aSeed;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vec3 toMote = worldPos.xyz - uSpotPos;
          float dist = length(toMote);
          vec3 dir = toMote / max(dist, 0.001);

          float cosAng = dot(dir, normalize(uSpotDir));
          float coneFactor = smoothstep(uSpotCosOuter, uSpotCosInner, cosAng);
          float distAtten = clamp(1.2 - dist * 0.14, 0.15, 1.0);
          vBeamLit = coneFactor * distAtten;

          // Subtle side rim color influence near stage wings
          vRimMix = smoothstep(0.6, 2.3, abs(worldPos.x));

          vec4 mvPosition = viewMatrix * worldPos;
          float sizeBoost = 1.0 + vBeamLit * 0.45 + uHoldProgress * 0.2;
          gl_PointSize = aSize * sizeBoost * uPixelRatio * (15.5 / max(-mvPosition.z, 0.5));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uBeamColor;
        uniform vec3 uRimColor;
        uniform float uHoldProgress;
        varying float vBeamLit;
        varying float vSeed;
        varying float vRimMix;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float r = length(uv);
          if (r > 0.5) discard;

          // Crisp luminous dust speck + delicate soft halo
          float core = exp(-r * r * 32.0);
          float halo = smoothstep(0.5, 0.08, r) * 0.38;
          float twinkle = 0.68 + 0.32 * sin(uTime * 2.2 + vSeed * 11.0);

          vec3 baseCol = mix(uBeamColor, uRimColor, vRimMix * 0.6);
          vec3 goldCol = vec3(1.0, 0.91, 0.62);
          vec3 finalCol = mix(baseCol, goldCol, uHoldProgress * 0.5 + core * 0.3);

          float brightness = (0.14 + vBeamLit * 0.78 + uHoldProgress * 0.2) * twinkle;
          float alpha = (core * 0.88 + halo) * brightness;
          gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.95));
        }
      `,
    });

    this.dustMotes = new THREE.Points(dustGeom, this.dustMat);
    this.scene.add(this.dustMotes);

    // 2. Golden lock-in celebration burst particles (140 sparkling embers)
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 250, 224, 1)');
    grad.addColorStop(0.35, 'rgba(255, 218, 128, 0.65)');
    grad.addColorStop(1, 'rgba(255, 195, 85, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const dotTex = new THREE.CanvasTexture(c);

    const burstCount = 200;
    this.burstPositions = new Float32Array(burstCount * 3);
    this.burstVelocities = new Float32Array(burstCount * 3);
    const burstGeom = new THREE.BufferGeometry();
    burstGeom.setAttribute('position', new THREE.BufferAttribute(this.burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      map: dotTex,
      size: 0.24,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffe280,
    });
    this.burstPoints = new THREE.Points(burstGeom, burstMat);
    this.scene.add(this.burstPoints);
  }

  private buildFrontRowAudience(loader: THREE.TextureLoader): void {
    // 5 charming front-row audience members framing the bottom of the first-person view
    const slots = [
      { sprite: 'assets/sprites/audience_1.png', x: -1.42, y: 0.36, z: 2.72, scale: 0.78 },
      { sprite: 'assets/sprites/audience_2.png', x: -0.76, y: 0.28, z: 2.84, scale: 0.74 },
      { sprite: 'assets/sprites/audience_4.png', x: 0.02, y: 0.22, z: 2.94, scale: 0.7 },
      { sprite: 'assets/sprites/audience_3.png', x: 0.82, y: 0.3, z: 2.82, scale: 0.76 },
      { sprite: 'assets/sprites/audience_1.png', x: 1.46, y: 0.36, z: 2.7, scale: 0.78 },
    ];

    const geom = new THREE.PlaneGeometry(1, 1);

    slots.forEach((slot, idx) => {
      const tex = loader.load(slot.sprite);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.08,
        depthWrite: true,
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(slot.x, slot.y, slot.z);
      const sx = idx === 4 ? -slot.scale : slot.scale;
      mesh.scale.set(sx, slot.scale, 1);
      this.scene.add(mesh);
      this.audienceMeshes.push({
        mesh,
        baseY: slot.y,
        baseZ: slot.z,
        baseScaleX: sx,
        baseScaleY: slot.scale,
        phase: idx * 1.35,
        cheerOffset: 0,
        clapBurst: 0,
      });
    });
  }

  /**
   * Sets audience anticipation level (0..1) as match % climbs during puzzles.
   */
  public setAudienceExcitement(level: number): void {
    this.audienceTargetExcitement = THREE.MathUtils.clamp(level, 0, 1);
  }

  /**
   * Brief startled recoil animation on the front-row audience silhouettes when they gasp.
   */
  public triggerAudienceGasp(): void {
    for (const a of this.audienceMeshes) {
      if (a.clapBurst > 0) continue;
      gsap.killTweensOf(a, 'cheerOffset');
      gsap.fromTo(
        a,
        { cheerOffset: 0.085 + Math.random() * 0.03 },
        {
          cheerOffset: 0,
          duration: 0.34,
          delay: Math.random() * 0.06,
          ease: 'power2.out',
        }
      );
    }
  }

  /**
   * Narrows and subtly dims the theatrical spotlight cone as Time Attack timer runs low.
   * urgency = 0 (full spotlight) .. 1 (tight urgent beam).
   */
  public setSpotlightUrgency(urgency: number): void {
    const u = THREE.MathUtils.clamp(urgency, 0, 1);
    this.spotlightUrgency = u;
    const baseAngle = Math.PI * 0.245;
    const minAngle = Math.PI * 0.145;
    const angle = THREE.MathUtils.lerp(baseAngle, minAngle, u);
    this.spotLight.angle = angle;

    // Narrow volumetric beam meshes proportionally so the shrinking spotlight is unmistakable
    const coneScale = THREE.MathUtils.lerp(1.0, 0.56, u);
    this.lightConeMesh.scale.set(coneScale, coneScale, 1);
    this.lightCoreConeMesh.scale.set(coneScale, coneScale, 1);

    // Subtle urgency flicker & dimming when critically low
    const flicker = u > 0.65 ? Math.sin(this.elapsed * 22.0) * 1.8 * (u - 0.65) : 0;
    this.spotLight.intensity = Math.max(18, THREE.MathUtils.lerp(35, 24.5, u) + flicker);

    // Update dust mote volumetric cone uniforms to match narrowed spotlight
    this.dustMat.uniforms.uSpotCosOuter.value = Math.cos(angle);
    this.dustMat.uniforms.uSpotCosInner.value = Math.cos(angle * 0.47);
  }

  public getSpotlightUrgency(): number {
    return this.spotlightUrgency;
  }

  /**
   * Applies custom painted backdrop scenery and 3D layered paper cutouts from
   * the Backstage Scene Designer onto the live 3D theatre without obstructing
   * the central shadow-matching area.
   */
  public applyCustomScenery(data: BackstageSceneryData): void {
    this.pendingSceneryData = data;

    // 1. Rebuild 3D paper cutouts in stage wings & perimeter (castShadow = false)
    while (this.customCutoutsGroup.children.length > 0) {
      this.customCutoutsGroup.remove(this.customCutoutsGroup.children[0]);
    }
    this.customCutoutItems = [];
    data.cutouts.forEach((cutout, idx) => {
      const prop = build3DPaperCutoutMesh(cutout, idx);
      this.customCutoutsGroup.add(prop);
      this.customCutoutItems.push({
        group: prop,
        baseY: prop.position.y,
        phase: idx * 1.15,
      });
    });

    // 2. Composite custom painted backdrop softly onto the textured parchment wall
    if (!data.backdropDataUrl) {
      if (this.customBackdropTexture) {
        this.customBackdropTexture.dispose();
        this.customBackdropTexture = null;
      }
      this.paperMat.map = this.basePaperTexture;
      this.paperMat.needsUpdate = true;
      return;
    }

    const paintImg = new Image();
    paintImg.onload = () => {
      const cw = 1024;
      const ch = 626;
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d')!;

      // Base warm parchment texture
      const baseImg = this.basePaperTexture.image as HTMLImageElement | undefined;
      if (baseImg && baseImg.width > 0) {
        ctx.drawImage(baseImg, 0, 0, cw, ch);
      } else {
        ctx.fillStyle = '#ebd3a4';
        ctx.fillRect(0, 0, cw, ch);
      }

      // Layer 1: Gentle translucent paint over entire wall (keeps center bright for shadow contrast)
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(paintImg, 0, 0, cw, ch);
      ctx.restore();

      // Layer 2: Richer perimeter/border paint outside the central shadow oval
      const borderCanvas = document.createElement('canvas');
      borderCanvas.width = cw;
      borderCanvas.height = ch;
      const bctx = borderCanvas.getContext('2d')!;
      bctx.drawImage(paintImg, 0, 0, cw, ch);
      bctx.globalCompositeOperation = 'destination-out';
      const maskGrad = bctx.createRadialGradient(
        cw * 0.5,
        ch * 0.5,
        cw * 0.14,
        cw * 0.5,
        ch * 0.5,
        cw * 0.38
      );
      maskGrad.addColorStop(0, 'rgba(0,0,0,0.92)');
      maskGrad.addColorStop(0.65, 'rgba(0,0,0,0.45)');
      maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = maskGrad;
      bctx.fillRect(0, 0, cw, ch);

      ctx.save();
      ctx.globalAlpha = 0.84;
      ctx.drawImage(borderCanvas, 0, 0, cw, ch);
      ctx.restore();

      if (this.customBackdropTexture) {
        this.customBackdropTexture.dispose();
      }
      const nextTex = new THREE.CanvasTexture(canvas);
      nextTex.colorSpace = THREE.SRGBColorSpace;
      nextTex.anisotropy = this.maxAniso;
      nextTex.needsUpdate = true;
      this.customBackdropTexture = nextTex;
      this.paperMat.map = nextTex;
      this.paperMat.needsUpdate = true;
    };
    paintImg.src = data.backdropDataUrl;
  }

  public setShadowSoftness(softness: number): void {
    this.shadowSoftness = THREE.MathUtils.clamp(softness, 0, 1);
    this.applyShadowSoftness();
  }

  public getShadowSoftness(): number {
    return this.shadowSoftness;
  }

  private applyShadowSoftness(): void {
    const s = this.shadowSoftness;
    const qualityMult = this.currentQuality === 'ultra' ? 1.0 : 1.12;
    // Nonlinear curve so default 0.45 matches our crisp-yet-soft theatrical sweet spot (~0.0038)
    const aperture = THREE.MathUtils.lerp(0.0014, 0.0094, Math.pow(s, 1.15)) * qualityMult;
    this.paperShadowUniforms.uLightAperture.value = aperture;
    this.spotLight.shadow.radius = THREE.MathUtils.lerp(1.15, 5.4, s);
    this.spotLight.penumbra = THREE.MathUtils.lerp(0.28, 0.96, s);
  }

  public setGraphicsQuality(quality: GraphicsQuality, maxAnisotropy: number, pixelRatio: number): void {
    this.currentQuality = quality;
    const targetShadowRes = quality === 'ultra' ? 4096 : 2048;
    const targetAniso = quality === 'ultra' ? Math.min(16, maxAnisotropy) : Math.min(8, maxAnisotropy);
    this.maxAniso = Math.max(1, targetAniso);

    if (
      this.spotLight.shadow.mapSize.width !== targetShadowRes ||
      this.spotLight.shadow.mapSize.height !== targetShadowRes
    ) {
      this.spotLight.shadow.mapSize.set(targetShadowRes, targetShadowRes);
      if (this.spotLight.shadow.map) {
        this.spotLight.shadow.map.dispose();
        this.spotLight.shadow.map = null;
      }
      this.spotLight.shadow.needsUpdate = true;
    }

    this.spotLight.shadow.bias = quality === 'ultra' ? -0.00016 : -0.00025;
    this.spotLight.shadow.normalBias = quality === 'ultra' ? 0.011 : 0.015;
    this.applyShadowSoftness();
    this.dustMat.uniforms.uPixelRatio.value = Math.min(pixelRatio, 2.5);

    for (const tex of this.managedTextures) {
      tex.anisotropy = this.maxAniso;
      tex.needsUpdate = true;
    }
    for (const tex of this.proceduralMaps.allTextures) {
      tex.anisotropy = this.maxAniso;
      tex.needsUpdate = true;
    }
    if (this.customBackdropTexture) {
      this.customBackdropTexture.anisotropy = this.maxAniso;
      this.customBackdropTexture.needsUpdate = true;
    }
  }

  public setSpotlightGel(gelId: SpotlightGelId, instant = false): void {
    const palette = SPOTLIGHT_GELS[gelId] ?? SPOTLIGHT_GELS.amber;
    this.currentGel = palette.id;

    const tweenColor = (target: THREE.Color, hex: number) => {
      const dest = new THREE.Color(hex);
      if (instant) {
        target.copy(dest);
      } else {
        gsap.to(target, {
          r: dest.r,
          g: dest.g,
          b: dest.b,
          duration: 0.65,
          ease: 'power2.out',
        });
      }
    };

    tweenColor(this.spotLight.color, palette.spotColor);
    tweenColor(this.lightConeMat.uniforms.uColor.value, palette.beamColor);
    tweenColor(this.lightCoreConeMat.uniforms.uColor.value, palette.lensColor);
    tweenColor(this.leftRimSpot.color, palette.rimLeftColor);
    tweenColor(this.rightRimSpot.color, palette.rimRightColor);
    tweenColor(this.puppetRimLight.color, palette.rimRightColor);
    tweenColor(this.paperBounceLight.color, palette.beamColor);
    tweenColor(this.leftWingConeMat.uniforms.uColor.value, palette.rimLeftColor);
    tweenColor(this.rightWingConeMat.uniforms.uColor.value, palette.rimRightColor);
    tweenColor(this.footlightGlow.color, palette.footlightColor);
    tweenColor(this.footlightBulbMat.emissive, palette.footlightColor);
    tweenColor(this.lanternLensMat.color, palette.lensColor);
    tweenColor(this.lanternLensMat.emissive, palette.beamColor);
    tweenColor(this.lanternFilamentMat.emissive, palette.lensColor);
    tweenColor(this.dustMat.uniforms.uBeamColor.value, palette.dustColor);
    tweenColor(this.dustMat.uniforms.uRimColor.value, palette.rimLeftColor);

    // Tint the paper shadow's subtle umbra bounce & subsurface scatter glow to match the active gel
    const umbraDest = new THREE.Color(palette.beamColor).multiplyScalar(0.010);
    const scatterDest = new THREE.Color(palette.beamColor).lerp(new THREE.Color(palette.spotColor), 0.25);
    tweenColor(this.paperShadowUniforms.uShadowUmbraTint.value, umbraDest.getHex());
    tweenColor(this.paperShadowUniforms.uPaperScatterTint.value, scatterDest.getHex());
  }

  public getSpotlightGel(): SpotlightGelId {
    return this.currentGel;
  }

  /**
   * Triggers a dramatic cascading spotlight cue across the stage (left wing -> center lantern -> right wing,
   * alternating sweep direction on odd/even cues) synchronized with Story Act V Finale & orchestra swells.
   */
  public triggerCascadingSpotlightCue(gelId: SpotlightGelId, sweepIndex = 0): void {
    this.setSpotlightGel(gelId, false);
    const leftToRight = sweepIndex % 2 === 0;
    const firstWing = leftToRight ? this.leftRimSpot : this.rightRimSpot;
    const secondWing = leftToRight ? this.rightRimSpot : this.leftRimSpot;

    gsap.fromTo(
      firstWing,
      { intensity: 24 },
      { intensity: 14.5, duration: 0.95, ease: 'power2.out' }
    );
    gsap.fromTo(
      this.spotLight,
      { intensity: 44 },
      { intensity: 35, duration: 0.95, delay: 0.16, ease: 'power2.out' }
    );
    gsap.fromTo(
      this.footlightGlow,
      { intensity: 2.5 },
      { intensity: 1.5, duration: 0.95, delay: 0.16, ease: 'power2.out' }
    );
    gsap.fromTo(
      secondWing,
      { intensity: 24 },
      { intensity: 14.5, duration: 0.95, delay: 0.34, ease: 'power2.out' }
    );

    this.applyCurtainWindImpulse(leftToRight ? 0.55 : -0.55, 0.35, 0.38, leftToRight ? -1.4 : 1.4);
  }

  /**
   * Celebratory multi-gel cascading curtain-call sweep for the Act V Grand Shadow Symphony finale.
   */
  public triggerFinaleCurtainCallSweep(): void {
    const gels: SpotlightGelId[] = ['crimson', 'sapphire', 'amethyst', 'amber'];
    gels.forEach((gel, idx) => {
      window.setTimeout(() => {
        this.triggerCascadingSpotlightCue(gel, idx);
      }, idx * 520);
    });
  }

  public setLightHeight(y: number): void {
    const dy = y - this.lastLightY;
    this.lastLightY = y;
    this.spotLight.position.y = y;
    this.lanternGroup.position.y = THREE.MathUtils.clamp(y, 0.1, 2.55);
    this.lanternGroup.lookAt(0, STAGE.WALL_CENTER_Y, STAGE.WALL_Z);
    this.lightConeMesh.position.copy(this.spotLight.position);
    this.lightConeMesh.lookAt(this.spotTarget.position);
    this.lightCoreConeMesh.position.copy(this.spotLight.position);
    this.lightCoreConeMesh.lookAt(this.spotTarget.position);

    // Moving the warm brass lantern creates a gentle vertical thermal air draft on the velvet curtains
    if (Math.abs(dy) > 0.002) {
      const strength = Math.min(0.45, Math.abs(dy) * 3.8);
      this.applyCurtainWindImpulse(-Math.sign(dy) * 0.22, Math.sign(dy), strength, 1.65);
    }
  }

  public setGuideVisible(visible: boolean): void {
    this.guideMesh.visible = visible;
  }

  public triggerGoldenFlash(isGrandFinale = false): void {
    // Celebratory warm air rush gently billows both red velvet curtains
    this.applyCurtainWindImpulse(0, 1.0, isGrandFinale ? 0.95 : 0.62, 0);

    // Animate golden ring shader on paper backdrop
    this.flashRingMat.uniforms.uProgress.value = 0;
    this.flashRingMat.uniforms.uIntensity.value = isGrandFinale ? 1.15 : 0.95;

    gsap.to(this.flashRingMat.uniforms.uProgress, {
      value: isGrandFinale ? 1.38 : 1.2,
      duration: isGrandFinale ? 1.55 : 1.2,
      ease: 'power2.out',
    });
    gsap.to(this.flashRingMat.uniforms.uIntensity, {
      value: 0,
      duration: isGrandFinale ? 1.6 : 1.25,
      ease: 'power2.in',
    });

    // Brief warm spotlight, puppet rim & paper bounce flare
    gsap.fromTo(
      this.spotLight,
      { intensity: isGrandFinale ? 58 : 48 },
      { intensity: 35, duration: isGrandFinale ? 1.35 : 1.0, ease: 'power2.out' }
    );
    gsap.fromTo(
      [this.leftRimSpot, this.rightRimSpot],
      { intensity: isGrandFinale ? 28 : 22 },
      { intensity: 14.5, duration: isGrandFinale ? 1.4 : 1.05, ease: 'power2.out' }
    );
    gsap.fromTo(
      this.puppetRimLight,
      { intensity: isGrandFinale ? 4.4 : 3.4 },
      { intensity: 1.75, duration: isGrandFinale ? 1.35 : 1.0, ease: 'power2.out' }
    );
    gsap.fromTo(
      this.paperBounceLight,
      { intensity: isGrandFinale ? 4.2 : 3.2 },
      { intensity: 1.45, duration: isGrandFinale ? 1.4 : 1.05, ease: 'power2.out' }
    );

    // Emit golden burst particles from center of paper screen
    const count = this.burstPositions.length / 3;
    const speedMult = isGrandFinale ? 1.35 : 1.0;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.75 + Math.random() * 2.7) * speedMult;
      this.burstPositions[i * 3] = (Math.random() - 0.5) * 0.85;
      this.burstPositions[i * 3 + 1] = STAGE.WALL_CENTER_Y + (Math.random() - 0.5) * 0.6;
      this.burstPositions[i * 3 + 2] = STAGE.WALL_Z + 0.12;

      this.burstVelocities[i * 3] = Math.cos(ang) * spd;
      this.burstVelocities[i * 3 + 1] = Math.sin(ang) * spd * 0.85 + 0.52;
      this.burstVelocities[i * 3 + 2] = 0.48 + Math.random() * 1.35;
    }
    this.burstLife = isGrandFinale ? 1.95 : 1.45;
    (this.burstPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // Front-row audience joyful hop + enthusiastic clapping animation!
    for (const a of this.audienceMeshes) {
      gsap.killTweensOf(a);
      a.clapBurst = isGrandFinale ? 2.4 : 1.75;
      gsap.to(a, {
        cheerOffset: (isGrandFinale ? 0.22 : 0.16) + Math.random() * 0.08,
        duration: 0.2,
        yoyo: true,
        repeat: isGrandFinale ? 7 : 5,
        delay: Math.random() * 0.14,
        ease: 'sine.out',
      });
    }
  }

  public update(dt: number, holdProgress: number): void {
    this.elapsed += dt;

    // Physics-based velvet curtain cloth sway, ambient stage draft & damped spring-mass response
    const ambientDraft =
      Math.sin(this.elapsed * 0.62) * 0.018 + Math.sin(this.elapsed * 1.18 + 0.9) * 0.008;
    const kBillow = 9.5;
    const cBillow = 2.6;
    const kSway = 7.8;
    const cSway = 2.3;
    const kTassel = 14.5;
    const cTassel = 2.4;

    for (let i = 0; i < this.curtainSprings.length; i++) {
      const sp = this.curtainSprings[i];
      const u = this.curtainUniforms[i];
      const draftForce =
        (ambientDraft + Math.sin(this.elapsed * 0.45 + sp.phase) * 0.014) * (i === 2 ? 0.45 : 1.0);

      // Billow Z spring-damper
      sp.billowVel += (-kBillow * sp.billow - cBillow * sp.billowVel + draftForce * 4.5) * dt;
      sp.billow = THREE.MathUtils.clamp(sp.billow + sp.billowVel * dt, -0.14, 0.16);

      // Lateral sway X spring-damper
      sp.swayVel += (-kSway * sp.sway - cSway * sp.swayVel + draftForce * 3.2) * dt;
      sp.sway = THREE.MathUtils.clamp(sp.sway + sp.swayVel * dt, -0.16, 0.16);

      // Traveling cloth ripple energy decays smoothly toward gentle breathing floor
      const baseRipple = i === 2 ? 0.18 : 0.28 + holdProgress * 0.08;
      sp.ripple = THREE.MathUtils.lerp(sp.ripple, baseRipple, Math.min(1, dt * 1.6));

      // Tassel pendulum spring coupled to curtain sway
      const tasselDrive = Math.sin(this.elapsed * 1.15 + sp.phase) * 0.04 + sp.sway * 1.1;
      sp.tasselVel += (-kTassel * (sp.tasselAngle - tasselDrive) - cTassel * sp.tasselVel) * dt;
      sp.tasselAngle = THREE.MathUtils.clamp(sp.tasselAngle + sp.tasselVel * dt, -0.34, 0.34);

      if (u) {
        u.uTime.value = this.elapsed + sp.phase;
        u.uBillow.value = sp.billow;
        u.uSway.value = sp.sway;
        u.uRipple.value = sp.ripple;
        u.uOpenAmount.value = this.curtainOpenAmount;
      }
    }

    const leftSp = this.curtainSprings[0];
    const rightSp = this.curtainSprings[1];
    this.leftCurtain.rotation.y = Math.sin(this.elapsed * 0.82) * 0.012 + leftSp.billow * 0.16;
    this.rightCurtain.rotation.y = -Math.sin(this.elapsed * 0.82 + 0.5) * 0.012 - rightSp.billow * 0.16;
    this.leftTassel.rotation.z = leftSp.tasselAngle;
    this.rightTassel.rotation.z = rightSp.tasselAngle;

    // Subtle theatrical breathing sway on custom 3D paper cutouts
    for (const item of this.customCutoutItems) {
      item.group.position.y = item.baseY + Math.sin(this.elapsed * 1.15 + item.phase) * 0.009;
      item.group.rotation.z = Math.sin(this.elapsed * 0.85 + item.phase) * 0.018;
    }

    // Spotlight dual-layer volumetric beams animate smoothly and intensify while locking in
    this.lightConeMat.uniforms.uTime.value = this.elapsed;
    this.lightConeMat.uniforms.uOpacity.value = 0.068 + holdProgress * 0.075;
    this.lightCoreConeMat.uniforms.uTime.value = this.elapsed * 1.15 + 0.9;
    this.lightCoreConeMat.uniforms.uOpacity.value = 0.042 + holdProgress * 0.062;
    this.leftWingConeMat.uniforms.uTime.value = this.elapsed;
    this.leftWingConeMat.uniforms.uOpacity.value = 0.062 + holdProgress * 0.04;
    this.rightWingConeMat.uniforms.uTime.value = this.elapsed + 1.7;
    this.rightWingConeMat.uniforms.uOpacity.value = 0.062 + holdProgress * 0.04;

    // Update volumetric dust shader uniforms
    this.tmpSpotDir.subVectors(this.spotTarget.position, this.spotLight.position).normalize();
    this.dustMat.uniforms.uTime.value = this.elapsed;
    this.dustMat.uniforms.uSpotPos.value.copy(this.spotLight.position);
    this.dustMat.uniforms.uSpotDir.value.copy(this.tmpSpotDir);
    this.dustMat.uniforms.uHoldProgress.value = holdProgress;

    // Drift ambient dust motes with gentle thermal swirl in the lamp beam
    const dustCount = this.dustSeeds.length;
    for (let i = 0; i < dustCount; i++) {
      const seed = this.dustSeeds[i];
      const ix = i * 3;
      this.dustPositions[ix] += Math.sin(this.elapsed * 0.5 + seed) * dt * 0.075;
      this.dustPositions[ix + 1] += dt * (0.042 + (seed % 0.032));
      this.dustPositions[ix + 2] += Math.cos(this.elapsed * 0.38 + seed * 1.7) * dt * 0.045;

      if (this.dustPositions[ix + 1] > 2.95) {
        this.dustPositions[ix + 1] = -0.15;
      }
      if (this.dustPositions[ix] > 2.65) this.dustPositions[ix] = -2.65;
      if (this.dustPositions[ix] < -2.65) this.dustPositions[ix] = 2.65;
    }
    (this.dustMotes.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // Update golden burst particles
    const burstMat = this.burstPoints.material as THREE.PointsMaterial;
    if (this.burstLife > 0) {
      this.burstLife = Math.max(0, this.burstLife - dt);
      burstMat.opacity = Math.min(1, this.burstLife * 1.1);
      const count = this.burstPositions.length / 3;
      for (let i = 0; i < count; i++) {
        this.burstPositions[i * 3] += this.burstVelocities[i * 3] * dt;
        this.burstPositions[i * 3 + 1] += this.burstVelocities[i * 3 + 1] * dt;
        this.burstPositions[i * 3 + 2] += this.burstVelocities[i * 3 + 2] * dt;
        this.burstVelocities[i * 3 + 1] -= 1.55 * dt; // soft gravity
      }
      (this.burstPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else if (burstMat.opacity > 0) {
      burstMat.opacity = 0;
    }

    // Dynamic front-row audience reactions: anticipation lean + celebratory clapping/bobbing
    this.audienceExcitement = THREE.MathUtils.lerp(
      this.audienceExcitement,
      this.audienceTargetExcitement,
      Math.min(1, dt * 4.0)
    );
    const ex = this.audienceExcitement;

    for (const a of this.audienceMeshes) {
      if (a.clapBurst > 0) {
        a.clapBurst = Math.max(0, a.clapBurst - dt);
      }
      const isClapping = a.clapBurst > 0;
      const bobSpeed = 1.6 + ex * 2.2 + (isClapping ? 4.5 : 0);
      const bobAmp = 0.014 + ex * 0.014;
      const idleBob = Math.sin(this.elapsed * bobSpeed + a.phase) * bobAmp;
      const leanForwardZ = -ex * 0.085;
      const eagerLiftY = ex * 0.028;

      a.mesh.position.y = a.baseY + idleBob + eagerLiftY + a.cheerOffset;
      a.mesh.position.z = a.baseZ + leanForwardZ;

      const tiltAmp = 0.025 + ex * 0.032 + (isClapping ? 0.065 : 0);
      a.mesh.rotation.z = Math.sin(this.elapsed * (1.1 + ex * 1.4 + (isClapping ? 5.2 : 0)) + a.phase) * tiltAmp;

      // Enthusiastic clapping squash-and-stretch rhythm when celebrating
      if (isClapping) {
        const clapPulse = Math.abs(Math.sin(this.elapsed * 14.5 + a.phase * 1.8));
        const sy = a.baseScaleY * (1.0 + clapPulse * 0.075);
        const sx = a.baseScaleX * (1.0 - clapPulse * 0.045);
        a.mesh.scale.set(sx, sy, 1);
      } else {
        const eagerScale = 1.0 + ex * 0.035;
        a.mesh.scale.set(a.baseScaleX * eagerScale, a.baseScaleY * eagerScale, 1);
      }
    }

    // Animate 3D Lobby Poster Frames: chasing marquee light bulbs + shimmering warm neon trim
    const isUltra = this.currentQuality === 'ultra';
    const bloomGain = isUltra ? 1.0 : 0.78;
    if (this.lobbyBulbMesh && this.lobbyBulbMeta.length > 0) {
      const chaseSpeed = 5.2;
      for (let i = 0; i < this.lobbyBulbMeta.length; i++) {
        const meta = this.lobbyBulbMeta[i];
        const phase =
          (meta.orderIndex / Math.max(1, meta.totalInFrame)) * Math.PI * 6 -
          this.elapsed * chaseSpeed +
          meta.frameIndex * 1.5;
        const wave = 0.5 + 0.5 * Math.sin(phase);
        // Sharp theatrical marquee twinkle peak
        const lit = Math.pow(wave, 1.8);
        const lum = (0.48 + lit * 1.38 + holdProgress * 0.32) * bloomGain;
        this.lobbyBulbTmpColor.setRGB(
          lum * 1.15,
          lum * (0.78 + lit * 0.24),
          lum * (0.34 + lit * 0.36)
        );
        this.lobbyBulbMesh.setColorAt(i, this.lobbyBulbTmpColor);
      }
      if (this.lobbyBulbMesh.instanceColor) {
        this.lobbyBulbMesh.instanceColor.needsUpdate = true;
      }
    }

    for (let i = 0; i < this.lobbyNeonMats.length; i++) {
      const shimmer =
        0.5 +
        0.5 * Math.sin(this.elapsed * 2.2 + i * 1.9) +
        0.12 * Math.sin(this.elapsed * 9.5 + i * 3.1);
      this.lobbyNeonMats[i].emissiveIntensity =
        (isUltra ? 1.75 : 1.32) + shimmer * (isUltra ? 0.65 : 0.42) + holdProgress * 0.55;
      if (this.lobbyNeonHaloMats[i]) {
        this.lobbyNeonHaloMats[i].opacity = (isUltra ? 0.17 : 0.13) + shimmer * 0.08 + holdProgress * 0.06;
      }
    }

    // Animate 3D Theatre Guestbook podium warm brass lamp & interactive beacon
    this.guestbookHoverBlend = THREE.MathUtils.lerp(
      this.guestbookHoverBlend,
      this.guestbookHovered ? 1 : 0,
      Math.min(1, dt * 8)
    );
    const gbPulse = 0.5 + 0.5 * Math.sin(this.elapsed * 2.6);
    if (this.guestbookLampShadeMat) {
      this.guestbookLampShadeMat.emissiveIntensity =
        (isUltra ? 2.1 : 1.65) + gbPulse * 0.45 + this.guestbookHoverBlend * 1.15;
    }
    if (this.guestbookLampHaloMat) {
      this.guestbookLampHaloMat.opacity =
        0.18 + gbPulse * 0.08 + this.guestbookHoverBlend * 0.16;
    }
    if (this.guestbookBeaconRing) {
      this.guestbookBeaconRing.position.y = 1.13 + Math.sin(this.elapsed * 2.2) * 0.022 + this.guestbookHoverBlend * 0.03;
      this.guestbookBeaconRing.rotation.y = this.elapsed * (0.9 + this.guestbookHoverBlend * 1.4);
      const s = 1.0 + this.guestbookHoverBlend * 0.18 + gbPulse * 0.05;
      this.guestbookBeaconRing.scale.setScalar(s);
      this.guestbookBeaconMat.opacity = 0.48 + gbPulse * 0.22 + this.guestbookHoverBlend * 0.28;
    }
    if (this.guestbookQuillGroup) {
      this.guestbookQuillGroup.rotation.z = -0.35 + Math.sin(this.elapsed * 1.8) * 0.04 + this.guestbookHoverBlend * 0.08;
    }
  }
}
