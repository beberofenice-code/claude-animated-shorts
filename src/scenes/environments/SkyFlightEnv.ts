// Hero exterior: the ghost jeepney floating over the rooftops of Manila under a star-filled night sky
// (ZERO environment outlines: PBR chrome jeepney, instanced rooftops with warm windows, HDR neon + taillights).
import * as THREE from "three";
import { BuiltEnvironment } from "./GarageEnv";
import { buildJeepney } from "./JeepneyModel";
import { buildNightSky, buildRooftopField } from "./ManilaRooftops";

export interface SkyFlightBundle extends BuiltEnvironment {
  tick: (t: number) => void;
  jeepGroup: THREE.Group;
}

export function buildSkyFlightEnvironment(): SkyFlightBundle {
  const group = new THREE.Group();
  group.name = "env_sky_flight";
  const disposables: Array<{ dispose: () => void }> = [];

  const sky = buildNightSky({ radius: 90, stars: 360, seed: 11 });
  disposables.push(sky);
  group.add(sky.group);

  const roofs = buildRooftopField({ seed: 33, count: 460, halfWidth: 40, depth: 100, baseY: 0 });
  disposables.push(roofs);
  group.add(roofs.group);

  const jeep = buildJeepney({ signText: "PAGBALIK", neonHex: "#ff4fa0" });
  disposables.push(jeep);
  const jeepGroup = new THREE.Group();
  jeepGroup.add(jeep.group);
  jeepGroup.position.set(0, 7.2, 0);
  group.add(jeepGroup);

  // Soft glowing wake / mist trailing under the floating jeep
  const wakeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color("#ff9ad0") }, uOpacity: { value: 0.35 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;
      void main(){
        float ex = smoothstep(0.0, 0.4, vUv.x) * (1.0 - smoothstep(0.6, 1.0, vUv.x));
        float ey = pow(vUv.y, 1.4) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
        float a = ex * ey * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
  disposables.push(wakeMat);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7.0), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, -0.2, 4.6);
  wake.renderOrder = 5;
  jeepGroup.add(wake);

  // Lighting: cool moon key casting the jeep's long shadow down onto the rooftops + warm city bounce from below
  const keyLightPos = new THREE.Vector3(-14, 22, -10);
  const moon = new THREE.DirectionalLight("#b8d2ff", 2.0);
  moon.position.copy(keyLightPos);
  moon.target.position.set(0, 4, 0);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.near = 1;
  moon.shadow.camera.far = 60;
  moon.shadow.camera.left = -14;
  moon.shadow.camera.right = 14;
  moon.shadow.camera.top = 14;
  moon.shadow.camera.bottom = -14;
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.03;
  group.add(moon);
  group.add(moon.target);
  const hemi = new THREE.HemisphereLight("#2a3c78", "#6a3a22", 1.2);
  group.add(hemi);
  const cityBounce = new THREE.PointLight("#ff9a4a", 30, 30, 1.4);
  cityBounce.position.set(2, 1.5, 4);
  group.add(cityBounce);

  const tick = (t: number) => {
    sky.twinkle(t);
    roofs.scroll(t * 6.5);
    jeepGroup.position.y = 7.2 + Math.sin(t * 1.1) * 0.22;
    jeepGroup.rotation.z = Math.sin(t * 0.8) * 0.035;
    jeepGroup.rotation.x = -0.06 + Math.cos(t * 0.9) * 0.02;
    jeep.wheels.forEach((w, i) => {
      w.rotation.x = t * (i % 2 === 0 ? 1.4 : 1.42);
    });
    jeep.signMat.color.setScalar(2.2 + Math.sin(t * 13.0) * 0.35);
  };
  tick(0);

  return { group, keyLightPos, tick, jeepGroup, dispose: () => disposables.forEach((d) => d.dispose()) };
}
