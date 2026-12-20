import * as THREE from 'three';
import { STAGE } from './levels';

const BUFFER_RES = 96;

/**
 * Offscreen low-res shadow buffer & pixel-by-pixel target silhouette matcher.
 * Projects active puppet shadow-casters from the spotlight onto the exact
 * paper backdrop wall rectangle using an off-axis perspective frustum.
 */
export class ShadowMatcher {
  private targetRT: THREE.WebGLRenderTarget;
  private pixelBuf: Uint8Array;
  private targetMask: Uint8Array;
  private targetDilated: Uint8Array;
  private targetPixelCount = 0;

  private shadowScene: THREE.Scene;
  private shadowCamera: THREE.PerspectiveCamera;
  private blackMat: THREE.MeshBasicMaterial;
  private clearColor = new THREE.Color(0xffffff);

  private guideCanvas: HTMLCanvasElement;
  private guideCtx: CanvasRenderingContext2D;
  public guideTexture: THREE.CanvasTexture;

  constructor() {
    this.targetRT = new THREE.WebGLRenderTarget(BUFFER_RES, BUFFER_RES, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
    });
    this.pixelBuf = new Uint8Array(BUFFER_RES * BUFFER_RES * 4);
    this.targetMask = new Uint8Array(BUFFER_RES * BUFFER_RES);
    this.targetDilated = new Uint8Array(BUFFER_RES * BUFFER_RES);

    this.shadowScene = new THREE.Scene();
    this.shadowCamera = new THREE.PerspectiveCamera(45, 1, 0.3, 12);
    this.blackMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    this.shadowScene.overrideMaterial = this.blackMat;

