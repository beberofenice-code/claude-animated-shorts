// Post-processing stack for the 2D-in-3D pipeline:
//   1. Thin-lens Bokeh Depth of Field (two-pass deterministic gather: crisp foreground characters, softly blurred 3D BG & near FG)
//   2. Selective HDR Bloom (glows on hex LED ceiling lights, window beams, lanterns, gold piles; white faces never bloom)
//   3. ACES Filmic Tone Mapping
//   4. Subtle cinematic vignette
// STRICT VISUAL SPLIT: ZERO InkPass or 3D world outline effects.
import React, { useEffect, useMemo } from "react";
import { EffectComposer } from "@react-three/postprocessing";
import {
  BlendFunction,
  BloomEffect,
  Effect,
  EffectAttribute,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { Uniform } from "three";

const LENS_BLUR_FRAG = /* glsl */ `
uniform float focus;      // focus distance along the camera view axis (m)
uniform float cInf;       // blur-disc radius (px @ 1280h) of background at infinity; 0 = off
uniform float nearScale;  // extra blur multiplier for foreground props closer than focus
uniform float maxCoC;     // clamp max disc radius (px @ 1280h)
#define GOLDEN 2.39996323

float cocAt(float d, float s) {
  float c = cInf * s * (1.0 - focus / max(d, 1e-3));
  if (c < 0.0) c *= nearScale;
  return clamp(c, -maxCoC * s, maxCoC * s);
}

float distAt(vec2 uv) {
  return -getViewZ(readDepth(uv));
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (cInf < 0.25) {
    outputColor = inputColor;
    return;
  }
  float s = resolution.y / 1280.0;
  float d0 = -getViewZ(depth);
  float r0 = abs(cocAt(d0, s));
  float R = r0 * SPREAD;

  vec3 acc = inputColor.rgb;
  float wsum = 1.0;

  if (R > 0.45) {
    for (int i = 0; i < TAPS; i++) {
      float rr = sqrt((float(i) + 0.5) / float(TAPS)) * R;
      float a = float(i) * GOLDEN + ROT;
      vec2 suv = clamp(uv + vec2(cos(a), sin(a)) * rr * texelSize, vec2(0.001), vec2(0.999));
      float ds = distAt(suv);
      float rs = abs(cocAt(ds, s)) * SPREAD;
      // Background pixels never bleed onto sharper foreground character silhouettes
      if (ds > d0) rs = min(rs, R);
      float w = clamp(rs - rr + 0.5, 0.0, 1.0);
      acc += texture2D(inputBuffer, suv).rgb * w;
      wsum += w;
    }
  }
  vec3 col = acc / wsum;

#if NEAR_TAPS > 0
  float M = maxCoC * s;
  vec3 fg = vec3(0.0);
  float fw = 0.0;
  float cov = 0.0;
  for (int i = 0; i < NEAR_TAPS; i++) {
    float rr = sqrt((float(i) + 0.5) / float(NEAR_TAPS)) * M;
    if (rr <= R) continue;
    float a = float(i) * GOLDEN + 1.0;
    vec2 suv = clamp(uv + vec2(cos(a), sin(a)) * rr * texelSize, vec2(0.001), vec2(0.999));
    float ds = distAt(suv);
    if (ds >= d0 * 0.97) continue;
    float rs = abs(cocAt(ds, s));
    float w = clamp(rs - rr + 0.5, 0.0, 1.0);
    fg += texture2D(inputBuffer, suv).rgb * w;
    fw += w;
    cov += w * (M * M) / max(rs * rs, 1.0);
  }
  if (fw > 0.0) {
    col = mix(col, fg / fw, clamp(cov / float(NEAR_TAPS), 0.0, 1.0));
  }
#endif

  outputColor = vec4(col, inputColor.a);
}
`;

interface BlurStage {
  taps: number;
  spread: number;
  nearTaps: number;
  rot: number;
}

const PRE_STAGE: BlurStage = { taps: 16, spread: 0.29, nearTaps: 0, rot: 0.61 };
const MAIN_STAGE: BlurStage = { taps: 64, spread: 0.96, nearTaps: 32, rot: 0.0 };

export class ThinLensBokehEffect extends Effect {
  constructor({
    maxCoC = 22,
    nearScale = 1.25,
    stage = MAIN_STAGE,
  }: { maxCoC?: number; nearScale?: number; stage?: BlurStage } = {}) {
    super("ThinLensBokehEffect", LENS_BLUR_FRAG, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      defines: new Map<string, string>([
        ["TAPS", String(stage.taps)],
        ["SPREAD", stage.spread.toFixed(4)],
        ["NEAR_TAPS", String(stage.nearTaps)],
        ["ROT", stage.rot.toFixed(4)],
      ]),
      uniforms: new Map<string, Uniform>([
        ["focus", new Uniform(5.0)],
        ["cInf", new Uniform(11.0)],
        ["nearScale", new Uniform(nearScale)],
        ["maxCoC", new Uniform(maxCoC)],
      ]),
    });
  }

  set focus(v: number) {
    this.uniforms.get("focus")!.value = v;
  }
  set cInf(v: number) {
    this.uniforms.get("cInf")!.value = v;
  }
}

