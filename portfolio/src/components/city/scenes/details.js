// Small set-dressing pieces shared by the street and the night walk: fire
// escapes, drainpipes, AC units, holo ad screens, power lines, rubbish and
// steam vents. Each takes a parent group and local coordinates. `face` is the
// z of the facade and `out` the direction (+1/-1) the facade faces.

export function fireEscape(K, parent, x, face, out, floors) {
  const { box, lambert } = K;
  const iron = lambert("#5a5a78");
  const z = face + out * 0.45;
  for (let f = 0; f < floors; f += 1) {
    const y = 3.0 + f * 2.88;
    box(1.9, 0.06, 0.85, iron, x, y, z, { parent, cast: false });
    box(1.9, 0.04, 0.04, iron, x, y + 0.9, z + out * 0.4, { parent, cast: false });
    [-0.93, 0.93].forEach((dx) => box(0.04, 0.9, 0.85, iron, x + dx, y, z, { parent, cast: false }));
    for (let k = -0.7; k <= 0.71; k += 0.35) box(0.025, 0.9, 0.025, iron, x + k, y, z + out * 0.4, { parent, cast: false });
    // the ladder down to the platform below
    if (f > 0) {
      [0.35, 0.75].forEach((dx) => box(0.04, 2.88, 0.04, iron, x + dx, y - 2.88, z, { parent, cast: false }));
      for (let r = 0.4; r < 2.8; r += 0.45) box(0.4, 0.03, 0.03, iron, x + 0.55, y - 2.88 + r, z, { parent, cast: false });
    }
  }
}

export function drainpipe(K, parent, x, face, out, h) {
  const { box, lambert } = K;
  const mat = lambert("#6a6e8a");
  box(0.12, h - 0.4, 0.12, mat, x, 0.2, face + out * 0.1, { parent, cast: false });
  for (let y = 1.6; y < h - 1; y += 2.4) box(0.2, 0.08, 0.2, mat, x, y, face + out * 0.1, { parent, cast: false });
  box(0.12, 0.12, 0.4, mat, x, 0.2, face + out * 0.25, { parent, cast: false });
}

export function acUnits(K, parent, x, face, out, h, n = 3) {
  const { box, lambert, R } = K;
  const body = lambert("#7a7e96");
  const grill = lambert("#2a2c3a");
  for (let i = 0; i < n; i += 1) {
    const ax = x + (R() - 0.5) * 2.4;
    // above the storefront sign and awning (signs sit at ~2.7-3.6)
    const ay = 4.7 + R() * Math.max(0.6, h - 6.6);
    box(0.85, 0.55, 0.45, body, ax, ay, face + out * 0.24, { parent, cast: false });
    box(0.5, 0.4, 0.02, grill, ax, ay + 0.08, face + out * 0.47, { parent, cast: false });
  }
}

const adWords = [
  ["NEURAL", "LINK", "2.0"],
  ["SYNTH", "NOODLE"],
  ["ZERO", "TRUST"],
  ["CHROME", "OPTICS"],
  ["ENCRYPT", "ALL"],
  ["NIGHT", "MARKET"],
  ["PATCH", "TUESDAY"],
  ["DRONE", "TAXI"],
];
const adColors = ["#ff2a6d", "#05d9e8", "#ff9e00", "#b967ff", "#01ff89", "#fff06a"];

/** A framed, animated ad screen. Returns the group (z normal = facing). */
export function holoAd(K, parent, x, y, z, w, h, { ry = 0, seed = 0 } = {}) {
  const { THREE, T, box, dark, every, screenMat } = K;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  const words = adWords[seed % adWords.length];
  const colors = [adColors[seed % 6], adColors[(seed + 2) % 6], adColors[(seed + 4) % 6]];
  const vertical = h > w;
  const tex = T.billboardTexture(words, { w: vertical ? 22 : 64, h: vertical ? 40 : 18, colors });
  box(w + 0.16, h + 0.16, 0.1, dark, 0, -h / 2 - 0.08, -0.06, { parent: g, cast: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat(tex, 1.5));
  m.position.z = 0.01;
  g.add(m);
  let word = seed % words.length;
  tex.offset.y = 1 - (word + 1) / words.length;
  every(1.6 + (seed % 5) * 0.37, () => {
    word = (word + 1) % words.length;
    tex.offset.y = 1 - (word + 1) / words.length;
  });
  return g;
}

/** A sagging wire from a to b (world or parent space). */
export function wire(K, parent, a, b, sag = 0.6) {
  const { THREE } = K;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.018, 3, false), K.dark);
  parent.add(m);
  return m;
}

export function rubbish(K, parent, x, y, z) {
  const { THREE, R, lambert } = K;
  const bag = new THREE.SphereGeometry(0.32, 7, 5);
  const mats = [lambert("#1e2a26"), lambert("#262236"), lambert("#2e2a22")];
  const n = 2 + Math.floor(R() * 3);
  for (let i = 0; i < n; i += 1) {
    const m = new THREE.Mesh(bag, mats[i % mats.length]);
    m.position.set(x + (R() - 0.5) * 0.9, y + 0.22, z + (R() - 0.5) * 0.5);
    m.scale.set(1, 0.75 + R() * 0.3, 0.9);
    m.castShadow = true;
    parent.add(m);
  }
  K.box(0.6, 0.45, 0.6, lambert("#6a5040"), x + 0.7, y, z, { parent });
}

