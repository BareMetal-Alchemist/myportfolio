// Focus: anti-cheat & game security. An esports arena mid-match: two teams
// on stage, a live feed on the big screen, and a kernel-level anti-cheat
// pillar whose scan beam sweeps the booths. Every so often a player's aimbot
// lights up: the feed shows it, the booth turns red and a ban goes out.
import { room, holo, mesh, screen, board } from "./common";

export default function arena(K, X) {
  const { THREE, T, box, plane, lambert, neon, light, sprite, updaters, NEON, dark } = K;
  const floorTex = T.socFloorTexture();
  floorTex.repeat.set(13, 6.5);
  const r = room(K, X, {
    w: 26,
    d: 13,
    h: 7.6,
    sign: "ESPORTS ARENA",
    signColor: NEON.pink,
    wallMat: lambert("#1a1830"),
    floorMat: new THREE.MeshLambertMaterial({ map: floorTex, color: "#b8a0ff" }),
  });
  const SC = X + 2;

  /* ----- stage and the big screen ----- */
  box(17, 0.6, 5.4, lambert("#1e1c34"), SC, 0.075, -14);
  box(17.2, 0.05, 0.06, neon(NEON.cyan, 2.4), SC, 0.66, -11.3, { cast: false });
  const feed = T.fpsTexture();
  screen(K, feed.texture, 9.6, 4.6, SC, 4.5, r.zB + 0.45, { k: 1.45 });
  box(9.9, 0.06, 0.08, neon(NEON.pink, 2.4), SC, 6.88, r.zB + 0.5, { cast: false });
  K.sign("CYAN 12 - 09 PINK", NEON.white, SC, 7.15, r.zB + 0.5, { px: 0.045, back: false });

  /* ----- team booths ----- */
  const booth = (cx, color, looks) => {
    box(5.2, 0.08, 1.1, lambert("#2a2e48"), cx, 1.5, -13.3);
    box(5.2, 0.85, 0.08, lambert("#1a1c30"), cx, 0.66, -12.76);
    const edge = neon(color, 2.4).clone();
    box(5.2, 0.06, 0.06, edge, cx, 1.52, -12.74, { cast: false });
    box(5.4, 2.6, 0.08, K.screenMat(T.logScreenTexture(cx | 0, color), 0.25), cx, 1.5, -15.3, { cast: false });
    const players = looks.map((look, i) => {
      const px = cx - 1.7 + i * 1.7;
      box(0.9, 0.55, 0.05, dark, px, 1.6, -13.6, { cast: false });
      plane(0.82, 0.48, K.screenMat(feed.texture, 1.2), px, 1.88, -13.57);
      return sprite(`operator${look}`, px, 0.66, -12.4, { scale: 0.95 });
    });
    K.sign(color === NEON.cyan ? "TEAM CYAN" : "TEAM PINK", color, cx, 4.0, -15.2, { px: 0.05 });
    return { edge, color, players };
  };
  const left = booth(SC - 4.4, NEON.pink, [2, 0, 3]);
  booth(SC + 4.4, NEON.cyan, [1, 3, 0]);

  /* ----- anti-cheat pillar with a scanning ring ----- */
  const AX = X + 11;
  const AZ = -9.4;
  const rack = T.rackTexture();
  rack.repeat.set(1, 3);
  box(1.4, 5.6, 1.4, new THREE.MeshLambertMaterial({ map: rack, emissive: 0xffffff, emissiveMap: rack, emissiveIntensity: 0.6 }), AX, 0.075, AZ);
  box(1.5, 0.08, 1.5, neon(NEON.green, 2.4), AX, 5.7, AZ, { cast: false });
  const ringMat = holo(K, NEON.green, { wireframe: false, opacity: 0.9 });
  const ring = mesh(K, new THREE.TorusGeometry(1.25, 0.05, 6, 40), ringMat, AX, 1, AZ);
  ring.rotation.x = Math.PI / 2;
  K.sign("ANTI-CHEAT", NEON.green, AX, 6.3, AZ, { px: 0.045 });
  sprite("robot", AX - 1.4, 0.075, AZ + 1.2);
  // scan beam sweeping across the stage
  const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(NEON.green).multiplyScalar(1.2), transparent: true, opacity: 0.22, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = mesh(K, new THREE.PlaneGeometry(0.3, 5.5), beamMat, SC, 3.4, -12.9);

  /* ----- spotlights ----- */
  const cones = [NEON.pink, NEON.cyan, NEON.purple, NEON.cyan].map((c, i) => {
    const geo = new THREE.ConeGeometry(1.1, 6.2, 20, 1, true);
    geo.translate(0, -3.1, 0);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.9), transparent: true, opacity: 0.13, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const m = mesh(K, geo, mat, SC - 6 + i * 4, 7.3, -11.5);
    return m;
  });
  updaters.push((t) => {
    cones.forEach((c, i) => {
      c.rotation.z = Math.sin(t * 0.6 + i * 1.7) * 0.45;
      c.rotation.x = Math.cos(t * 0.5 + i) * 0.2;
    });
  });

  /* ----- crowd with light sticks (front left and right) ----- */
  const crowdMat = lambert("#15131f");
  const sticks = [];
  [[X - 10.5, X - 5], [X + 7.5, X + 12]].forEach(([a, b], side) => {
    for (let row = 0; row < 2; row += 1) {
      for (let x = a; x < b; x += 0.7) {
        const z = -6 - row * 0.9;
        const hgt = 0.9 + K.R() * 0.25 + row * 0.35;
        box(0.42, hgt, 0.35, crowdMat, x + (K.R() - 0.5) * 0.2, 0.075, z, { cast: false });
        const head = mesh(K, new THREE.SphereGeometry(0.17, 8, 6), crowdMat, x, hgt + 0.26, z);
        head.castShadow = false;
        if (K.R() < 0.4) {
          const s = box(0.05, 0.4, 0.05, neon(side ? NEON.cyan : NEON.pink, 3), x + 0.15, hgt + 0.3, z + 0.1, { cast: false });
          sticks.push({ s, ph: K.R() * 6 });
        }
      }
    }
  });
  updaters.push((t) => {
    sticks.forEach((o) => {
      o.s.rotation.z = Math.sin(t * 3 + o.ph) * 0.5;
    });
  });

  /* ----- the cheat-detection cycle ----- */
  const status = board(K, ["MATCH LIVE", "CHEAT DETECTED", "BAN ISSUED"], [NEON.cyan, NEON.red, NEON.orange], 3.6, 0.8, X - 7.4, 4.9, r.zB + 0.45, { px: 180, period: 0 });
  const stats = T.barsTexture(55, ["#ff3fa6", "#3fe8ff"]);
  screen(K, stats.texture, 3.4, 2.0, X - 7.4, 2.9, r.zB + 0.45, { k: 1.4 });
  const alert = light(SC - 4.4, 3.6, -11.5, NEON.red, 0, 6);
  const red = new THREE.Color(NEON.red).multiplyScalar(2.4);
  const pinkC = new THREE.Color(NEON.pink).multiplyScalar(2.4);
  let phase = -1;
  updaters.push((t) => {
    const c = t % 12;
    const cheat = c > 7 && c < 10.5;
    feed.update(t, cheat);
    if (Math.floor(t * 6) % 2) stats.update(t);
    const p = c < 7 ? 0 : c < 10.5 ? 1 : 2;
    if (p !== phase) {
      phase = p;
      status.set(p);
      ringMat.color.set(p === 1 ? NEON.red : NEON.green).multiplyScalar(1.6);
      beamMat.color.set(p === 1 ? NEON.red : NEON.green).multiplyScalar(1.2);
    }
    // the beam sweeps; during a detection it locks onto the cheater
    beam.position.x = cheat ? SC - 4.4 + Math.sin(t * 20) * 0.05 : SC + Math.sin(t * 0.9) * 7.5;
    ring.position.y = 0.6 + ((Math.sin(t * 1.4) + 1) / 2) * 4.6;
    const flash = cheat && Math.sin(t * 10) > 0;
    left.edge.color.copy(flash ? red : pinkC);
    alert.intensity = cheat ? 7 : 0;
  });

  light(SC - 4.4, 3.4, -10.5, NEON.pink, 6, 7);
  light(SC + 4.4, 3.4, -10.5, NEON.cyan, 6, 7);
  light(SC, 4.5, r.zB + 2.5, "#c8b8ff", 8, 10);
  light(AX, 3, AZ + 1.5, NEON.green, 4, 5);
}