/** Final colour grade: saturation + multiplicative tint (identity at saturation 1, tint white). */
class GradeEffect extends Effect {
  constructor() {
    super(
      "GradeEffect",
      /* glsl */ `uniform float uSat; uniform vec3 uTint;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
        float l = dot(inputColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        outputColor = vec4(mix(vec3(l), inputColor.rgb, uSat) * uTint, inputColor.a);
      }`,
      { uniforms: new Map<string, Uniform>([["uSat", new Uniform(1)], ["uTint", new Uniform([1, 1, 1])]]) }
    );
  }
  set sat(v: number) {
    (this.uniforms.get("uSat") as Uniform).value = v;
  }
  set tint(v: [number, number, number]) {
    (this.uniforms.get("uTint") as Uniform).value = v;
  }
}

export interface PostFXProps {
  /** Focus plane distance along camera view axis in meters. */
  focusDistance: number;
  /** Bokeh disc radius at infinity (px @ 720x1280). 0 = sharp everywhere; 9–16 = creamy cinematic bokeh. */
  bokehStrength: number;
  /** Selective HDR bloom intensity (default 0.65). */
  bloomIntensity?: number;
  /** Bloom luminance threshold (default 1.16 so white character faces never bloom). */
  bloomThreshold?: number;
  /** Bloom spread radius 0..1 (default 0.68). */
  bloomRadius?: number;
  /** Subtle edge vignette darkness (default 0.34). */
  vignetteDarkness?: number;
  /** Colour saturation after tone mapping (1 = untouched, 0.2 = drained memory-world). */
  saturation?: number;
  /** Multiplicative RGB tint after tone mapping. */
  tint?: [number, number, number];
}

export const CinematicPostFX: React.FC<PostFXProps> = ({
  focusDistance,
  bokehStrength,
  bloomIntensity = 0.68,
  bloomThreshold = 1.16,
  bloomRadius = 0.68,
  vignetteDarkness = 0.32,
  saturation = 1,
  tint = [1, 1, 1],
}) => {
  const fx = useMemo(() => {
    const pre = new ThinLensBokehEffect({ maxCoC: 24, nearScale: 1.3, stage: PRE_STAGE });
    const main = new ThinLensBokehEffect({ maxCoC: 24, nearScale: 1.3, stage: MAIN_STAGE });
    const bloom = new BloomEffect({
      blendFunction: BlendFunction.ADD,
      intensity: bloomIntensity,
      luminanceThreshold: bloomThreshold,
      luminanceSmoothing: 0.22,
      mipmapBlur: true,
      levels: 6,
      radius: bloomRadius,
    });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    const vignette = new VignetteEffect({ offset: 0.34, darkness: vignetteDarkness });
    const grade = new GradeEffect();
    return { pre, main, bloom, tone, vignette, grade };
  }, []);

  useEffect(() => {
    return () => {
      fx.pre.dispose();
      fx.main.dispose();
      fx.bloom.dispose();
      fx.tone.dispose();
      fx.vignette.dispose();
      fx.grade.dispose();
    };
  }, [fx]);

  // Synchronously update per-frame uniforms before EffectComposer renders
  fx.pre.focus = Math.max(0.3, focusDistance);
  fx.main.focus = Math.max(0.3, focusDistance);
  fx.pre.cInf = bokehStrength;
  fx.main.cInf = bokehStrength;
  fx.bloom.intensity = bloomIntensity;
  fx.bloom.luminanceMaterial.threshold = bloomThreshold;
  fx.vignette.darkness = vignetteDarkness;
  fx.grade.sat = saturation;
  fx.grade.tint = tint;

  return (
    <EffectComposer multisampling={4}>
      <primitive object={fx.pre} dispose={null} />
      <primitive object={fx.main} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.vignette} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  );
};
