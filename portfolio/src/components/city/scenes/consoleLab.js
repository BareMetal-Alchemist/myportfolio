// Focus: firmware & console security. A hardware lab built on a giant
// circuit board: an opened game console (generic, no brand), a secure-boot
// chain whose stages unlock one by one, and a fault-injection rig that every
// few boots glitches the chain and turns a stage red.
import { room, holo, mesh, screen, patrol, sparks, board } from "./common";

export default function consoleLab(K, X) {
  const { THREE, T, box, plane, lambert, neon, light, sprite, updaters, NEON, metal, dark } = K;
  const pcb = T.pcbTexture(17);
  pcb.repeat.set(6, 3);
  const r = room(K, X, {
    w: 24,
    d: 12,
    h: 6.6,
    sign: "FIRMWARE LAB",
    signColor: NEON.green,
    wallMat: lambert("#1a2228"),
    floorMat: new THREE.MeshLambertMaterial({ map: pcb, emissive: 0xffffff, emissiveMap: pcb, emissiveIntensity: 0.35 }),
  });

  /* ----- the opened console ----- */
  const CX = X + 6.2;
  const CZ = -12.6;
  const shell = lambert("#d8dce8");
  box(5.6, 0.9, 3.6, shell, CX, 0.075, CZ);
  box(5.62, 0.06, 0.06, neon(NEON.cyan, 2.6), CX, 0.6, CZ + 1.82, { cast: false });
  // the board inside
  const board2 = T.pcbTexture(29);
  board2.repeat.set(2, 1.3);
  plane(5.2, 3.2, new THREE.MeshLambertMaterial({ map: board2, emissive: 0xffffff, emissiveMap: board2, emissiveIntensity: 0.5 }), CX, 0.99, CZ, { rx: -Math.PI / 2 });
  box(1.2, 0.18, 1.2, lambert("#1a1a1a"), CX - 0.6, 0.98, CZ - 0.2); // SoC
  box(0.5, 0.06, 0.5, neon(NEON.green, 1.4), CX - 0.6, 1.17, CZ - 0.2, { cast: false });
  [[1.2, -0.8], [1.2, 0.2], [1.9, -0.8], [1.9, 0.2]].forEach(([dx, dz]) => box(0.5, 0.12, 0.7, lambert("#202024"), CX + dx, 0.98, CZ + dz)); // memory
  const fan = mesh(K, new THREE.CylinderGeometry(0.6, 0.6, 0.12, 6), lambert("#2a2a30"), CX - 1.9, 1.06, CZ + 0.6);
  updaters.push((t) => {
    fan.rotation.y = t * 9;
  });
  // the lid, hinged open at the back
  const lid = new THREE.Group();
  lid.position.set(CX, 0.95, CZ - 1.8);
  K.root.add(lid);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.5, 3.6), lambert("#20222c"));
  lidMesh.position.set(0, 0.25, 1.8);
  lidMesh.castShadow = true;
  lid.add(lidMesh);
  lid.rotation.x = -1.15;
  // a controller on a stand
  box(0.5, 1.0, 0.5, dark, X + 1.4, 0.075, -11.4);
  const pad = new THREE.Group();
  pad.position.set(X + 1.4, 1.45, -11.4);
  K.root.add(pad);
  const padBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 0.5), lambert("#2a2c38"));
  pad.add(padBody);
  [-0.55, 0.55].forEach((dx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.6, 10), lambert("#2a2c38"));
    grip.position.set(dx, -0.2, 0);
    grip.rotation.z = dx * 0.6;
    pad.add(grip);
  });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.05), neon(NEON.pink, 3));
  bar.position.set(0, 0.2, 0.26);
  pad.add(bar);
  updaters.push((t) => {
    pad.rotation.y = Math.sin(t * 0.7) * 0.5;
  });

  /* ----- secure boot chain ----- */
  const stages = ["BOOTROM", "LOADER", "KERNEL", "GAME"];
  const SZ = -7.6;
  const off = lambert("#2a2e3a");
  const ok = neon(NEON.green, 2.6);
  const bad = neon(NEON.red, 3);
  const nodes = stages.map((name, i) => {
    const sx = X - 2.6 + i * 2.1;
    box(1.4, 0.9, 1.0, lambert("#1a1c24"), sx, 0.075, SZ);
    box(1.0, 0.1, 0.7, lambert("#111"), sx, 0.98, SZ);
    const lamp = box(0.32, 0.32, 0.32, off, sx, 1.1, SZ, { cast: false });
    K.sign(name, NEON.green, sx, 1.85, SZ + 0.1, { px: 0.03 });
    if (i < stages.length - 1) box(0.75, 0.03, 0.12, neon(NEON.green, 1.2), sx + 1.05, 0.5, SZ + 0.3, { cast: false });
    return { sx, lamp };
  });
  const pulse = box(0.18, 0.18, 0.18, neon("#ffffff", 3), X - 2.6, 0.52, SZ + 0.3, { cast: false });
  const lock = mesh(K, new THREE.TorusGeometry(0.35, 0.06, 6, 24, Math.PI), holo(K, NEON.green, { wireframe: false, opacity: 0.85 }), X - 2.6, 2.9, SZ);
  const lockBody = box(0.8, 0.6, 0.12, holo(K, NEON.green, { wireframe: false, opacity: 0.85 }), X - 2.6, 2.3, SZ, { cast: false });
  const chainBoard = board(K, ["CHAIN OF TRUST", "VERIFIED BOOT", "GLITCH: BYPASS?"], [NEON.green, NEON.green, NEON.red], 3.8, 0.8, X + 1.0, 4.9, r.zB + 0.45, { px: 190, period: 0 });

  /* ----- fault-injection rig ----- */
  const GX = X + 0.4;
  const GZ = -14.0;
  box(3.4, 0.08, 1.4, lambert("#2a2e48"), GX, 0.95, GZ);
  [[-1.5, -0.6], [1.5, -0.6], [-1.5, 0.6], [1.5, 0.6]].forEach(([dx, dz]) => box(0.08, 0.95, 0.08, metal, GX + dx, 0.075, GZ + dz));
  const wave = T.waveTexture();
  box(1.4, 0.9, 0.8, lambert("#30344a"), GX - 0.8, 1.03, GZ - 0.2);
  screen(K, wave.texture, 1.1, 0.7, GX - 0.8, 1.5, GZ + 0.21, { k: 1.4, frame: false });
  // probe arm reaching toward the console
  box(0.2, 1.4, 0.2, metal, GX + 1, 1.03, GZ);
  const arm = new THREE.Group();
  arm.position.set(GX + 1, 2.4, GZ);
  K.root.add(arm);
  const armSeg = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.12), metal);
  armSeg.position.x = 1.7;
  arm.add(armSeg);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), neon(NEON.pink, 3));
  tip.position.set(3.4, -0.2, 0);
  arm.add(tip);
  arm.rotation.y = -0.28;
  arm.rotation.z = -0.25;
  K.sign("FAULT INJECTION", NEON.pink, GX, 3.6, GZ - 0.4, { px: 0.035 });
  const zap = sparks(K, { count: 40, color: "#ff7ad9" });
  const zapLight = light(CX - 1, 1.8, CZ + 1.5, NEON.pink, 0, 5);
  sprite("walker1", GX - 0.6, 0.075, GZ + 1.1);

  /* ----- boot cycle ----- */
  let lastBoot = -1;
  updaters.push((t, dt) => {
    const cycle = Math.floor(t / 6);
    const c = t % 6;
    const glitch = cycle % 3 === 2;
    wave.update(t, glitch && c > 2.4 && c < 3.2);
    if (cycle !== lastBoot) {
      lastBoot = cycle;
      nodes.forEach((n) => {
        n.lamp.material = off;
      });
      chainBoard.set(0);
    }
    const reach = Math.min(stages.length - 1, c / 1.1);
    const stop = glitch ? 1 : stages.length - 1;
    const k = Math.min(reach, stop);
    pulse.position.x = X - 2.6 + k * 2.1;
    pulse.visible = c < 5;
    nodes.forEach((n, i) => {
      if (i <= Math.floor(k) && n.lamp.material === off) n.lamp.material = ok;
    });
    if (glitch && c > 2.4) {
      nodes[1].lamp.material = Math.sin(t * 18) > 0 ? bad : off;
      chainBoard.set(2);
      if (c < 2.5) zap(CX - 0.6, 1.3, CZ - 0.2, 20);
      zapLight.intensity = c < 3.2 ? 8 * Math.abs(Math.sin(t * 30)) : 0;
    } else {
      zapLight.intensity = Math.max(0, zapLight.intensity - dt * 20);
      if (k >= stages.length - 1) chainBoard.set(1);
    }
    lock.position.x = pulse.position.x;
    lockBody.position.x = pulse.position.x;
    lock.rotation.y = t * 1.5;
  });

  /* ----- shelves of dev kits ----- */
  for (let i = 0; i < 3; i += 1) {
    box(5, 0.08, 0.8, lambert("#2a2e3a"), X - 6.4, 1.4 + i * 1.2, r.zB + 0.7, { cast: false });
    for (let k = 0; k < 4; k += 1) {
      box(0.9, 0.4, 0.6, lambert(K.pick(["#d8dce8", "#2a2c38", "#3a3e5a"])), X - 8.2 + k * 1.2, 1.48 + i * 1.2, r.zB + 0.7);
      box(0.06, 0.06, 0.02, neon(K.pick([NEON.green, NEON.cyan, NEON.pink]), 3), X - 8.4 + k * 1.2, 1.7 + i * 1.2, r.zB + 1.01, { cast: false });
    }
  }
  const hex = T.logScreenTexture(103, "#5dffaa");
  screen(K, hex, 3.0, 2.0, X + 10.0, 3.2, r.zB + 0.45, { k: 1.35 });
  updaters.push((t, dt) => {
    hex.offset.y = (hex.offset.y + dt * 0.07) % 1;
  });
  patrol(K, "walker0", -9.4, X - 2, X + 9, 0.55, { phase: 5 });

  light(CX, 4, CZ + 2.5, "#c8ffe8", 7, 9);
  light(X + 0.6, 3, -6.6, NEON.green, 4, 6);
  light(GX, 2.6, GZ + 1.4, NEON.pink, 3, 5);
}
