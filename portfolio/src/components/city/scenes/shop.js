// Projects: a cyber software shop. Each project is a product on display: a
// pedestal with a glass case, a spinning hologram of the product and its spec
// sheet floating above. The shopkeeper walks over to whichever product the
// page is on and pitches it in a speech bubble; the netrunner browses.
import projects from "../../../data/projects";
import { room, holo, mesh, player, patrol } from "./common";
import { holoStack, bubble, reading } from "./holo";

export const BOOTH_STEP = 6.5;
const LOOK = {
  defog: { color: "#05d9e8", icon: "fog" },
  "deep-threes": { color: "#ff9e00", icon: "ball" },
  "pc-build-generator": { color: "#01ff89", icon: "pc" },
  foresight: { color: "#ff2a6d", icon: "watch" },
  "cyber-range": { color: "#b967ff", icon: "shield" },
};
const FALLBACK = ["#05d9e8", "#ff9e00", "#01ff89", "#ff2a6d", "#b967ff", "#fff06a"];
const GREETINGS = ["Featured:", "Project:", "Project:", "Project:", "Project:", "Project:"];

export default function shop(K, X) {
  const { THREE, T, box, plane, lambert, neon, light, sprite, updaters, NEON, dark, metal } = K;
  const items = projects.map((p, i) => ({ p, ...(LOOK[p.id] || { color: FALLBACK[i % FALLBACK.length], icon: "box" }) }));
  const len = BOOTH_STEP * Math.max(0, items.length - 1);
  const W = len + 20;
  const RX = X + len / 2;
  const H = 8.4;
  const DZ = -8.3; // display row
  const AISLE = -6.1;
  const floorTex = T.socFloorTexture();
  floorTex.repeat.set(W / 2, 5);
  const r = room(K, RX, {
    w: W,
    d: 10,
    h: H,
    sign: "TERMINAL SOFTWARE",
    signColor: NEON.cyan,
    wallMat: lambert("#1a1830"),
    floorMat: new THREE.MeshLambertMaterial({ map: floorTex, color: "#b8b0ff" }),
  });
  K.sign("OPEN 24/7", NEON.pink, RX + W / 2 - 5, H - 0.4, r.zF, { px: 0.05, back: false });

  /* ----- floor: glowing aisle stripes ----- */
  box(W - 2, 0.02, 0.08, neon(NEON.cyan, 1.4), RX, 0.16, AISLE + 0.9, { cast: false });
  box(W - 2, 0.02, 0.08, neon(NEON.pink, 1.2), RX, 0.16, AISLE - 0.9, { cast: false });

  /* ----- back wall: shelves of glowing boxes, alternating with ad screens ----- */
  const shelfMat = lambert("#2a2840");
  const boxGeo = new THREE.BoxGeometry(0.34, 0.46, 0.14);
  const palette = FALLBACK.map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.85), toneMapped: false }));
  const live = [];
  for (let s = 0; s <= items.length; s += 1) {
    const sx = X + (s - 0.5) * BOOTH_STEP;
    const segW = BOOTH_STEP;
    if (s % 2 === 0) {
      for (let row = 0; row < 4; row += 1) {
        const y = 1.6 + row * 1.15;
        box(segW - 0.6, 0.06, 0.55, shelfMat, sx, y - 0.06, r.zB + 0.7, { cast: false });
        box(segW - 0.6, 0.03, 0.03, neon(FALLBACK[(s + row) % FALLBACK.length], 1.4), sx, y - 0.02, r.zB + 0.98, { cast: false });
        for (let x = sx - segW / 2 + 0.6; x < sx + segW / 2 - 0.6; x += 0.4) {
          if (K.R() < 0.15) continue;
          const m = new THREE.Mesh(boxGeo, palette[Math.floor(K.R() * palette.length)]);
          m.position.set(x, y + 0.23, r.zB + 0.66);
          m.rotation.y = (K.R() - 0.5) * 0.25;
          K.root.add(m);
        }
      }
    } else {
      const ad = s % 4 === 1 ? T.barsTexture(90 + s) : T.networkTexture(90 + s);
      live.push(ad);
      box(segW - 1.2, 3.2, 0.1, dark, sx, 2.1, r.zB + 0.45, { cast: false });
      plane(segW - 1.5, 2.9, K.screenMat(ad.texture, 1.3), sx, 3.7, r.zB + 0.52);
      K.sign(s % 4 === 1 ? "NEW RELEASES" : "STAFF PICKS", FALLBACK[s % FALLBACK.length], sx, 5.9, r.zB + 0.5, { px: 0.04 });
    }
  }
  updaters.push((t) => {
    if (Math.floor(t * 6) % 2) live.forEach((a) => a.update(t));
  });

  /* ----- ceiling: light panels and hanging signs that sway ----- */
  for (let x = RX - W / 2 + 3; x < RX + W / 2 - 2; x += 4) box(2.2, 0.05, 0.9, neon("#dfe8ff", 1.0), x, H - 0.32, -9, { cast: false });
  const hangers = [];
  ["SALE", "TOOLS", "FIRMWARE", "SECURITY", "GAMES", "AI"].forEach((word, k) => {
    const g = new THREE.Group();
    g.position.set(RX - W / 2 + 4 + k * ((W - 8) / 5), H - 0.3, -6.8);
    K.root.add(g);
    const wire = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.02), metal);
    wire.position.y = -0.3;
    g.add(wire);
    K.sign(word, FALLBACK[k % FALLBACK.length], 0, -0.95, 0, { px: 0.04, parent: g });
    hangers.push({ g, k });
  });

  /* ----- checkout counter by the door, a vending machine and a plant ----- */
  const CX = X - 7.2;
  box(3.4, 1.05, 1.1, lambert("#2a2e48"), CX, 0.075, -7.6);
  box(3.5, 0.06, 1.2, neon(NEON.cyan, 2), CX, 1.12, -7.6, { cast: false });
  box(0.9, 0.6, 0.06, dark, CX - 0.6, 1.15, -7.8, { cast: false, ry: 0.3 });
  plane(0.8, 0.5, K.screenMat(T.logScreenTexture(301, "#4ff0ff"), 1.3), CX - 0.58, 1.45, -7.76, { ry: 0.3 });
  box(0.5, 0.25, 0.4, lambert("#3a3e58"), CX + 0.8, 1.15, -7.6);
  K.sign("CHECKOUT", NEON.cyan, CX, 2.1, -7.0, { px: 0.035 });
  sprite("cat", CX + 1.3, 1.15, -7.7);
  box(1.3, 2.6, 0.9, lambert("#3a1e3a"), CX - 2.6, 0.075, -12.8);
  plane(1.0, 1.8, neon("#ff4d8d", 1.1), CX - 2.6, 1.5, -12.34);
  box(0.6, 0.5, 0.6, lambert("#4a3a30"), CX - 2.4, 0.075, -6.0);
  mesh(K, new THREE.ConeGeometry(0.45, 1.4, 7), lambert("#2a7a4a"), CX - 2.4, 1.25, -6.0);

  /* ----- product displays ----- */
  const spinners = [];
  const stacks = [];
  const glass = new THREE.MeshPhysicalMaterial({ color: "#a8d8ff", transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false });
  items.forEach((it, i) => {
    const px = X + i * BOOTH_STEP;
    // pedestal, glass case, name plate
    mesh(K, new THREE.CylinderGeometry(0.9, 1.0, 1.05, 24), lambert("#22243a"), px, 0.6, DZ);
    mesh(K, new THREE.TorusGeometry(0.95, 0.03, 6, 32), neon(it.color, 2.2), px, 1.12, DZ).rotation.x = Math.PI / 2;
    mesh(K, new THREE.CylinderGeometry(0.85, 0.85, 1.6, 24, 1, true), glass, px, 1.95, DZ);
    mesh(K, new THREE.CylinderGeometry(0.86, 0.86, 0.04, 24), neon(it.color, 1.6), px, 2.76, DZ);
    K.sign(it.p.name.toUpperCase().slice(0, 14), it.color, px, 0.72, DZ + 1.02, { px: 0.03 });
    // spotlight from the ceiling
    const cone = mesh(K, new THREE.CylinderGeometry(0.25, 1.3, H - 2.9, 20, 1, true), holo(K, it.color, { wireframe: false, opacity: 0.06 }), px, 2.85 + (H - 2.9) / 2, DZ);
    cone.renderOrder = 2;
    light(px, 3.6, DZ + 1.6, it.color, 4, 5);
    // the product hologram inside the case
    const g = new THREE.Group();
    g.position.set(px, 1.95, DZ);
    g.scale.setScalar(1.25);
    K.root.add(g);
    buildIcon(K, it.icon, it.color, g);
    spinners.push(g);
    // its spec sheet, floating above
    const p = it.p;
    const spec = {
      kicker: `Product ${String(i + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}${p.featured ? "   ·   Featured" : ""}`,
      title: p.name,
      sub: p.tagline,
      items: [
        ...(p.highlight ? [{ tag: "Why it's special", text: p.highlight }] : []),
        { tag: "Spec sheet", list: p.points || [p.description] },
        { tag: "Built with", chips: p.stack },
      ],
    };
    stacks.push(holoStack(K, spec, it.color, px - 1.3, 3.3, DZ - 0.7, { cols: 1, colW: 5.4, maxH: 4.8, beam: false, seed: i }));
  });
  updaters.push((t) => {
    spinners.forEach((g, i) => {
      g.rotation.y = t * 0.8 + i;
      g.position.y = 1.95 + Math.sin(t * 1.5 + i) * 0.06;
    });
    hangers.forEach(({ g, k }) => {
      g.rotation.z = Math.sin(t * 0.9 + k) * 0.06;
    });
  });

  /* ----- the shopkeeper, and what they're saying ----- */
  const keeper = sprite("vendor", X + 2.6, 0.075, AISLE - 0.3);
  const talk = bubble(K, { w: 5.0, edge: "#ff4d8d" });
  K.root.add(talk.mesh);
  let kx = X + 2.6;
  updaters.push((t, dt) => {
    const rd = reading(K, 9);
    const on = rd && rd.out < 0.6 && !rd.compact;
    stacks.forEach((s, i) => {
      let show = 0;
      if (on) {
        if (i === rd.k) show = rd.f < 0.5 ? 0.02 + rd.hold : 0;
        else if (i === rd.k + 1 && rd.f >= 0.5) show = 0.02;
      }
      s.update(t, dt, show);
    });
    const cur = rd ? Math.min(items.length - 1, rd.k + (rd.f >= 0.5 ? 1 : 0)) : 0;
    // walk over to the product in focus and stand just to its right
    const want = X + (rd ? rd.k + rd.f : 0) * BOOTH_STEP + 2.6;
    const step = (want - kx) * Math.min(1, dt * 2.5);
    const speed = Math.abs(step / Math.max(dt, 1e-3));
    kx += step;
    keeper.position.x = kx;
    keeper.position.y = 0.075 + Math.abs(Math.sin(t * 9)) * Math.min(0.08, speed * 0.04);
    keeper.scale.x = speed > 0.1 ? Math.sign(step) : -1;
    const p = items[cur].p;
    const pitch = `${GREETINGS[cur % GREETINGS.length]} ${p.name}: ${p.tagline}${p.highlight ? ` ${p.highlight.replace(/\.$/, "")}.` : ""}`;
    talk.say(pitch);
    talk.update(t, dt, on && Math.abs(want - kx) < 1.2);
    talk.mesh.position.set(kx + 0.85, 3.55, AISLE + 0.2);
  });

  /* ----- other customers, a restocking robot, the netrunner browsing ----- */
  patrol(K, "walker0", AISLE - 1.3, X - 5, X + len + 4, 0.55, { phase: 3 });
  patrol(K, "umbrella", r.zB + 2.0, X + 2, X + len - 2, 0.35, { phase: 9 });
  if (items.length > 2) sprite("kid", X + BOOTH_STEP * 2 - 1.8, 0.075, DZ + 1.6, { scale: 0.9 });
  if (items.length > 3) sprite("phone", X + BOOTH_STEP * 3 + 1.9, 0.075, r.zB + 1.8, { scale: 0.9 });
  const bot = sprite("robot", X, 0.075, r.zB + 1.4, { scale: 0.85 });
  updaters.push((t) => {
    bot.position.x = RX + Math.sin(t * 0.2) * (W / 2 - 3);
  });
  // a security camera sweeping the floor
  const cam = new THREE.Group();
  cam.position.set(RX + W / 2 - 1.2, H - 0.6, r.zF - 0.8);
  K.root.add(cam);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.25), lambert("#c8ccdc"));
  body.position.x = -0.25;
  cam.add(body);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), neon(NEON.red, 4));
  led.position.set(-0.52, 0, 0.1);
  cam.add(led);
  updaters.push((t) => {
    cam.rotation.y = -0.5 + Math.sin(t * 0.4) * 0.6;
    led.visible = Math.sin(t * 3) > 0;
  });
  player(K, AISLE, 0.075, X - 3.5, X + len + 2, -1.7);
  light(RX - W / 4, H - 0.8, -7, "#d8e0ff", 7, 14);
  light(RX + W / 4, H - 0.8, -7, "#d8e0ff", 7, 14);
}

