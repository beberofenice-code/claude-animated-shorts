// Three.js 3D container for a high-DPI 2D outlined character rig.
// Smoothly faces the camera on the Y axis (upright cylindrical billboard) while casting
// REAL anatomically-accurate 3D shadows onto floors, beds, cars, and walls via a
// light-aligned alpha-tested depth shadow caster + subtle contact shadow.
import * as THREE from "three";
import { renderCharacterCanvas } from "./characterCanvas";
import { CharacterAppearance, CharacterFrameState, RIG_METRICS as M } from "./types";

const STANDING_DESIGN_HEIGHT = 755; // design px from crown to sole for a 1.78m adult

/** Soft radial contact shadow texture placed directly under standing feet. */
let sharedContactTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedContactTex) return sharedContactTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, "rgba(0,0,0,0.48)");
  grad.addColorStop(0.55, "rgba(0,0,0,0.22)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  sharedContactTex = new THREE.CanvasTexture(c);
  sharedContactTex.needsUpdate = true;
  return sharedContactTex;
}

export class CharacterRig2D {
  readonly group = new THREE.Group();
  readonly appearance: CharacterAppearance;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private texture: THREE.CanvasTexture;
  private cardMesh: THREE.Mesh;
  private shadowProxy: THREE.Mesh;
  private contactBlob: THREE.Mesh;
  private depthMat: THREE.MeshDepthMaterial;
  private cardMat: THREE.MeshBasicMaterial;
  private worldPerDesignPx: number;
  private worldW: number;
  private worldH: number;
  private lastKey = "";
  /** When false the rig casts no 3D shadow and drops its contact blob (supernatural "wrong shadow" beats). */
  castsShadows = true;

  /** Fade the whole card (dissolving into smoke). 1 = normal opaque cutout. */
  setOpacity(o: number): this {
    const op = Math.max(0, Math.min(1, o));
    const fading = op < 0.999;
    if (fading !== this.cardMat.transparent) {
      this.cardMat.transparent = fading;
      this.cardMat.alphaTest = fading ? 0.02 : 0.42;
      this.cardMat.alphaToCoverage = !fading;
      this.cardMat.depthWrite = !fading;
      this.cardMat.needsUpdate = true;
    }
    this.cardMat.opacity = op;
    this.group.visible = op > 0.005;
    return this;
  }

  /** World size [width, height] of the card plane in meters. */
  get cardSize(): [number, number] {
    return [this.worldW, this.worldH];
  }

  /** Texture V coordinate (0 = bottom) of the feet/anchor line on the card. */
  get feetV(): number {
    return 0.5 - this.cardMesh.position.y / this.worldH;
  }

  /** Live canvas texture of the 2D card (e.g. to build a custom silhouette decal). */
  get cardTexture(): THREE.CanvasTexture {
    return this.texture;
  }

