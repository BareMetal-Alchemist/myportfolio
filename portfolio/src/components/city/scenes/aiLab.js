// Focus: AI & agent security. An agent containment lab: a neural core in a
// glass chamber, sandboxed agents in pods (one keeps trying to break policy),
// a token stream feeding the core and a watch desk monitoring tool calls.
import { room, holo, glass, mesh, screen, patrol, board } from "./common";

export default function aiLab(K, X) {
  const { THREE, T, box, plane, lambert, neon, light, sprite, every, updaters, NEON } = K;
  const wallTex = T.wallPanelTexture();
  wallTex.repeat.set(9, 2);
  const r = room(K, X, {
    w: 24,
    d: 12,
    h: 6.6,
    sign: "AGENT CONTAINMENT LAB",
    signColor: NEON.purple,
    wallMat: new THREE.MeshLambertMaterial({ map: wallTex, color: "#c8b8ff" }),
  });

  /* ----- the neural core ----- */
  const CX = X + 3.8;
  const CZ = -11;
  box(4.2, 0.5, 4.2, lambert("#1a1a30"), CX, 0.075, CZ);
  box(4.4, 0.05, 4.4, neon(NEON.purple, 2), CX, 0.55, CZ, { cast: false });
  mesh(K, new THREE.CylinderGeometry(1.8, 1.8, 4.4, 40, 1, true), glass(K, "#c8a8ff", 0.12), CX, 2.8, CZ);
  [0.62, 5.0].forEach((y) => {
    const ring = mesh(K, new THREE.TorusGeometry(1.85, 0.07, 8, 48), neon(NEON.purple, 2.4), CX, y, CZ);
    ring.rotation.x = Math.PI / 2;
  });
  box(4.0, 0.4, 4.0, lambert("#1a1a30"), CX, 5.0, CZ, { cast: false });
  const shell = mesh(K, new THREE.IcosahedronGeometry(1.2, 1), holo(K, NEON.cyan, { opacity: 0.6 }), CX, 2.8, CZ);
  const nodeGeo = new THREE.IcosahedronGeometry(1.0, 3);
  const nodes = new THREE.Points(
    nodeGeo,
    new THREE.PointsMaterial({ color: new THREE.Color(NEON.pink).multiplyScalar(2.5), size: 0.07, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  nodes.position.set(CX, 2.8, CZ);
  K.root.add(nodes);
  const coreMat = neon("#b8a0ff", 2.2);
  const core = mesh(K, new THREE.SphereGeometry(0.42, 20, 14), coreMat, CX, 2.8, CZ);
  const coreLight = light(CX, 2.8, CZ + 1.2, NEON.purple, 10, 9);
  updaters.push((t) => {
    shell.rotation.y = t * 0.3;
    shell.rotation.x = t * 0.13;
    nodes.rotation.y = -t * 0.22;
    const pulse = 1 + Math.sin(t * 2.4) * 0.12;
    core.scale.setScalar(pulse);
    coreLight.intensity = 8 + Math.sin(t * 2.4) * 3;
  });
  // cables from the core across the floor
  [-1, -0.4, 0.4, 1].forEach((a, i) => {
    box(0.12, 0.06, 5, lambert("#14141e"), CX + a * 2.6, 0.15, CZ + 2.5 + Math.abs(a), { ry: a * 0.5, cast: false });
    box(0.04, 0.02, 5, neon(i % 2 ? NEON.purple : NEON.cyan, 1.5), CX + a * 2.6, 0.21, CZ + 2.5 + Math.abs(a), { ry: a * 0.5, cast: false });
  });

  /* ----- sandbox pods with agents ----- */
  const pods = [7.3, 9.4, 11.5].map((dx, i) => {
    const px = X + dx;
    const pz = -13.8;
    box(1.6, 0.3, 1.6, lambert("#1a1a30"), px, 0.075, pz);
    mesh(K, new THREE.CylinderGeometry(0.72, 0.72, 2.3, 24, 1, true), glass(K, "#9fe8ff", 0.13), px, 1.55, pz);
    const ringMat = neon(NEON.green, 2.4).clone();
    [0.42, 2.7].forEach((y) => {
      const ring = mesh(K, new THREE.TorusGeometry(0.76, 0.05, 6, 32), ringMat, px, y, pz);
      ring.rotation.x = Math.PI / 2;
    });
    box(1.6, 0.25, 1.6, lambert("#1a1a30"), px, 2.7, pz, { cast: false });
    sprite("robot", px, 0.42, pz + 0.05, { scale: 0.9 });
    K.sign(`AGENT 0${i + 1}`, NEON.cyan, px, 3.35, pz - 0.6, { px: 0.035 });
    const l = light(px, 1.6, pz + 1, NEON.green, 0, 3);
    return { ringMat, light: l };
  });
  K.sign("SANDBOX", NEON.green, X + 9.4, 4.4, -15.9, { px: 0.06 });

  // agent 02 keeps attempting an out-of-policy tool call
  const status = board(K, ["WITHIN POLICY", "TOOL CALL BLOCKED", "ESCALATED"], [NEON.green, NEON.red, NEON.orange], 4.6, 0.8, X - 3.4, 4.15, r.zB + 0.45, { px: 220, period: 0 });
  const green = new THREE.Color(NEON.green).multiplyScalar(2.4);
  const red = new THREE.Color(NEON.red).multiplyScalar(2.4);
  updaters.push((t) => {
    const c = t % 10;
    const alarm = c > 6.5 && c < 9;
    const flash = alarm && Math.sin(t * 12) > 0;
    pods[1].ringMat.color.copy(flash ? red : green);
    pods[1].light.color.set(alarm ? NEON.red : NEON.green);
    pods[1].light.intensity = alarm ? 4 : 1.2;
    pods[0].light.intensity = 1.2;
    pods[2].light.intensity = 1.2;
    status.set(c < 6.5 ? 0 : c < 9 ? 1 : 2);
  });

  /* ----- token stream: prompts flowing from a terminal into the core ----- */
  const TOK = 46;
  const tokPos = new Float32Array(TOK * 3);
  const tokGeo = new THREE.BufferGeometry();
  tokGeo.setAttribute("position", new THREE.BufferAttribute(tokPos, 3));
  const tokens = new THREE.Points(
    tokGeo,
    new THREE.PointsMaterial({ color: new THREE.Color(NEON.cyan).multiplyScalar(2.6), size: 0.11, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  tokens.frustumCulled = false;
  K.root.add(tokens);
  const src = new THREE.Vector3(X - 1.4, 1.5, -8.6);
  const dst = new THREE.Vector3(CX, 2.8, CZ);
  const mid = new THREE.Vector3((src.x + dst.x) / 2, 4.6, (src.z + dst.z) / 2 + 1);
  const curve = new THREE.QuadraticBezierCurve3(src, mid, dst);
  const tmp = new THREE.Vector3();
  updaters.push((t) => {
    for (let i = 0; i < TOK; i += 1) {
      const k = (t * 0.22 + i / TOK) % 1;
      curve.getPoint(k, tmp);
      tokPos[i * 3] = tmp.x + Math.sin(i * 7.1 + t) * 0.12;
      tokPos[i * 3 + 1] = tmp.y + Math.cos(i * 3.3 + t) * 0.12;
      tokPos[i * 3 + 2] = tmp.z;
    }
    tokGeo.attributes.position.needsUpdate = true;
  });
  // the prompt terminal
  box(1.3, 1.0, 0.8, lambert("#222440"), X - 1.4, 0.075, -8.6);
  screen(K, T.logScreenTexture(71, "#4ff0ff"), 1.0, 0.7, X - 1.4, 1.6, -8.45, { k: 1.4, ry: 0.2 });

  /* ----- watch desk ----- */
  const DZ = -6.9;
  box(5.4, 0.08, 1.1, lambert("#2a2e48"), X + 4.4, 0.85, DZ);
  box(5.4, 0.85, 0.08, lambert("#1a1c30"), X + 4.4, 0, DZ - 0.5);
  box(5.4, 0.03, 0.04, neon(NEON.purple, 2), X + 4.4, 0.87, DZ + 0.55, { cast: false });
  const bars = T.barsTexture(14);
  const deskTex = [T.logScreenTexture(73, "#c58aff"), bars.texture, T.logScreenTexture(79, "#4ff0ff")];
  [-1.4, 0, 1.4].forEach((dx, i) => {
    const ry = -dx * 0.25;
    box(1.2, 0.72, 0.05, K.dark, X + 4.4 + dx, 1.0, DZ - 0.2, { ry, cast: false });
    plane(1.1, 0.62, K.screenMat(deskTex[i], 1.3), X + 4.4 + dx, 1.36, DZ - 0.17, { ry });
  });
  every(0.15, (t) => bars.update(t));
  sprite("operator0", X + 3.8, 0.075, DZ + 0.85);
  sprite("operator2", X + 5.4, 0.075, DZ + 0.85);

  /* ----- wall screens ----- */
  const logs = T.logScreenTexture(81, "#c58aff");
  screen(K, logs, 3.4, 2.2, X - 3.4, 3.1, r.zB + 0.45, { k: 1.35 });
  const net = T.networkTexture(33);
  screen(K, net.texture, 3.0, 2.2, X - 7.3, 3.1, r.zB + 0.45, { k: 1.5 });
  updaters.push((t, dt) => {
    logs.offset.y = (logs.offset.y + dt * 0.08) % 1;
    net.update(t);
  });
  const ticker = T.tickerTexture(
    ["PROMPT INJECTION IN README.MD - QUARANTINED", "AGENT 02 TOOL CALL: SHELL OUTSIDE SANDBOX - BLOCKED", "SESSION 4F2 WITHIN POLICY", "AUDIT TRAIL SYNCED"],
    { colors: ["#ff6a9a", "#ffb03a", "#5dff8a", "#3fe8ff"] }
  );
  // on the right half of the back wall, clear of the focus hologram on the left
  ticker.texture.repeat.set(90 / ticker.width, 1);
  screen(K, ticker.texture, 12.4, 0.3, X + 5.2, 0.95, r.zB + 0.45, { k: 1.7 });
  updaters.push((t, dt) => {
    ticker.texture.offset.x = (ticker.texture.offset.x + dt * (14 / ticker.width)) % 1;
  });

  // a sentry drone circling the core, and a researcher on rounds
  const drone = sprite("drone", CX, 4.2, CZ, { scale: 1.2 });
  updaters.push((t) => {
    drone.position.x = CX + Math.cos(t * 0.6) * 2.8;
    drone.position.z = CZ + 2.4 + Math.sin(t * 0.6) * 0.8;
    drone.position.y = 4.1 + Math.sin(t * 1.7) * 0.15;
  });
  patrol(K, "walker1", -8.9, X - 3, X + 1.6, 0.6, { phase: 3 });

  light(X - 4, 5.6, -9, "#bfa8ff", 7, 10);
  light(X + 7, 5.6, -10, "#bfe0ff", 7, 10);
  light(X + 4.4, 1.6, DZ + 1.2, NEON.purple, 3, 4);
}
