// The city: one long street running along +x with a set-piece district at
// each origin in ORIGINS. The camera glides between districts as the page
// scrolls. Street-level scenes live here; the bigger interiors are in scenes/.
// Everything is built from boxes, planes and procedural pixel textures.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import * as T from "./textures";
import { drawCharacter, PPU } from "./characters";
import buildScenes from "./scenes";
import { fireEscape, drainpipe, acUnits, holoAd, wire, rubbish, steamVent, litWindow, lightBeam } from "./scenes/details";
import { atmosphere } from "./scenes/atmosphere";

export const SPACING = 34;
const CELL_W = 0.6;
const CELL_H = 0.72;
const X0 = -44;
// X1 is set below, once ORIGINS is known.

// Camera framing per district, relative to the district origin. A district
// with `pan` is long: the camera travels that far along +x as you scroll
// through the section's items (elements marked data-car), e.g. train cars.
// `lead` scales the wide-screen sideways offset, so a scene's set piece sits
// in the open area beside the content column.
export const CAMERAS = [
  { pos: [0, 9.5, 19], target: [0, 2.6, -2.5] }, // 0 Neon Street (hero)
  { pos: [0, 15.9, 13.2], target: [0, 14.7, -9.3], lead: 0, sharp: true }, // 1 Rooftops: the About newspaper
  { pos: [0, 6.8, 17.5], target: [0, 2.7, -10], lead: 1.45, sharp: true }, // 2 Agent Containment Lab
  { pos: [0, 6.8, 17.5], target: [0, 2.7, -10], lead: 1.45, sharp: true }, // 3 Log Refinery
  { pos: [0, 6.9, 17.5], target: [0, 2.9, -10], lead: 1.45, sharp: true }, // 4 Systems Foundry
  { pos: [0, 7.0, 18.5], target: [0, 3.2, -11], lead: 1.45, sharp: true }, // 5 Esports Arena
  { pos: [0, 7.2, 17], target: [0, 2.2, -10], lead: 1.45, sharp: true }, // 6 Firmware Lab
  { pos: [0, 9.5, 19.5], target: [0, 2.6, -10], lead: 1.45, sharp: true }, // 7 Grid Control
  // 8 Experience: a monorail on a viaduct (scenes/train.js LIFT = 6.5); `gap` adds street before it
  { pos: [0, 12.1, 13.6], target: [0, 11.0, -6.6], pan: 50, lead: 0.85, ride: true, lift: 1.2, gap: 12 },
  { pos: [0, 5.1, 9.0], target: [0, 4.5, -8], pan: 26, lead: 0, sharp: true, indoor: true }, // 9 Software shop
  { pos: [0, 7.8, 17.5], target: [0, 5.6, -4], lead: 0, sharp: true }, // 10 Night Market: the neural skill tree
  // 11 Cyber classroom: starts outside the glass doors and walks in
  { enter: { pos: [0.9, 3.4, 7], target: [0.9, 3.2, -19] }, pos: [0.9, 4.0, -3.5], target: [0.9, 3.75, -19], lead: 0, sharp: true, indoor: true },
  // 12 Night walk (contact): first person on the sidewalk, looking down the street
  { pos: [0, 1.7, 6.2], target: [24, 2.0, 3.4], lead: 0, walk: true, sharp: true },
];
export const ORIGINS = CAMERAS.reduce((acc, c, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + SPACING + (CAMERAS[i - 1].pan || 0) + (CAMERAS[i].gap || 0));
  return acc;
}, []);
export const districtX = (i) => ORIGINS[Math.max(0, Math.min(ORIGINS.length - 1, i))];
// the street runs on well past the last district: the night walk looks down it
const X1 = ORIGINS[ORIGINS.length - 1] + 130;
const LEN = X1 - X0;
const MID = (X0 + X1) / 2;

const NEON = {
  pink: "#ff2a6d",
  cyan: "#05d9e8",
  orange: "#ff9e00",
  purple: "#b967ff",
  green: "#01ff89",
  yellow: "#fff06a",
  red: "#ff3b3b",
  white: "#e8f4ff",
};
const SIGN_COLORS = [NEON.pink, NEON.cyan, NEON.orange, NEON.purple, NEON.green, NEON.yellow];
const SIGN_WORDS = ["BAR", "HOTEL", "RAMEN", "CAFE", "24H", "SUSHI", "CLINIC", "BYTES", "NOODLE", "TATTOO", "ROBO", "LIVE", "KARAOKE", "DINER", "REPAIR", "MODS"];
const WALLS = ["#4a4266", "#53465e", "#3e4a62", "#5a4450", "#454c5e", "#4e4a6a"];

