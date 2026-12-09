// Per-scene runtimes: build world + cast once, then pose/animate every frame.
import * as THREE from "three";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { CrowdCards, CrowdInstance } from "../../characters/CrowdCards";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import {
  CharacterAppearance,
  CharacterFrameState,
  DialogueBeat,
  ExpressionName,
  HeldPropKind,
  LightShading2D,
  PoseName,
  WordTiming,
} from "../../characters/types";
import {
  ALEXANDER,
  CAMBYSES,
  DARIUS,
  HUNTER_A,
  HUNTER_B,
  KAPER,
  PETUBASTIS,
  PRIEST,
  REBEL_VARIANTS,
  SCRIBE,
  SOLDIER_BUDDY,
  SOLDIER_HERO,
  SOLDIER_VARIANTS,
} from "./cast";
import { FPS, HERO_FILE, HERO_RANK, MARCH, marchPos, StoryShot, wordFrame, wordsBetween } from "./story";
import { buildWorld, duneHeight, LightPreset, OASIS_SEAT_Y, stormAmount, sunDirection, WorldBuilt } from "./world";

export interface SceneRuntime {
  world: WorldBuilt;
  root: THREE.Group;
  update: (frame: number, shot: StoryShot, cam: THREE.PerspectiveCamera) => void;
  dispose: () => void;
}

/** 2D card shading from the preset, with the light angle taken from the sun as seen by the camera. */
export function cardLight(p: LightPreset, cam: THREE.Camera, extra: Partial<LightShading2D> = {}): LightShading2D {
  const v = sunDirection(p).transformDirection(cam.matrixWorldInverse);
  const ang = (Math.atan2(-v.y, v.x) * 180) / Math.PI;
  // backlit sun (behind the cards) -> stronger rim, softer front
  return {
    lightAngleDeg: ang,
    litColor: p.card.litColor,
    shadowColor: p.card.shadowColor,
    headShadeStrength: p.card.headShade,
    torsoShadeStrength: p.card.torsoShade,
    rimColor: p.card.rimColor,
    rimStrength: p.card.rimStrength,
    ambientTint: p.card.ambientTint,
    ambientBlend: p.card.ambientBlend,
    ...extra,
  };
}

interface AnimOpts {
  seed: number;
  pose: PoseName;
  upperPose?: PoseName;
  expression: ExpressionName;
  heldProp?: HeldPropKind;
  facing?: -1 | 0 | 1;
  gestureSide?: -1 | 1;
  lookX?: number;
  lookY?: number;
  tilt?: number;
  lean?: number;
  beats?: DialogueBeat[];
  lip?: WordTiming[];
  walkPhase?: number;
  anchorMode?: "feet" | "seat";
}

function animState(frame: number, light: LightShading2D, o: AnimOpts): CharacterFrameState {
  const a = evaluateMicroAnim(frame, FPS, {
    seed: o.seed,
    words: o.lip && o.lip.length ? o.lip : undefined,
    beats: o.beats,
    baseHeadTiltDeg: o.tilt ?? 0,
    baseTorsoLeanDeg: o.lean ?? 0,
  });
  return {
    pose: o.pose,
    upperPose: o.upperPose,
    heldProp: o.heldProp ?? "none",
    expression: a.expressionOverride ?? o.expression,
    phoneme: o.lip && o.lip.length ? a.phoneme : "rest",
    facing: o.facing ?? 0,
    lookX: o.lookX ?? 0,
    lookY: o.lookY ?? 0,
    gestureSide: o.gestureSide,
    headTiltDeg: a.headTiltDeg,
    torsoLeanDeg: a.torsoLeanDeg,
    breathOffset: a.breathOffset,
    browBounce: a.browBounce,
    blink: a.blink,
    walkPhase: o.walkPhase,
    anchorMode: o.anchorMode,
    light,
  };
}

/** The expression in force at `frame` from a list of [frame, expression] switches. */
function exprAt(frame: number, list: Array<[number, ExpressionName]>): ExpressionName {
  let e = list[0][1];
  for (const [f, x] of list) if (frame >= f) e = x;
  return e;
}

function rig(app: CharacterAppearance, x: number, y: number, z: number) {
  return new CharacterRig2D(app).setPosition(x, y, z);
}

