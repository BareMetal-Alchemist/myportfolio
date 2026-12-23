// Focus: cyber-physical & embedded. An open-air control yard: a substation
// with arcing insulators, a robot arm working a line, a water tank with
// valves, PLC cabinets, a traffic signal, and a control booth watching it
// all on an HMI.
import { holo, mesh, patrol, conveyor, sparks, board } from "./common";

export default function gridControl(K, X) {
  const { THREE, T, box, plane, lambert, neon, light, sprite, building, updaters, NEON, metal, dark } = K;
  const W = 26;
  const zF = -4.5;
  const zB = -17;
  K.skipBack.push([X - W / 2 - 0.6, X + W / 2 + 0.6]);
  K.skipMid.push([X - W / 2 - 0.6, X + W / 2 + 0.6]);
  const pad = T.concreteTexture(61, "#3a3a44");
  pad.repeat.set(8, 4);
  box(W, 0.1, zF - zB, new THREE.MeshLambertMaterial({ map: pad }), X, 0.02, (zF + zB) / 2, { cast: false });
  // painted lines
  for (let x = X - 11; x < X + 12; x += 4) box(2, 0.01, 0.1, lambert("#c8a820"), x, 0.125, -6.2, { cast: false });

  /* ----- back fence with a warning sign ----- */
  for (let x = X - 12.5; x <= X + 12.5; x += 2.5) box(0.1, 2.8, 0.1, metal, x, 0.1, zB + 0.4);
  box(W, 2.5, 0.03, new THREE.MeshLambertMaterial({ color: "#5a6070", transparent: true, opacity: 0.25, depthWrite: false }), X, 0.2, zB + 0.4, { cast: false });
  for (let y = 0.6; y < 2.8; y += 0.7) box(W, 0.04, 0.04, metal, X, y, zB + 0.4, { cast: false });
  box(1.8, 0.9, 0.05, lambert("#e8c020"), X + 3, 1.2, zB + 0.45, { cast: false });
  K.sign("HIGH VOLTAGE", "#1a1a1a", X + 3, 1.65, zB + 0.48, { px: 0.028, back: false, k: 0.2 });
  // tall buildings behind the yard so it reads as part of the city
  building(X - 6, zB - 0.5, 9, 18, 7, {});
  building(X + 6, zB - 0.5, 10, 24, 7, {});

  /* ----- substation ----- */
  const SX = X + 7.5;
  const SZ = -12.8;
  const tips = [];
  [-2.6, 0, 2.6].forEach((dx) => {
    const tx = SX + dx;
    box(1.6, 2.0, 1.4, lambert("#8a94a8"), tx, 0.1, SZ);
    box(1.62, 0.06, 0.04, neon(NEON.yellow, 2.2), tx, 1.5, SZ + 0.72, { cast: false });
    box(0.3, 0.3, 0.04, lambert("#e8c020"), tx, 0.9, SZ + 0.72, { cast: false });
    for (let k = 0; k < 5; k += 1) box(0.06, 1.6, 1.5, lambert("#3a404c"), tx - 0.7 + k * 0.35, 0.3, SZ, { cast: false });
    [-0.45, 0.45].forEach((ix) => {
      for (let s = 0; s < 4; s += 1) mesh(K, new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), lambert("#a8b0c0"), tx + ix, 2.25 + s * 0.18, SZ);
      tips.push(new THREE.Vector3(tx + ix, 2.95, SZ));
    });
  });
  // gantry and lines
  [SX - 4, SX + 4].forEach((gx) => box(0.25, 5.6, 0.25, metal, gx, 0.1, SZ - 1.2));
  box(8.3, 0.25, 0.25, metal, SX, 5.6, SZ - 1.2, { cast: false });
  K.sign("SUBSTATION 7", NEON.yellow, SX, 6.4, SZ - 1.1, { px: 0.045 });
  const blink = [SX - 4, SX + 4].map((gx) => box(0.2, 0.2, 0.2, neon(NEON.red, 4), gx, 5.85, SZ - 1.2, { cast: false }));
  updaters.push((t) => blink.forEach((b) => (b.visible = Math.sin(t * 3) > 0)));
  [-2.6, 0, 2.6].forEach((dx) => {
    box(0.04, 2.7, 0.04, dark, SX + dx, 2.95, SZ - 0.6, { cast: false });
    box(0.04, 0.04, 30, dark, SX + dx, 5.5, SZ - 15, { cast: false });
  });
  // arcs: jagged lines that flicker between insulator tips
  const arcGeo = new THREE.BufferGeometry();
  const arcPos = new Float32Array(10 * 3);
  arcGeo.setAttribute("position", new THREE.BufferAttribute(arcPos, 3));
  const arc = new THREE.Line(arcGeo, new THREE.LineBasicMaterial({ color: new THREE.Color("#bfe8ff").multiplyScalar(3), toneMapped: false }));
  arc.frustumCulled = false;
  K.root.add(arc);
  const arcLight = light(SX, 3.4, SZ + 1, "#bfe8ff", 0, 8);
  const zap = sparks(K, { count: 30, color: "#bfe8ff" });
  let arcT = 0;
  updaters.push((t, dt) => {
    arcT -= dt;
    if (arcT < -1.5 - Math.random() * 3) {
      arcT = 0.35;
      const a = Math.floor(Math.random() * (tips.length - 1));
      arc.userData.a = tips[a];
      arc.userData.b = tips[a + 1];
      zap(tips[a].x, tips[a].y, tips[a].z, 10);
    }
    arc.visible = arcT > 0;
    if (arc.visible) {
      const { a, b } = arc.userData;
      for (let i = 0; i < 10; i += 1) {
        const k = i / 9;
        arcPos[i * 3] = a.x + (b.x - a.x) * k + (i && i < 9 ? (Math.random() - 0.5) * 0.25 : 0);
        arcPos[i * 3 + 1] = a.y + Math.sin(k * Math.PI) * 0.5 + (i && i < 9 ? (Math.random() - 0.5) * 0.3 : 0);
        arcPos[i * 3 + 2] = a.z;
      }
      arcGeo.attributes.position.needsUpdate = true;
    }
    arcLight.intensity = arc.visible ? 10 * Math.random() : 0;
  });

  /* ----- robot arm on a production line ----- */
  const RX = X + 0.4;
  const RZ = -8.8;
  conveyor(K, RX - 4.5, RX + 3, 0.9, RZ - 1.2, { speed: 0.5, width: 0.8 });
  const parts = [0, 1, 2, 3].map((i) => box(0.4, 0.3, 0.4, lambert(i % 2 ? "#3fa8c8" : "#c87a3a"), RX - 4 + i * 1.8, 1.04, RZ - 1.2));
  updaters.push((t, dt) => {
    parts.forEach((p) => {
      p.position.x += dt * 0.5;
      if (p.position.x > RX + 2.8) p.position.x = RX - 4.4;
    });
  });
  mesh(K, new THREE.CylinderGeometry(0.55, 0.7, 0.5, 16), lambert("#e8a020"), RX, 0.35, RZ, { cast: true });
  const base = new THREE.Group();
  base.position.set(RX, 0.6, RZ);
  K.root.add(base);
  const orange = lambert("#e8a020");
  const upper = new THREE.Group();
  base.add(upper);
  const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.8, 0.32), orange);
  seg1.position.y = 0.9;
  seg1.castShadow = true;
  upper.add(seg1);
  const elbow = new THREE.Group();
  elbow.position.y = 1.8;
  upper.add(elbow);
  const seg2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 0.26), orange);
  seg2.position.x = 0.8;
  seg2.castShadow = true;
  elbow.add(seg2);
  const claw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.4), dark);
  claw.position.set(1.6, -0.2, 0);
  elbow.add(claw);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), neon(NEON.cyan, 3));
  led.position.set(1.6, 0.1, 0.2);
  elbow.add(led);
  updaters.push((t) => {
    base.rotation.y = Math.sin(t * 0.8) * 1.2 - 0.6;
    upper.rotation.z = Math.sin(t * 1.6) * 0.25 - 0.15;
    elbow.rotation.z = -0.5 + Math.sin(t * 1.6 + 1) * 0.35;
  });
  K.sign("LINE 3", NEON.orange, RX - 1.2, 3.4, RZ - 1.6, { px: 0.04 });

  /* ----- water tank and valves ----- */
  const WX = X - 5.6;
  const WZ = -13.4;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(0.16, 3.2, 0.16, metal, WX + a, 0.1, WZ + b));
  mesh(K, new THREE.CylinderGeometry(1.6, 1.6, 2.6, 24), lambert("#4a6a80"), WX, 4.6, WZ, { cast: true });
  mesh(K, new THREE.ConeGeometry(1.7, 0.8, 24), lambert("#3a5466"), WX, 6.3, WZ);
  const level = box(0.3, 1, 0.05, neon(NEON.cyan, 1.8), WX, 3.5, WZ + 1.62, { cast: false });
  updaters.push((t) => {
    level.scale.y = 1.2 + Math.sin(t * 0.4) * 0.6;
  });
  const pipe = mesh(K, new THREE.CylinderGeometry(0.18, 0.18, 6, 10), lambert("#5a6a7a"), WX + 3, 0.5, WZ + 1.5);
  pipe.rotation.z = Math.PI / 2;
  [WX + 1.6, WX + 4].forEach((vx, i) => {
    box(0.14, 0.5, 0.14, metal, vx, 0.5, WZ + 1.5);
    const wheel = mesh(K, new THREE.TorusGeometry(0.28, 0.05, 6, 16), lambert(i ? "#c83a3a" : "#3ac85a"), vx, 1.1, WZ + 1.5);
    updaters.push((t) => {
      wheel.rotation.z = t * (i ? -0.6 : 0.4);
    });
  });

  /* ----- PLC cabinets ----- */
  const rack = T.rackTexture();
  [0, 1].forEach((i) => {
    box(1.1, 2.2, 0.7, new THREE.MeshLambertMaterial({ map: rack, emissive: 0xffffff, emissiveMap: rack, emissiveIntensity: 0.55 }), X + 2.6 + i * 1.25, 0.1, -14.8);
  });
  K.sign("PLC", NEON.green, X + 3.2, 2.7, -14.4, { px: 0.04 });

  /* ----- control booth with an HMI ----- */
  const BX = X - 9.6;
  const BZ = -9.2;
  box(4.2, 3.2, 3.4, lambert("#2c3044"), BX, 0.1, BZ - 0.5);
  box(4.4, 0.2, 3.6, lambert("#1c2030"), BX, 3.3, BZ - 0.5, { cast: false });
  const hmi = T.barsTexture(71, ["#5dff8a", "#3fe8ff", "#ffcf3f"]);
  plane(3.2, 1.5, K.screenMat(hmi.texture, 1.2), BX, 1.9, BZ + 1.22);
  box(3.4, 0.08, 0.08, neon(NEON.cyan, 2.2), BX, 2.7, BZ + 1.25, { cast: false });
  K.every(0.2, (t) => hmi.update(t));
  sprite("operator3", BX + 0.4, 0.1, BZ + 1.4, { scale: 0.85 });
  board(K, ["PRESSURE OK", "GRID 60.0 HZ", "VALVE 2 OPEN"], [NEON.green, NEON.cyan, NEON.orange], 3.4, 0.6, BX, 3.0, BZ + 1.26, { px: 170, period: 2.6 });

  /* ----- traffic signal ----- */
  const TX = X + 11.8;
  box(0.16, 3.4, 0.16, metal, TX, 0.1, -6);
  box(0.5, 1.3, 0.4, dark, TX, 3.3, -6);
  const lampOff = lambert("#2a2a2a");
  const lamps = [NEON.red, NEON.yellow, NEON.green].map((c, i) => ({ m: box(0.26, 0.26, 0.06, lampOff, TX, 4.25 - i * 0.38, -5.78, { cast: false }), on: neon(c, 3) }));
  updaters.push((t) => {
    const c = t % 9;
    const active = c < 4 ? 2 : c < 5.2 ? 1 : 0;
    lamps.forEach((l, i) => {
      l.m.material = i === active ? l.on : lampOff;
    });
  });

  // a survey drone and a field engineer
  const drone = sprite("drone", X, 6, -10, { scale: 1.3 });
  updaters.push((t) => {
    drone.position.x = X + Math.sin(t * 0.35) * 8;
    drone.position.y = 6 + Math.sin(t * 1.3) * 0.3;
  });
  patrol(K, "walker0", -6.8, X - 7, X + 9, 0.8, { phase: 4 });
  const holoGrid = mesh(K, new THREE.PlaneGeometry(3, 1.6, 8, 4), holo(K, NEON.cyan, { opacity: 0.5 }), RX + 3.4, 2.6, RZ + 0.6);
  updaters.push((t) => {
    holoGrid.rotation.y = Math.sin(t * 0.5) * 0.3;
  });

  light(SX, 6.4, SZ + 2, "#ffb860", 12, 13);
  light(X + 1, 6.5, -8, "#ffe0b0", 9, 13);
  light(X - 6, 6, -10, "#b8d8ff", 7, 11);
  light(RX, 3.2, RZ + 1.4, "#ffe0b0", 6, 7);
  light(WX, 3, WZ + 2.5, "#9fd8ff", 4, 7);
  light(BX, 2.4, BZ + 2.4, NEON.cyan, 4, 5);
}