export function buildCity({ lowPower = false, mirrorSize = [512, 512] } = {}) {
  const root = new THREE.Group();
  const far = new THREE.Group();
  const lights = [];
  const updaters = [];
  const R = T.rng(1337);
  const pick = (arr) => arr[Math.floor(R() * arr.length)];

  /* ---------- shared geometry & materials ---------- */
  const UNIT = new THREE.BoxGeometry(1, 1, 1);
  UNIT.translate(0, 0.5, 0);
  const matCache = new Map();
  const lambert = (color, extra = {}) => {
    const key = `l${color}${JSON.stringify(extra)}`;
    if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
    return matCache.get(key);
  };
  const neon = (color, k = 3) => {
    const key = `n${color}${k}`;
    if (!matCache.has(key)) {
      matCache.set(key, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false }));
    }
    return matCache.get(key);
  };
  const dark = lambert("#1c1a2a");
  const metal = lambert("#5a5e78");
  const trim = lambert("#2a2838");

  const box = (w, h, d, mat, x, y, z, { cast = true, parent = root, ry = 0, rx = 0 } = {}) => {
    const m = new THREE.Mesh(UNIT, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const plane = (w, h, mat, x, y, z, { parent = root, rx = 0, ry = 0 } = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    parent.add(m);
    return m;
  };

  const light = (x, y, z, color, intensity, distance, extra = {}) => {
    const spec = { x, y, z, color: new THREE.Color(color), intensity, distance, scale: 1, ...extra };
    lights.push(spec);
    return spec;
  };

  /* ---------- buildings ---------- */
  const roofTex = T.concreteTexture(4, "#3a3850");
  const facades = WALLS.map((wall, i) => {
    const { map, emissive } = T.facadeTextures(100 + i * 17, wall);
    const face = new THREE.MeshLambertMaterial({ map, emissiveMap: emissive, emissive: 0xffffff, emissiveIntensity: 0.55 });
    const roof = new THREE.MeshLambertMaterial({ map: roofTex });
    return [face, face, roof, roof, face, face];
  });

  // UVs scaled so one window cell is always CELL_W x CELL_H world units.
  const buildingGeo = (w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f += 1) {
      const [a, b] = dims[f];
      const roofFace = f === 2 || f === 3;
      const su = roofFace ? a / 4 : a / (4 * CELL_W);
      const sv = roofFace ? b / 4 : b / (4 * CELL_H);
      for (let v = 0; v < 4; v += 1) {
        const i = f * 4 + v;
        uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
      }
    }
    return g;
  };

  const building = (x, zFront, w, h, d, { variant, y = 0, parent = root } = {}) => {
    const m = new THREE.Mesh(buildingGeo(w, h, d), facades[variant ?? Math.floor(R() * facades.length)]);
    m.position.set(x, y, zFront - d / 2);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    box(w + 0.24, 0.28, d + 0.24, trim, x, y + h, zFront - d / 2, { cast: false, parent });
    return m;
  };

  /** A neon sign: tinted pixel-font plane on a dark backing. y is the sign's centre. */
  const sign = (text, color, x, y, z, { vertical = false, px = 0.075, scale = 1, k = 2.2, back = true, frame = true, parent = root } = {}) => {
    const { texture, w, h } = T.signTexture(text, { vertical, scale, frame });
    const W = w * px;
    const H = h * px;
    const mat = new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(color).multiplyScalar(k), alphaTest: 0.5, toneMapped: false });
    const p = plane(W, H, mat, x, y, z + 0.08, { parent });
    if (back) box(W + 0.18, H + 0.18, 0.12, dark, x, y - H / 2 - 0.09, z, { cast: false, parent });
    return { mesh: p, mat, W, H, base: mat.color.clone() };
  };

  const flicker = (s, rate = 0.04) => {
    let off = 0;
    updaters.push((t, dt) => {
      if (off > 0) off -= dt;
      else if (Math.random() < rate) off = 0.05 + Math.random() * 0.15;
      s.mat.color.copy(s.base).multiplyScalar(off > 0 ? 0.15 : 1);
    });
  };

  const shopTexCache = {};
  const storefront = (x, zFront, w, { tint = "#ffe6c0", awning, text, color = NEON.pink, k = 1.25 } = {}) => {
    const key = tint;
    if (!shopTexCache[key]) shopTexCache[key] = T.shopTexture(key.length * 7, tint);
    const glow = new THREE.MeshBasicMaterial({ map: shopTexCache[key], color: new THREE.Color(1, 1, 1).multiplyScalar(k * 0.7), toneMapped: false });
    plane(w * 0.78, 2.0, glow, x, 1.2, zFront + 0.03);
    box(w * 0.86, 0.12, 0.2, trim, x, 2.2, zFront + 0.05, { cast: false });
    if (awning) {
      const tex = T.stripeTexture(awning[0], awning[1]);
      box(w * 0.86, 0.1, 1.2, new THREE.MeshLambertMaterial({ map: tex }), x, 2.45, zFront + 0.6, { rx: 0.22 });
    }
    if (text) return sign(text, color, x, awning ? 3.25 : 2.75, zFront, {});
    return null;
  };

  const roofProps = (x, y, z, w, d) => {
    const r = R();
    if (r < 0.3) {
      // water tank on legs
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.3, 10), lambert("#5c4c5c"));
      tank.position.set(x, y + 1.6, z);
      tank.castShadow = true;
      root.add(tank);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.5, 10), lambert("#4a3c4a"));
      cone.position.set(x, y + 2.5, z);
      root.add(cone);
      [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([a, b]) => box(0.1, 1, 0.1, dark, x + a, y, z + b));
    } else if (r < 0.55) {
      const h = 2 + R() * 3;
      box(0.12, h, 0.12, metal, x, y, z);
      box(0.9, 0.06, 0.06, metal, x, y + h * 0.7, z, { cast: false });
      const tip = box(0.16, 0.16, 0.16, neon(NEON.red, 4), x, y + h, z, { cast: false });
      const ph = R() * 6;
      updaters.push((t) => {
        tip.visible = Math.sin(t * 2.2 + ph) > 0.2;
      });
    } else if (r < 0.8) {
      for (let i = 0; i < 2 + Math.floor(R() * 3); i += 1) {
        box(0.9, 0.6, 0.7, lambert("#6a6e86"), x + (i - 1) * 1.05, y, z + (R() - 0.5) * (d * 0.4));
      }
    }
  };

  /** One row of filler buildings between x0 and x1, skipping excluded spans. */
  const fillRow = (zFront, { x0 = X0, x1 = X1, wR = [3, 7], hR, dR = [6, 9], skip = [], details = false, gap = 0.12 }) => {
    let x = x0;
    while (x < x1) {
      const w = wR[0] + R() * (wR[1] - wR[0]);
      const cx = x + w / 2;
      const left = x;
      const blocked = skip.some(([a, b]) => left + w > a && left < b);
      if (!blocked) {
        const h = hR[0] + R() * (hR[1] - hR[0]);
        const d = dR[0] + R() * (dR[1] - dR[0]);
        building(cx, zFront, w, h, d);
        if (details) {
          if (R() < 0.5) roofProps(cx + (R() - 0.5) * w * 0.4, h + 0.28, zFront - d / 2, w, d);
          if (R() < 0.4) {
            const s = sign(pick(SIGN_WORDS), pick(SIGN_COLORS), cx + (R() < 0.5 ? -1 : 1) * (w / 2 - 0.55), 4.5 + R() * Math.max(0, h - 7.5), zFront, { vertical: true, px: 0.07 });
            if (R() < 0.25) flicker(s, 0.02);
          }
          if (R() < 0.35 && w > 3.6) {
            storefront(cx, zFront, w, {
              tint: pick(["#ffe6c0", "#d8f4ff", "#ffd0ec", "#e0ffd8"]),
              awning: R() < 0.6 ? pick([["#c83a5a", "#f0e0e0"], ["#2a8a9a", "#e8f0f0"], ["#8a4ac8", "#f0e8ff"], ["#d88a2a", "#fff0d8"]]) : null,
              text: R() < 0.7 ? pick(SIGN_WORDS) : null,
              color: pick(SIGN_COLORS),
            });
          } else if (R() < 0.4) {
            box(0.9, 0.55, 0.45, lambert("#6a6e86"), cx + (R() - 0.5) * (w - 1.2), 3 + R() * 4, zFront + 0.22, { cast: false });
          }
          // set dressing: fire escapes, pipes, AC units, ad screens, rubbish
          const side = R() < 0.5 ? -1 : 1;
          if (R() < 0.3 && w > 4 && h > 8) fireEscape(kit, root, cx + side * (w / 2 - 1.3), zFront, 1, Math.min(4, Math.floor((h - 3) / 2.88)));
          else if (R() < 0.35) acUnits(kit, root, cx, zFront, 1, h, 2 + Math.floor(R() * 3));
          if (R() < 0.4) drainpipe(kit, root, cx - side * (w / 2 - 0.25), zFront, 1, h);
          if (R() < 0.16 && h > 10) holoAd(kit, root, cx - side * (w / 4), 5.5 + R() * (h - 9), zFront + 0.2, 1.6, 3.2, { seed: Math.floor(R() * 40) });
          if (R() < 0.25) rubbish(kit, root, cx + (R() - 0.5) * (w - 1.5), 0.18, zFront + 0.5);
          // a few lit windows with silhouettes
          const floors = Math.floor((h - 3.9) / 1.44);
          for (let k = 0, n = Math.floor(R() * 3.5); k < n && floors > 0; k += 1) litWindow(kit, root, cx + (R() - 0.5) * (w - 1.4), 4.4 + Math.floor(R() * floors) * 1.44, zFront + 0.03);
          // power lines to the next roof along
          if (R() < 0.35) wire(kit, root, new THREE.Vector3(cx + w / 2 - 0.3, h, zFront - 0.4), new THREE.Vector3(cx + w / 2 + 3.5, h - 1 - R() * 3, zFront - 0.4), 0.7);
        }
      }
      x += w + gap;
    }
    return x;
  };

  const sheetCache = {};
  /** A pixel character standing on the ground at (x, y, z). Size comes from the sprite's pixel size. */
  const sprite = (name, x, y, z, { bob = 0, scale = 1, manual = false } = {}) => {
    if (!sheetCache[name]) {
      const ch = drawCharacter(name);
      sheetCache[name] = { ...T.characterSheet(ch), fps: ch.fps };
    }
    const sheet = sheetCache[name];
    const W = (sheet.w / PPU) * scale;
    const H = (sheet.h / PPU) * scale;
    const map = sheet.map.clone();
    const glow = sheet.glow.clone();
    const g = new THREE.PlaneGeometry(W, H);
    g.translate(0, H / 2, 0);
    const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 1.4 });
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.rotation.x = -0.12;
    m.castShadow = true;
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
    root.add(m);
    const ph = R() * 10;
    if (manual) {
      // caller drives the animation
      m.userData.frames = sheet.frames;
      m.userData.setFrame = (fr) => {
        map.offset.x = (fr % sheet.frames) / sheet.frames;
        glow.offset.x = map.offset.x;
      };
      return m;
    }
    if (sheet.frames > 1 || bob) {
      updaters.push((t) => {
        if (sheet.frames > 1) {
          const fr = Math.floor(t * sheet.fps + ph) % sheet.frames;
          map.offset.x = fr / sheet.frames;
          glow.offset.x = map.offset.x;
        }
        if (bob) m.position.y = y + Math.sin(t * 2 + ph) * bob;
      });
    }
    return m;
  };

  const screenMat = (tex, k = 1.6) => new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(k), toneMapped: false });

  const every = (period, fn) => {
    let acc = 0;
    updaters.push((t, dt) => {
      acc += dt;
      if (acc >= period) {
        acc %= period;
        fn(t);
      }
    });
  };

  const crate = (x, z, s = 0.7) => box(s, s, s, lambert("#6a5040"), x, 0.18, z);

  const steam = (x, y, z, n = 12) => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: puff, size: 1.4, transparent: true, opacity: 0.16, depthWrite: false, color: "#d8c8f0" });
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    root.add(pts);
    const ph = Array.from({ length: n }, (_, i) => i / n);
    updaters.push((t) => {
      for (let i = 0; i < n; i += 1) {
        const life = (t * 0.35 + ph[i]) % 1;
        pos[i * 3] = x + Math.sin(life * 5 + i) * 0.25 + life * 0.6;
        pos[i * 3 + 1] = y + life * 3;
        pos[i * 3 + 2] = z + Math.cos(i) * 0.2;
      }
      g.attributes.position.needsUpdate = true;
    });
  };
  const puff = T.puffTexture();

  /* ---------- sky, ground ---------- */
  const sky = T.skyTexture();

  // Wet road: a mirror underneath a partly transparent asphalt layer.
  let mirror = null;
  const roadTex = T.roadTexture();
  roadTex.repeat.set(LEN / 9, 1);
  if (!lowPower) {
    mirror = new Reflector(new THREE.PlaneGeometry(LEN, 7.2), {
      textureWidth: mirrorSize[0],
      textureHeight: mirrorSize[1],
      color: 0x8a86a0,
      clipBias: 0.003,
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set(MID, 0, 1.5);
    root.add(mirror);
  }
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(LEN, 7.2),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.32, metalness: 0.05, transparent: !lowPower, depthWrite: lowPower })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(MID, 0.012, 1.5);
  road.receiveShadow = true;
  root.add(road);

  const walkTex = (rx, ry) => {
    const t = T.sidewalkTexture();
    t.repeat.set(rx, ry);
    return new THREE.MeshLambertMaterial({ map: t });
  };
  const walkFar = walkTex(LEN / 2, 1.3);
  const walkNear = walkTex(LEN / 2, 1.3);
  box(LEN, 0.18, 2.6, walkFar, MID, 0, -3.2, { cast: false });
  box(LEN, 0.18, 2.6, walkNear, MID, 0, 6.4, { cast: false });
  // the night walk slides these to walk along the street
  const ground = { roadTex, walkTex: [walkFar.map, walkNear.map] };
  box(LEN, 0.25, 0.12, lambert("#5a5870"), MID, 0, -1.92, { cast: false });
  box(LEN, 0.25, 0.12, lambert("#5a5870"), MID, 0, 5.12, { cast: false });
  const fore = plane(LEN, 30, lambert("#141220"), MID, -0.01, 22.7, { rx: -Math.PI / 2 });
  fore.receiveShadow = true;

  /* ---------- districts ---------- */
  const DX = districtX;
  const skipBack = [];
  const skipMid = [];
  const state = { focusX: 0, track: null };
  // everything the scene builders and set-dressing helpers need
  const kit = { THREE, T, R, pick, root, updaters, lights, lambert, neon, dark, metal, trim, box, plane, light, building, sign, flicker, sprite, screenMat, every, steam, NEON, UNIT, skipBack, skipMid, state, lowPower, ground };

  // 0 — Neon Street: ramen shop, 24/7 store, a billboard, and our hero. The
  // whole block is one segment of a side-scrolling loop (see "hero loop" below).
  const heroMark = { children: root.children.length, lights: lights.length };
  {
    const X = DX(0);
    skipBack.push([X - 62, X + 14]);
    building(X - 7.5, -4.5, 6.5, 9, 7, { variant: 0 });
    storefront(X - 7.5, -4.5, 6.5, { tint: "#ffd8a8", awning: ["#c8283a", "#f4e8e0"], text: "RAMEN", color: NEON.pink });
    const noodle = sign("NOODLE", NEON.cyan, X - 10, 6.4, -4.5, { vertical: true });
    flicker(noodle, 0.03);
    [-9.9, -5.1].forEach((lx) => box(0.32, 0.45, 0.32, neon("#ff3b3b", 2.2), X + lx, 2.65, -3.5, { cast: false }));
    light(X - 7.5, 3.2, -2.6, NEON.pink, 18, 9);

    building(X - 0.75, -4.5, 7, 12, 8, { variant: 2 });
    storefront(X - 0.75, -4.5, 7, { tint: "#d8f6ff", k: 1.6 });
    sign("24/7", NEON.green, X - 0.75, 3.1, -4.5, { scale: 2, px: 0.06 });
    box(5.6, 0.08, 0.1, neon(NEON.white, 2.5), X - 0.75, 2.32, -4.3, { cast: false });
    light(X - 0.75, 2.3, -2.4, "#bff6ff", 16, 9);

    building(X + 6.5, -4.5, 5, 16, 7, { variant: 4 });
    const bb = T.billboardTexture(["DETECT", "DEFEND", "SECURE", "RESPOND"], { w: 80, h: 22, colors: [NEON.cyan, NEON.pink, NEON.purple, NEON.orange] });
    box(4.5, 2.7, 0.25, dark, X + 6.5, 7.6, -4.35, { cast: false });
    plane(4.2, 2.4, screenMat(bb, 1.9), X + 6.5, 8.95, -4.2);
    let word = 0;
    every(1.8, () => {
      word = (word + 1) % 4;
      bb.offset.y = 1 - (word + 1) / 4;
    });
    bb.offset.y = 0.75;
    light(X + 6.5, 9, -2.2, NEON.cyan, 24, 14);
    sign("BAR", NEON.purple, X + 6.5, 2.8, -4.5, { px: 0.07 });
    storefront(X + 6.5, -4.5, 4, { tint: "#ffd0ec", k: 0.8 });

    building(X + 10.5, -4.5, 3, 10, 7, { variant: 1 });
    // vending machines in the alley mouth
    const vend = T.shopTexture(5, "#9fe8ff");
    [X + 3.0, X + 3.85].forEach((vx) => {
      box(0.8, 1.9, 0.7, lambert("#c8ccd8"), vx, 0.18, -4.0);
      plane(0.62, 1.2, screenMat(vend, 1.4), vx, 1.45, -3.64);
    });
    crate(X - 5, -3.9, 0.75);
    crate(X - 4.3, -4.1, 0.55);
    box(0.7, 0.45, 0.6, lambert("#1e3a2e"), X + 4.7, 0.18, -4.0);

    // set dressing: a fire escape, pipes, AC units, a side screen, wires, rubbish
    fireEscape(kit, root, X + 1.4, -4.5, 1, 3);
    drainpipe(kit, root, X - 4.1, -4.5, 1, 12);
    drainpipe(kit, root, X + 8.85, -4.5, 1, 16);
    acUnits(kit, root, X - 7.5, -4.5, 1, 9, 2);
    acUnits(kit, root, X + 6.5, -4.5, 1, 15, 3);
    holoAd(kit, root, X + 10.5, 5.2, -4.3, 1.4, 3.0, { seed: 3 });
    wire(kit, root, new THREE.Vector3(X - 4.3, 9, -4.9), new THREE.Vector3(X + 2.7, 11.6, -4.9), 0.8);
    wire(kit, root, new THREE.Vector3(X + 2.7, 11.2, -4.7), new THREE.Vector3(X + 9, 14.5, -4.7), 1);
    wire(kit, root, new THREE.Vector3(X - 10.5, 7.5, -4.6), new THREE.Vector3(X - 4.3, 8.4, -4.6), 0.6);
    rubbish(kit, root, X + 4.9, 0.18, -3.7);
    sprite("cat", X - 5, 0.93, -3.9);
    sprite("drone", X + 1.6, 4.3, -2.6, { bob: 0.18 });

    // parked hover car
    const car = new THREE.Group();
    car.position.set(X + 1.5, 0, 1.1);
    root.add(car);
    box(3.4, 0.7, 1.6, lambert("#3a2a5a"), 0, 0.35, 0, { parent: car });
    box(2, 0.5, 1.4, lambert("#141a30"), -0.2, 1.05, 0, { parent: car });
    box(0.06, 0.18, 1.2, neon(NEON.red, 4), -1.72, 0.7, 0, { parent: car, cast: false });
    box(0.06, 0.14, 1.2, neon(NEON.white, 3), 1.72, 0.7, 0, { parent: car, cast: false });
    box(3.2, 0.04, 1.4, neon(NEON.cyan, 2.5), 0, 0.3, 0, { parent: car, cast: false });
    updaters.push((t) => {
      car.position.y = 0.05 + Math.sin(t * 1.6) * 0.05;
    });
    light(X + 1.5, 0.3, 1.1, NEON.cyan, 6, 4);
    steam(X - 5.5, 0.05, 2.6);
  }

  /* ---------- hero loop: the opening is a side-scroller ----------
     The netrunner walks left along the sidewalk with their phone up
     (the same walk the page ends on, seen from the side) while the street
     scrolls right: the hand-built Neon Street block plus three procedural
     blocks wrap round in a 72-unit loop, and the road and sidewalk slide. */
  const heroLoop = (() => {
    const X = DX(0);
    const L0 = X - 60;
    const LOOP = 72;
    const segs = [];
    // seal what's been built since `mark` into a moving segment spanning [a, b]
    const seal = (mark, a, b) => {
      const g = new THREE.Group();
      root.add(g);
      root.children.slice(mark.children, root.children.length - 1).forEach((o) => g.attach(o));
      segs.push({ g, a, b, lights: lights.slice(mark.lights).map((s) => ({ s, x: s.x })) });
    };
    // a lamp post on the near curb, in the foreground
    const lamp = (lx) => {
      box(0.14, 5, 0.14, metal, lx, 0.18, 6.1);
      box(0.12, 0.12, 1.4, metal, lx, 5.1, 5.5);
      box(0.5, 0.12, 0.3, neon("#d8ecff", 3), lx, 4.98, 4.9, { cast: false });
      light(lx, 4.7, 4.9, "#cfe6ff", 10, 9);
      lightBeam(kit, root, lx, 4.92, 4.9, { r: 1.7 });
    };
    lamp(X + 9);
    seal(heroMark, X - 11, X + 12);
    [
      [L0, X - 44],
      [X - 44, X - 27.5],
      [X - 27.5, X - 11],
    ].forEach(([a, b]) => {
      const mark = { children: root.children.length, lights: lights.length };
      const end = fillRow(-4.5, { x0: a, x1: b - 7.2, hR: [7, 17], details: true });
      const rest = b - end;
      if (rest > 2.6) fillRow(-4.5, { x0: end, x1: end + 0.01, wR: [rest - 0.12, rest - 0.12], hR: [7, 15], details: true });
      lamp(a + (b - a) / 2);
      seal(mark, a, b);
    });
    // pedestrians on both sidewalks, each with their own pace
    const peds = [
      ["walker0", -3.9, 0.9],
      ["umbrella", -2.4, -0.8],
      ["walker1", -3.9, 1.1],
      ["kid", 6.9, 1.4],
      ["phone", -2.4, -0.6],
    ].map(([name, z, v], i) => ({ s: sprite(name, X - 24 + i * 9, 0.18, z, { scale: name === "kid" ? 0.85 : 1 }), v }));
    // the netrunner
    // on the shop side of the street, in the sharp band of the frame
    const walker = sprite("phonewalk", X - 2.6, 0.18, -3.1, { manual: true, scale: 1.15 });
    walker.scale.x = -1.15;
    const glow = light(X - 3.2, 1.9, -2.6, NEON.cyan, 2.4, 2.5);
    return { X, L0, LOOP, segs, peds, walker, glow, dist: 0, walk: 1 };
  })();

  // 1 — Rooftops: a flat roof with a water tower, antenna and dish, under the
  // About newspaper (scenes/aboutNews.js).
  {
    const X = DX(1);
    skipBack.push([X - 9, X + 9]);
    const Y = 8.4;
    building(X, -4.5, 16, Y, 9, { variant: 3 });
    storefront(X - 4, -4.5, 5, { tint: "#ffe6c0", awning: ["#d88a2a", "#fff0d8"], text: "CAFE", color: NEON.orange });
    storefront(X + 4, -4.5, 5, { tint: "#e0ffd8", text: "CLINIC", color: NEON.green });
    const zc = -9;
    // parapet
    box(16, 0.6, 0.25, trim, X, Y, -4.62);
    box(16, 0.6, 0.25, trim, X, Y, -13.38);
    box(0.25, 0.6, 9, trim, X - 7.9, Y, zc);
    box(0.25, 0.6, 9, trim, X + 7.9, Y, zc);
    // string lights along the parapet
    const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ toneMapped: false }), 40);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < 40; i += 1) {
      const bx = X - 7.8 + (i / 39) * 15.6;
      mtx.makeTranslation(bx, Y + 0.95 - Math.sin(((i % 10) / 10) * Math.PI) * 0.25, -4.62);
      bulbs.setMatrixAt(i, mtx);
      bulbs.setColorAt(i, new THREE.Color(i % 3 === 0 ? "#ff6ab0" : "#ffd27a").multiplyScalar(3));
    }
    root.add(bulbs);
    box(0.06, 1.2, 0.06, dark, X - 7.8, Y, -4.62);
    box(0.06, 1.2, 0.06, dark, X + 7.8, Y, -4.62);

    // water tower
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.7, 12), lambert("#6a5258"));
    tank.position.set(X + 5.4, Y + 2.1, -10.5);
    tank.castShadow = true;
    root.add(tank);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.7, 12), lambert("#4e3c44"));
    cone.position.set(X + 5.4, Y + 3.3, -10.5);
    cone.castShadow = true;
    root.add(cone);
    [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(([a, b]) => box(0.14, 1.3, 0.14, dark, X + 5.4 + a, Y, -10.5 + b));
    // antenna mast
    box(0.18, 6.5, 0.18, metal, X - 6, Y, -11.5);
    [2.5, 4, 5.4].forEach((h, i) => box(1.4 - i * 0.35, 0.07, 0.07, metal, X - 6, Y + h, -11.5, { cast: false }));
    const tip = box(0.22, 0.22, 0.22, neon(NEON.red, 5), X - 6, Y + 6.5, -11.5, { cast: false });
    updaters.push((t) => {
      tip.visible = Math.sin(t * 2.5) > 0;
    });
    // satellite dish
    box(0.2, 0.9, 0.2, metal, X - 3, Y, -7.5);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI * 2, 0, 1.0), lambert("#c8cce0", { side: THREE.DoubleSide }));
    dish.position.set(X - 3, Y + 1.3, -7.5);
    dish.rotation.set(-0.9, 0, 0.5);
    dish.castShadow = true;
    root.add(dish);
    // solar panels
    const solar = new THREE.MeshLambertMaterial({ map: T.solarTexture() });
    [-1.6, 0.4, 2.4].forEach((sx) => box(1.7, 0.08, 1.2, solar, X + sx, Y + 0.6, -11.6, { rx: -0.5 }));
    // AC units
    [[-5.5, -8], [-4.4, -8.3], [-5, -9.3]].forEach(([ax, az]) => box(0.9, 0.7, 0.8, lambert("#7a7e96"), X + ax, Y, az));
    // stair hut
    box(2.2, 2.5, 2, lambert("#56506a"), X + 2.4, Y, -8);
    plane(0.8, 1.6, neon("#ffb36b", 1.6), X + 2.4, Y + 0.8, -6.98);
    light(X + 2.4, Y + 1.6, -6.3, "#ffb36b", 8, 6);
    // the netrunner's spot: a crate table and a glowing laptop
    box(0.9, 0.7, 0.6, lambert("#6a5040"), X - 0.6, Y, -5.6);
    box(0.5, 0.04, 0.35, dark, X - 0.6, Y + 0.7, -5.6, { cast: false });
    plane(0.46, 0.3, neon(NEON.cyan, 2.2), X - 0.6, Y + 0.88, -5.75, { rx: -0.3 });
    light(X - 0.6, Y + 1.2, -5.1, NEON.cyan, 6, 5);
    sprite("hacker", X - 1.6, Y, -5.5);
    sprite("robot", X - 4.2, Y, -6.2);
    // the About newspaper hangs over the roof (scenes/aboutNews.js)
    // a work lamp on the water tower lights the roof
    box(0.3, 0.2, 0.3, neon("#ffe0b0", 3), X + 4.6, Y + 1.5, -9.4, { cast: false });
    light(X + 3.5, Y + 2.2, -8.2, "#ffd8a8", 16, 12);
  }

  // 2–9, 11 and 12: one file each in scenes/.
  buildScenes(kit, DX);

  // 10 — Night Market: stalls, lanterns and strings of lights over the street.
  {
    const X = DX(10);
    const stalls = [
      { x: -6.5, text: "FOOD", color: NEON.orange, awn: ["#c8283a", "#f4e0c8"], who: "vendor" },
      { x: -2.5, text: "TECH", color: NEON.cyan, awn: ["#1f7a8a", "#e0f4f4"], who: "vendor" },
      { x: 2, text: "TEA", color: NEON.green, awn: ["#2a8a4a", "#eaf4e0"], who: "vendor" },
      { x: 6.5, text: "FIX", color: NEON.purple, awn: ["#6a3ac8", "#f0e8ff"], who: "robot" },
    ];
    const wood = lambert("#7a5638");
    stalls.forEach((s, i) => {
      const sx = X + s.x;
      const z = -2.6;
      box(2.8, 1.0, 1.1, wood, sx, 0.18, z);
      [[-1.35, -0.5], [1.35, -0.5], [-1.35, 0.5], [1.35, 0.5]].forEach(([a, b]) => box(0.08, 2.5, 0.08, dark, sx + a, 0.18, z + b));
      box(3.2, 0.08, 1.7, new THREE.MeshLambertMaterial({ map: T.stripeTexture(s.awn[0], s.awn[1], 10) }), sx, 2.6, z + 0.1, { rx: 0.25 });
      sign(s.text, s.color, sx, 3.25, z - 0.45, { px: 0.07 });
      for (let g = 0; g < 4; g += 1) box(0.35, 0.22 + R() * 0.2, 0.3, lambert(pick(["#e8c040", "#e85a3a", "#7ad84a", "#e8e0d0"])), sx - 1 + g * 0.65, 1.18, z + 0.1);
      [-1.35, 1.35].forEach((a) => box(0.24, 0.3, 0.24, neon(i % 2 ? "#ff6a3a" : "#ffb03a", 2.4), sx + a, 1.9, z + 0.62, { cast: false }));
      if (s.text === "TECH" || s.text === "FIX") plane(0.6, 0.4, screenMat(T.logScreenTexture(20 + i, s.color), 1.4), sx + 0.6, 1.5, z + 0.3, { rx: -0.3 });
      sprite(s.who, sx - 0.3, 0.18, z - 0.75);
    });
    light(X - 6.5, 2.4, -1.6, "#ff9e3d", 10, 7);
    light(X + 2, 2.4, -1.6, "#ff7a3d", 9, 7);
    light(X - 2.5, 2, -1.8, NEON.cyan, 7, 6);
    light(X + 6.5, 2, -1.8, NEON.purple, 8, 6);
    sprite("umbrella", X - 4.4, 0.012, -1.0);
    sprite("kid", X + 4.3, 0.012, -0.9);
    sprite("cat", X + 8.6, 0.18, -3.6);
    steam(X - 6.8, 1.2, -2.5, 10);
    crate(X - 9, -3.6);
    crate(X + 9.3, -3.8, 0.6);

    // strings of bulbs across the market
    const strings = [
      { z: -3.9, y: 5.4, sag: 0.5 },
      { z: 0.9, y: 4.75, sag: 0.35 }, // kept low, under the skill tree
    ];
    const N = 120;
    const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), new THREE.MeshBasicMaterial({ toneMapped: false }), N * strings.length);
    const mtx = new THREE.Matrix4();
    const pal = ["#ffd27a", "#ff6ab0", "#7af0ff", "#ffd27a", "#b98aff"];
    strings.forEach((s, si) => {
      const pts = [];
      for (let i = 0; i < N; i += 1) {
        const u = i / (N - 1);
        const bx = X - 10 + u * 20;
        const seg = (u * 4) % 1;
        const by = s.y - Math.sin(seg * Math.PI) * s.sag;
        pts.push(new THREE.Vector3(bx, by + 0.06, s.z));
        mtx.makeTranslation(bx, by, s.z);
        bulbs.setMatrixAt(si * N + i, mtx);
        bulbs.setColorAt(si * N + i, new THREE.Color(pal[i % pal.length]).multiplyScalar(i % 3 === 0 ? 3.2 : 2.2));
      }
      root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#0a0814" })));
    });
    root.add(bulbs);
    [-10, 10].forEach((px) => box(0.14, 6.4, 0.14, dark, X + px, 0, 0.9));
    light(X, 5.4, -0.8, "#ffcf7a", 10, 12);
    sign("MARKET", NEON.orange, X + 10.6, 8.2, -4.5, { vertical: true, px: 0.08 });
  }

  // 12 — the night walk (contact) is in scenes/nightWalk.js

  /* ---------- filler rows ---------- */
  fillRow(-4.5, { hR: [7, 17], skip: skipBack, details: true });
  fillRow(-14.5, { hR: [14, 30], dR: [7, 11], wR: [4, 8], gap: 0.4, skip: skipMid });
  fillRow(-27, { hR: [22, 44], dR: [8, 12], wR: [5, 10], gap: 1.5 });

  // street lamps between districts
  for (let i = 0; i < ORIGINS.length - 1; i += 1) {
    const lx = (DX(i) + DX(i + 1)) / 2;
    box(0.14, 5, 0.14, metal, lx, 0.18, 6.1);
    box(0.12, 0.12, 1.4, metal, lx, 5.1, 5.5);
    box(0.5, 0.12, 0.3, neon("#d8ecff", 3), lx, 4.98, 4.9, { cast: false });
    light(lx, 4.7, 4.9, "#cfe6ff", 12, 9);
    lightBeam(kit, root, lx, 4.92, 4.9, { r: 1.7 });
  }

  /* ---------- steam vents along the road ---------- */
  for (let vx = X0 + 9; vx < ORIGINS[ORIGINS.length - 1] - 20; vx += 23 + R() * 14) steamVent(kit, root, vx, 0.4 + R() * 3.4);

  /* ---------- rain splashes on the ground near the camera ---------- */
  const splashes = [];
  if (!lowPower) {
    const ring = new THREE.RingGeometry(0.06, 0.1, 12);
    ring.rotateX(-Math.PI / 2);
    for (let i = 0; i < 48; i += 1) {
      const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: "#bcd0ff", transparent: true, opacity: 0, depthWrite: false }));
      root.add(m);
      splashes.push({ m, life: R(), speed: 1.6 + R() * 1.2 });
    }
  }

  /* ---------- an ad blimp and searchlights (they keep up with the camera) ---------- */
  const blimp = new THREE.Group();
  {
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), lambert("#3a3654"));
    hull.scale.set(7, 2.1, 2.1);
    blimp.add(hull);
    box(2.6, 0.7, 1.0, lambert("#24223a"), 0, -2.6, 0, { parent: blimp, cast: false });
    box(2.4, 0.12, 1.02, neon(NEON.cyan, 2.5), 0, -2.0, 0, { parent: blimp, cast: false });
    [-1, 1].forEach((s) => box(0.08, 1.8, 0.08, dark, 6.6, s * 0.2, s * 0.9, { parent: blimp, cast: false, rx: s * 0.4 }));
    box(1.6, 0.08, 3.2, lambert("#2e2a48"), 6.2, 0, 0, { parent: blimp, cast: false });
    const bt = T.billboardTexture(["DETECT", "DEFEND", "RESPOND"], { w: 80, h: 18, colors: [NEON.cyan, NEON.pink, NEON.green] });
    const scr = plane(7.2, 1.7, screenMat(bt, 1.8), 0, 0, 2.12, { parent: blimp });
    scr.renderOrder = 1;
    let bw = 0;
    bt.offset.y = 2 / 3;
    every(2.2, () => {
      bw = (bw + 1) % 3;
      bt.offset.y = 1 - (bw + 1) / 3;
    });
    const tips = [-7, 7].map((x) => box(0.25, 0.25, 0.25, neon(NEON.red, 5), x, -0.1, 0, { parent: blimp, cast: false }));
    updaters.push((t) => tips.forEach((tp, i) => (tp.visible = Math.sin(t * 3 + i) > 0.3)));
  }
  blimp.position.set(0, 26, -34);
  root.add(blimp);
  const beamMat = new THREE.MeshBasicMaterial({ color: "#7a8cff", transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beamGeo = new THREE.CylinderGeometry(3.2, 0.25, 60, 14, 1, true);
  beamGeo.translate(0, 30, 0);
  const searchlights = [-26, 31].map((dx, i) => {
    const m = new THREE.Mesh(beamGeo, beamMat);
    m.position.set(0, 0, -40 - i * 6);
    root.add(m);
    return { m, dx, ph: i * 2.1 };
  });

  /* ---------- sky traffic ---------- */
  const flyers = [];
  for (let i = 0; i < 9; i += 1) {
    const g = new THREE.Group();
    const col = pick([NEON.cyan, NEON.pink, NEON.orange, NEON.purple]);
    box(1.7, 0.42, 0.75, lambert("#2a2840"), 0, 0, 0, { parent: g, cast: false });
    box(0.05, 0.16, 0.6, neon(NEON.red, 4), -0.86, 0.15, 0, { parent: g, cast: false });
    box(0.05, 0.12, 0.6, neon(NEON.white, 4), 0.86, 0.15, 0, { parent: g, cast: false });
    box(1.5, 0.04, 0.6, neon(col, 2.5), 0, -0.02, 0, { parent: g, cast: false });
    const dir = i % 2 ? 1 : -1;
    g.position.set(X0 + R() * LEN, 11 + R() * 9, -9 - R() * 16);
    g.scale.x = dir;
    root.add(g);
    flyers.push({ g, speed: dir * (4 + R() * 5) });
  }
  updaters.push((t, dt) => {
    flyers.forEach((f) => {
      f.g.position.x += f.speed * dt;
      if (f.g.position.x > X1) f.g.position.x = X0;
      if (f.g.position.x < X0) f.g.position.x = X1;
    });
  });

  /* ---------- far skyline (parallax layer) ---------- */
  const farTex = T.facadeTextures(555, "#2a2440");
  const farMat = new THREE.MeshBasicMaterial({ map: farTex.emissive, color: new THREE.Color(0.35, 0.3, 0.5) });
  const farGeoBase = (w, h) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.translate(0, h / 2, 0);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * w) / 2.4, (uv.getY(i) * h) / 3);
    return g;
  };
  let fx = -70;
  while (fx < X1 * 0.38 + 90) {
    const w = 6 + R() * 12;
    const h = 24 + R() * 46;
    const m = new THREE.Mesh(farGeoBase(w, h), farMat);
    m.position.set(fx + w / 2, 0, -70 - R() * 20);
    far.add(m);
    if (R() < 0.22) {
      const c = pick(SIGN_COLORS);
      const ad = plane(w * 0.7, w * 0.4, neon(c, 1.3), fx + w / 2, h * (0.55 + R() * 0.3), m.position.z + 0.3, { parent: far });
      ad.userData.ph = R() * 10;
    }
    fx += w + 1 + R() * 4;
  }

  /* ---------- rain ---------- */
  const DROPS = lowPower ? 600 : 1400;
  const rainPos = new Float32Array(DROPS * 6);
  const drops = Array.from({ length: DROPS }, () => ({ x: (R() - 0.5) * 40, y: R() * 16, z: -8 + R() * 18, v: 16 + R() * 8 }));
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: "#9fb4ff", transparent: true, opacity: 0.3, depthWrite: false }));
  rain.frustumCulled = false;
  root.add(rain);
  const WIND = -2.2;

  const air = atmosphere(kit);

  /* ---------- per-frame update ---------- */
  // indoor: 0 outdoors .. 1 inside (no rain, mist or lightning in there)
  const update = (t, dt, camX, camY = 8, camZ = 18, focusX = camX, track = null, indoor = 0, flash = 0) => {
    state.focusX = focusX;
    state.track = track;
    updaters.forEach((fn) => fn(t, dt));
    air(t, dt, camX, indoor, flash);
    far.position.x = camX * 0.62;
    {
      const h = heroLoop;
      const tr = track;
      const want = !tr ? 1 : tr.from === 0 ? 1 - tr.t : tr.to === 0 ? tr.t : 0;
      h.walk += (want - h.walk) * Math.min(1, dt * 3);
      const s = h.walk * 1.5 * dt; // walking pace
      if (s > 0) {
        ground.roadTex.offset.x -= s / 9;
        ground.walkTex.forEach((tx) => {
          tx.offset.x -= s / 2;
        });
        h.segs.forEach((g) => {
          g.g.position.x += s;
          if (g.a + g.g.position.x > h.L0 + h.LOOP) g.g.position.x -= h.LOOP;
          g.lights.forEach((l) => {
            l.s.x = l.x + g.g.position.x;
          });
        });
        h.dist += s;
      }
      h.peds.forEach((p) => {
        p.s.position.x += s + p.v * dt;
        if (p.s.position.x > h.X + 16) p.s.position.x -= 44;
        if (p.s.position.x < h.X - 28) p.s.position.x += 44;
      });
      h.walker.userData.setFrame(Math.floor(h.dist / 0.36));
      h.glow.intensity = 2.2 * (0.85 + 0.15 * Math.sin(t * 7));
    }
    for (let i = 0; i < splashes.length; i += 1) {
      const s = splashes[i];
      s.life += dt * s.speed;
      if (s.life >= 1) {
        s.life = 0;
        const z = -4.3 + R() * 12;
        const onWalk = z < -1.9 || z > 5.1;
        s.m.position.set(camX - 22 + R() * 38, onWalk ? 0.19 : 0.02, z);
      }
      s.m.scale.setScalar(1 + s.life * 4);
      s.m.material.opacity = 0.45 * (1 - s.life) * (1 - indoor);
    }
    blimp.position.x = camX + 14 + Math.sin(t * 0.04) * 10;
    blimp.position.y = 26 + Math.sin(t * 0.3) * 0.4;
    searchlights.forEach((s) => {
      s.m.position.x = camX + s.dx;
      s.m.rotation.z = Math.sin(t * 0.25 + s.ph) * 0.45;
      s.m.rotation.x = Math.cos(t * 0.19 + s.ph) * 0.15;
    });
    for (let i = 0; i < DROPS; i += 1) {
      const d = drops[i];
      d.y -= d.v * dt;
      d.x += WIND * dt;
      if (d.y < 0) {
        d.y = camY + 4 + R() * 6;
        d.x = camX + (R() - 0.5) * 40;
      }
      if (d.x < camX - 20) d.x += 40;
      if (d.x > camX + 20) d.x -= 40;
      const k = i * 6;
      rainPos[k] = d.x;
      rainPos[k + 1] = d.y;
      rainPos[k + 2] = d.z;
      rainPos[k + 3] = d.x - WIND * 0.035;
      rainPos[k + 4] = d.y + 0.42;
      rainPos[k + 5] = d.z;
    }
    rainGeo.attributes.position.needsUpdate = true;
    // no rain indoors
    rain.material.opacity = 0.3 * Math.min(1, Math.max(0, (camZ + 1) / 6)) * (1 - indoor);
    rain.visible = rain.material.opacity > 0.01;
  };

  return { root, far, sky, lights, update, mirror };
}
