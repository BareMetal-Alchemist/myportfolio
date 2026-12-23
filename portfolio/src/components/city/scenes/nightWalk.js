// Contact: a first-person night walk. The camera is the netrunner's eyes on
// the right-hand sidewalk, looking down the boulevard; the page's contact card
// is the phone in their hands. Nothing here moves the camera: the street
// scrolls past instead (buildings, signs, lamps, people, traffic), wrapping
// round in a loop, and the shared road and sidewalk textures slide with it.
// The walk eases in as the reader arrives in district 12.

import { fireEscape, drainpipe, acUnits, holoAd, wire, rubbish, steamVent, litWindow, lightBeam } from "./details";

const W_DISTRICT = 12;
const SPEED = 2.1; // walking pace, world units a second

export default function nightWalk(K, X) {
  const { THREE, T, R, pick, root, updaters, lambert, neon, dark, metal, trim, box, plane, light, building, sign, sprite, screenMat, every, NEON, skipBack, skipMid, ground } = K;
  const X0 = X - 16; // things wrap from here (behind the camera)...
  const LOOP = 126; // ...to X0 + LOOP, far down the street
  skipBack.push([X - 18, X + 400]);
  skipMid.push([X - 18, X + 400]);

  const NEAR = 7.7; // our side's building line (the camera walks at z ~6.2)
  const FAR = -4.5; // the far side's building line
  const COLORS = [NEON.pink, NEON.cyan, NEON.orange, NEON.purple, NEON.green, NEON.yellow];
  const WORDS = ["RAMEN", "BAR", "HOTEL", "24H", "CAFE", "CLINIC", "BYTES", "ARCADE", "MODS", "REPAIR", "KARAOKE", "SUSHI", "DATA", "NOODLE", "TATTOO", "VPN"];
  const shopTex = ["#ffe6c0", "#d8f4ff", "#ffd0ec", "#e0ffd8", "#fff0b0"].map((tint, i) => T.shopTexture(40 + i * 3, tint));
  const awnings = [["#c83a5a", "#f0e0e0"], ["#2a8a9a", "#e8f0f0"], ["#8a4ac8", "#f0e8ff"], ["#d88a2a", "#fff0d8"]].map(([a, b]) => new THREE.MeshLambertMaterial({ map: T.stripeTexture(a, b) }));

  const movers = [];
  // v: the object's own speed toward the camera (-x), on top of the walk
  const mover = (x, v = 0) => {
    const g = new THREE.Group();
    g.position.x = x;
    root.add(g);
    const m = { o: g, v, lights: [] };
    movers.push(m);
    return m;
  };
  const lit = (m, dx, y, z, color, intensity, distance) => {
    const spec = light(m.o.position.x + dx, y, z, color, intensity, distance);
    m.lights.push({ spec, dx });
  };
  // a blade sign sticking out from a facade, turned to face down the street
  const blade = (parent, text, color, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = -Math.PI / 2;
    parent.add(g);
    sign(text, color, 0, 0, 0, { vertical: true, px: 0.07, parent: g });
    box(0.5, 0.06, 0.06, metal, -0.25, 0.6, 0, { parent: g, cast: false });
    return g;
  };

  /* ----- buildings, both sides ----- */
  const street = (side) => {
    let x = X0;
    while (x < X0 + LOOP) {
      const w = 4 + R() * 4.5;
      const m = mover(x + w / 2);
      const g = m.o;
      const d = 7 + R() * 3;
      const h = side < 0 ? 9 + R() * 16 : 8 + R() * 12;
      const face = side < 0 ? FAR : NEAR;
      const out = side < 0 ? 1 : -1; // toward the street
      building(0, side < 0 ? FAR : NEAR + d, w, h, d, { parent: g });
      const ry = side < 0 ? 0 : Math.PI;
      if (R() < 0.75) {
        // lit shop front, maybe an awning
        const tint = Math.floor(R() * shopTex.length);
        const glow = new THREE.MeshBasicMaterial({ map: shopTex[tint], color: new THREE.Color(1, 1, 1).multiplyScalar(0.72), toneMapped: false });
        plane(w * 0.78, 2.0, glow, 0, 1.3, face + out * 0.03, { parent: g, ry });
        box(w * 0.86, 0.12, 0.2, trim, 0, 2.3, face + out * 0.05, { parent: g, cast: false });
        if (R() < 0.6) box(w * 0.86, 0.1, 1.2, pick(awnings), 0, 2.55, face + out * 0.6, { parent: g, rx: 0.22 * out });
        lit(m, 0, 2.2, face + out * 1.6, pick(["#ffd8a8", "#bff6ff", "#ffc0e6"]), 7, 7);
      }
      if (R() < 0.7) {
        const color = pick(COLORS);
        blade(g, pick(WORDS), color, (R() < 0.5 ? -1 : 1) * (w / 2 - 0.6), 3.6 + R() * Math.max(0.5, h - 8), face + out * 0.75);
        if (R() < 0.4) lit(m, 0, 4.5, face + out * 1.4, color, 6, 7);
      }
      // neon trim and window units up the facade
      if (R() < 0.5) box(w * 0.92, 0.06, 0.06, neon(pick(COLORS), 2), 0, 3.2 + Math.floor(R() * 3) * 1.44, face + out * 0.05, { parent: g, cast: false });
      if (R() < 0.5) box(0.9, 0.55, 0.45, lambert("#6a6e86"), (R() - 0.5) * (w - 1.2), 3.6 + R() * 4, face + out * 0.22, { parent: g, cast: false });
      // set dressing: fire escapes, pipes, AC units, rubbish by the door
      const end = R() < 0.5 ? -1 : 1;
      if (R() < 0.4 && w > 4.5 && h > 9) fireEscape(K, g, end * (w / 2 - 1.3), face, out, Math.min(5, Math.floor((h - 3) / 2.88)));
      else acUnits(K, g, 0, face, out, h, 1 + Math.floor(R() * 3));
      if (R() < 0.5) drainpipe(K, g, -end * (w / 2 - 0.2), face, out, h);
      if (R() < 0.3) rubbish(K, g, (R() - 0.5) * (w - 1.6), 0.18, face + out * 0.55);
      // a vertical ad screen sticking out from the wall, facing down the street
      if (R() < 0.22 && h > 11) holoAd(K, g, -end * (w / 2 - 0.5), 4.6 + R() * (h - 10), face + out * 1.1, 1.3, 3.0, { ry: -Math.PI / 2, seed: Math.floor(R() * 40) });
      // lit windows upstairs, with people, plants, a cat or a TV inside
      const floors = Math.floor((h - 3.9) / 1.44);
      for (let k = 0, n = 1 + Math.floor(R() * 4); k < n && floors > 0; k += 1) {
        litWindow(K, g, (R() - 0.5) * (w - 1.4), 4.4 + Math.floor(R() * floors) * 1.44, face + out * 0.03, { ry });
      }
      // a window planter
      if (R() < 0.35) {
        const wy = 3.3 + Math.floor(R() * 3) * 1.44;
        box(1.2, 0.25, 0.3, lambert("#3a2a2a"), (R() - 0.5) * (w - 2), wy, face + out * 0.18, { parent: g, cast: false });
      }
      // power lines strung across to the other side now and then
      if (side < 0 && R() < 0.3) wire(K, g, new THREE.Vector3(0, Math.min(h, 9), face + 0.1), new THREE.Vector3(1.5, 7 + R() * 2, NEAR - 0.1), 1.1);
      x += w + 0.15;
    }
  };
  street(-1);
  street(1);

  /* ----- street furniture ----- */
  // lamp posts on both curbs
  for (let i = 0; i < 9; i += 1) {
    [
      [5.35, -1],
      [-2.15, 1],
    ].forEach(([z, dir], s) => {
      const m = mover(X0 + i * 14 + s * 7);
      box(0.14, 5, 0.14, metal, 0, 0.18, z, { parent: m.o });
      box(0.12, 0.12, 1.2, metal, 0, 5.1, z + dir * 0.55, { parent: m.o, cast: false });
      box(0.3, 0.12, 0.5, neon("#d8ecff", 3), 0, 4.98, z + dir * 1.05, { parent: m.o, cast: false });
      lit(m, 0, 4.7, z + dir * 1.05, "#cfe6ff", 9, 9);
      lightBeam(K, m.o, 0, 4.92, z + dir * 1.05, { r: 1.5, strength: 0.075 });
    });
  }
  // cables and lanterns strung across the street, and holo banners
  for (let i = 0; i < 6; i += 1) {
    const m = mover(X0 + 6 + i * 21);
    const y = 6.4 + R() * 1.6;
    box(0.03, 0.03, NEAR - FAR, dark, 0, y, (NEAR + FAR) / 2, { parent: m.o, cast: false });
    for (let k = 0; k < 7; k += 1) {
      const z = FAR + 0.8 + k * ((NEAR - FAR - 1.6) / 6);
      const sag = Math.sin((k / 6) * Math.PI) * 0.5;
      box(0.01, 0.35, 0.01, dark, 0, y - sag - 0.35, z, { parent: m.o, cast: false });
      box(0.26, 0.3, 0.26, neon(k % 2 ? "#ff6ab0" : "#ffd27a", 2.2), 0, y - sag - 0.65, z, { parent: m.o, cast: false });
    }
    if (i % 2 === 0) {
      const words = [
        ["OPEN 24H", "NEW MODS", "DEFEND"],
        ["RAMEN", "HOT", "NOW"],
        ["SECURE", "YOUR", "STACK"],
      ][i / 2];
      const tex = T.billboardTexture(words, { w: 72, h: 22, colors: [pick(COLORS), pick(COLORS), pick(COLORS)] });
      const ad = plane(4.4, 1.6, screenMat(tex, 1.5), 0, y + 1.6, 1.6, { parent: m.o, ry: -Math.PI / 2 });
      ad.renderOrder = 1;
      box(0.08, 1.7, 4.5, dark, 0.06, y + 0.75, 1.6, { parent: m.o, cast: false });
      let word = 0;
      tex.offset.y = 1 - 1 / words.length;
      every(2 + i * 0.3, () => {
        word = (word + 1) % words.length;
        tex.offset.y = 1 - (word + 1) / words.length;
      });
      lit(m, 0, y + 1.4, 1.6, pick(COLORS), 6, 9);
    }
  }
  // vending machines, bins, a noodle cart, bollards
  const vend = T.shopTexture(5, "#9fe8ff");
  for (let i = 0; i < 5; i += 1) {
    const m = mover(X0 + 10 + i * 25);
    const side = i % 2 ? -1 : 1;
    const z = side > 0 ? NEAR - 0.5 : FAR + 0.5;
    const ry = side > 0 ? Math.PI : 0;
    box(0.8, 1.9, 0.7, lambert("#c8ccd8"), 0, 0.18, z, { parent: m.o });
    plane(0.62, 1.2, screenMat(vend, 1.4), 0, 1.45, z - side * 0.36, { parent: m.o, ry });
    box(0.8, 1.9, 0.7, lambert("#3a4a6a"), 0.9, 0.18, z, { parent: m.o });
    plane(0.62, 1.2, screenMat(vend, 1.1), 0.9, 1.45, z - side * 0.36, { parent: m.o, ry });
    box(0.5, 0.7, 0.5, lambert("#2a4a3a"), -1.2, 0.18, z, { parent: m.o });
    lit(m, 0.45, 1.6, z - side * 1.2, "#9fe8ff", 4, 4);
  }
  {
    const m = mover(X + 38);
    const z = FAR + 1.2;
    box(2.2, 0.9, 1.0, lambert("#7a3a2a"), 0, 0.18, z, { parent: m.o });
    box(2.4, 0.08, 1.4, pick(awnings), 0, 2.4, z, { parent: m.o, cast: false });
    [-1.1, 1.1].forEach((dx) => box(0.06, 1.4, 0.06, metal, dx, 1.08, z + 0.6, { parent: m.o, cast: false }));
    box(0.3, 0.3, 0.3, neon("#ff3b3b", 2.2), 0.8, 2.0, z + 0.6, { parent: m.o, cast: false });
    const s = sprite("vendor", X + 38, 0.18, z - 0.7);
    s.rotation.set(0, -Math.PI / 2, 0);
    m.o.attach(s);
    lit(m, 0, 2, z + 1.2, "#ffcf7a", 7, 7);
  }

  /* ----- steam from the road, and the tower at the end of the street ----- */
  for (let i = 0; i < 4; i += 1) {
    const m = mover(X0 + 12 + i * 31);
    steamVent(K, m.o, 0, i % 2 ? 0.6 : 3.0);
  }
  {
    // far beyond the loop, so it never gets closer: a megatower with a giant
    // screen that glows through the fog
    const TX = X + 142;
    building(TX, 1.6 + 18, 12, 90, 36, { variant: 5 });
    const tt = T.billboardTexture(["CYBER", "SECURE", "DEFEND", "ONLINE"], { w: 22, h: 40, colors: [NEON.cyan, NEON.pink, NEON.purple, NEON.green] });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(13, 24), new THREE.MeshBasicMaterial({ map: tt, color: new THREE.Color(1.6, 1.6, 1.6), toneMapped: false, fog: false }));
    screen.position.set(TX - 6.1, 24, 1.6);
    screen.rotation.y = -Math.PI / 2;
    root.add(screen);
    let k = 0;
    tt.offset.y = 0.75;
    every(2.4, () => {
      k = (k + 1) % 4;
      tt.offset.y = 1 - (k + 1) / 4;
    });
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(NEON.red).multiplyScalar(5), toneMapped: false, fog: false }));
    beacon.position.set(TX, 91, 1.6);
    root.add(beacon);
    updaters.push((t) => (beacon.visible = Math.sin(t * 2) > 0));
  }

  /* ----- a bus stop, crosswalks and a cat on an awning ----- */
  {
    const m = mover(X + 58);
    const g = m.o;
    const z = FAR + 0.9;
    const glass = new THREE.MeshLambertMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.18, depthWrite: false });
    box(3.6, 0.1, 1.4, lambert("#2a2e44"), 0, 2.6, z + 0.3, { parent: g });
    box(3.6, 0.05, 0.06, neon(NEON.cyan, 2), 0, 2.6, z + 1.0, { parent: g, cast: false });
    [-1.75, 1.75].forEach((dx) => box(0.08, 2.4, 0.08, metal, dx, 0.18, z + 0.9, { parent: g }));
    box(3.5, 2.2, 0.04, glass, 0, 0.3, z - 0.35, { parent: g, cast: false });
    box(2.4, 0.1, 0.45, lambert("#5a5e78"), -0.4, 0.62, z, { parent: g });
    holoAd(K, g, 1.35, 1.0 + 0.7, z - 0.3, 0.9, 1.5, { seed: 6 });
    // route sign on a pole
    box(0.07, 3.1, 0.07, metal, -2.3, 0.18, z + 1.1, { parent: g });
    sign("BUS 42", NEON.yellow, -2.3, 3.0, z + 1.1, { px: 0.035, parent: g });
    const rider = sprite("phone", X + 58 - 0.6, 0.18, z + 0.1);
    rider.rotation.set(0, -Math.PI / 2, 0);
    g.attach(rider);
    lit(m, 0, 2.3, z + 0.6, "#bff6ff", 5, 6);
  }
  const zebra = lambert("#c8cce0", { emissive: 0x202436 });
  [X + 30, X + 92].forEach((cx) => {
    const m = mover(cx);
    for (let k = 0; k < 9; k += 1) box(2.2, 0.012, 0.42, zebra, 0, 0.014, -1.5 + k * 0.78, { parent: m.o, cast: false });
    // walk signals on both curbs
    [
      [-2.2, 1],
      [5.4, -1],
    ].forEach(([z, dir]) => {
      box(0.1, 2.6, 0.1, metal, -1.4, 0.18, z, { parent: m.o });
      box(0.3, 0.4, 0.2, dark, -1.4, 2.55, z + dir * 0.05, { parent: m.o, cast: false });
      box(0.2, 0.15, 0.05, neon(NEON.green, 3), -1.5, 2.72, z, { parent: m.o, cast: false });
    });
  });
  {
    // a cat curled up on a shop awning across the street
    const s = sprite("cat", X + 46, 2.66, FAR + 0.9);
    s.rotation.set(0, -Math.PI / 2, 0);
    movers.push({ o: s, v: 0, lights: [] });
  }

  /* ----- people ----- */
  const face = (s) => {
    s.rotation.set(0, -Math.PI / 2, 0);
    return s;
  };
  const walkers = ["walker0", "walker1", "umbrella", "phone", "kid", "walker0", "robot", "walker1", "umbrella", "runner"];
  // oncoming on our sidewalk (pass either side of us) and on the far one
  walkers.forEach((name, i) => {
    const lane = [7.25, -2.7, 7.1, -3.6][i % 4];
    const x = X0 + 8 + i * (LOOP / walkers.length) + R() * 4;
    const own = name === "runner" ? 4.2 : name === "robot" ? 0.9 : 1.1 + R() * 0.4;
    const s = face(sprite(name, x, 0.18, lane, { scale: name === "kid" ? 0.85 : 1 }));
    movers.push({ o: s, v: own, lights: [], near: lane > 0 });
  });
  // people standing about
  [
    ["hacker", 14, -3.7],
    ["phone", 31, NEAR - 0.4],
    ["lead", 52, -3.8],
    ["operator1", 70, NEAR - 0.5],
    ["walker1", 88, -3.6],
    ["cat", 22, FAR + 0.4],
  ].forEach(([name, dx, z]) => {
    const s = face(sprite(name, X0 + dx, 0.18, z));
    movers.push({ o: s, v: 0, lights: [] });
  });
  // a drone keeping pace overhead
  sprite("drone", X + 6, 5.2, 3.6, { bob: 0.2 });

  /* ----- traffic ----- */
  const car = (x, lane, v, color) => {
    const m = mover(x, v);
    const g = m.o;
    const dir = Math.sign(v) || 1; // + comes toward us (front at -x)
    box(3.4, 0.6, 1.6, lambert(color), 0, 0.3, lane, { parent: g });
    box(2, 0.5, 1.4, lambert("#141a30"), 0.2 * dir, 0.9, lane, { parent: g });
    box(0.06, 0.16, 1.2, neon(NEON.white, 4), -1.72 * dir, 0.6, lane, { parent: g, cast: false });
    box(0.06, 0.16, 1.2, neon(NEON.red, 4), 1.72 * dir, 0.6, lane, { parent: g, cast: false });
    box(3.2, 0.04, 1.4, neon(pick([NEON.cyan, NEON.pink, NEON.purple]), 2.5), 0, 0.22, lane, { parent: g, cast: false });
    g.position.y = 0.4;
    lit(m, -2.4 * dir, 0.8, lane, dir > 0 ? "#e8f4ff" : NEON.red, dir > 0 ? 6 : 3, 6);
    return m;
  };
  car(X + 20, -0.2, 9, "#3a2a5a");
  car(X + 75, 0.4, 11, "#2a3a5a");
  car(X + 40, 3.5, -6.5, "#5a2a3a");
  car(X + 100, 3.3, -5, "#2a4a4a");

  /* ----- the walk ----- */
  let walk = 0;
  const { roadTex, walkTex } = ground;
  updaters.push((t, dt) => {
    const tr = K.state.track;
    const want = !tr ? 0 : tr.from === W_DISTRICT ? 1 : tr.to === W_DISTRICT ? tr.t : 0;
    walk += (want - walk) * Math.min(1, dt * 2);
    const s = walk * SPEED * dt;
    roadTex.offset.x += s / 9;
    walkTex.forEach((tx) => {
      tx.offset.x += s / 2;
    });
    for (let i = 0; i < movers.length; i += 1) {
      const m = movers[i];
      const p = m.o.position;
      p.x -= s + m.v * dt;
      if (p.x < X0) p.x += LOOP;
      else if (p.x > X0 + LOOP) p.x -= LOOP;
      for (let k = 0; k < m.lights.length; k += 1) m.lights[k].spec.x = p.x + m.lights[k].dx;
      // people on our side step out of view just before they'd brush the lens
      if (m.near) m.o.visible = p.x > X + 2.2 || p.x < X - 1;
    }
  });
}
