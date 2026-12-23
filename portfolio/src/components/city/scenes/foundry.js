// Focus: systems programming & Rust. A foundry where raw source becomes
// binaries: a crucible pours into molds on a conveyor, a press stamps them
// (sparks fly) and they come out glowing cyan, compiled. Gears turn on the
// wall, the furnace roars, and a crab keeps watch from the anvil.
import { room, mesh, screen, patrol, conveyor, gear, sparks, board } from "./common";

export default function foundry(K, X) {
  const { THREE, T, box, lambert, neon, light, sprite, updaters, NEON, metal, dark } = K;
  const wallTex = T.concreteTexture(41, "#4a2e2a");
  wallTex.repeat.set(6, 2);
  const floorTex = T.concreteTexture(43, "#262022");
  floorTex.repeat.set(6, 3);
  const r = room(K, X, {
    w: 24,
    d: 12,
    h: 7.4,
    sign: "SYSTEMS FOUNDRY",
    signColor: NEON.orange,
    wallMat: new THREE.MeshLambertMaterial({ map: wallTex }),
    floorMat: new THREE.MeshLambertMaterial({ map: floorTex }),
  });
  const rust = lambert("#a0502a");
  const rustD = lambert("#6a3420");

  /* ----- gears on the back wall ----- */
  gear(K, X - 6.5, 4.4, r.zB + 0.6, 1.6, 14, rust, 0.35);
  gear(K, X - 3.7, 5.3, r.zB + 0.65, 1.0, 9, rustD, -0.56);
  gear(K, X + 10, 4.8, r.zB + 0.6, 1.3, 11, rust, -0.42);

  /* ----- furnace ----- */
  const FX = X - 8.2;
  box(3.2, 3.6, 2.4, lambert("#3a3036"), FX, 0.075, -12.6);
  const mouth = K.plane(1.8, 1.2, neon("#ff7a1a", 2.4), FX, 1.4, -11.38);
  mesh(K, new THREE.CylinderGeometry(0.4, 0.5, 3.4, 10), lambert("#3a3036"), FX + 0.6, 5.4, -12.8);
  const fire = light(FX, 1.4, -10.4, "#ff7a1a", 9, 7);
  updaters.push((t) => {
    const f = 0.8 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.1;
    fire.intensity = 9 * f;
    mouth.material.color.setRGB(2.4 * f, 1.2 * f, 0.25);
  });
  mouth.material = mouth.material.clone();

  /* ----- crucible on a crane, tilting to pour ----- */
  const CX = X - 1.2;
  const BZ = -9.2;
  box(0.3, 7, 0.3, metal, CX - 2.2, 0.075, BZ - 1.2);
  box(4.6, 0.3, 0.3, metal, CX, 6.6, BZ - 1.2, { cast: false });
  box(0.08, 2.0, 0.08, dark, CX, 4.6, BZ, { cast: false });
  const pivot = new THREE.Group();
  pivot.position.set(CX, 4.2, BZ);
  K.root.add(pivot);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 1.1, 18), lambert("#2a2428"));
  pivot.add(bucket);
  const melt = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.05, 18), neon("#ff8a2a", 2.6));
  melt.position.y = 0.5;
  pivot.add(melt);
  const stream = mesh(K, new THREE.CylinderGeometry(0.07, 0.1, 1, 8), neon("#ffa040", 3), CX + 0.7, 2.6, BZ);
  const pourLight = light(CX + 0.7, 2.2, BZ + 0.8, "#ff8a2a", 0, 5);
  let pouring = 0;
  updaters.push((t) => {
    const c = t % 4;
    const tilt = c < 1.6 ? 0 : c < 2.2 ? (c - 1.6) / 0.6 : c < 3.2 ? 1 : 1 - (c - 3.2) / 0.8;
    pivot.rotation.z = -tilt * 0.85;
    pouring = tilt > 0.9 ? 1 : 0;
    stream.visible = pouring > 0;
    stream.scale.y = 2.6;
    stream.position.y = 1.15 + 1.3;
    pourLight.intensity = pouring ? 6 : 1.5;
  });

  /* ----- molds on a conveyor: molten -> stamped -> compiled ----- */
  const BELT_Y = 1.0;
  conveyor(K, X - 3.2, X + 9.6, BELT_Y, BZ, { speed: 0.9 });
  const N = 9;
  const hot = new THREE.Color("#ff7a1a").multiplyScalar(2.4);
  const cold = new THREE.Color("#3a3036");
  const compiled = new THREE.Color("#3fe8ff").multiplyScalar(2.2);
  const molds = Array.from({ length: N }, (_, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: cold.clone(), toneMapped: false });
    const m = box(0.7, 0.3, 0.6, mat, 0, BELT_Y + 0.08, BZ, { cast: false });
    return { m, mat, s: (i / N) * 12.8 };
  });
  const PRESS_X = X + 5;
  const fireSparks = sparks(K, { count: 60 });
  updaters.push((t, dt) => {
    molds.forEach((o) => {
      o.s = (o.s + dt * 0.9) % 12.8;
      const x = X - 3.2 + o.s;
      o.m.position.x = x;
      if (x < CX + 0.4) o.mat.color.copy(cold);
      else if (x < PRESS_X) o.mat.color.copy(hot).lerp(cold, Math.min(0.6, (x - CX - 0.4) / (PRESS_X - CX) * 0.6));
      else o.mat.color.copy(compiled).multiplyScalar(0.7 + 0.3 * Math.sin(t * 3 + x));
    });
  });

  /* ----- the press ----- */
  box(0.4, 4.4, 0.4, metal, PRESS_X - 1.1, 0.075, BZ);
  box(0.4, 4.4, 0.4, metal, PRESS_X + 1.1, 0.075, BZ);
  box(2.8, 0.6, 1.0, lambert("#3a3e5a"), PRESS_X, 4.4, BZ);
  const head = box(1.4, 0.6, 0.9, lambert("#5a5e78"), PRESS_X, 3, BZ);
  box(1.5, 0.05, 1.0, neon(NEON.cyan, 2), PRESS_X, 4.98, BZ, { cast: false });
  K.sign("COMPILE", NEON.cyan, PRESS_X, 5.6, BZ, { px: 0.05 });
  const flash = light(PRESS_X, 1.6, BZ + 1.2, "#ffd08a", 0, 5);
  let lastHit = 0;
  updaters.push((t, dt) => {
    const c = t % 1.6;
    const y = c < 0.25 ? 3 - (c / 0.25) * 1.75 : c < 0.4 ? 1.25 : 1.25 + ((c - 0.4) / 1.2) * 1.75;
    head.position.y = Math.min(3, y);
    if (c >= 0.25 && t - lastHit > 1) {
      lastHit = t;
      fireSparks(PRESS_X, BELT_Y + 0.35, BZ + 0.3, 18);
      flash.intensity = 9;
    }
    flash.intensity = Math.max(0, flash.intensity - dt * 30);
  });

  /* ----- output: crates of binaries ----- */
  [0, 1, 2].forEach((i) => box(1.0, 0.8, 0.9, lambert("#3a3e5a"), X + 10.4, 0.075 + i * 0.82, BZ - 0.2 + (i % 2) * 0.1));
  K.sign("BIN", NEON.cyan, X + 10.4, 3.0, BZ + 0.3, { px: 0.05 });

  /* ----- anvil, crab, tool rack ----- */
  const AX = X + 1.6;
  const AZ = -6.6;
  box(0.8, 0.6, 0.6, dark, AX, 0.075, AZ);
  box(1.4, 0.35, 0.7, lambert("#4a4e60"), AX, 0.68, AZ);
  box(0.5, 0.2, 0.5, lambert("#4a4e60"), AX + 0.85, 0.82, AZ);
  sprite("crab", AX, 1.03, AZ + 0.1);
  board(K, ["CARGO BUILD", "GO BUILD", "0 WARNINGS"], [NEON.orange, NEON.cyan, NEON.green], 3.0, 0.7, X + 1.6, 5.2, r.zB + 0.45, { px: 140 });
  const logs = T.logScreenTexture(97, "#ffb03a");
  screen(K, logs, 2.2, 1.6, X + 1.6, 3.1, r.zB + 0.45, { k: 1.3 });
  updaters.push((t, dt) => {
    logs.offset.y = (logs.offset.y + dt * 0.1) % 1;
  });

  /* ----- embers rising from the furnace ----- */
  const E = 30;
  const ePos = new Float32Array(E * 3);
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.BufferAttribute(ePos, 3));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ color: new THREE.Color("#ff9a3a").multiplyScalar(3), size: 0.06, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  embers.frustumCulled = false;
  K.root.add(embers);
  updaters.push((t) => {
    for (let i = 0; i < E; i += 1) {
      const k = (t * 0.25 + i / E) % 1;
      ePos[i * 3] = FX + Math.sin(i * 4.1 + t) * 1.4 + k * 1.5;
      ePos[i * 3 + 1] = 1 + k * 5.5;
      ePos[i * 3 + 2] = -11 + Math.cos(i * 2.3) * 0.8;
    }
    eGeo.attributes.position.needsUpdate = true;
  });

  patrol(K, "walker0", -7.2, X - 6, X - 1, 0.6, { phase: 1 });
  light(X + 4, 6, -9, "#ffe0c0", 6, 11);
  light(X - 4, 6, -11, "#ffb080", 5, 9);
}