/** The little spinning hologram of each product. */
function buildIcon(K, icon, color, g) {
  const { THREE } = K;
  const Hm = holo(K, color, { opacity: 0.85 });
  const S = holo(K, color, { wireframe: false, opacity: 0.35 });
  if (icon === "fog") {
    for (let p = 0; p < 7; p += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (p % 3) * 0.05, 10, 8), S);
      puff.position.set(Math.cos(p) * 0.3, Math.sin(p * 2.1) * 0.13, Math.sin(p) * 0.22);
      g.add(puff);
    }
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 20), Hm);
    lens.position.set(0.18, 0.08, 0.3);
    g.add(lens);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), Hm);
    handle.position.set(0.36, -0.17, 0.3);
    handle.rotation.z = 0.7;
    g.add(handle);
  } else if (icon === "ball") {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), Hm));
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 6, 20), Hm);
    hoop.position.set(0, 0.45, -0.1);
    hoop.rotation.x = Math.PI / 2;
    g.add(hoop);
  } else if (icon === "pc") {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.68, 0.6), Hm));
    [0.13, -0.13].forEach((y) => {
      const fan = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 16), S);
      fan.position.set(0.2, y, 0.08);
      fan.rotation.y = Math.PI / 2;
      g.add(fan);
    });
  } else if (icon === "watch") {
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.07, 8, 24), Hm));
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 18), S);
    face.rotation.x = Math.PI / 2;
    face.position.z = 0.3;
    g.add(face);
  } else if (icon === "shield") {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.38);
    shape.lineTo(0.3, 0.27);
    shape.quadraticCurveTo(0.29, -0.17, 0, -0.38);
    shape.quadraticCurveTo(-0.29, -0.17, -0.3, 0.27);
    shape.lineTo(0, 0.38);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false });
    geo.translate(0, 0, -0.05);
    g.add(new THREE.Mesh(geo, S));
    g.add(new THREE.Mesh(geo, Hm));
  } else {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.15), Hm));
  }
}
