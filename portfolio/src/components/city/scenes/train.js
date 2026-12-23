// Experience: a cutaway monorail train, one car per job, most recent first.
// It runs on a viaduct LIFT units above the street, between two station
// towers: the streaming city loops inside those towers, so its seam is never
// on screen, and the climb up to the track gives the camera a longer entrance. As the
// page scrolls through the jobs (data-car items) the camera pans car to car
// and the netrunner walks along with it. The train is under way the whole
// time: the track, poles and city behind it stream past on a loop, and each
// car projects a hologram of its job's highlights as you reach it.
import experience, { sideQuests } from "../../../data/experience";
import { holo, mesh, screen, packets, board, player, patrol } from "./common";
import { holoStack, reading as readingOf } from "./holo";

const SPEED = 9; // how fast the world streams past (units per second)
export const LIFT = 6.5; // track height above the street (CAMERAS[8] adds it too)
const rand = (a, b) => a + Math.random() * (b - a);

export const CAR_STEP = 10;
const CARS = [
  { label: "01 SAIC", color: "#05d9e8" },
  { label: "02 CSUF IT", color: "#01ff89" },
  { label: "03 AR LAB", color: "#ff2a6d" },
  { label: "04 ML LAB", color: "#b967ff" },
  { label: "05 CYBER CLINIC", color: "#ff9e00" },
  { label: "06 REPAIR BAY", color: "#fff06a" },
];

