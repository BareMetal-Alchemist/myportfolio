// Skills: a holographic neural network over the Night Market. Three layers,
// left to right: a core node, one hub per skill group, and the skills of the
// group being read. Scrolling moves through the groups (one per stop): the
// old skills draw back into their hub and the new ones grow out of the next,
// with signals pulsing along the live connections. Learning-now skills get a
// dashed ring and a tag.
import skills from "../../../data/skills";
import { DISPLAY, MONO, BODY, reading } from "./holo";

const COLORS = ["#3fe8ff", "#7dff8a", "#ff4d8d", "#c58aff", "#ffb000", "#4ff0ff", "#ff8a3d"];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (x) => x * x * (3 - 2 * x);
const PXU = 150; // label canvas pixels per world unit

export default function skillTree(K, X) {
  const { THREE, box, neon, metal, light, updaters, NEON } = K;
  const root = new THREE.Group();
  root.position.set(X, 7.3, -3.7); // just in front of the back string of market lights
  K.root.add(root);

  const N = skills.length;
  const MAXS = Math.max(...skills.map((s) => s.items.length + (s.learning || []).length));
  const CORE = new THREE.Vector3(-6.1, 0, 0);
  const hubPos = skills.map((_, i) => new THREE.Vector3(-3.0 + Math.sin((i / (N - 1)) * Math.PI) * 0.5, 2.5 - (i * 5) / (N - 1), 0.1));
  const slotPos = (k, n) => new THREE.Vector3(1.7 + Math.sin(((k + 0.5) / n) * Math.PI) * 0.45, ((n - 1) / 2 - k) * Math.min(0.8, 5 / Math.max(1, n - 1)), 0.2);

  /* ----- materials (opacity driven by the fade) ----- */
  const fadeMats = [];
  const glow = (color, k = 2.2, extra = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, transparent: true, opacity: 0, depthWrite: false, ...extra });
    m.userData.base = extra.opacity ?? 1;
    fadeMats.push(m);
    return m;
  };

  /* ----- a canvas label on a plane ----- */
  const label = (wUnits, hUnits) => {
    const c = document.createElement("canvas");
    c.width = Math.round(wUnits * PXU);
    c.height = Math.round(hUnits * PXU);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    mat.userData.base = 1;
    fadeMats.push(mat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wUnits, hUnits), mat);
    mesh.renderOrder = 6;
    return { mesh, mat, tex, g: c.getContext("2d"), w: c.width, h: c.height };
  };

  /* ----- core ----- */
  const core = new THREE.Group();
  core.position.copy(CORE);
  root.add(core);
  const coreShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), glow(NEON.cyan, 1.6, { wireframe: true }));
  const coreHeart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), glow("#ffffff", 1.8));
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 6, 48), glow(NEON.pink, 2.4));
  core.add(coreShell, coreHeart, coreRing);
  const coreLabel = label(2.6, 0.7);
  coreLabel.mesh.position.set(CORE.x, -1.35, 0.1);
  root.add(coreLabel.mesh);

  /* ----- hubs ----- */
  const hubGeo = new THREE.SphereGeometry(0.17, 16, 10);
  const ringGeo = new THREE.TorusGeometry(0.27, 0.018, 6, 32);
  const hubs = skills.map((grp, i) => {
    const color = COLORS[i % COLORS.length];
    const m = new THREE.Mesh(hubGeo, glow(color, 2.4));
    m.position.copy(hubPos[i]);
    const ring = new THREE.Mesh(ringGeo, glow(color, 2.4));
    ring.position.copy(hubPos[i]);
    root.add(m, ring);
    const lab = label(3.0, 0.42);
    lab.mesh.position.set(hubPos[i].x + 1.86, hubPos[i].y, 0.12);
    root.add(lab.mesh);
    return { m, ring, lab, color, on: 0 };
  });

  /* ----- skill slots (reused for whichever group is active) ----- */
  const slotGeo = new THREE.SphereGeometry(0.12, 14, 8);
  const dashGeo = (() => {
    // a dashed ring for learning-now skills
    const pts = [];
    for (let i = 0; i < 16; i += 1) {
      const a0 = (i / 16) * Math.PI * 2;
      const a1 = a0 + (Math.PI * 2) / 32;
      pts.push(new THREE.Vector3(Math.cos(a0) * 0.24, Math.sin(a0) * 0.24, 0), new THREE.Vector3(Math.cos(a1) * 0.24, Math.sin(a1) * 0.24, 0));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  })();
  const slots = Array.from({ length: MAXS }, () => {
    const mat = glow("#ffffff", 2.2);
    const m = new THREE.Mesh(slotGeo, mat);
    const dashMat = new THREE.LineBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0, toneMapped: false });
    const dash = new THREE.LineSegments(dashGeo, dashMat);
    const lab = label(5.4, 0.5);
    root.add(m, dash, lab.mesh);
    return { m, mat, dash, dashMat, lab, from: new THREE.Vector3(), to: new THREE.Vector3(), grow: 0, used: false, learning: false };
  });

  /* ----- edges: one line buffer, rebuilt each frame ----- */
  const MAXE = N * (1 + MAXS) + MAXS * 2 + 40;
  const ePos = new Float32Array(MAXE * 6);
  const eCol = new Float32Array(MAXE * 6);
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.BufferAttribute(ePos, 3));
  eGeo.setAttribute("color", new THREE.BufferAttribute(eCol, 3));
  const eMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const edges = new THREE.LineSegments(eGeo, eMat);
  edges.frustumCulled = false;
  root.add(edges);
  let ne = 0;
  const tmpC = new THREE.Color();
  const edge = (a, b, color, k) => {
    if (ne >= MAXE) return;
    tmpC.set(color).multiplyScalar(k);
    ePos.set([a.x, a.y, a.z, b.x, b.y, b.z], ne * 6);
    eCol.set([tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b], ne * 6);
    ne += 1;
  };
  // decorative dendrites off each hub, so the idle groups still look wired
  const dendrites = skills.map((grp, i) =>
    Array.from({ length: grp.items.length + (grp.learning || []).length }, (_, k) => {
      const a = -0.9 + (k / Math.max(1, grp.items.length + (grp.learning || []).length - 1)) * 1.8;
      return new THREE.Vector3(hubPos[i].x + Math.cos(a) * 0.75, hubPos[i].y + Math.sin(a) * 0.3, 0.05);
    })
  );
  // a few cross-links between neighbouring hubs
  const links = [];
  for (let i = 0; i < N - 1; i += 1) links.push([i, i + 1]);
  links.push([0, 3], [2, 5], [1, 6]);

  /* ----- signal pulses travelling along live edges ----- */
  const PULSES = 26;
  const pPos = new Float32Array(PULSES * 3);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(2.5), size: 0.16, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const pulses = new THREE.Points(pGeo, pMat);
  pulses.frustumCulled = false;
  root.add(pulses);
  const pState = Array.from({ length: PULSES }, (_, i) => ({ t: i / PULSES, path: i % 4, speed: 0.6 + (i % 5) * 0.12 }));

  /* ----- the projector under it, and a dark glass backing ----- */
  const back = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 6.6), glow("#050816", 1, { opacity: 0.97 }));
  back.material.toneMapped = true;
  back.position.z = -0.12;
  root.add(back);
  const frameMat = glow(NEON.cyan, 1.8, { opacity: 0.8 });
  [
    [15.4, 0.04, 0, 3.3],
    [15.4, 0.04, 0, -3.3],
    [0.04, 6.6, -7.7, 0],
    [0.04, 6.6, 7.7, 0],
  ].forEach(([w, h, x, y]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frameMat);
    m.position.set(x, y, -0.1);
    root.add(m);
  });
  const titleLab = label(6, 0.5);
  titleLab.mesh.position.set(-4.4, 2.95, 0.1);
  root.add(titleLab.mesh);
  [-5.5, 5.5].forEach((dx) => {
    box(0.16, 7.3 - 3.3, 0.16, metal, X + dx, 0, -3.85);
    box(0.5, 0.05, 0.5, neon(NEON.cyan, 2.5), X + dx, 7.3 - 3.35, -3.75, { cast: false });
  });
  light(X - 2, 7.3, -1.5, "#7ad8ff", 5, 10);

  /* ----- drawing the labels ----- */
  const drawCore = () => {
    const { g, w, h } = coreLabel;
    g.clearRect(0, 0, w, h);
    g.textAlign = "center";
    g.fillStyle = "#3fe8ff";
    g.font = `700 40px ${DISPLAY}`;
    g.fillText("SKILL MATRIX", w / 2, 50);
    g.fillStyle = "#8f9bc0";
    g.font = `500 24px ${MONO}`;
    g.fillText(`${N} CLUSTERS · SECURITY & AI`, w / 2, 90);
    coreLabel.tex.needsUpdate = true;
    const t = titleLab;
    t.g.clearRect(0, 0, t.w, t.h);
    t.g.fillStyle = "#ffb000";
    t.g.font = `700 34px ${MONO}`;
    t.g.fillText("NEURAL SKILL TREE  //  LIVE", 0, 46);
    t.tex.needsUpdate = true;
  };
  const drawHub = (i, on) => {
    const { g, w, h, tex } = hubs[i].lab;
    g.clearRect(0, 0, w, h);
    if (on) {
      g.fillStyle = "rgba(5, 8, 22, 0.85)";
      g.fillRect(0, 6, w, h - 12);
    }
    g.fillStyle = on ? hubs[i].color : "rgba(190, 200, 230, 0.75)";
    g.font = `${on ? 700 : 500} ${on ? 36 : 30}px ${on ? DISPLAY : BODY}`;
    g.fillText(skills[i].title, 8, h / 2 + 12, w - 16);
    tex.needsUpdate = true;
  };
  const drawSlot = (s, text, color, learning) => {
    const { g, w, h, tex } = s.lab;
    g.clearRect(0, 0, w, h);
    g.font = `600 32px ${BODY}`;
    const textW = Math.min(w - (learning ? 190 : 40), g.measureText(text).width);
    const tw = Math.min(w, textW + 40 + (learning ? 150 : 0));
    g.fillStyle = "rgba(5, 8, 22, 0.88)";
    g.fillRect(0, 8, tw, h - 16);
    g.fillStyle = color;
    g.fillRect(0, 8, 5, h - 16);
    g.fillStyle = learning ? "#ffe9a8" : "#eef4ff";
    g.fillText(text, 20, h / 2 + 11, textW);
    if (learning) {
      const lx = 20 + textW + 18;
      g.strokeStyle = "#ffb000";
      g.lineWidth = 2;
      g.strokeRect(lx, h / 2 - 15, 122, 28);
      g.font = `700 19px ${MONO}`;
      g.fillStyle = "#ffb000";
      g.fillText("LEARNING", lx + 12, h / 2 + 6);
    }
    tex.needsUpdate = true;
  };
  const redrawAll = () => {
    drawCore();
    hubs.forEach((_, i) => drawHub(i, i === active));
    if (active >= 0) setGroup(active, true);
  };

  /* ----- switching groups ----- */
  let active = -1;
  const setGroup = (gi, instant = false) => {
    const grp = skills[gi];
    const list = grp.items.map((t) => [t, false]).concat((grp.learning || []).map((t) => [t, true]));
    slots.forEach((s, k) => {
      s.used = k < list.length;
      if (!s.used) return;
      s.from.copy(hubPos[gi]);
      s.to.copy(slotPos(k, list.length));
      s.learning = list[k][1];
      if (!instant) s.grow = -k * 0.08; // staggered
      s.mat.color.set(COLORS[gi % COLORS.length]).multiplyScalar(2.4);
      drawSlot(s, list[k][0], COLORS[gi % COLORS.length], s.learning);
      s.lab.mesh.position.set(s.to.x + 2.95, s.to.y, 0.22);
    });
  };
  drawCore();
  hubs.forEach((_, i) => drawHub(i, false));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawAll);

  /* ----- per frame ----- */
  let fade = 0;
  let pending = -1; // the group waiting for the old skills to retract
  let retract = 0;
  const tmpA = new THREE.Vector3();
  updaters.push((t, dt) => {
    const r = reading(K, 10);
    const on = r && r.out < 0.6 && !r.compact;
    fade = clamp(fade + (on ? dt * 2.5 : -dt * 3.5), 0, 1);
    root.visible = fade > 0;
    if (!root.visible) return;
    const flick = fade < 1 ? (Math.sin(t * 47) > -0.3 ? 1 : 0.35) : 1;
    fadeMats.forEach((m) => {
      m.opacity = m.userData.base * fade * flick;
    });
    eMat.opacity = fade * flick;
    pMat.opacity = fade;
    root.scale.set(1, 0.6 + 0.4 * ease(fade), 1);

    // which group: one per stop
    const want = r ? Math.min(N - 1, r.k + (r.f >= 0.5 ? 1 : 0)) : 0;
    if (want !== active && pending < 0) {
      if (active < 0) {
        active = want;
        hubs.forEach((_, i) => drawHub(i, i === active));
        setGroup(active);
      } else {
        pending = want;
        retract = 0;
      }
    }
    if (pending >= 0) {
      retract += dt * 4;
      if (retract >= 1) {
        drawHub(active, false);
        active = pending;
        pending = -1;
        drawHub(active, true);
        setGroup(active);
      }
    }

    // core spin
    coreShell.rotation.set(t * 0.3, t * 0.5, 0);
    coreHeart.rotation.set(-t * 0.6, t * 0.4, 0);
    coreRing.rotation.set(1.2, 0, t * 0.8);
    coreHeart.scale.setScalar(1 + Math.sin(t * 3) * 0.08);

    // hubs light up when active
    hubs.forEach((h, i) => {
      h.on += ((i === active ? 1 : 0) - h.on) * Math.min(1, dt * 5);
      h.m.scale.setScalar(1 + h.on * 0.6 + Math.sin(t * 2 + i) * 0.05);
      h.ring.scale.setScalar(1 + h.on * 0.5);
      h.ring.rotation.set(t * 0.7 + i, t * 0.5, 0);
      h.m.material.opacity = (0.45 + 0.55 * h.on) * fade * flick;
      h.lab.mat.opacity = (0.6 + 0.4 * h.on) * fade * flick;
    });

    // skills grow out of (or back into) the active hub
    slots.forEach((s) => {
      if (!s.used) {
        s.m.visible = s.dash.visible = s.lab.mesh.visible = false;
        return;
      }
      s.grow = pending >= 0 ? Math.min(s.grow, 1 - retract) : Math.min(1, s.grow + dt * 2.4);
      const gr = ease(clamp(s.grow, 0, 1));
      s.m.visible = s.lab.mesh.visible = gr > 0.01;
      s.m.position.lerpVectors(s.from, s.to, gr);
      s.m.scale.setScalar(0.3 + 0.7 * gr);
      s.dash.visible = s.learning && gr > 0.01;
      s.dash.position.copy(s.m.position);
      s.dash.rotation.z = t * 0.8;
      s.dashMat.opacity = fade * gr * (0.6 + 0.4 * Math.sin(t * 4));
      s.lab.mat.opacity = fade * flick * clamp((gr - 0.5) * 2, 0, 1);
      s.lab.mesh.scale.set(0.6 + 0.4 * gr, 1, 1);
      s.lab.mesh.position.x = s.m.position.x + 0.2 + 2.7 * (0.6 + 0.4 * gr);
    });

    // edges
    ne = 0;
    hubs.forEach((h, i) => {
      edge(CORE, hubPos[i], h.color, 0.25 + h.on * 0.75);
      dendrites[i].forEach((d) => edge(hubPos[i], d, h.color, 0.12 * (1 - h.on)));
    });
    links.forEach(([a, b]) => edge(hubPos[a], hubPos[b], "#5a6aa8", 0.25));
    if (active >= 0) {
      const color = COLORS[active % COLORS.length];
      slots.forEach((s, k) => {
        if (!s.used || s.grow <= 0) return;
        edge(hubPos[active], s.m.position, color, 0.9);
        // faint links from the neighbouring hubs, for that dense neural look
        [active - 1, active + 1].forEach((nb) => {
          if (nb >= 0 && nb < N && (k + nb) % 2 === 0) edge(hubPos[nb], s.m.position, "#4a5a90", 0.18);
        });
      });
    }
    eGeo.setDrawRange(0, ne * 2);
    eGeo.attributes.position.needsUpdate = true;
    eGeo.attributes.color.needsUpdate = true;

    // pulses: core -> active hub -> one of its skills, and idle chatter on the cross-links
    const used = slots.filter((s) => s.used && s.grow > 0.5);
    pState.forEach((p, i) => {
      p.t += dt * p.speed;
      if (p.t > 1) {
        p.t -= 1;
        p.path = Math.floor(Math.random() * 4);
        p.k = Math.floor(Math.random() * 64);
      }
      let a;
      let b;
      if (p.path < 2 && active >= 0) {
        a = CORE;
        b = hubPos[active];
        if (p.path === 1 && used.length) {
          a = hubPos[active];
          b = used[(p.k || 0) % used.length].m.position;
        }
      } else {
        const [la, lb] = links[(p.k || i) % links.length];
        a = hubPos[p.path === 2 ? la : lb];
        b = p.path === 2 ? hubPos[lb] : CORE;
      }
      tmpA.lerpVectors(a, b, p.t);
      pPos.set([tmpA.x, tmpA.y, tmpA.z + 0.02], i * 3);
    });
    pGeo.attributes.position.needsUpdate = true;
  });
}