  constructor(appearance: CharacterAppearance) {
    this.appearance = appearance;
    this.group.name = `char_${appearance.id}`;

    const heightM = appearance.heightMeters ?? 1.78;
    this.worldPerDesignPx = heightM / STANDING_DESIGN_HEIGHT;
    this.worldW = M.CANVAS_W * this.worldPerDesignPx;
    this.worldH = M.CANVAS_H * this.worldPerDesignPx;

    this.canvas = document.createElement("canvas");
    this.canvas.width = M.CANVAS_W;
    this.canvas.height = M.CANVAS_H;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("CharacterRig2D: failed to obtain 2D canvas context");
    this.ctx = ctx;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = true;

    const geo = new THREE.PlaneGeometry(this.worldW, this.worldH);

    // Main visible high-DPI 2D card: opaque alphaTest cutout writes exact silhouette depth
    // into the EffectComposer depth buffer so Thin-Lens Bokeh DOF keeps characters razor sharp.
    // Slight linear gain (~1.08) keeps white faces luminous under ACES Filmic while staying
    // strictly below the selective Bloom threshold (>= 1.18) so faces never bloom!
    this.cardMat = new THREE.MeshBasicMaterial({
      map: this.texture,
      color: new THREE.Color(1.08, 1.08, 1.08),
      transparent: false,
      alphaTest: 0.42,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
    });

    // Exact silhouette depth material so Three.js shadow maps cast a true character shadow
    this.depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.texture,
      alphaTest: 0.42,
    });

    this.cardMesh = new THREE.Mesh(geo, this.cardMat);
    this.cardMesh.castShadow = true;
    this.cardMesh.receiveShadow = false;
    this.cardMesh.customDepthMaterial = this.depthMat;
    this.cardMesh.renderOrder = 2;
    this.group.add(this.cardMesh);

    // Light-aligned invisible shadow proxy: writes nothing to main color/depth buffers,
    // but casts a full-width anatomically accurate 3D shadow in Three.js shadow passes!
    const proxyMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.shadowProxy = new THREE.Mesh(geo, proxyMat);
    this.shadowProxy.castShadow = true;
    this.shadowProxy.receiveShadow = false;
    this.shadowProxy.customDepthMaterial = this.depthMat;
    this.shadowProxy.renderOrder = -10;
    this.group.add(this.shadowProxy);

    // Subtle soft contact shadow right under standing feet
    const blobMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.contactBlob = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.46), blobMat);
    this.contactBlob.rotation.x = -Math.PI / 2;
    this.contactBlob.position.y = 0.008;
    this.contactBlob.renderOrder = 1;
    this.group.add(this.contactBlob);
  }

  /** Set world anchor position (sole center for standing, seat edge for sitting). */
  setPosition(x: number, y: number, z: number): this {
    this.group.position.set(x, y, z);
    return this;
  }

  /**
   * Update 2D canvas art, billboard orientation toward camera, and shadow-proxy alignment toward key light.
   * @param camera Active Three.js camera
   * @param state Frame animation/pose/expression/lighting state
   * @param keyLightPos Optional world-space position of the primary shadow-casting directional light
   * @param yawBias Optional subtle yaw turn in radians (e.g. turning slightly toward a partner)
   */
  update(
    camera: THREE.Camera,
    state: CharacterFrameState,
    keyLightPos?: THREE.Vector3,
    yawBias = 0
  ) {
    // 1. Redraw high-DPI 2D canvas only when quantized state changes
    const q = (v: number | undefined, step = 10) => Math.round((v ?? 0) * step);
    const key = [
      state.pose,
      state.upperPose ?? "",
      state.heldProp ?? "none",
      state.expression,
      state.phoneme ?? "rest",
      state.facing ?? 0,
      q(state.lookX, 20),
      q(state.lookY, 20),
      state.blink ? 1 : 0,
      q(state.walkPhase, 40),
      state.gestureSide ?? 1,
      q(state.headTiltDeg, 4),
      q(state.torsoLeanDeg, 4),
      q(state.breathOffset, 4),
      q(state.browBounce, 10),
      state.anchorMode ?? "feet",
      state.backView ? 1 : 0,
      q(state.palmMark, 20),
      q(state.light.lightAngleDeg, 1),
      state.light.shadowColor,
      q(state.light.headShadeStrength, 20),
      q(state.light.torsoShadeStrength, 20),
      state.light.rimColor ?? "",
      q(state.light.rimStrength, 20),
      state.light.ambientTint ?? "",
      q(state.light.ambientBlend, 20),
    ].join("|");

    if (key !== this.lastKey) {
      this.lastKey = key;
      const { anchorY } = renderCharacterCanvas(this.ctx, this.appearance, state);
      this.texture.needsUpdate = true;

      // Shift plane vertically so design pixel `anchorY` sits cleanly at local y = 0
      const offsetDesignY = anchorY - M.CANVAS_H * 0.5;
      const planeCenterY = offsetDesignY * this.worldPerDesignPx;
      this.cardMesh.position.y = planeCenterY;
      this.shadowProxy.position.y = planeCenterY;
    }

    // 2. Cylindrical billboard facing smoothly toward camera (never tilts backward when camera pitches)
    const camPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);
    const dx = camPos.x - this.group.position.x;
    const dz = camPos.z - this.group.position.z;
    const camYaw = Math.atan2(dx, dz) + yawBias;
    this.cardMesh.rotation.set(0, camYaw, 0);

    // 3. Orient invisible shadow caster toward the directional key light so 3D shadows stay full-bodied
    if (keyLightPos) {
      const lx = keyLightPos.x - this.group.position.x;
      const lz = keyLightPos.z - this.group.position.z;
      const lightYaw = Math.atan2(lx, lz);
      this.shadowProxy.rotation.set(0, lightYaw, 0);
      this.shadowProxy.visible = true;
      // Avoid double shadow if light is nearly aligned with camera
      const yawDiff = Math.abs(Math.atan2(Math.sin(lightYaw - camYaw), Math.cos(lightYaw - camYaw)));
      this.cardMesh.castShadow = yawDiff < 0.35;
    } else {
      this.shadowProxy.visible = false;
      this.cardMesh.castShadow = true;
    }

    // Contact shadow only when standing on ground
    const isSitting = state.pose === "sitting_bent_knees" || state.anchorMode === "seat";
    this.contactBlob.visible = !isSitting;
    if (!this.castsShadows) {
      this.shadowProxy.visible = false;
      this.cardMesh.castShadow = false;
      this.contactBlob.visible = false;
    }
  }

  dispose() {
    this.cardMesh.geometry.dispose();
    this.cardMat.dispose();
    this.depthMat.dispose();
    (this.shadowProxy.material as THREE.Material).dispose();
    this.contactBlob.geometry.dispose();
    (this.contactBlob.material as THREE.Material).dispose();
    this.texture.dispose();
  }
}
