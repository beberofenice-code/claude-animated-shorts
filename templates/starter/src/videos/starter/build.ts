// Modular 3D set builders for the Hybrid 2.5D starter template.
// Preserves Batch/lam/quad/boxGeo helpers while wiring detailed vehicles, reusable 3D cockpit,
// granular PBR highway roads (with toggleable wet_road), instanced grass tufts, painterly trees,
// stylized 3D clouds, diagonal rain streaks, and readable diegetic micro-props.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { HeroRig25D } from "./rig25d";
import { buildCarCockpit, buildDetailedCar, CockpitHandle, DetailedCarHandle } from "./vehicles";
import {
  addPainterlyTrees,
  addWetLightStreak,
  buildDeskFlipCalendar,
  buildFramedPhoto,
  buildHighwayRoad,
  buildInstancedGrass,
  buildRainStreaks,
  buildRoadSign,
  buildStylizedClouds,
  RainHandle,
} from "./env_props";
import type { SetId } from "./story";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

export const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u, v);

export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal));
    else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

export type BuiltSets = {
  groups: Record<SetId, THREE.Group>;
  dyn: {
    dayCar: DetailedCarHandle;
    dayDriver: HeroRig25D;
    dayPass: HeroRig25D;
    duskCar: DetailedCarHandle;
    duskOppCar: DetailedCarHandle;
    duskDriver: HeroRig25D;
    cockpit: CockpitHandle;
    rainDriver: HeroRig25D;
    rain: RainHandle;
    nightHero: HeroRig25D;
  };
};

