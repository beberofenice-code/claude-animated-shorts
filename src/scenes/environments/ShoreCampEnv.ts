// Detailed 3D Dusk Shoreline Military Camp Environment, San Juan Island 1859 (ZERO environment outlines,
// 100% PBR + HDR practical glow). Features: pebble beach, glossy rippled strait water with PMREM reflections,
// three British warship silhouettes with lantern glow on the horizon, canvas A-frame tents, crackling campfire,
// a bronze field cannon with cannonball pyramid, stacked muskets, a US flagpole, and long amber dusk shadows.
import * as THREE from "three";
import { createCanyonDirtPBR, createWaterRipplePBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

export interface CampEnvironment extends BuiltEnvironment {
  /** Campfire flame group (pulse its scale per frame for a living flicker). */
  fire: THREE.Group;
  /** The three warship silhouettes on the horizon. */
  ships: THREE.Group;
  /** British Union-flag pole (hidden until the standoff / twelve-year joint camp). */
  britishFlag: THREE.Group;
}

function buildDuskSkyDome(): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(78, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#121a3f") },
      uMid: { value: new THREE.Color("#3b4a8a") },
      uWarm: { value: new THREE.Color("#d97a5c") },
      uHorizon: { value: new THREE.Color("#ffd39a") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uWarm;
      uniform vec3 uHorizon;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uWarm, smoothstep(0.0, 0.07, h));
        col = mix(col, uMid, smoothstep(0.05, 0.24, h));
        col = mix(col, uZenith, smoothstep(0.2, 0.62, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

/** Dark 1850s steam-frigate silhouette: tapered hull, three masts with yards, funnel, warm lantern glow. */
function buildWarship(scale: number): THREE.Group {
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: "#161a24", roughness: 0.85 });
  const mastMat = new THREE.MeshStandardMaterial({ color: "#1b1e28", roughness: 0.9 });
  const lampMat = new THREE.MeshStandardMaterial({ color: "#fff1c8", emissive: "#ffb24a", emissiveIntensity: 5.2 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(11, 1.7, 2.6), hullMat);
  hull.position.y = 0.55;
  ship.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 4), hullMat);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.position.set(7.05, 0.55, 0);
  bow.scale.set(1, 1, 0.65);
  ship.add(bow);
  const stern = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.1, 2.4), hullMat);
  stern.position.set(-5.9, 0.8, 0);
  ship.add(stern);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 2.4, 10), mastMat);
  funnel.position.set(-0.6, 2.4, 0);
  ship.add(funnel);
  for (const [mx, mh] of [
    [3.6, 9.5],
    [0.9, 11.0],
    [-3.4, 8.5],
  ]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, mh, 8), mastMat);
    mast.position.set(mx, 1.2 + mh / 2, 0);
    ship.add(mast);
    for (let y = 0; y < 3; y++) {
      const yardLen = 5.2 - y * 1.3;
      const yard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, yardLen), mastMat);
      yard.position.set(mx, 3.4 + y * 2.6, 0);
      ship.add(yard);
    }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lampMat);
    lamp.position.set(mx, 1.3 + mh, 0);
    ship.add(lamp);
  }
  for (const lx of [-4.5, -1.5, 1.5, 4.5]) {
    const port = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), lampMat);
    port.position.set(lx, 0.95, 1.36);
    ship.add(port);
  }
  const glow = new THREE.PointLight("#ffb050", 18, 22, 1.4);
  glow.position.set(0, 2.2, 1.5);
  ship.add(glow);
  ship.scale.setScalar(scale);
  return ship;
}

function buildTent(canvasMat: THREE.Material, poleMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-1.15, 0);
  shape.lineTo(1.15, 0);
  shape.lineTo(0, 1.45);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: false });
  geo.translate(0, 0, -1.2);
  const tent = new THREE.Mesh(geo, canvasMat);
  tent.castShadow = true;
  tent.receiveShadow = true;
  g.add(tent);
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.9, 6), poleMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = 1.46;
  g.add(ridge);
  return g;
}