    this.guideCanvas = document.createElement('canvas');
    this.guideCanvas.width = 256;
    this.guideCanvas.height = 256;
    const ctx = this.guideCanvas.getContext('2d');
    if (!ctx) throw new Error('Failed to create 2D context for shadow guide');
    this.guideCtx = ctx;
    this.guideTexture = new THREE.CanvasTexture(this.guideCanvas);
    this.guideTexture.colorSpace = THREE.SRGBColorSpace;
  }

  /**
   * Configures the off-axis frustum from the spotlight position so NDC [-1, 1]
   * maps 1:1 to the paper backdrop wall plane at z = STAGE.WALL_Z.
   */
  private updateProjectionCamera(lightY: number): void {
    const near = 0.4;
    const far = 10.0;
    const distToWall = STAGE.LIGHT_Z - STAGE.WALL_Z;
    const scale = near / distToWall;

    const halfW = STAGE.WALL_WIDTH * 0.5;
    const halfH = STAGE.WALL_HEIGHT * 0.5;

    const left = -halfW * scale;
    const right = halfW * scale;
    const bottom = (STAGE.WALL_CENTER_Y - halfH - lightY) * scale;
    const top = (STAGE.WALL_CENTER_Y + halfH - lightY) * scale;

    this.shadowCamera.position.set(0, lightY, STAGE.LIGHT_Z);
    this.shadowCamera.rotation.set(0, 0, 0);
    this.shadowCamera.updateMatrixWorld(true);
    this.shadowCamera.matrixWorldInverse.copy(this.shadowCamera.matrixWorld).invert();
    this.shadowCamera.projectionMatrix.makePerspective(left, right, top, bottom, near, far);
    this.shadowCamera.projectionMatrixInverse.copy(this.shadowCamera.projectionMatrix).invert();
  }

  /**
   * Renders the shadow-casting puppet groups into the offscreen buffer and
   * fills `this.pixelBuf`.
   */
  private renderShadowBuffer(
    renderer: THREE.WebGLRenderer,
    puppetContainer: THREE.Object3D,
    lightY: number,
    extraContainer?: THREE.Object3D | null
  ): void {
    this.updateProjectionCamera(lightY);

    // Temporarily reparent puppetContainer (and optional obstacleContainer) to shadowScene
    const prevParent = puppetContainer.parent;
    const prevExtraParent = extraContainer ? extraContainer.parent : null;
    const hiddenMeshes: THREE.Object3D[] = [];
    const hideNonCasters = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !obj.castShadow && obj.visible) {
          obj.visible = false;
          hiddenMeshes.push(obj);
        }
      });
    };
    hideNonCasters(puppetContainer);
    if (extraContainer && extraContainer.children.length > 0) {
      hideNonCasters(extraContainer);
    }

    this.shadowScene.add(puppetContainer);
    puppetContainer.updateMatrixWorld(true);
    if (extraContainer && extraContainer.children.length > 0) {
      this.shadowScene.add(extraContainer);
      extraContainer.updateMatrixWorld(true);
    }

    const prevRT = renderer.getRenderTarget();
    const prevClearColor = new THREE.Color();
    renderer.getClearColor(prevClearColor);
    const prevClearAlpha = renderer.getClearAlpha();
    const prevAutoClear = renderer.autoClear;
    const prevShadowAutoUpdate = renderer.shadowMap.autoUpdate;

    // Reset WebGL state so EffectComposer/UnrealBloomPass cannot leave stale masks/culling/blending
    renderer.state.reset();
    renderer.autoClear = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.setScissorTest(false);

    renderer.setRenderTarget(this.targetRT);
    renderer.setClearColor(this.clearColor, 1);
    renderer.clear(true, true, false);
    renderer.render(this.shadowScene, this.shadowCamera);
    renderer.readRenderTargetPixels(
      this.targetRT,
      0,
      0,
      BUFFER_RES,
      BUFFER_RES,
      this.pixelBuf
    );

    renderer.setRenderTarget(prevRT);
    renderer.setClearColor(prevClearColor, prevClearAlpha);
    renderer.autoClear = prevAutoClear;
    renderer.shadowMap.autoUpdate = prevShadowAutoUpdate;
    renderer.state.reset();

    if (prevParent) {
      prevParent.add(puppetContainer);
    } else {
      this.shadowScene.remove(puppetContainer);
    }
    if (extraContainer && extraContainer.children.length > 0) {
      if (prevExtraParent) {
        prevExtraParent.add(extraContainer);
      } else {
        this.shadowScene.remove(extraContainer);
      }
    }
    for (const obj of hiddenMeshes) {
      obj.visible = true;
    }
  }

  /**
   * Captures the exact target silhouette mask at the level's solution pose,
   * builds a 1-pixel dilated edge tolerance halo, and paints the storybook guide.
   */
  public captureTargetMask(
    renderer: THREE.WebGLRenderer,
    puppetContainer: THREE.Object3D,
    targetLightY: number
  ): void {
    this.renderShadowBuffer(renderer, puppetContainer, targetLightY);

    let count = 0;
    for (let i = 0; i < BUFFER_RES * BUFFER_RES; i++) {
      const isShadow = this.pixelBuf[i * 4] < 128 ? 1 : 0;
      this.targetMask[i] = isShadow;
      count += isShadow;
    }
    this.targetPixelCount = Math.max(1, count);

    // Precompute 1-pixel dilated neighborhood for fair soft-edge matching
    this.targetDilated.fill(0);
    for (let y = 0; y < BUFFER_RES; y++) {
      for (let x = 0; x < BUFFER_RES; x++) {
        const idx = y * BUFFER_RES + x;
        if (!this.targetMask[idx]) continue;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= BUFFER_RES) continue;
          const row = ny * BUFFER_RES;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= BUFFER_RES) continue;
            this.targetDilated[row + nx] = 1;
          }
        }
      }
    }

    this.paintGuideTexture();
  }

  /**
   * Paints a refined sepia/gold silhouette stencil onto the paper screen guide texture.
   */
  private paintGuideTexture(): void {
    const w = this.guideCanvas.width;
    const h = this.guideCanvas.height;
    const ctx = this.guideCtx;
    ctx.clearRect(0, 0, w, h);

    // Draw binary mask to small offscreen canvas first
    const small = document.createElement('canvas');
    small.width = BUFFER_RES;
    small.height = BUFFER_RES;
    const sctx = small.getContext('2d')!;
    const imgData = sctx.createImageData(BUFFER_RES, BUFFER_RES);

    for (let y = 0; y < BUFFER_RES; y++) {
      // Flip Y: WebGL readRenderTargetPixels has y=0 at bottom, Canvas has y=0 at top
      const srcY = BUFFER_RES - 1 - y;
      for (let x = 0; x < BUFFER_RES; x++) {
        const idx = srcY * BUFFER_RES + x;
        const val = this.targetMask[idx];
        const dst = (y * BUFFER_RES + x) * 4;
        if (val) {
          // Check if border pixel for a crisp golden filigree outline
          const isEdge =
            x === 0 ||
            x === BUFFER_RES - 1 ||
            srcY === 0 ||
            srcY === BUFFER_RES - 1 ||
            !this.targetMask[idx - 1] ||
            !this.targetMask[idx + 1] ||
            !this.targetMask[idx - BUFFER_RES] ||
            !this.targetMask[idx + BUFFER_RES];
          if (isEdge) {
            imgData.data[dst] = 252;
            imgData.data[dst + 1] = 204;
            imgData.data[dst + 2] = 76;
            imgData.data[dst + 3] = 248;
          } else {
            imgData.data[dst] = 128;
            imgData.data[dst + 1] = 74;
            imgData.data[dst + 2] = 32;
            imgData.data[dst + 3] = 108;
          }
        }
      }
    }

    sctx.putImageData(imgData, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(small, 0, 0, w, h);
    this.guideTexture.needsUpdate = true;
  }

  /**
   * Computes live match percentage (0..100) by comparing the current offscreen
   * shadow buffer against the target silhouette mask using a tuned blend of
   * exact Dice and 1px soft-halo Dice similarity so delicate silhouettes feel
   * responsive and fair without false locks.
   */
  public computeMatchPercent(
    renderer: THREE.WebGLRenderer,
    puppetContainer: THREE.Object3D,
    currentLightY: number,
    obstacleContainer?: THREE.Object3D | null
  ): number {
    this.renderShadowBuffer(renderer, puppetContainer, currentLightY, obstacleContainer);

    let exactIntersection = 0;
    let haloHits = 0;
    let currentCount = 0;
    const total = BUFFER_RES * BUFFER_RES;

    for (let i = 0; i < total; i++) {
      const cur = this.pixelBuf[i * 4] < 128 ? 1 : 0;
      if (!cur) continue;
      currentCount++;
      if (this.targetMask[i]) {
        exactIntersection++;
      } else if (this.targetDilated[i]) {
        haloHits++;
      }
    }

    if (currentCount === 0) return -1;

    const denom = currentCount + this.targetPixelCount;
    const exactDice = (2 * exactIntersection) / denom;
    // Soft edge credit forgives sub-pixel / 1px quantization on thin legs, beaks, and plumes
    const softOverlap = Math.min(
      this.targetPixelCount,
      exactIntersection + haloHits * 0.58
    );
    const softDice = (2 * softOverlap) / denom;

    const blended = exactDice * 0.62 + softDice * 0.38;
    // Gentle precision curve: keeps low/mid matches honest, rewards close alignment smoothly
    const tuned = blended > 0.72
      ? 0.72 + ((blended - 0.72) / 0.28) * 0.28 * (1.06 - 0.06 * ((blended - 0.72) / 0.28))
      : blended;

    return Math.max(0, Math.min(100, tuned * 100));
  }

  public dispose(): void {
    this.targetRT.dispose();
    this.blackMat.dispose();
    this.guideTexture.dispose();
  }
}