export default function train(K, X) {
  const { THREE, T, box, plane, lambert, neon, sprite, updaters, NEON, metal, dark } = K;
  // everything below is built at track level and lifted at the end; lights are
  // world-space specs, so they take the lift here
  const light = (x, y, z, ...rest) => K.light(x, y + LIFT, z, ...rest);
  const base = K.root.children.length;
  const L = 9.4;
  const ZF = -4.75;
  const ZB = -8.45;
  const ZC = (ZF + ZB) / 2;
  const FLOOR = 1.0;
  const TOP = 4.4;
  const WALL = ZB + 0.16; // inner face of the back wall
  const len = CAR_STEP * (CARS.length - 1);
  K.skipBack.push([X - 22, X + len + 24]);
  K.skipMid.push([X - 22, X + len + 24]);
  const X0 = X - 22;
  const SPAN = len + 46;
  // position along the looping strip, moving toward +x (the train heads -x)
  const loop = (base, t, speed) => X0 + ((((base - X0 + t * speed) % SPAN) + SPAN) % SPAN);

  /* ----- track: rails stay put, the ballast and ties stream past ----- */
  [-5.7, -7.5].forEach((z) => box(SPAN, 0.12, 0.14, metal, X0 + SPAN / 2, 0.05, z, { cast: false }));
  const ties = tieTexture(THREE);
  ties.repeat.set(SPAN / 0.9, 1);
  const bed = plane(SPAN, 4.6, new THREE.MeshLambertMaterial({ map: ties }), X0 + SPAN / 2, 0.04, -6.6, { rx: -Math.PI / 2 });
  bed.receiveShadow = true;
  updaters.push((t, dt) => {
    ties.offset.x = (ties.offset.x - (dt * SPEED) / 0.9) % 1;
  });

  /* ----- the world outside, on a loop ----- */
  const movers = [];
  const addMover = (g, from, speed, ground = false) => {
    if (ground) g.position.y = -LIFT; // buildings stand on the street, not the viaduct
    K.root.add(g);
    movers.push({ g, base: from, speed });
  };
  // near and far rows of buildings (parallax: the far row moves slower)
  [
    { z: -11, speed: SPEED * 0.55, hR: [6, 13], step: [5.5, 8] },
    { z: -17.5, speed: SPEED * 0.25, hR: [14, 26], step: [6, 9] },
  ].forEach((row) => {
    for (let x = 0; x < SPAN; ) {
      const w = rand(row.step[0] - 1.5, row.step[1] - 1.5);
      const g = new THREE.Group();
      K.building(0, row.z, w, rand(row.hR[0], row.hR[1]), 5, { parent: g });
      addMover(g, X0 + x, row.speed, true);
      x += w + rand(0.4, 1.6);
    }
  });
  // catenary poles behind the train, and low fence posts in front of it
  for (let x = 0; x < SPAN; x += 11) {
    const g = new THREE.Group();
    box(0.22, 6.2, 0.22, metal, 0, 0, -9.3, { parent: g });
    box(0.12, 0.12, 3.4, metal, 0, 5.6, -7.7, { parent: g, cast: false });
    box(0.1, 0.1, 0.1, neon(NEON.red, 3), 0, 6.25, -9.3, { parent: g, cast: false });
    addMover(g, X0 + x, SPEED);
  }
  for (let x = 0; x < SPAN; x += 3.2) {
    const g = new THREE.Group();
    box(0.12, 0.7, 0.12, lambert("#3a3e52"), 0, 0, -3.95, { parent: g, cast: false });
    box(0.14, 0.05, 0.14, neon(NEON.cyan, 1.6), 0, 0.7, -3.95, { parent: g, cast: false });
    addMover(g, X0 + x, SPEED);
  }
  // street lights sweeping across the cars as they pass
  const sweep = [0, 1, 2].map((k) => ({ spec: light(X0, 3.4, -2.6, "#ffd2a0", 7, 9), base: X0 + (k * SPAN) / 3 }));
  updaters.push((t) => {
    movers.forEach((m) => {
      m.g.position.x = loop(m.base, t, m.speed);
    });
    sweep.forEach((s) => {
      s.spec.x = loop(s.base, t, SPEED);
    });
  });

  /* ----- the city outside, scrolling past the windows ----- */
  const outside = T.facadeTextures(777, "#221c38").emissive;
  outside.wrapS = THREE.RepeatWrapping;
  outside.repeat.set(1.4, 0.8);
  const outsideMat = new THREE.MeshBasicMaterial({ map: outside, color: new THREE.Color(0.75, 0.6, 1.1), toneMapped: false });
  updaters.push((t, dt) => {
    outside.offset.x = (outside.offset.x - dt * 1.6) % 1;
  });
  const wallTex = T.wallPanelTexture();
  wallTex.repeat.set(3, 1);
  const wallMat = new THREE.MeshLambertMaterial({ map: wallTex, color: "#d8d0ff" });
  const shellMat = lambert("#2a2c44");
  const wheelMat = lambert("#1a1a24");
  const wheels = [];

  const mark = K.root.children.length; // everything from here rides in the train
  const doorGreen = neon(NEON.green, 3);
  const doorRed = neon(NEON.red, 3);
  const routeTex = T.tickerTexture(["CAREER LINE EXPRESS", "NEXT: TERMINAL SOFTWARE", "THEN: NIGHT MARKET", "CYBER CLASSROOM", "SECURITY OPS CENTER"], {
    colors: ["#ffb000", "#3fe8ff", "#7dff8a", "#c58aff", "#ff4d8d"],
  }).texture;
  routeTex.repeat.set(0.35, 1);
  const route = [routeTex];
  CARS.forEach((car, i) => {
    const cx = X + i * CAR_STEP;
    /* shell */
    box(L, 0.6, 3.7, shellMat, cx, 0.2, ZC);
    box(L, 0.06, 0.06, neon(car.color, 2.4), cx, 0.55, ZF, { cast: false });
    box(L, 0.25, 3.7, lambert("#20222e"), cx, 0.75, ZC, { cast: false });
    box(L, 0.04, 0.05, neon(car.color, 1.6), cx, FLOOR, ZF + 0.02, { cast: false });
    box(L + 0.2, 0.3, 3.9, shellMat, cx, TOP, ZC);
    box(L + 0.2, 0.05, 0.05, neon(car.color, 2), cx, TOP + 0.3, ZF - 0.05, { cast: false });
    box(L - 1, 0.04, 0.16, neon("#d8ecff", 1.4), cx, TOP - 0.05, ZC - 0.4, { cast: false });
    box(L, TOP - FLOOR, 0.16, wallMat, cx, FLOOR, ZB + 0.08);
    // end walls: back half only, so the cutaway stays open
    [-1, 1].forEach((s) => {
      const ex = cx + s * (L / 2 - 0.08);
      box(0.16, TOP - FLOOR, 1.3, shellMat, ex, FLOOR, ZB + 0.65);
      box(0.16, 0.9, 3.4, shellMat, ex, TOP - 0.9, ZC);
      box(0.06, TOP - FLOOR - 0.9, 0.06, neon(car.color, 1.6), ex, FLOOR, ZB + 1.32, { cast: false });
    });
    // windows at both ends of the car
    [-3.3, 3.3].forEach((dx) => {
      box(2.1, 1.35, 0.06, dark, cx + dx, 2.0, WALL + 0.01, { cast: false });
      plane(1.9, 1.15, outsideMat, cx + dx, 2.68, WALL + 0.05);
      box(1.9, 0.05, 0.08, neon(car.color, 1.1), cx + dx, 3.28, WALL + 0.06, { cast: false });
    });
    K.sign(car.label, car.color, cx, 3.95, WALL + 0.02, { px: 0.035 });
    // bogies and wheels
    [-3.2, 3.2].forEach((dx) => {
      box(2.2, 0.25, 2.4, dark, cx + dx, 0.12, ZC, { cast: false });
      [-0.6, 0.6].forEach((wx) => {
        const w = mesh(K, new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12), wheelMat, cx + dx + wx, 0.3, ZF - 0.85);
        w.rotation.x = Math.PI / 2;
        wheels.push(w);
      });
    });
    // gangway to the next car
    if (i < CARS.length - 1) box(CAR_STEP - L, 2.6, 2.2, lambert("#16161e"), cx + CAR_STEP / 2, FLOOR, ZC - 0.4);
    light(cx, TOP - 0.4, ZC + 0.6, "#d8e8ff", 5, 7);
  });
  updaters.push((t, dt) => {
    wheels.forEach((w) => {
      w.rotation.y += dt * 6;
    });
  });

  const W = (i) => X + i * CAR_STEP;

  /* ----- car 1: SAIC, security engineering ----- */
  {
    const cx = W(0);
    const logs = T.logScreenTexture(201, "#4ff0ff");
    const net = T.networkTexture(44);
    const bars = T.barsTexture(45);
    const graph = T.trafficGraphTexture();
    screen(K, logs, 1.7, 1.0, cx - 0.95, 3.0, WALL + 0.02, { k: 1.4 });
    screen(K, net.texture, 1.7, 1.0, cx + 0.95, 3.0, WALL + 0.02, { k: 1.5 });
    screen(K, bars.texture, 1.7, 0.9, cx - 0.95, 1.85, WALL + 0.02, { k: 1.4 });
    screen(K, graph.texture, 1.7, 0.9, cx + 0.95, 1.85, WALL + 0.02, { k: 1.4 });
    updaters.push((t, dt) => {
      logs.offset.y = (logs.offset.y + dt * 0.1) % 1;
      net.update(t);
      if (Math.floor(t * 8) % 2) bars.update(t);
    });
    K.every(0.25, () => graph.update());
    box(4.4, 0.08, 0.8, lambert("#2a2e48"), cx, FLOOR + 0.8, ZB + 0.75);
    sprite("operator0", cx - 0.8, FLOOR, ZB + 1.4, { scale: 0.85 });
    board(K, ["ALERT", "TRIAGE", "RESOLVED"], [NEON.red, NEON.orange, NEON.green], 1.6, 0.45, cx + 3.3, 3.75, WALL + 0.03, { px: 96, k: 1.2 });
    // telemetry pipeline running along the ceiling
    const py = TOP - 0.45;
    const pz = ZB + 0.4;
    const pipe = mesh(K, new THREE.CylinderGeometry(0.1, 0.1, L - 0.4, 8), lambert("#3a3e5a"), cx, py, pz);
    pipe.rotation.z = Math.PI / 2;
    packets(K, [0, 1, 2].map((k) => ({ points: [[cx - 4.5, py, pz + 0.18], [cx + 4.5, py, pz + 0.18]], color: ["#3fe8ff", "#c58aff", "#5dff8a"][k] })), () => Math.floor(Math.random() * 3), { count: 14, size: 0.12, speed: 2.2 });
    light(cx, 2.6, ZB + 1.6, NEON.cyan, 3, 4);
  }

  /* ----- car 2: CSUF IT support ----- */
  {
    const cx = W(1);
    box(3.2, 1.0, 0.9, lambert("#2a3a3a"), cx + 0.6, FLOOR, ZB + 1.2);
    box(3.3, 0.05, 1.0, neon(NEON.green, 1.6), cx + 0.6, FLOOR + 1.0, ZB + 1.2, { cast: false });
    box(0.9, 0.55, 0.05, dark, cx + 0.2, FLOOR + 1.05, ZB + 1.0, { cast: false });
    plane(0.82, 0.48, K.screenMat(T.logScreenTexture(211, "#7dff8a"), 1.3), cx + 0.2, FLOOR + 1.33, ZB + 1.03);
    K.sign("HELP DESK", NEON.green, cx + 0.6, 3.2, WALL + 0.03, { px: 0.04 });
    board(K, ["TICKET OPEN", "IMAGING", "RESOLVED"], [NEON.orange, NEON.cyan, NEON.green], 2.2, 0.55, cx - 0.5, 2.45, WALL + 0.03, { px: 128 });
    for (let k = 0; k < 5; k += 1) box(0.9, 0.06, 0.6, lambert(k % 2 ? "#3a3e50" : "#4a4e62"), cx - 2.6, FLOOR + 0.4 + k * 0.08, ZB + 1.0, { cast: false });
    box(1.0, 0.4, 0.7, dark, cx - 2.6, FLOOR, ZB + 1.0);
    const rack = T.rackTexture();
    box(0.8, 2.2, 0.6, new THREE.MeshLambertMaterial({ map: rack, emissive: 0xffffff, emissiveMap: rack, emissiveIntensity: 0.6 }), cx + 3.9, FLOOR, ZB + 0.8);
    sprite("kid", cx + 2.4, FLOOR, ZB + 2.2, { scale: 0.9 });
    light(cx, 2.4, ZB + 1.8, NEON.green, 2.5, 4);
  }

  /* ----- car 3: AR research ----- */
  {
    const cx = W(2);
    const hand = T.handTexture();
    screen(K, hand.texture, 2.6, 1.9, cx - 0.6, 2.55, WALL + 0.02, { k: 1.45 });
    updaters.push((t) => hand.update(t));
    box(0.9, 0.9, 0.9, lambert("#2a2c40"), cx + 2.4, FLOOR, ZB + 1.6);
    const watch = new THREE.Group();
    watch.position.set(cx + 2.4, FLOOR + 1.8, ZB + 1.6);
    K.root.add(watch);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 8, 28), holo(K, NEON.pink, { wireframe: false, opacity: 0.8 }));
    watch.add(band);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 20), holo(K, NEON.yellow, { wireframe: false, opacity: 0.85 }));
    face.rotation.x = Math.PI / 2;
    face.position.z = 0.4;
    watch.add(face);
    const scan = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 0.9, 20, 1, true), holo(K, NEON.cyan, { wireframe: false, opacity: 0.12 }));
    scan.position.set(cx + 2.4, FLOOR + 1.35, ZB + 1.6);
    K.root.add(scan);
    updaters.push((t) => {
      watch.rotation.y = t * 0.9;
      watch.position.y = FLOOR + 1.8 + Math.sin(t * 1.6) * 0.08;
    });
    // a phone on a tripod, tracking
    [-0.25, 0, 0.25].forEach((a) => box(0.04, 1.1, 0.04, metal, cx - 3.2 + a, FLOOR, ZB + 1.6 + Math.abs(a) * 0.6, { cast: false }));
    box(0.3, 0.55, 0.06, dark, cx - 3.2, FLOOR + 1.1, ZB + 1.7);
    box(0.24, 0.45, 0.02, neon(NEON.cyan, 1.4), cx - 3.2, FLOOR + 1.15, ZB + 1.74, { cast: false });
    sprite("walker1", cx + 1.1, FLOOR, ZB + 2.3, { scale: 0.9 });
    light(cx + 2.4, 2.6, ZB + 2.2, NEON.pink, 3, 4);
  }

  /* ----- car 4: machine learning and quantum ----- */
  {
    const cx = W(3);
    const sizes = [1.8, 1.5, 1.2, 0.9, 0.6];
    sizes.forEach((s, k) => {
      const x = cx - 3.4 + k * 0.85;
      mesh(K, new THREE.PlaneGeometry(s, s, 4, 4), holo(K, k % 2 ? NEON.purple : NEON.cyan, { opacity: 0.55 }), x, 2.5, ZB + 1.3);
      const fm = mesh(K, new THREE.PlaneGeometry(s * 0.9, s * 0.9), holo(K, k % 2 ? NEON.purple : NEON.cyan, { wireframe: false, opacity: 0.12 }), x, 2.5, ZB + 1.31);
      fm.rotation.y = 0;
    });
    K.sign("CNN", NEON.cyan, cx - 1.7, 3.75, WALL + 0.03, { px: 0.04 });
    const bloch = new THREE.Group();
    bloch.position.set(cx + 2.4, 2.5, ZB + 1.5);
    K.root.add(bloch);
    bloch.add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), holo(K, NEON.purple, { opacity: 0.5 })));
    const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.9, 6), neon(NEON.white, 2));
    bloch.add(axis);
    const vec = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6), neon(NEON.pink, 3));
    stick.position.y = 0.35;
    vec.add(stick);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 8), neon(NEON.pink, 3));
    head.position.y = 0.75;
    vec.add(head);
    bloch.add(vec);
    updaters.push((t) => {
      bloch.rotation.y = t * 0.4;
      vec.rotation.z = Math.sin(t * 0.9) * 1.2;
      vec.rotation.x = Math.cos(t * 0.7) * 0.6;
    });
    K.sign("QUBIT", NEON.purple, cx + 2.4, 3.75, WALL + 0.03, { px: 0.04 });
    const loss = T.trafficGraphTexture();
    screen(K, loss.texture, 1.4, 0.8, cx + 0.3, 1.75, WALL + 0.02, { k: 1.3 });
    K.every(0.3, () => loss.update());
    light(cx, 2.6, ZB + 2, NEON.purple, 3, 4.5);
  }

  /* ----- car 5: cyber clinic ----- */
  {
    const cx = W(4);
    board(K, ["PHISHING", "PASSWORDS", "SCAMS", "SECURITY+"], [NEON.orange, NEON.cyan, NEON.pink, NEON.green], 3.2, 1.4, cx - 0.6, 2.6, WALL + 0.02, { px: 128, k: 1.1, period: 2 });
    [0, 1].forEach((row) => box(3.4, 0.45, 0.45, lambert("#3a3048"), cx - 0.6, FLOOR, ZB + 2.0 + row * 0.9));
    sprite("phone", cx - 1.6, FLOOR + 0.1, ZB + 2.3, { scale: 0.8 });
    sprite("umbrella", cx + 0.6, FLOOR + 0.1, ZB + 2.4, { scale: 0.7 });
    sprite("lead", cx + 2.9, FLOOR, ZB + 1.6, { scale: 0.85 });
    light(cx, 2.6, ZB + 2, NEON.orange, 3, 4.5);
  }

  /* ----- car 6: repair bay ----- */
  {
    const cx = W(5);
    box(3.6, 0.08, 0.9, lambert("#3a3a48"), cx - 0.8, FLOOR + 0.9, ZB + 1.0);
    [[-2.4, 0.6], [0.8, 0.6]].forEach(([dx]) => box(0.08, 0.9, 0.8, metal, cx + dx, FLOOR, ZB + 1.0));
    box(0.7, 1.2, 1.0, lambert("#2a2c38"), cx - 1.6, FLOOR + 0.98, ZB + 1.0);
    plane(0.02, 1.0, neon(NEON.cyan, 1.5), cx - 1.24, FLOOR + 1.58, ZB + 1.0);
    const inner = plane(0.6, 1.0, neon("#7a5aff", 1.4), cx - 1.6, FLOOR + 1.58, ZB + 1.51);
    inner.visible = true;
    for (let k = 0; k < 6; k += 1) box(0.12, 0.4, 0.05, lambert(K.pick(["#c83a3a", "#c8a83a", "#5a8ac8", "#8a8a9a"])), cx - 3.6 + k * 0.4, 2.8 + (k % 2) * 0.3, WALL + 0.03, { cast: false });
    board(K, ["MALWARE REMOVED", "REPAIR ORDER", "READY"], [NEON.green, NEON.yellow, NEON.cyan], 2.0, 0.5, cx + 2.4, 3.2, WALL + 0.03, { px: 190 });
    sprite("robot", cx + 1.0, FLOOR, ZB + 1.8, { scale: 0.85 });
    sprite("cat", cx + 3.4, FLOOR, ZB + 1.4);
    light(cx, 2.6, ZB + 2, NEON.yellow, 3, 4.5);
  }

  /* ----- passengers and fittings ----- */
  const handles = [];
  CARS.forEach((car, i) => {
    const cx = W(i);
    // grab rail with hanging handles that swing with the ride
    box(L - 1.2, 0.05, 0.05, metal, cx, TOP - 0.55, ZC + 0.7, { cast: false });
    for (let k = 0; k < 7; k += 1) {
      const h = new THREE.Group();
      h.position.set(cx - 3.6 + k * 1.2, TOP - 0.55, ZC + 0.7);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.03), lambert("#8a8ea8"));
      strap.position.y = -0.17;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), lambert("#d8dcef"));
      ring.position.y = -0.4;
      h.add(strap, ring);
      K.root.add(h);
      handles.push({ h, phase: k * 0.7 + i });
    }
    // benches along the back wall, under the windows
    [-3.3, 3.3].forEach((dx) => {
      box(2.0, 0.45, 0.5, lambert("#3a3456"), cx + dx, FLOOR, ZB + 0.45);
      box(2.0, 0.04, 0.52, neon(car.color, 0.9), cx + dx, FLOOR + 0.45, ZB + 0.45, { cast: false });
    });
    // doors at each end, with an indicator light
    [-1, 1].forEach((sd) => {
      const dxp = cx + sd * (L / 2 - 0.5);
      box(0.7, 2.6, 0.05, lambert("#30334a"), dxp, FLOOR, WALL + 0.03, { cast: false });
      box(0.04, 2.5, 0.06, neon(car.color, 1.2), dxp, FLOOR + 0.05, WALL + 0.06, { cast: false });
      const ind = box(0.14, 0.08, 0.06, neon(NEON.green, 3), dxp, FLOOR + 2.75, WALL + 0.06, { cast: false });
      updaters.push((t) => (ind.material = Math.sin(t * 2 + i) > 0.6 ? doorRed : doorGreen));
      ind.material = doorGreen;
    });
    // route display along the ceiling
    route.forEach((tex, k) => {
      if (k === 0) plane(L - 3.2, 0.2, K.screenMat(tex, 1.6), cx, TOP - 0.25, ZC + 1.2);
    });
  });
  updaters.push((t) => {
    handles.forEach(({ h, phase }) => {
      h.rotation.z = Math.sin(t * 2.2 + phase) * 0.18 + Math.sin(t * 5.3) * 0.04;
    });
    routeTex.offset.x = (routeTex.offset.x + 0.0025) % 1;
  });

  // who's riding: seated passengers on the benches, standing passengers, and
  // a few walking the aisle
  const ride = [
    [["operator1", -3.8, "seat"], ["phone", 3.8, "stand"], ["umbrella", -2.3, "stand"]],
    [["vendor", -1.4, "stand"], ["operator2", -3.0, "seat"], ["umbrella", 3.6, "seat"]],
    [["kid", -1.9, "stand"], ["lead", 3.9, "stand"], ["operator3", 2.8, "seat"]],
    [["phone", -3.9, "stand"], ["operator0", 3.7, "seat"], ["walker0", 0, "walk"]],
    [["kid", -3.8, "stand"], ["operator1", 3.2, "seat"]],
    [["umbrella", -3.9, "stand"], ["phone", -2.6, "seat"], ["walker1", 0, "walk"]],
  ];
  ride.forEach((people, i) => {
    const cx = W(i);
    people.forEach(([name, dx, pose], k) => {
      if (pose === "walk") patrol(K, name, ZB + 2.2, cx - 3.2, cx + 2.6, 0.7, { y: FLOOR, phase: i * 3 + k });
      else if (pose === "seat") sprite(name, cx + dx, FLOOR + 0.2, ZB + 0.75, { scale: 0.8 });
      else sprite(name, cx + dx, FLOOR, ZB + 1.9, { scale: 0.85, bob: 0.02 });
    });
  });
  // a drone pet in the ML car, a duck in the repair bay
  const pet = sprite("drone", W(3) - 1.6, 3.2, ZB + 2.0, { scale: 0.6 });
  updaters.push((t) => {
    pet.position.x = W(3) - 1.6 + Math.sin(t * 0.7) * 1.2;
    pet.position.y = 3.2 + Math.sin(t * 2.1) * 0.12;
  });
  sprite("duck", W(5) - 0.2, FLOOR + 0.98, ZB + 1.0, { scale: 0.7 });

  /* ----- holograms: each job's details pop up above its car ----- */
  const jobs = experience.slice(0, CARS.length);
  const cars = jobs.map((job, i) => {
    const items = holoItems(job);
    // the last car also lists the earlier roles
    if (i === jobs.length - 1 && sideQuests.length)
      items.push({ tag: "Earlier roles", text: sideQuests.map((q) => `${q.role}, ${q.org} (${q.start.slice(-4)})`).join(" · ") });
    const spec = { kicker: [`${job.start} – ${job.end}`, job.type].filter(Boolean).join("   ·   ").toUpperCase(), title: job.role, sub: job.orgDetail ? `${job.org} · ${job.orgDetail}` : job.org, items };
    return holoStack(K, spec, CARS[i].color, W(i), TOP + 0.55, ZC + 0.6, { cols: 2, colW: 5, maxH: 3.55, seed: i });
  });
  const reading = () => readingOf(K, 8);
  updaters.push((t, dt) => {
    const r = reading();
    cars.forEach((c, i) => {
      let show = 0;
      // phones show the full card on the page, so the holograms stay off there
      if (r && r.out < 0.6 && !r.compact) {
        if (i === r.k) show = r.f < 0.5 ? 0.02 + r.hold : 0;
        else if (i === r.k + 1 && r.f >= 0.5) show = 0.02;
      }
      c.update(t, dt, show);
    });
  });

  /* ----- the netrunner walks each car while you read it ----- */
  player(K, ZF - 0.9, FLOOR, X - 3.6, X + len + 3.6, -1.7, () => {
    const r = reading();
    if (!r) return K.state.focusX - 1.7;
    const across = -3.4 + 6.8 * r.hold;
    return W(r.k) + across + (CAR_STEP - 3.4 - across) * r.f;
  });

  /* ----- the whole train rocks gently on its springs ----- */
  const rig = new THREE.Group();
  K.root.children.slice(mark).forEach((o) => rig.add(o));
  K.root.add(rig);

  /* ----- the viaduct and the two station towers ----- */
  const concrete = new THREE.MeshLambertMaterial({ map: T.concreteTexture(5, "#4a4860") });
  box(SPAN, 0.8, 5.4, concrete, X0 + SPAN / 2, -0.8, -6.6);
  box(SPAN, 0.07, 0.07, neon(NEON.cyan, 1.4), X0 + SPAN / 2, -0.45, -3.88, { cast: false });
  for (let x = X0 + 9; x < X0 + SPAN - 6; x += 14) {
    box(1.1, LIFT - 0.8, 1.5, concrete, x, -LIFT, -6.6);
    box(1.7, 0.5, 2.1, concrete, x, -1.3, -6.6, { cast: false });
  }
  // Each tower is deeper and taller than anything in the streaming rows, and
  // centred on the loop's seam, so a building is wholly inside one when it wraps.
  [X0, X0 + SPAN].forEach((sx, i) => {
    K.building(sx, -3.3, 10, 33, 20, { y: -LIFT, parent: K.root });
    // the tunnel mouth the track runs into, with the line's sign above it
    box(0.2, 5.2, 4.4, dark, sx + (i ? -5.1 : 5.1), 0, -6.6, { cast: false });
    box(0.12, 0.12, 4.6, neon(NEON.pink, 2.6), sx + (i ? -5.2 : 5.2), 5.25, -6.6, { cast: false });
    [-4.3, -8.9].forEach((z) => box(0.12, 5.3, 0.12, neon(NEON.pink, 2.6), sx + (i ? -5.2 : 5.2), 0, z, { cast: false }));
    K.sign(i ? "TERMINAL" : "CAREER LINE", NEON.cyan, sx, 9, -3.3, { parent: K.root });
    light(sx + (i ? -6.5 : 6.5), 5, -5, NEON.pink, 4, 7);
  });

  const lifted = new THREE.Group();
  lifted.position.y = LIFT;
  K.root.children.slice(base).forEach((o) => lifted.add(o));
  K.root.add(lifted);
  updaters.push((t) => {
    const joint = Math.max(0, Math.sin(t * 5.3)) ** 24;
    rig.position.y = Math.sin(t * 2.2) * 0.02 + joint * 0.035;
  });
}

/** Sleepers on gravel, one tie per texture repeat. */
function tieTexture(THREE) {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#1c1a24";
  g.fillRect(0, 0, 32, 64);
  for (let k = 0; k < 90; k += 1) {
    g.fillStyle = k % 3 ? "#2a2834" : "#34303e";
    g.fillRect(Math.floor(Math.random() * 32), Math.floor(Math.random() * 64), 2, 2);
  }
  g.fillStyle = "#3a2e28";
  g.fillRect(8, 6, 10, 52);
  g.fillStyle = "#4a3a32";
  g.fillRect(8, 6, 10, 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

/** The text a job's holograms show: its wins, or else its bullets and sub-roles. */
function holoItems(job) {
  const flat = (b) => (typeof b === "string" ? b : `${b.before}${b.link.label}${b.after}`);
  if (job.wins) return job.wins.map((w) => ({ tag: w.tag, text: w.text }));
  const items = job.bullets.map((b) => ({ tag: null, text: flat(b) }));
  (job.roles || []).forEach((r) => items.push({ tag: `${r.role} · ${r.start} – ${r.end}`, text: r.bullets.map(flat).join(" ") }));
  return items;
}