function buildCannon(woodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.name = "field_cannon";
  const bronze = new THREE.MeshStandardMaterial({ color: "#8c6a34", metalness: 0.88, roughness: 0.3, envMapIntensity: 1.6 });
  const iron = new THREE.MeshStandardMaterial({ color: "#2b2d33", metalness: 0.8, roughness: 0.42 });

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 1.9, 18), bronze);
  barrel.rotation.x = -Math.PI / 2 + 0.12;
  barrel.position.set(0, 0.72, -0.35);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  g.add(barrel);
  const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 18), bronze);
  muzzleRing.rotation.x = 0.12;
  muzzleRing.position.set(0, 0.84, -1.28);
  g.add(muzzleRing);
  const breech = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), bronze);
  breech.position.set(0, 0.62, 0.6);
  g.add(breech);

  for (const sx of [-0.26, 0.26]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 1.25), woodMat);
    cheek.position.set(sx, 0.52, 0.2);
    cheek.rotation.x = 0.1;
    cheek.castShadow = true;
    g.add(cheek);
  }
  const trail = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 1.3), woodMat);
  trail.position.set(0, 0.2, 1.1);
  trail.rotation.x = -0.18;
  trail.castShadow = true;
  g.add(trail);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), iron);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 0.46, 0.05);
  g.add(axle);
  for (const sx of [-0.62, 0.62]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 24), woodMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(sx, 0.46, 0.05);
    wheel.castShadow = true;
    g.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 24), iron);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(sx, 0.46, 0.05);
    g.add(rim);
    for (let s = 0; s < 6; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.04), woodMat);
      spoke.position.set(sx, 0.46, 0.05);
      spoke.rotation.x = (s / 6) * Math.PI;
      g.add(spoke);
    }
  }
  // Cannonball pyramid beside the carriage
  const ballGeo = new THREE.SphereGeometry(0.1, 12, 10);
  const pyramid: Array<[number, number, number]> = [
    [-0.1, 0.1, -0.1],
    [0.1, 0.1, -0.1],
    [-0.1, 0.1, 0.1],
    [0.1, 0.1, 0.1],
    [0, 0.26, 0],
  ];
  for (const [bx, by, bz] of pyramid) {
    const ball = new THREE.Mesh(ballGeo, iron);
    ball.position.set(0.95 + bx, by, 0.75 + bz);
    ball.castShadow = true;
    g.add(ball);
  }
  return g;
}

function buildFlag(stripes: boolean, poleMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 4.6, 8), poleMat);
  pole.position.y = 2.3;
  pole.castShadow = true;
  g.add(pole);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext("2d");
  if (ctx) {
    if (stripes) {
      for (let i = 0; i < 13; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#b8303a" : "#f3efe6";
        ctx.fillRect(0, (i * 160) / 13, 256, 160 / 13 + 1);
      }
      ctx.fillStyle = "#2b3d7a";
      ctx.fillRect(0, 0, 104, 86);
      ctx.fillStyle = "#ffffff";
      for (let r = 0; r < 5; r++) for (let q = 0; q < 6; q++) ctx.fillRect(8 + q * 16, 8 + r * 15, 5, 5);
    } else {
      ctx.fillStyle = "#1f3a86";
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(256, 160);
      ctx.moveTo(256, 0);
      ctx.lineTo(0, 160);
      ctx.stroke();
      ctx.strokeStyle = "#c62f3a";
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 40;
      ctx.beginPath();
      ctx.moveTo(128, 0);
      ctx.lineTo(128, 160);
      ctx.moveTo(0, 80);
      ctx.lineTo(256, 80);
      ctx.stroke();
      ctx.strokeStyle = "#c62f3a";
      ctx.lineWidth = 22;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.8, 8, 4),
    new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 })
  );
  flag.position.set(0.68, 4.1, 0);
  flag.castShadow = true;
  g.add(flag);
  return g;
}

