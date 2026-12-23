// Focus: detection engineering & logging. A log refinery: telemetry from
// several sources drops onto a conveyor, runs through a routing pipeline,
// and splits: clean events fill the SIEM silo, malicious ones are diverted
// to the detection bin, which trips an alarm.
import { room, mesh, screen, patrol, packets, conveyor, board } from "./common";

export default function logRefinery(K, X) {
  const { THREE, T, box, lambert, neon, light, sprite, steam, updaters, NEON, metal, dark } = K;
  const wallTex = T.concreteTexture(23, "#3a3446");
  wallTex.repeat.set(6, 2);
  const floorTex = T.concreteTexture(29, "#24222e");
  floorTex.repeat.set(6, 3);
  const r = room(K, X, {
    w: 24,
    d: 12,
    h: 7,
    sign: "LOG REFINERY",
    signColor: NEON.orange,
    wallMat: new THREE.MeshLambertMaterial({ map: wallTex }),
    floorMat: new THREE.MeshLambertMaterial({ map: floorTex }),
  });
  // hazard stripes along the floor
  const hazard = T.stripeTexture("#e8b020", "#1a1a1a", 10);
  hazard.repeat.set(10, 1);
  box(22, 0.02, 0.3, new THREE.MeshLambertMaterial({ map: hazard }), X, 0.15, -6.4, { cast: false });

  const BELT_Y = 1.1;
  const BZ = -9.4;
  const sources = [
    { name: "EDR", x: X - 8.6, color: "#3fe8ff" },
    { name: "AUTH", x: X - 5.6, color: "#c58aff" },
    { name: "CLOUD", x: X - 2.6, color: "#5dff8a" },
  ];
  /* ----- intake hoppers ----- */
  sources.forEach((s) => {
    mesh(K, new THREE.CylinderGeometry(0.9, 0.35, 1.4, 16), lambert("#4a4860"), s.x, 3.1, BZ, { cast: true });
    mesh(K, new THREE.CylinderGeometry(0.2, 0.2, 3.4, 10), metal, s.x, 5.4, BZ);
    box(0.08, 0.08, 0.08, neon(s.color, 3), s.x, 3.75, BZ + 0.9, { cast: false });
    K.sign(s.name, s.color, s.x, 4.5, BZ + 0.2, { px: 0.05 });
  });
  conveyor(K, X - 9.6, X + 1.4, BELT_Y, BZ, { speed: 1.6 });

  /* ----- routing pipeline machine ----- */
  const RX = X + 2.7;
  box(2.8, 2.6, 2.8, lambert("#2c3048"), RX, 0.075, BZ);
  box(2.9, 0.08, 2.9, neon(NEON.cyan, 2), RX, 2.68, BZ, { cast: false });
  const ring = mesh(K, new THREE.TorusGeometry(0.85, 0.08, 8, 32), neon(NEON.cyan, 2.4), RX, 1.4, BZ + 1.45);
  const ring2 = mesh(K, new THREE.TorusGeometry(0.55, 0.05, 8, 32), neon(NEON.pink, 2.4), RX, 1.4, BZ + 1.46);
  updaters.push((t) => {
    ring.rotation.z = t * 1.5;
    ring2.rotation.z = -t * 2.2;
    ring.scale.setScalar(1 + Math.sin(t * 4) * 0.04);
  });
  K.sign("PIPELINE", NEON.cyan, RX, 3.25, BZ + 0.2, { px: 0.05 });
  const routerScreen = T.logScreenTexture(91, "#4ff0ff");
  screen(K, routerScreen, 1.2, 1.0, RX + 1.42, 1.6, BZ, { ry: Math.PI / 2, k: 1.3 });
  updaters.push((t, dt) => {
    routerScreen.offset.y = (routerScreen.offset.y + dt * 0.12) % 1;
  });

  /* ----- outputs: SIEM silo (back right) and detection bin (front right) ----- */
  const SX = X + 8.4;
  const SZ = -12.6;
  mesh(K, new THREE.CylinderGeometry(1.7, 1.7, 5.4, 28), lambert("#3a3e5a"), SX, 2.85, SZ, { cast: true });
  mesh(K, new THREE.SphereGeometry(1.7, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), lambert("#3a3e5a"), SX, 5.55, SZ);
  // glass level window with a rising fill
  box(0.7, 4.2, 0.1, dark, SX, 0.9, SZ + 1.68, { cast: false });
  const fill = box(0.56, 1, 0.06, neon(NEON.cyan, 1.8), SX, 0.97, SZ + 1.74, { cast: false });
  updaters.push((t) => {
    fill.scale.y = 0.4 + ((t * 0.08) % 1) * 3.6;
  });
  K.sign("SIEM", NEON.cyan, SX, 4.2, SZ + 1.75, { px: 0.07, back: false });
  for (let y = 1; y < 5.4; y += 1.1) {
    const band = mesh(K, new THREE.TorusGeometry(1.72, 0.04, 6, 40), metal, SX, y, SZ);
    band.rotation.x = Math.PI / 2;
  }
  const DXb = X + 5.6;
  const DZ = -6.7;
  box(1.8, 1.0, 1.4, lambert("#3a2030"), DXb, 0.075, DZ);
  box(1.9, 0.06, 1.5, neon(NEON.red, 2), DXb, 1.08, DZ, { cast: false });
  K.sign("DETECT", NEON.red, DXb, 1.95, DZ - 0.75, { px: 0.05 });
  const beaconOn = neon(NEON.red, 4);
  const beaconOff = lambert("#3a1420");
  const beacon = box(0.3, 0.3, 0.3, beaconOff, DXb + 0.7, 1.1, DZ - 0.5, { cast: false });
  const alarm = light(DXb, 2, DZ + 0.6, NEON.red, 0, 5);
  let alarmT = 0;
  updaters.push((t, dt) => {
    alarmT = Math.max(0, alarmT - dt);
    const on = alarmT > 0 && Math.sin(t * 16) > 0;
    beacon.material = on ? beaconOn : beaconOff;
    alarm.intensity = alarmT > 0 ? 6 : 0;
  });
  conveyor(K, RX + 1.5, SX - 1.3, BELT_Y, BZ, { speed: 1.6, width: 0.7 });
  box(0.8, 0.12, 2.4, lambert("#2a2e44"), RX + 2.6, BELT_Y - 0.06, BZ + 1.3, { cast: false });

  /* ----- events on the belts ----- */
  const bad = "#ff3f5a";
  const routes = [];
  sources.forEach((s) => {
    const top = [s.x, 2.4, BZ];
    const drop = [s.x, BELT_Y + 0.2, BZ];
    const inA = [RX - 1.0, BELT_Y + 0.2, BZ];
    const inB = [RX + 1.5, BELT_Y + 0.2, BZ];
    routes.push({ points: [top, drop, inA, inB, [SX - 1.6, BELT_Y + 0.2, BZ], [SX - 1.6, BELT_Y + 0.2, SZ + 1.8]], color: s.color, hidden: [2] });
    routes.push({ points: [top, drop, inA, inB, [RX + 2.6, BELT_Y + 0.2, BZ], [RX + 2.6, BELT_Y + 0.2, DZ + 0.2], [DXb, 1.2, DZ]], color: bad, hidden: [2], bad: true });
  });
  packets(K, routes, () => {
    const s = Math.floor(Math.random() * 3) * 2;
    return Math.random() < 0.12 ? s + 1 : s;
  }, {
    count: 34,
    speed: 1.7,
    onArrive: (ri) => {
      if (routes[ri].bad) alarmT = 1.2;
    },
  });

  /* ----- catwalk, pipes, gauges ----- */
  box(20, 0.12, 1.3, lambert("#3a3a4a"), X - 1, 3.7, r.zB + 1.1, { cast: false });
  box(20, 0.06, 0.06, metal, X - 1, 4.7, r.zB + 1.7, { cast: false });
  for (let x = X - 10.6; x < X + 9; x += 2) box(0.06, 1.0, 0.06, metal, x, 3.7, r.zB + 1.7, { cast: false });
  patrol(K, "walker0", r.zB + 1.2, X - 9, X + 6, 0.7, { y: 3.82, phase: 2 });
  [5.4, 5.9].forEach((y, i) => {
    const pipe = mesh(K, new THREE.CylinderGeometry(0.18, 0.18, 22, 10), lambert(i ? "#5a4a3a" : "#4a5a6a"), X, y, r.zB + 0.6 + i * 0.5);
    pipe.rotation.z = Math.PI / 2;
  });
  const g1 = T.barsTexture(31, ["#ffb03a", "#ffcf3f", "#ff6a3a"]);
  const g2 = T.trafficGraphTexture();
  screen(K, g1.texture, 2.4, 1.5, X - 6.2, 2.6, r.zB + 0.45, { k: 1.4 });
  screen(K, g2.texture, 2.4, 1.5, X - 2.9, 2.6, r.zB + 0.45, { k: 1.4 });
  K.every(0.15, (t) => g1.update(t));
  K.every(0.25, () => g2.update());
  board(K, ["48K EPS", "ROUTES OK", "DROPPED 0"], [NEON.green, NEON.cyan, NEON.green], 2.6, 0.7, X + 0.3, 4.6, r.zB + 0.45, { px: 128 });
  steam(X - 10, 0.3, -7.2, 8);
  steam(X + 10.5, 0.3, -14.5, 8);
  sprite("robot", X + 4.8, 0.075, -7.1);

  light(X - 6, 5.6, -8.6, "#ffcf9a", 8, 11);
  light(X + 4, 5.6, -9.4, "#ffcf9a", 7, 10);
  light(RX, 1.6, BZ + 2.3, NEON.cyan, 4, 5);
  light(SX, 3, SZ + 2.6, NEON.cyan, 4, 6);
}