// ---------------------------------------------------------------------------------------------
export function buildScene(key: string, shot: StoryShot): SceneRuntime {
  const world = buildWorld(shot.world, shot.light);
  const root = new THREE.Group();
  root.add(world.group);
  const rigs: CharacterRig2D[] = [];
  const crowds: CrowdCards[] = [];
  const addRig = (r: CharacterRig2D) => {
    rigs.push(r);
    root.add(r.group);
    return r;
  };
  const addCrowd = (c: CrowdCards) => {
    crowds.push(c);
    root.add(c.group);
    return c;
  };
  const P = world.preset;
  let update: SceneRuntime["update"] = () => {};

  if (key === "march_day") {
    const inst: CrowdInstance[] = [];
    for (let r = 0; r < MARCH.ranks; r++) {
      for (let f = 0; f < MARCH.files; f++) {
        if (r === HERO_RANK && f === HERO_FILE) continue;
        inst.push({ x: 0, z: 0, variant: (r * 3 + f * 2 + (r % 2)) % 4, scale: 0.95 + ((r * 7 + f * 3) % 5) * 0.025 });
      }
    }
    const crowd = addCrowd(new CrowdCards(SOLDIER_VARIANTS, inst, { res: 0.5 }));
    const rankOf: Array<[number, number]> = [];
    for (let r = 0; r < MARCH.ranks; r++) for (let f = 0; f < MARCH.files; f++) if (!(r === HERO_RANK && f === HERO_FILE)) rankOf.push([r, f]);
    const hero = addRig(rig(SOLDIER_HERO, 0, 0, 0));
    update = (frame, s, cam) => {
      const L = cardLight(P, cam);
      crowd.place((i) => {
        const [r, f] = rankOf[i];
        const p = marchPos(r, f, frame);
        return [p[0], duneHeight(p[0], p[2], 28, 7, "march".length * 1.7), p[2]];
      });
      crowd.update(cam, (v) =>
        animState(frame, L, {
          seed: 3 + v * 5,
          pose: "walk_stride",
          upperPose: v % 2 ? "two_hand_hold_prop" : undefined,
          heldProp: v % 2 ? "spear" : "none",
          expression: v === 2 ? "worried_grimace" : "deadpan_half_lid",
          facing: 1,
          walkPhase: (frame / FPS + v * 0.27) % 1,
        })
      );
      const hp = marchPos(HERO_RANK, HERO_FILE, frame);
      hero.setPosition(hp[0], 0, hp[2]);
      hero.update(
        cam,
        animState(frame, L, {
          seed: 41,
          pose: "walk_stride",
          upperPose: "two_hand_hold_prop",
          heldProp: "spear",
          expression: s.id === 7 ? exprAt(frame, [[337, "worried_grimace"], [372, "deadpan_half_lid"]]) : "deadpan_half_lid",
          facing: 1,
          lookX: 0.3,
          walkPhase: (frame / FPS + 0.13) % 1,
          beats: [
            { frame: 340, headTiltDeg: -12, torsoLeanDeg: 6 },
            { frame: 372, headTiltDeg: 8, torsoLeanDeg: 8 },
          ],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "camp_day") {
    const king = addRig(rig(CAMBYSES, -0.4, 0, 0.4));
    const sold = addRig(rig(SOLDIER_HERO, 0.6, 0, 0.75));
    const inst: CrowdInstance[] = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) inst.push({ x: 1.6 + c * 1.05 + (r % 2) * 0.45, z: -3.2 - r * 1.3, variant: (r + c) % 4 });
    const army = addCrowd(new CrowdCards(SOLDIER_VARIANTS, inst));
    const burn = wordFrame("burn");
    const lip = wordsBetween(239, 337);
    update = (frame, s, cam) => {
      const L = cardLight(P, cam);
      army.update(cam, (v) =>
        animState(frame, L, {
          seed: 7 + v * 3,
          pose: "idle_relaxed",
          upperPose: "two_hand_hold_prop",
          heldProp: "spear",
          expression: frame >= burn ? (v % 2 ? "surprised_wide" : "worried_grimace") : "deadpan_half_lid",
          facing: -1,
        })
      );
      king.update(
        cam,
        animState(frame, L, {
          seed: 11,
          pose: s.id === 5 ? "point_or_present" : "hand_on_hip",
          gestureSide: 1,
          expression: s.id === 3 ? "deadpan_half_lid" : s.id === 4 ? exprAt(frame, [[187, "skeptical_smirk"], [214, "angry_furrow"]]) : "angry_furrow",
          facing: 1,
          lookX: 0.4,
          lip: s.id === 5 ? lip : undefined,
          tilt: -4,
          beats: [
            { frame: 192, headTiltDeg: -14, torsoLeanDeg: -3 },
            { frame: 216, headTiltDeg: 10, torsoLeanDeg: 4 },
            { frame: 268, headTiltDeg: -16, torsoLeanDeg: 8 },
          ],
        }),
        world.keyLightPos
      );
      sold.update(
        cam,
        animState(frame, L, {
          seed: 19,
          pose: "two_hand_hold_prop",
          heldProp: "torch",
          expression: frame >= burn ? "surprised_wide" : "deadpan_half_lid",
          facing: -1,
          lookX: -0.4,
          beats: [{ frame: burn + 1, headTiltDeg: 14, torsoLeanDeg: -7 }],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "oracle_day") {
    const pr = addRig(rig(PRIEST, 0.35, 0, -1.3));
    const pr2 = addRig(rig({ ...PRIEST, id: "priest2", outfitSecondary: "#c8402a", heightMeters: 1.64 }, -1.05, 0, -1.8));
    const lucky = wordFrame("luckily");
    update = (frame, s, cam) => {
      const L = cardLight(P, cam);
      pr.update(
        cam,
        animState(frame, L, {
          seed: 23,
          pose: s.id === 11 ? "hand_on_hip" : "idle_relaxed",
          gestureSide: 1,
          expression: s.id === 11 ? exprAt(frame, [[588, "warm_smile"], [lucky + 22, "happy_mustache_laugh"]]) : "deadpan_half_lid",
          facing: s.id === 11 ? -1 : 0,
          beats: [{ frame: lucky + 20, headTiltDeg: 14, torsoLeanDeg: -5 }],
        }),
        world.keyLightPos
      );
      pr2.update(
        cam,
        animState(frame, L, {
          seed: 29,
          pose: "two_hand_hold_prop",
          heldProp: "scroll",
          expression: s.id === 11 ? "warm_smile" : "deadpan_half_lid",
          facing: 1,
          beats: [{ frame: lucky + 26, headTiltDeg: -12, torsoLeanDeg: 4 }],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "oracle_golden") {
    const pr = addRig(rig(PRIEST, 0.5, 0, -1.15));
    const alex = addRig(rig(ALEXANDER, -0.7, 0, -0.6));
    const lip = wordsBetween(1358, 1427);
    const god = wordFrame("god");
    const conq = wordFrame("conquered");
    update = (frame, s, cam) => {
      const L = cardLight(P, cam);
      pr.update(
        cam,
        animState(frame, L, {
          seed: 31,
          pose: s.id === 21 ? "point_or_present" : "idle_relaxed",
          gestureSide: -1,
          expression: s.id === 21 ? "warm_smile" : "deadpan_half_lid",
          facing: -1,
          lip: s.id === 21 ? lip : undefined,
          beats: [{ frame: god - 4, headTiltDeg: -14, torsoLeanDeg: -6 }],
        }),
        world.keyLightPos
      );
      alex.update(
        cam,
        animState(frame, L, {
          seed: 37,
          pose: s.id === 22 ? "point_or_present" : "hand_on_hip",
          gestureSide: s.id === 22 ? 1 : -1,
          heldProp: s.id === 22 ? "crown_held" : "none",
          expression:
            s.id === 20
              ? "deadpan_half_lid"
              : s.id === 21
              ? exprAt(frame, [[1358, "skeptical_smirk"], [god - 2, "starry_excited_grin"]])
              : exprAt(frame, [[1427, "starry_excited_grin"], [conq, "happy_mustache_laugh"]]),
          facing: 1,
          lookX: 0.3,
          beats: [
            { frame: god - 1, headTiltDeg: 16, torsoLeanDeg: 6 },
            { frame: conq, headTiltDeg: -14, torsoLeanDeg: 8 },
          ],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "oasis") {
    const hero = addRig(rig(SOLDIER_HERO, -0.55, OASIS_SEAT_Y, 0.2));
    const buddy = addRig(rig(SOLDIER_BUDDY, 0.85, OASIS_SEAT_Y, -0.1));
    const sitInst: CrowdInstance[] = [
      { x: -1.9, y: OASIS_SEAT_Y, z: -1.25, variant: 1 },
      { x: 2.0, y: OASIS_SEAT_Y, z: -1.55, variant: 2 },
      { x: 0.2, y: OASIS_SEAT_Y, z: -2.35, variant: 3 },
    ];
    const sitters = addCrowd(new CrowdCards(SOLDIER_VARIANTS, sitInst));
    const standInst: CrowdInstance[] = [
      { x: -3.6, z: -3.2, variant: 0 },
      { x: 5.4, z: -2.6, variant: 2 },
      { x: -1.2, z: -4.6, variant: 3 },
      { x: 1.4, z: -3.8, variant: 1 },
    ];
    const standers = addCrowd(new CrowdCards(SOLDIER_VARIANTS, standInst));
    const lunch = wordFrame("lunch");
    const rises = wordFrame("rises");
    const buries = wordFrame("buries");
    update = (frame, s, cam) => {
      const st = stormAmount(frame);
      const base = cardLight(P, cam);
      const L: LightShading2D = {
        ...base,
        ambientTint: st > 0 ? "#a8703c" : base.ambientTint,
        ambientBlend: THREE.MathUtils.lerp(base.ambientBlend ?? 0.03, 0.34, st),
        rimStrength: THREE.MathUtils.lerp(base.rimStrength ?? 0.2, 0.05, st),
      };
      const tint = THREE.MathUtils.lerp(P.card.tint, 0.82, st);
      // burial: everyone sinks into the sand during "buries every last man"
      const sink = THREE.MathUtils.smoothstep(frame, buries, buries + 44) * 1.9;
      [hero, buddy].forEach((r) => r.setCardTint(tint, tint * 0.97, tint * 0.9));
      hero.setPosition(-0.55, OASIS_SEAT_Y - sink, 0.2);
      buddy.setPosition(0.85, OASIS_SEAT_Y - sink * 1.05, -0.1);
      sitters.place((i, inst) => [inst.x, (inst.y ?? 0) - sink * (1 + i * 0.05), inst.z]);
      standers.place((i, inst) => [inst.x, -sink * 1.1, inst.z]);
      const sitState = (v: number, seed: number) =>
        animState(frame, L, {
          seed,
          pose: "sitting_bent_knees",
          upperPose: "two_hand_hold_prop",
          heldProp: "flatbread",
          anchorMode: "seat",
          expression: frame >= rises ? "worried_grimace" : frame >= lunch ? "happy_mustache_laugh" : "warm_smile",
          facing: v % 2 ? -1 : 1,
        });
      sitters.update(cam, (v) => sitState(v, 50 + v));
      standers.update(cam, (v) =>
        animState(frame, L, {
          seed: 60 + v,
          pose: "idle_relaxed",
          upperPose: "two_hand_hold_prop",
          heldProp: "spear",
          expression: frame >= rises ? "surprised_wide" : "deadpan_half_lid",
          facing: v % 2 ? -1 : 1,
        })
      );
      hero.update(
        cam,
        animState(frame, L, {
          seed: 41,
          pose: "sitting_bent_knees",
          upperPose: "two_hand_hold_prop",
          heldProp: "flatbread",
          anchorMode: "seat",
          expression: exprAt(frame, [
            [392, "warm_smile"],
            [lunch, "happy_mustache_laugh"],
            [470, "deadpan_half_lid"],
            [rises, "surprised_wide"],
            [buries - 6, "worried_grimace"],
          ]),
          facing: 1,
          lookX: frame >= 470 ? -0.6 : 0.3,
          lookY: frame >= 470 && frame < buries ? -0.3 : 0,
          beats: [
            { frame: lunch, headTiltDeg: 14, torsoLeanDeg: 4 },
            { frame: 474, headTiltDeg: -6, torsoLeanDeg: 0 },
            { frame: rises, headTiltDeg: -16, torsoLeanDeg: -8 },
          ],
        }),
        world.keyLightPos
      );
      buddy.update(
        cam,
        animState(frame, L, {
          seed: 43,
          pose: "sitting_bent_knees",
          upperPose: "two_hand_hold_prop",
          heldProp: "flatbread",
          anchorMode: "seat",
          expression: exprAt(frame, [
            [392, "deadpan_half_lid"],
            [lunch, "happy_mustache_laugh"],
            [rises + 4, "worried_grimace"],
          ]),
          facing: -1,
          beats: [{ frame: lunch + 3, headTiltDeg: -12, torsoLeanDeg: -4 }],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "dig") {
    const kaper = addRig(rig(KAPER, -0.6, 0, 0.6));
    const lip = wordsBetween(720, 802);
    const found = wordFrame("found");
    update = (frame, s, cam) => {
      const L = cardLight(P, cam);
      if (s.id === 14) kaper.setPosition(0.85, 0, -0.9);
      else kaper.setPosition(0.3, 0, 1.0);
      kaper.update(
        cam,
        animState(frame, L, {
          seed: 47,
          pose: s.id === 14 ? "two_hand_hold_prop" : "point_or_present",
          heldProp: s.id === 14 ? "brush" : "none",
          gestureSide: 1,
          expression: s.id === 14 ? exprAt(frame, [[802, "deadpan_half_lid"], [found, "starry_excited_grin"]]) : "skeptical_smirk",
          facing: s.id === 14 ? 0 : 1,
          lookY: s.id === 14 && frame < found ? 0.5 : 0,
          lip: s.id === 13 ? lip : undefined,
          tilt: 6,
          beats: [
            { frame: 726, headTiltDeg: -12, torsoLeanDeg: -4 },
            { frame: 776, headTiltDeg: 14, torsoLeanDeg: 5 },
            { frame: found, headTiltDeg: -16, torsoLeanDeg: -6 },
          ],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "rebel") {
    const pb = addRig(rig(PETUBASTIS, 0.3, 0, -0.6));
    const guards = addCrowd(
      new CrowdCards(REBEL_VARIANTS, [
        { x: -1.7, z: -1.5, variant: 0 },
        { x: 2.4, z: -1.4, variant: 1, flip: true },
      ])
    );
    const temple = wordFrame("temple");
    update = (frame, s, cam) => {
      const L = cardLight(P, cam, { rimColor: "#ff9a40", rimStrength: 0.75 });
      pb.setCardTint(0.98, 0.95, 0.92);
      guards.update(cam, (v) =>
        animState(frame, L, {
          seed: 70 + v,
          pose: "two_hand_hold_prop",
          heldProp: "spear",
          expression: "angry_furrow",
          facing: v ? -1 : 1,
        })
      );
      pb.update(
        cam,
        animState(frame, L, {
          seed: 53,
          pose: "point_or_present",
          gestureSide: 1,
          expression: exprAt(frame, [[892, "starry_excited_grin"], [temple, "skeptical_smirk"]]),
          facing: 1,
          lookX: 0.5,
          beats: [
            { frame: 896, headTiltDeg: 14, torsoLeanDeg: -5 },
            { frame: temple, headTiltDeg: -12, torsoLeanDeg: 4 },
          ],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "ambush") {
    const hero = addRig(rig(SOLDIER_HERO, -0.6, 0, 0.6));
    const persians = addCrowd(
      new CrowdCards(SOLDIER_VARIANTS, [
        { x: -1.5, z: -0.3, variant: 1 },
        { x: -2.3, z: 0.7, variant: 2 },
        { x: -3.1, z: -0.1, variant: 3 },
        { x: -1.4, z: 1.6, variant: 0 },
      ])
    );
    const rebelInst: CrowdInstance[] = [
      { x: 0.2, z: -2.6, variant: 0 },
      { x: 0.9, z: -2.95, variant: 1 },
      { x: 1.6, z: -2.55, variant: 2 },
      { x: 2.3, z: -3.0, variant: 0 },
      { x: 3.0, z: -2.6, variant: 1 },
    ];
    const rebels = addCrowd(new CrowdCards(REBEL_VARIANTS, rebelInst));
    const rebelsW = wordFrame("rebels");
    const amb = wordFrame("ambushed");
    update = (frame, s, cam) => {
      const L = cardLight(P, cam);
      const walking = frame < amb;
      const dx = (Math.min(frame, amb) - 966) / FPS * 0.7;
      hero.setPosition(-0.6 + dx, 0, 0.6);
      persians.place((i, inst) => [inst.x + dx, 0, inst.z]);
      rebels.place((i, inst) => {
        const t0 = rebelsW - 6 + i * 3;
        const u = THREE.MathUtils.clamp((frame - t0) / 9, 0, 1);
        const pop = u <= 0 ? 0 : 1 - Math.exp(-6 * u) * Math.cos(9 * u);
        return [inst.x, -1.9 + pop * 1.9, inst.z];
      });
      rebels.update(cam, (v) =>
        animState(frame, L, {
          seed: 80 + v,
          pose: "point_or_present",
          gestureSide: -1,
          heldProp: "spear",
          expression: v === 1 ? "happy_mustache_laugh" : "angry_furrow",
          facing: -1,
        })
      );
      persians.update(cam, (v) =>
        animState(frame, L, {
          seed: 90 + v,
          pose: walking ? "walk_stride" : "idle_relaxed",
          expression: walking ? "deadpan_half_lid" : "surprised_wide",
          facing: 1,
          walkPhase: (frame / FPS * 0.55 + v * 0.3) % 1,
        })
      );
      hero.update(
        cam,
        animState(frame, L, {
          seed: 41,
          pose: walking ? "walk_stride" : "two_hand_hold_prop",
          heldProp: walking ? "none" : "spear",
          expression: walking ? (frame >= rebelsW ? "surprised_wide" : "deadpan_half_lid") : "worried_grimace",
          facing: 1,
          lookX: 0.6,
          walkPhase: (frame / FPS * 0.55) % 1,
          beats: [{ frame: amb, headTiltDeg: -16, torsoLeanDeg: -9 }],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "palace") {
    const darius = addRig(rig(DARIUS, -0.45, 0.3, -0.9));
    const scribe = addRig(rig(SCRIBE, 0.55, 0, 0.2));
    const lip = wordsBetween(1043, 1084);
    const like = wordFrame("like");
    const traffic = wordFrame("traffic");
    update = (frame, s, cam) => {
      const L = cardLight(P, cam);
      darius.update(
        cam,
        animState(frame, L, {
          seed: 59,
          pose: frame < like ? "point_or_present" : "hand_on_hip",
          gestureSide: -1,
          expression: exprAt(frame, [[1043, "deadpan_half_lid"], [like, "warm_smile"]]),
          facing: 1,
          lookX: frame < like ? -0.5 : 0.4,
          lookY: frame < like ? -0.6 : 0,
          lip,
          beats: [
            { frame: 1050, headTiltDeg: -14, torsoLeanDeg: -5 },
            { frame: like + 2, headTiltDeg: 12, torsoLeanDeg: 3 },
          ],
        }),
        world.keyLightPos
      );
      scribe.update(
        cam,
        animState(frame, L, {
          seed: 61,
          pose: "two_hand_hold_prop",
          heldProp: "scroll",
          expression: exprAt(frame, [[1043, "deadpan_half_lid"], [like, "skeptical_smirk"], [traffic, "deadpan_half_lid"]]),
          facing: -1,
          lookX: -0.5,
          beats: [
            { frame: like + 6, headTiltDeg: 14, torsoLeanDeg: -4 },
            { frame: traffic, headTiltDeg: -10, torsoLeanDeg: 3 },
          ],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "hunt") {
    const a = addRig(rig(HUNTER_A, -0.8, 0, -0.4));
    const b = addRig(rig(HUNTER_B, 1.35, 0, -1.0));
    const bones = wordFrame("bones");
    const nothing = wordFrame("nothing");
    update = (frame, s, cam) => {
      const L = cardLight(P, cam);
      const walk = s.id === 18;
      const dx = walk ? ((frame - 1144) / FPS) * 0.45 : 0;
      a.setPosition(walk ? -0.8 + dx : -0.5, 0, -0.4);
      b.setPosition(walk ? 1.35 : 0.7, 0, -1.0);
      a.update(
        cam,
        animState(frame, L, {
          seed: 67,
          pose: walk ? "walk_stride" : "hand_on_hip",
          upperPose: "hand_on_hip",
          gestureSide: -1,
          heldProp: "metal_detector",
          expression: exprAt(frame, [[1144, "starry_excited_grin"], [bones, "starry_excited_grin"], [nothing, "worried_grimace"]]),
          facing: 1,
          lookY: 0.4,
          walkPhase: ((frame / FPS) * 0.45) % 1,
          beats: [{ frame: nothing, headTiltDeg: 14, torsoLeanDeg: 4 }],
        }),
        world.keyLightPos
      );
      b.update(
        cam,
        animState(frame, L, {
          seed: 71,
          pose: "two_hand_hold_prop",
          heldProp: "bone",
          expression: exprAt(frame, [[1144, "happy_mustache_laugh"], [nothing, "deadpan_half_lid"]]),
          facing: -1,
          beats: [{ frame: nothing + 3, headTiltDeg: -15, torsoLeanDeg: -5 }],
        }),
        world.keyLightPos
      );
    };
  }

  if (key === "buried") {
    update = () => {};
  }

  return {
    world,
    root,
    update: (frame, s, cam) => {
      world.update(frame, cam);
      update(frame, s, cam);
    },
    dispose: () => {
      rigs.forEach((r) => r.dispose());
      crowds.forEach((c) => c.dispose());
      world.dispose();
    },
  };
}