export function buildShoreCampEnvironment(): CampEnvironment {
  const group = new THREE.Group();
  group.name = "env_shore_camp";
  const disposables: Array<{ dispose: () => void }> = [];

  const dirtPBR = createCanyonDirtPBR(9, 9);
  const waterPBR = createWaterRipplePBR(18, 12);
  const timberPBR = createWoodPlankPBR("#6a4a30", "#2c1a10", 2, 2);
  for (const p of [dirtPBR, waterPBR, timberPBR]) disposables.push(p.map, p.roughnessMap, p.normalMap);

  // 1. Dusk sky dome + low sun on the horizon over the water
  group.add(buildDuskSkyDome());
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 24, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(4.6, 3.1, 1.6) })
  );
  sunDisc.position.set(9.5, 3.6, -48);
  group.add(sunDisc);

  // 2. Cool pebble beach ground (dirt PBR tinted grey-blue) receiving long dusk 3D shadows
  const beachMat = new THREE.MeshStandardMaterial({
    map: dirtPBR.map,
    roughnessMap: dirtPBR.roughnessMap,
    normalMap: dirtPBR.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.9,
    color: "#9aa0a8",
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), beachMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 8);
  ground.receiveShadow = true;
  group.add(ground);

  // Wet sand band & glossy strait water stretching to the horizon (PMREM reflections of the dusk sky)
  const wetSand = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 2.4),
    new THREE.MeshStandardMaterial({ color: "#5a5e6a", roughness: 0.35, metalness: 0.05 })
  );
  wetSand.rotation.x = -Math.PI / 2;
  wetSand.position.set(0, 0.005, -11.2);
  wetSand.receiveShadow = true;
  group.add(wetSand);
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterPBR.map,
    roughnessMap: waterPBR.roughnessMap,
    normalMap: waterPBR.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.14,
    metalness: 0.08,
    envMapIntensity: 1.9,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.015, -72);
  group.add(water);

  // Shoreline boulders & driftwood
  const rockMat = new THREE.MeshStandardMaterial({ color: "#4e525c", roughness: 0.93 });
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  for (const [x, z, s] of [
    [-5.2, -9.6, 0.9],
    [-6.4, -9.2, 0.6],
    [6.8, -9.8, 1.1],
    [8.2, -9.1, 0.7],
    [-2.0, 3.6, 0.5],
  ]) {
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(x, s * 0.45, z);
    rock.scale.set(s * 1.3, s * 0.8, s);
    rock.rotation.set(x * 0.3, z * 0.2, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  }

  // 3. Three British warships anchored on the horizon, lanterns blooming against the sunset band
  const ships = new THREE.Group();
  ships.name = "warships";
  for (const [x, z, s, ry] of [
    [-13, -30, 1.1, 0.25],
    [3, -36, 1.0, -0.15],
    [17, -28, 1.15, 0.4],
  ]) {
    const ship = buildWarship(s);
    ship.position.set(x, -0.1, z);
    ship.rotation.y = ry;
    ships.add(ship);
  }
  group.add(ships);

  const woodMat = new THREE.MeshStandardMaterial({
    map: timberPBR.map,
    roughnessMap: timberPBR.roughnessMap,
    normalMap: timberPBR.normalMap,
    roughness: 0.78,
  });

  // 4. US Army camp: canvas A-frame tents on the left, campfire, crates, stacked muskets, flagpole
  const canvasMat = new THREE.MeshStandardMaterial({ color: "#d9cdb4", roughness: 0.95, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshStandardMaterial({ color: "#5a4030", roughness: 0.85 });
  for (const [tx, tz, ry] of [
    [-3.6, -4.2, 0.18],
    [-6.2, -5.6, -0.1],
    [-5.0, -2.2, 0.32],
    [4.9, -5.4, -0.3],
  ]) {
    const tent = buildTent(canvasMat, poleMat);
    tent.position.set(tx, 0, tz);
    tent.rotation.y = ry;
    group.add(tent);
  }

  const fire = new THREE.Group();
  fire.name = "campfire";
  fire.position.set(-1.75, 0, -2.3);
  const logMat = new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.95 });
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 8), logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 4) * Math.PI;
    log.position.y = 0.07;
    log.castShadow = true;
    fire.add(log);
  }
  const flameMat = new THREE.MeshStandardMaterial({ color: "#fff2c0", emissive: "#ff8a2a", emissiveIntensity: 5.0 });
  const flameCore = new THREE.MeshStandardMaterial({ color: "#fff8e0", emissive: "#ffd36a", emissiveIntensity: 6.5 });
  for (const [fx, fz, fh, core] of [
    [0, 0, 0.62, true],
    [0.12, 0.08, 0.42, false],
    [-0.11, -0.06, 0.48, false],
    [0.04, -0.12, 0.36, false],
  ]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, fh as number, 8), core ? flameCore : flameMat);
    flame.position.set(fx as number, 0.12 + (fh as number) / 2, fz as number);
    fire.add(flame);
  }
  const fireLight = new THREE.PointLight("#ff8f34", 16, 9.5, 1.5);
  fireLight.position.set(0, 0.6, 0);
  fireLight.castShadow = false;
  fire.add(fireLight);
  group.add(fire);
  for (const [sx, sz] of [
    [-1.0, -3.3],
    [-2.6, -3.1],
  ]) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), rockMat);
    stone.position.set(sx, 0.12, sz);
    group.add(stone);
  }

  for (const [cx, cz, ry] of [
    [2.9, -3.4, 0.2],
    [3.3, -2.5, -0.4],
  ]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.6), woodMat);
    crate.position.set(cx, 0.28, cz);
    crate.rotation.y = ry;
    crate.castShadow = true;
    crate.receiveShadow = true;
    group.add(crate);
  }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.82, 16), new THREE.MeshStandardMaterial({ color: "#6a4630", roughness: 0.8 }));
  barrel.position.set(2.5, 0.41, -4.4);
  barrel.castShadow = true;
  group.add(barrel);
  // Stacked muskets teepee
  const musketMat = new THREE.MeshStandardMaterial({ color: "#4a3626", roughness: 0.6, metalness: 0.25 });
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 1.5, 6), musketMat);
    const a = (i / 3) * Math.PI * 2;
    m.position.set(-3.9 + Math.cos(a) * 0.22, 0.72, -0.6 + Math.sin(a) * 0.22);
    m.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    m.castShadow = true;
    group.add(m);
  }

  const usFlag = buildFlag(true, poleMat);
  usFlag.position.set(-4.4, 0, -6.8);
  group.add(usFlag);
  const britishFlag = buildFlag(false, poleMat);
  britishFlag.position.set(3.6, 0, -6.6);
  britishFlag.visible = false;
  group.add(britishFlag);

  // 5. Field cannon on the right midground aimed out at the warships
  const cannon = buildCannon(woodMat);
  cannon.position.set(1.55, 0, -1.3);
  cannon.rotation.y = THREE.MathUtils.degToRad(12);
  group.add(cannon);

  // 6. Dusk lighting: low amber sun across the water (behind-right) so long shadows rake toward the camera
  const keyLightPos = new THREE.Vector3(5.5, 3.0, -9.5);
  const sun = new THREE.DirectionalLight("#ffb46a", 3.6);
  sun.position.copy(keyLightPos);
  sun.target.position.set(-0.2, 0.5, 0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 30;
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.6;
  group.add(sun);
  group.add(sun.target);

  const hemi = new THREE.HemisphereLight("#6f7fc4", "#3a3230", 1.3);
  group.add(hemi);
  const coolFill = new THREE.DirectionalLight("#8fa0dc", 0.7);
  coolFill.position.set(-4.5, 3.2, 6.5);
  group.add(coolFill);

  return {
    group,
    keyLightPos,
    fire,
    ships,
    britishFlag,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
