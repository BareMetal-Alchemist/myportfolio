// Education: you walk into a cybersecurity classroom. The glass doors slide
// open as the camera arrives, and the instructor presents the education
// lecture (data/lecture.js) on the big board, one slide per stop, talking it
// through in a speech bubble. Students work at holo-laptops; cert plaques and
// a CTF scoreboard hang on the walls.
import { slides } from "../../../data/lecture";
import { room, holo, mesh, screen, patrol } from "./common";
import { DISPLAY, MONO, BODY, wrap, bubble, reading } from "./holo";
import { holoAd } from "./details";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ACCENTS = ["#7dff8a", "#3fe8ff", "#c58aff", "#ffb000", "#ff4d8d", "#4ff0ff"];

export default function classroom(K, X) {
  const { THREE, T, box, plane, lambert, neon, light, sprite, updaters, NEON, dark, metal } = K;
  const H = 7.2;
  const r = room(K, X, { w: 24, d: 16.5, zF: -3, h: H, sign: "CYBER LAB", signColor: NEON.green });
  const DOOR = X + 0.9; // the camera walks in through here

  /* ----- glass front wall with sliding doors ----- */
  const glass = new THREE.MeshPhysicalMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false });
  const frameMat = lambert("#2a2e44");
  const zG = r.zF - 0.1;
  const DW = 1.7; // each door leaf
  const DH = 4.4;
  const leftW = DOOR - DW - (X - 12);
  const rightW = X + 12 - (DOOR + DW);
  box(leftW, H - 0.8, 0.06, glass, X - 12 + leftW / 2, 0, zG, { cast: false });
  box(rightW, H - 0.8, 0.06, glass, DOOR + DW + rightW / 2, 0, zG, { cast: false });
  box(DW * 2, H - 0.8 - DH, 0.06, glass, DOOR, DH, zG, { cast: false });
  [X - 12 + leftW / 3, X - 12 + (2 * leftW) / 3, DOOR + DW + rightW / 3, DOOR + DW + (2 * rightW) / 3].forEach((mx) => box(0.08, H - 0.8, 0.1, frameMat, mx, 0, zG));
  // dark door posts with a thin green inlay, so they don't flare as the camera walks through
  [-DW, DW].forEach((dx) => {
    box(0.14, DH, 0.16, frameMat, DOOR + dx, 0, zG, { cast: false });
    box(0.03, DH - 0.4, 0.17, neon(NEON.green, 0.9), DOOR + dx, 0.2, zG, { cast: false });
  });
  box(DW * 2 + 0.28, 0.16, 0.16, frameMat, DOOR, DH, zG, { cast: false });
  box(DW * 2, 0.03, 0.17, neon(NEON.green, 0.9), DOOR, DH + 0.06, zG, { cast: false });
  K.sign("CLASS IN SESSION", NEON.green, DOOR, DH + 0.55, zG + 0.05, { px: 0.03 });
  const leaves = [-1, 1].map((s) => {
    const leaf = box(DW, DH, 0.05, glass, DOOR + (s * DW) / 2, 0, zG + 0.08, { cast: false });
    const bar = box(0.05, 1.0, 0.06, neon(NEON.green, 0.9), DOOR + s * 0.12, 1.4, zG + 0.12, { cast: false });
    return { leaf, bar, s };
  });

  /* ----- out front: planters, parked hover bikes, a notice board, students ----- */
  const zO = zG + 0.75; // between the glass and the curb
  [-6.5, -3.2, 4.6, 8].forEach((dx) => {
    box(1.4, 0.5, 0.55, lambert("#3a3c52"), X + dx, 0.18, zO, { cast: false });
    box(1.3, 0.06, 0.45, lambert("#1e4a3a"), X + dx, 0.68, zO, { cast: false });
    for (let k = 0; k < 5; k += 1) box(0.06, 0.35 + (k % 3) * 0.12, 0.06, neon(k % 2 ? NEON.green : NEON.cyan, 1.4), X + dx - 0.5 + k * 0.25, 0.7, zO, { cast: false });
  });
  const bike = (bx, color) => {
    const g = new THREE.Group();
    g.position.set(bx, 0.55, zO + 0.35);
    K.root.add(g);
    box(1.5, 0.28, 0.4, lambert(color), 0, 0, 0, { parent: g });
    box(0.5, 0.18, 0.34, dark, 0.25, 0.28, 0, { parent: g, cast: false });
    box(0.1, 0.5, 0.1, metal, -0.6, 0.2, 0, { parent: g, cast: false });
    box(0.5, 0.06, 0.06, metal, -0.6, 0.7, 0, { parent: g, cast: false });
    box(1.3, 0.03, 0.3, neon(NEON.cyan, 2.4), 0, -0.04, 0, { parent: g, cast: false });
    const ph = bx;
    updaters.push((t) => (g.position.y = 0.55 + Math.sin(t * 1.8 + ph) * 0.04));
  };
  bike(X - 5, "#5a2a6a");
  bike(X - 2.9, "#2a4a6a");
  holoAd(K, K.root, X + 6.2, 1.3, zO - 0.2, 2.2, 1.3, { seed: 2 });
  K.sign("CTF FRIDAY", NEON.pink, X + 6.2, 3.0, zO - 0.2, { px: 0.03 });
  sprite("operator2", X + 3.2, 0.18, zO + 0.3, { scale: 0.95 });
  sprite("kid", X + 4.0, 0.18, zO + 0.4, { scale: 0.85 });
  sprite("walker0", X - 7.8, 0.18, zO + 0.4);
  light(X - 4, 1.2, zO + 1, NEON.cyan, 3, 4);

  /* ----- the presentation board, with screens either side ----- */
  const BW = 8;
  const BH = 4.4;
  const BX = X - 0.6;
  const BY = 1.6 + BH / 2;
  const BZ = r.zB + 0.46;
  box(BW + 0.4, BH + 0.4, 0.14, dark, BX, BY - BH / 2 - 0.2, BZ - 0.08, { cast: false });
  box(BW + 0.4, 0.06, 0.1, neon(NEON.green, 2.4), BX, BY + BH / 2 + 0.22, BZ - 0.02, { cast: false });
  const PXU = 170;
  const cw = Math.round(BW * PXU);
  const ch = Math.round(BH * PXU);
  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = ch;
  const g = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const boardMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), boardMat);
  boardMesh.position.set(BX, BY, BZ + 0.02);
  K.root.add(boardMesh);

  const drawSlide = (i, wipe) => {
    const s = slides[i];
    const accent = ACCENTS[i % ACCENTS.length];
    g.fillStyle = "#070d14";
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = "rgba(125, 255, 138, 0.04)";
    for (let x = 0; x < cw; x += 40) g.fillRect(x, 0, 1, ch);
    for (let y = 0; y < ch; y += 40) g.fillRect(0, y, cw, 1);
    if (!s) return;
    g.save();
    g.globalAlpha = wipe;
    g.fillStyle = accent;
    g.font = `700 34px ${MONO}`;
    g.fillText(String(s.kicker).toUpperCase(), 64, 88, cw - 128);
    g.fillStyle = "#ffffff";
    g.font = `700 76px ${DISPLAY}`;
    const tl = wrap(g, s.title, cw - 128).slice(0, 2);
    tl.forEach((l, k) => g.fillText(l, 64, 178 + k * 84));
    let y = 178 + (tl.length - 1) * 84 + 30;
    g.fillStyle = accent;
    g.fillRect(64, y, 180, 6);
    y += 74;
    g.font = `500 40px ${BODY}`;
    g.fillStyle = "#dfe8f4";
    (s.lines || []).forEach((line) => {
      wrap(g, line, cw - 128).forEach((l) => {
        g.fillText(l, 64, y);
        y += 54;
      });
      y += 10;
    });
    (s.list || []).forEach((item) => {
      g.fillStyle = accent;
      g.fillRect(68, y - 26, 16, 16);
      g.fillStyle = "#eef4ff";
      g.font = `500 38px ${BODY}`;
      wrap(g, item, cw - 180).forEach((l) => {
        g.fillText(l, 108, y);
        y += 50;
      });
      y += 12;
    });
    g.fillStyle = "#6a7a8a";
    g.font = `600 28px ${MONO}`;
    g.textAlign = "right";
    g.fillText(`SLIDE ${i + 1} / ${slides.length}`, cw - 56, ch - 40);
    g.textAlign = "left";
    g.restore();
    tex.needsUpdate = true;
  };
  const drawIdle = () => {
    g.fillStyle = "#070d14";
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = "#7dff8a";
    g.font = `700 64px ${DISPLAY}`;
    g.textAlign = "center";
    g.fillText("CYBER LAB", cw / 2, ch / 2 - 10);
    g.font = `600 32px ${MONO}`;
    g.fillStyle = "#6a8a7a";
    g.fillText("CLASS STARTS SOON", cw / 2, ch / 2 + 50);
    g.textAlign = "left";
    tex.needsUpdate = true;
  };
  drawIdle();

  // side screens: lecture notes on the left, the live lab network on the right
  const notes = T.logScreenTexture(401, "#7dff8a");
  screen(K, notes, 2.4, 3.0, X - 8.6, 3.6, r.zB + 0.47, { k: 1.2 });
  const lab = T.networkTexture(51);
  screen(K, lab.texture, 2.6, 2.0, X + 8.4, 4.6, r.zB + 0.47, { k: 1.45 });
  K.sign("LIVE LAB", NEON.pink, X + 8.4, 6.1, r.zB + 0.47, { px: 0.035 });
  updaters.push((t, dt) => {
    lab.update(t);
    notes.offset.y = (notes.offset.y + dt * 0.05) % 1;
  });

  /* ----- the instructor, a laser pointer, and the speech bubble ----- */
  const TX = X + 4.6;
  const TZ = r.zB + 1.7;
  const teacher = sprite("lead", TX, 0.075, TZ);
  const laserMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(NEON.red).multiplyScalar(3), toneMapped: false, transparent: true, opacity: 0 });
  const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), laserMat);
  K.root.add(laser);
  const dotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(NEON.red).multiplyScalar(4), toneMapped: false, transparent: true, opacity: 0 });
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), dotMat);
  K.root.add(dot);
  const talk = bubble(K, { w: 3.1, maxLines: 6, font: `600 34px ${BODY}`, edge: "#7dff8a" });
  talk.mesh.position.set(TX + 0.2, 4.35, TZ - 0.7);
  K.root.add(talk.mesh);

  // the teacher's desk, with a padlock hologram turning over it
  box(2.4, 0.95, 1.0, lambert("#2a2e48"), X + 8.2, 0.075, r.zB + 2.8);
  box(2.5, 0.05, 1.1, neon(NEON.green, 1.6), X + 8.2, 1.03, r.zB + 2.8, { cast: false });
  const lock = new THREE.Group();
  lock.position.set(X + 8.2, 1.9, r.zB + 2.8);
  K.root.add(lock);
  lock.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.48, 0.22), holo(K, NEON.green, { wireframe: false, opacity: 0.5 })));
  lock.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.48, 0.22), holo(K, NEON.green)));
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 6, 20, Math.PI), holo(K, NEON.green, { wireframe: false, opacity: 0.8 }));
  shackle.position.y = 0.24;
  lock.add(shackle);

  /* ----- students ----- */
  const shots = [T.logScreenTexture(411, "#4ff0ff"), T.logScreenTexture(413, "#c58aff"), T.barsTexture(415).texture, T.logScreenTexture(417, "#7dff8a")];
  [-16.2, -13.6, -11.0].forEach((z, ri) => {
    [-6.4, -2.4, 1.6, 5.6].forEach((dx, ci) => {
      const x = X + dx;
      box(2.6, 0.06, 0.9, lambert("#2a2e48"), x, 0.82, z);
      [-1.1, 1.1].forEach((lx) => box(0.08, 0.82, 0.8, lambert("#1a1c30"), x + lx, 0.075, z));
      box(2.6, 0.03, 0.04, neon(NEON.cyan, 1.4), x, 0.84, z + 0.46, { cast: false });
      const scr = plane(0.9, 0.55, holo(K, NEON.cyan, { wireframe: false, opacity: 0.25 }), x, 1.25, z - 0.15);
      scr.renderOrder = 2;
      plane(0.8, 0.48, K.screenMat(shots[(ri + ci) % shots.length], 1.1), x, 1.25, z - 0.14);
      box(0.8, 0.03, 0.4, dark, x, 0.88, z + 0.05, { cast: false });
      if ((ri * 4 + ci) % 5 !== 3) sprite(`operator${(ri + ci) % 4}`, x, 0.075, z + 0.85, { scale: 0.9 });
    });
  });

  /* ----- walls: cert plaques and a CTF board ----- */
  [["SECURITY+", NEON.cyan], ["CRIBL CCE L3", NEON.orange]].forEach(([text, c], i) => {
    const pz = -9 - i * 3.6;
    box(0.08, 1.1, 2.2, lambert("#2a2840"), X - 11.65, 2.3, pz, { cast: false });
    const s = K.sign(text, c, X - 11.55, 2.85, pz, { px: 0.035, back: false });
    s.mesh.rotation.y = Math.PI / 2;
    s.mesh.position.set(X - 11.55, 2.85, pz);
  });
  const ctf = T.barsTexture(421, ["#5dff8a", "#3fe8ff", "#ff3fa6", "#ffcf3f"]);
  screen(K, ctf.texture, 2.6, 1.8, X + 11.6, 3.0, -11.5, { ry: -Math.PI / 2, k: 1.4 });
  K.every(0.5, (t) => ctf.update(t));
  const ctfSign = K.sign("CTF", NEON.pink, X + 11.6, 4.3, -11.5, { px: 0.05, back: false });
  ctfSign.mesh.rotation.y = -Math.PI / 2;
  ctfSign.mesh.position.set(X + 11.5, 4.3, -11.5);
  patrol(K, "robot", -8.4, X - 9, X + 9, 0.5, { phase: 2 });

  /* ----- the lecture, driven by the scroll ----- */
  let slide = -2;
  let wipe = 0;
  let drawnWipe = -1;
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  updaters.push((t, dt) => {
    const rd = reading(K, 11);
    // the walk-in: doors open over the first stretch of the first stop
    const enter = rd ? (rd.k >= 1 || rd.f > 0 ? 1 : clamp(rd.hold * 1.6, 0, 1)) : 0;
    const open = clamp(enter * 2.2, 0, 1);
    const e = open * open * (3 - 2 * open);
    leaves.forEach(({ leaf, bar, s }) => {
      leaf.position.x = DOOR + (s * DW) / 2 + s * e * (DW - 0.05);
      bar.position.x = DOOR + s * 0.12 + s * e * (DW - 0.05);
    });
    lock.rotation.y = t * 0.7;
    shackle.position.y = 0.24 + Math.max(0, Math.sin(t * 0.8)) * 0.1;

    // the lesson starts once the camera is through the doors (the door frame would cut it in half)
    const on = rd && rd.out < 0.6 && !rd.compact && enter > 0.6;
    const cur = on ? Math.min(slides.length - 1, rd.k + (rd.f >= 0.5 ? 1 : 0)) : -1;
    if (cur !== slide) {
      slide = cur;
      wipe = 0;
      drawnWipe = -1;
      if (cur < 0) drawIdle();
    }
    if (slide >= 0) {
      wipe = Math.min(1, wipe + dt * 2.5);
      const q = Math.round(wipe * 10);
      if (q !== drawnWipe) {
        drawnWipe = q;
        drawSlide(slide, q / 10);
      }
    }
    const talking = slide >= 0 && enter > 0.5;
    if (slide >= 0) talk.say(slides[slide].say);
    talk.update(t, dt, talking);
    // the teacher sways a little and sweeps the laser along the slide
    teacher.position.x = TX + Math.sin(t * 0.6) * 0.15;
    from.set(teacher.position.x - 0.35, 1.45, TZ + 0.05);
    to.set(BX - BW / 2 + 0.8 + ((Math.sin(t * 0.5) + 1) / 2) * (BW - 1.6), BY + Math.sin(t * 0.9) * 0.9, BZ + 0.04);
    laser.position.copy(from).add(to).multiplyScalar(0.5);
    laser.scale.y = from.distanceTo(to);
    laser.quaternion.setFromUnitVectors(UP, dir.subVectors(to, from).normalize());
    dot.position.copy(to);
    laserMat.opacity = talking ? 0.7 : 0;
    dotMat.opacity = talking ? 1 : 0;
  });

  light(BX, 4.4, r.zB + 3, NEON.green, 6, 9);
  light(X - 4, H - 1, -10, "#d8e8ff", 7, 11);
  light(X + 6, H - 1, -10, "#d8e8ff", 7, 11);
  light(X + 8.2, 2, r.zB + 3.4, NEON.green, 3, 4);
  light(DOOR, 3.6, r.zF + 1.5, NEON.green, 4, 6);
  mesh(K, new THREE.TorusGeometry(0.42, 0.03, 6, 30), holo(K, NEON.green), X + 8.2, 1.12, r.zB + 2.8).rotation.x = Math.PI / 2;
}