export function buildAllSets(root: THREE.Object3D): BuiltSets {
  const groups = {} as Record<SetId, THREE.Group>;

  // 1) highway_day (daylight_vivid)
  const gDay = new THREE.Group();
  root.add(gDay);
  groups.highway_day = gDay;
  const lawnDay = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ color: "#4da33b", roughness: 0.94 })
  );
  lawnDay.rotation.x = -Math.PI / 2;
  lawnDay.position.y = -0.04;
  lawnDay.receiveShadow = true;
  lawnDay.layers.set(NOINK);
  gDay.add(lawnDay);
  gDay.add(buildHighwayRoad({ width: 14.2, length: 170, wet_road: false, guardrails: true, streetlamps: true, lampsLit: false }));
  gDay.add(buildInstancedGrass({ count: 900, xRange: [-28, 28], zRange: [-55, 24], excludeX: [-7.5, 7.5], y: -0.02, seed: 101 }));
  addPainterlyTrees(
    gDay,
    [
      [-11.8, -4, 1.25], [-15.2, -16, 1.55], [-12.4, -29, 1.38],
      [11.4, -6, 1.32], [14.8, -19, 1.52], [11.8, -33, 1.44],
      [-10.8, 10, 1.15], [11.6, 11, 1.22],
    ],
    "daylight_vivid"
  );
  gDay.add(
    buildStylizedClouds("daylight_vivid", [
      [-18, 22, -78, 3.6], [16, 28, -94, 4.3], [-3, 35, -112, 4.9], [-34, 17, -68, 2.8], [32, 20, -80, 3.2],
    ])
  );
  const dayCar = buildDetailedCar({
    color: "#c81d25",
    bodyStyle: "sedan",
    rimColor: "#eef3fa",
    caliperColor: "#f5b800",
    plateText: "DAY-25D",
    headlightsOn: true,
    headlightPower: 2.8,
    glassOpacity: 0.34,
    glassTintRgba: "rgba(95, 168, 240, 0.12)",
    glassStreakRgba: "rgba(255, 255, 255, 0.56)",
    reflectionStrength: 0.72,
  });
  dayCar.group.position.set(0.25, 0, 0);
  dayCar.group.rotation.y = -0.46;
  dayCar.setFrontSteer(0.22);
  gDay.add(dayCar.group);

  const dayDriver = new HeroRig25D(dayCar.group, {
    outfit: "#1e6ef0",
    collar: "#ffffff",
    belt: "#1d1a1f",
    buckleColor: "#f2c144",
    seatbelt: true,
    hairStyle: "swept",
    hairColor: "#241b18",
    glassesOnForehead: true,
    earbuds: true,
    scale: 0.66,
    outlineScale: 1.25,
  });
  const dayPass = new HeroRig25D(dayCar.group, {
    outfit: "#f59e0b",
    hoodie: true,
    seatbelt: true,
    hairStyle: "bob",
    hairColor: "#4a2c20",
    scale: 0.63,
    outlineScale: 1.22,
  });

  // 2) highway_dusk (dusk_purple_gold)
  const gDusk = new THREE.Group();
  root.add(gDusk);
  groups.highway_dusk = gDusk;
  const gndDusk = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260),
    new THREE.MeshStandardMaterial({ color: "#273047", roughness: 0.94 })
  );
  gndDusk.rotation.x = -Math.PI / 2;
  gndDusk.position.y = -0.04;
  gndDusk.receiveShadow = true;
  gndDusk.layers.set(NOINK);
  gDusk.add(gndDusk);
  gDusk.add(buildHighwayRoad({ width: 15.0, length: 190, wet_road: false, guardrails: true, streetlamps: true, lampsLit: true, lampColor: "#ffb95e" }));
  gDusk.add(
    buildInstancedGrass({
      count: 850,
      xRange: [-28, 28],
      zRange: [-18, 72],
      excludeX: [-7.8, 7.8],
      baseColors: ["#2d4e3e", "#3d6245", "#243b38", "#4d6e42"],
      y: -0.02,
      seed: 202,
    })
  );
  addPainterlyTrees(
    gDusk,
    [
      [-11.4, 8, 1.48], [-13.8, 22, 1.78], [-11.2, 36, 1.62], [-15.8, 52, 1.95],
      [11.2, 10, 1.52], [13.8, 24, 1.82], [11.4, 39, 1.65], [16.2, 56, 2.0],
    ],
    "dusk_purple_gold"
  );
  const sign = buildRoadSign({ header: "EXIT 42", main: "PACIFIC HWY", sub: "WEST  •  1/2 MILE  ↑", gantry: true });
  sign.position.set(1.2, 0, 34);
  sign.rotation.y = Math.PI;
  gDusk.add(sign);
  gDusk.add(
    buildStylizedClouds("dusk_purple_gold", [
      [-22, 18, 92, 4.1], [24, 21, 96, 4.5], [0, 31, 118, 5.2],
    ])
  );
  const duskCar = buildDetailedCar({
    color: "#143884",
    bodyStyle: "coupe",
    rimColor: "#e8eef8",
    caliperColor: "#ff332b",
    plateText: "DUSK-77",
    headlightsOn: true,
    headlightPower: 5.2,
    taillightPower: 7.4,
    volumetricBeams: true,
    glassOpacity: 0.44,
    glassStreakRgba: "rgba(255, 198, 130, 0.55)",
  });
  duskCar.group.position.set(0.92, 0, 6.2);
  duskCar.group.rotation.y = -0.15;
  gDusk.add(duskCar.group);
  addWetLightStreak(gDusk, { x: 0.58, z: 1.55, width: 1.35, length: 5.2, color: "#ff1e18", intensity: 2.2, seed: 12 });
  addWetLightStreak(gDusk, { x: 1.78, z: 1.75, width: 1.35, length: 5.2, color: "#ff1e18", intensity: 2.2, seed: 19 });
  const duskDriver = new HeroRig25D(duskCar.group, { outfit: "#e63946", hairStyle: "spiky", hairColor: "#1b161b", scale: 0.64 });

  const duskOppCar = buildDetailedCar({
    color: "#b8242e",
    bodyStyle: "sedan",
    headlightsOn: true,
    headlightPower: 7.2,
    taillightPower: 4.5,
    volumetricBeams: true,
  });
  duskOppCar.group.position.set(-2.65, 0, 16.5);
  duskOppCar.group.rotation.y = Math.PI + 0.04;
  gDusk.add(duskOppCar.group);

  // 3) cockpit_rain (rain_overcast + wet_road)
  const gRain = new THREE.Group();
  root.add(gRain);
  groups.cockpit_rain = gRain;
  gRain.add(buildHighwayRoad({ width: 15.2, length: 175, wet_road: true, guardrails: true, soundWalls: true, streetlamps: true, lampsLit: true }));
  addPainterlyTrees(gRain, [[-11.8, 12, 1.5], [-13.2, 28, 1.75], [11.8, 14, 1.55], [13.4, 30, 1.8]], "rain_overcast");
  gRain.add(buildStylizedClouds("rain_overcast", [[-16, 17, 74, 4.2], [18, 19, 80, 4.6], [0, 22, 92, 5.4]]));

  const cockpit = buildCarCockpit({
    hoodColor: "#1a3058",
    mph: 48,
    rpm: 2450,
    screenTitle: "WET ROAD",
    screenSubtitle: "0.6 MI • SLOW DOWN",
    screenMode: "alert",
    rainDrops: true,
    domeLightIntensity: 1.8,
    hidePassengerSeat: true,
  });
  gRain.add(cockpit.group);

  const rainDriver = new HeroRig25D(cockpit.group, {
    outfit: "#e85d2a",
    collar: "#f4f6fa",
    seatbelt: true,
    hairStyle: "parted",
    hairColor: "#201919",
    glassesOnForehead: true,
    earbuds: true,
    scale: 0.62,
    outlineScale: 1.22,
  });

  const leadRain = buildDetailedCar({ color: "#2c3545", bodyStyle: "suv", headlightsOn: true, taillightPower: 6.4 });
  leadRain.group.position.set(-0.35, 0, 14.2);
  gRain.add(leadRain.group);

  const oppRain = buildDetailedCar({ color: "#cad4e0", bodyStyle: "sedan", headlightsOn: true, headlightPower: 6.5, volumetricBeams: true });
  oppRain.group.position.set(-3.55, 0, 21.0);
  oppRain.group.rotation.y = Math.PI;
  gRain.add(oppRain.group);

  addWetLightStreak(gRain, { x: -0.95, z: 7.4, width: 1.55, length: 12.6, color: "#ff1f1a", intensity: 3.6, seed: 3 });
  addWetLightStreak(gRain, { x: 0.28, z: 7.4, width: 1.55, length: 12.6, color: "#ff1f1a", intensity: 3.6, seed: 9 });
  addWetLightStreak(gRain, { x: -2.95, z: 11.4, width: 1.65, length: 16.5, color: "#e8f2ff", intensity: 3.2, seed: 41 });
  addWetLightStreak(gRain, { x: -4.15, z: 11.4, width: 1.65, length: 16.5, color: "#e8f2ff", intensity: 3.2, seed: 47 });

  const rain = buildRainStreaks({ count: 900, center: [0, 3.6, 15.5], spanX: 20, spanY: 11, spanZ: 25, tiltRad: 0.25, opacity: 0.62 });
  gRain.add(rain.mesh);

  // 4) garage_night (night_warm_spill + readable micro-props)
  const gNight = new THREE.Group();
  root.add(gNight);
  groups.garage_night = gNight;
  const nFloor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ color: "#1d2230", roughness: 0.55 }));
  nFloor.rotation.x = -Math.PI / 2;
  nFloor.receiveShadow = true;
  const nWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.3), new THREE.MeshStandardMaterial({ color: "#2b3244", roughness: 0.85 }));
  nWall.position.set(0, 2.2, -3.2);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.0), new THREE.MeshStandardMaterial({ color: "#68462c", roughness: 0.62 }));
  desk.position.set(0, 0.425, -1.6);
  desk.castShadow = true;
  desk.receiveShadow = true;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.0, 2.8, 0.9), toneMapped: false }));
  bulb.position.set(0, 2.45, -1.4);
  bulb.layers.set(NOINK);
  gNight.add(nFloor, nWall, desk, bulb);

  const cal = buildDeskFlipCalendar({ month: "NOV", day: "14", weekday: "FRIDAY", note: "FINAL NOTICE" });
  cal.position.set(-0.55, 0.85, -1.42);
  cal.rotation.y = 0.28;
  cal.scale.setScalar(1.35);
  const photo = buildFramedPhoto({ title: "EMPLOYEE #1" });
  photo.position.set(0.62, 1.08, -1.55);
  photo.rotation.y = -0.32;
  photo.scale.setScalar(1.25);
  gNight.add(cal, photo);

  const nightHero = new HeroRig25D(gNight, {
    outfit: "#1e3a5f",
    suit: true,
    tie: "#d62828",
    belt: true,
    hairStyle: "swept",
    hairColor: "#231a18",
    glasses: true,
    handProp: { side: "R", kind: "coffee" },
    scale: 0.95,
  });

  return {
    groups,
    dyn: { dayCar, dayDriver, dayPass, duskCar, duskOppCar, duskDriver, cockpit, rainDriver, rain, nightHero },
  };
}