/** A manhole with steam drifting up out of it, in parent space (so it can move). */
export function steamVent(K, parent, x, z, n = 10) {
  const { THREE, T, updaters, lambert } = K;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.03, 14), lambert("#3a3848"));
  lid.position.set(x, 0.02, z);
  parent.add(lid);
  if (!steamVent.puff) steamVent.puff = T.puffTexture();
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: steamVent.puff, size: 1.6, transparent: true, opacity: 0.14, depthWrite: false, color: "#d8c8f0" }));
  pts.frustumCulled = false;
  parent.add(pts);
  const ph = Array.from({ length: n }, (_, i) => i / n);
  updaters.push((t) => {
    for (let i = 0; i < n; i += 1) {
      const life = (t * 0.3 + ph[i]) % 1;
      pos[i * 3] = x + Math.sin(life * 5 + i) * 0.3 - life * 0.8;
      pos[i * 3 + 1] = life * 3.2;
      pos[i * 3 + 2] = z + Math.cos(i * 2.1) * 0.25;
    }
    geo.attributes.position.needsUpdate = true;
  });
}

/* ----- lit windows with someone (or something) inside ----- */
const KINDS = ["person", "plant", "blinds", "tv", "cat", "person2", "warm"];
const winMats = {};
function windowMat(THREE, kind) {
  if (winMats[kind]) return winMats[kind];
  const c = document.createElement("canvas");
  c.width = 20;
  c.height = 22;
  const g = c.getContext("2d");
  const tv = kind === "tv";
  const grad = g.createLinearGradient(0, 0, 0, 22);
  grad.addColorStop(0, tv ? "#5aa8ff" : kind === "person2" ? "#ff9ad0" : "#ffd59a");
  grad.addColorStop(1, tv ? "#1a3a8a" : kind === "person2" ? "#b0407a" : "#e8803a");
  g.fillStyle = grad;
  g.fillRect(0, 0, 20, 22);
  const ink = "#1a0f22";
  g.fillStyle = ink;
  if (kind === "person" || kind === "person2" || tv) {
    // head and shoulders, off to one side
    const px = kind === "person2" ? 13 : 6;
    g.fillRect(px - 2, 8, 5, 5);
    g.fillRect(px - 4, 13, 9, 9);
    if (tv) {
      g.fillRect(12, 14, 7, 5); // sofa arm
    }
  } else if (kind === "plant") {
    g.fillRect(3, 17, 5, 5);
    [[5, 9], [3, 12], [7, 11], [4, 14], [8, 14]].forEach(([x, y]) => g.fillRect(x - 1, y, 3, 3));
  } else if (kind === "blinds") {
    for (let y = 1; y < 22; y += 3) g.fillRect(0, y, 20, 1);
  } else if (kind === "cat") {
    g.fillRect(2, 18, 16, 4); // sill
    g.fillRect(9, 13, 6, 5);
    g.fillRect(10, 10, 4, 3);
    g.fillRect(10, 9, 1, 1);
    g.fillRect(13, 9, 1, 1);
    g.fillRect(15, 15, 3, 1);
  }
  // window frame cross
  g.fillStyle = "rgba(20, 12, 30, 0.85)";
  g.fillRect(9, 0, 1, 22);
  g.fillRect(0, 0, 20, 1);
  g.fillRect(0, 21, 20, 1);
  g.fillRect(0, 0, 1, 22);
  g.fillRect(19, 0, 1, 22);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(tv ? 1.2 : 0.95), toneMapped: false });
  winMats[kind] = mat;
  return mat;
}

/** A glowing window, 0.9 x 1.0. ry turns it to face the street. */
export function litWindow(K, parent, x, y, z, { ry = 0, kind } = {}) {
  const { THREE, R, updaters } = K;
  const k = kind || KINDS[Math.floor(R() * KINDS.length)];
  const mat = windowMat(THREE, k);
  if (k === "tv" && !mat.userData.flicker) {
    mat.userData.flicker = true;
    const base = mat.color.clone();
    updaters.push((t) => {
      const f = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 2.3 + 1);
      mat.color.copy(base).multiplyScalar(f);
    });
  }
  if (!litWindow.geo) litWindow.geo = new THREE.PlaneGeometry(0.9, 1.0);
  const m = new THREE.Mesh(litWindow.geo, mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  parent.add(m);
  return m;
}

/* A soft volumetric cone of light under a lamp: additive, brightest at the
   lamp and fading to nothing at the ground, with a pool of light where it
   lands. Shares one gradient texture and geometry per size. */
let beamTex = null;
const beamGeos = new Map();
export function lightBeam(K, parent, x, y, z, { r = 1.6, color = "#cfe6ff", strength = 0.13 } = {}) {
  const { THREE } = K;
  if (!beamTex) {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 64);
    beamTex = new THREE.CanvasTexture(c);
  }
  const key = `${r}:${y}`;
  if (!beamGeos.has(key)) {
    const geo = new THREE.CylinderGeometry(0.12, r, y, 20, 1, true);
    geo.translate(0, -y / 2, 0);
    beamGeos.set(key, geo);
  }
  const mat = new THREE.MeshBasicMaterial({ color, alphaMap: beamTex, transparent: true, opacity: strength, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const cone = new THREE.Mesh(beamGeos.get(key), mat);
  cone.position.set(x, y, z);
  cone.renderOrder = 3;
  parent.add(cone);
  // pool of light on the wet ground
  const pool = new THREE.Mesh(new THREE.CircleGeometry(r * 1.15, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: strength * 0.9, blending: THREE.AdditiveBlending, depthWrite: false, alphaMap: radial(THREE) }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(x, 0.205, z);
  parent.add(pool);
  return cone;
}

let radialTex = null;
function radial(THREE) {
  if (radialTex) return radialTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  radialTex = new THREE.CanvasTexture(c);
  return radialTex;
}
