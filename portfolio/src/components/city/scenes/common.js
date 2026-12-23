// Shared building blocks for the interior scenes. Every scene gets the same
// kit (K) from world.js: geometry helpers, materials, lights, sprites.

/**
 * A cutaway interior: floor, back and side walls, ceiling, a front header
 * with a neon sign, and the building's upper floors on top. The front is
 * open so the camera looks straight in.
 */
export function room(K, X, { w = 24, d = 12, h = 6.5, zF = -4.5, wallMat, floorMat, sign, signColor, lightStrips = true, upper = true } = {}) {
  const { THREE, T, box, lambert, neon, trim, building } = K;
  const zB = zF - d;
  const zc = (zF + zB) / 2;
  K.skipBack.push([X - w / 2 - 0.6, X + w / 2 + 0.6]);
  if (d > 9.5) K.skipMid.push([X - w / 2 - 0.6, X + w / 2 + 0.6]);
  if (upper) building(X, zF, w + 0.4, 8 + Math.floor(K.R() * 6), d + 0.4, { y: h });
  let wall = wallMat;
  if (!wall) {
    const tex = T.wallPanelTexture();
    tex.repeat.set(w / 2.6, h / 3);
    wall = new THREE.MeshLambertMaterial({ map: tex });
  }
  let floor = floorMat;
  if (!floor) {
    const tex = T.socFloorTexture();
    tex.repeat.set(w / 2, d / 2);
    floor = new THREE.MeshLambertMaterial({ map: tex });
  }
  box(0.4, h, d, wall, X - w / 2 + 0.2, 0, zc);
  box(0.4, h, d, wall, X + w / 2 - 0.2, 0, zc);
  box(w, h, 0.4, wall, X, 0, zB + 0.2);
  box(w - 0.8, 0.15, d, floor, X, 0, zc, { cast: false });
  box(w, 0.25, d, lambert("#141626"), X, h - 0.25, zc, { cast: false });
  if (lightStrips) {
    for (let z = zF - 2.5; z > zB + 1; z -= 3.5) box(w - 4, 0.05, 0.14, neon("#bfe0ff", 1.1), X, h - 0.31, z, { cast: false });
  }
  box(w + 0.4, 0.8, 0.5, trim, X, h - 0.8, zF - 0.25, { cast: false });
  box(w, 0.06, 0.08, neon(signColor || K.NEON.cyan, 3), X, h - 0.86, zF, { cast: false });
  [-w / 2, w / 2].forEach((px) => box(0.5, h - 0.8, 0.5, trim, X + px, 0, zF - 0.25));
  if (sign) K.sign(sign, signColor || K.NEON.cyan, X - 1, h - 0.4, zF, { px: 0.05, back: false });
  return { zF, zB, zc, h, w };
}

/** Additive, unlit hologram material. */
export function holo(K, color, { opacity = 0.75, wireframe = true, k = 1.6 } = {}) {
  const { THREE } = K;
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(k),
    wireframe,
    transparent: true,
    opacity,
    toneMapped: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** Glass: faint and see-through. */
export function glass(K, color = "#9fe8ff", opacity = 0.14) {
  const { THREE } = K;
  return new THREE.MeshLambertMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
}

export function mesh(K, geo, mat, x, y, z, { cast = false } = {}) {
  const m = new K.THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  K.root.add(m);
  return m;
}

/** A framed screen on a wall or desk. Returns the screen plane. */
export function screen(K, tex, w, h, x, y, z, { k = 1.5, ry = 0, frame = true } = {}) {
  if (frame) K.box(w + 0.14, h + 0.14, 0.1, K.dark, x, y - h / 2 - 0.07, z - 0.05 * Math.cos(ry), { cast: false, ry });
  return K.plane(w, h, K.screenMat(tex, k), x + Math.sin(ry) * 0.01, y, z + Math.cos(ry) * 0.01, { ry });
}

/** A character walking back and forth between x0 and x1 (world x). */
export function patrol(K, name, z, x0, x1, speed, { y = 0.075, phase = 0 } = {}) {
  const s = K.sprite(name, x0, y, z);
  K.updaters.push((t) => {
    const len = x1 - x0;
    const u = (((t * speed + phase) % (2 * len)) + 2 * len) % (2 * len);
    const fwd = u < len;
    s.position.x = x0 + (fwd ? u : 2 * len - u);
    s.scale.x = fwd ? 1 : -1;
  });
  return s;
}

/**
 * The player character: follows the camera's focus point (K.state.focusX)
 * between xMin and xMax, walking in profile while moving and turning to face
 * the camera when it stops. `aim()` can supply its own target x instead.
 */
export function player(K, z, y, xMin, xMax, offset = 0, aim = null) {
  const idle = K.sprite("hacker", xMin, y, z, { manual: true });
  const walk = K.sprite("runner", xMin, y, z, { manual: true });
  walk.visible = false;
  let x = null;
  let dist = 0;
  let still = 0;
  K.updaters.push((t, dt) => {
    const want = aim ? aim() : K.state.focusX + offset;
    const target = Math.min(xMax, Math.max(xMin, want));
    if (x === null) x = target;
    const step = (target - x) * Math.min(1, dt * 3.2);
    const v = dt > 0 ? step / dt : 0;
    x += step;
    dist += Math.abs(step);
    const moving = Math.abs(v) > 0.35;
    still = moving ? 0 : still + dt;
    walk.visible = moving || still < 0.15;
    idle.visible = !walk.visible;
    walk.position.x = x;
    idle.position.x = x;
    if (Math.abs(v) > 0.05) walk.scale.x = v > 0 ? 1 : -1;
    walk.userData.setFrame(Math.floor(dist / 0.32));
    idle.userData.setFrame(Math.floor(t * 3.2));
  });
  return { get x() {
    return x ?? xMin;
  } };
}

/**
 * Small glowing packets moving along polylines (log events, parts, tokens).
 * routes: array of { points: [[x,y,z]...], color, hidden?: [segIndex...] }.
 * pickRoute(): returns a route index for a new packet.
 */
export function packets(K, routes, pickRoute, { count = 36, size = 0.26, speed = 1.6, onArrive } = {}) {
  const { THREE } = K;
  const geo = new THREE.BoxGeometry(size, size, size);
  const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  K.root.add(inst);
  const lens = routes.map((r) => {
    const segs = [];
    let total = 0;
    for (let i = 0; i < r.points.length - 1; i += 1) {
      const a = new THREE.Vector3(...r.points[i]);
      const b = new THREE.Vector3(...r.points[i + 1]);
      const l = a.distanceTo(b);
      segs.push({ a, b, l, start: total });
      total += l;
    }
    return { segs, total };
  });
  const items = Array.from({ length: count }, (_, i) => {
    const r = pickRoute();
    return { r, s: (i / count) * lens[r].total };
  });
  const col = new THREE.Color();
  const m4 = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  items.forEach((it, i) => {
    inst.setColorAt(i, col.set(routes[it.r].color).multiplyScalar(2.2));
  });
  K.updaters.push((t, dt) => {
    items.forEach((it, i) => {
      it.s += speed * dt;
      const L = lens[it.r];
      if (it.s >= L.total) {
        if (onArrive) onArrive(it.r);
        it.r = pickRoute();
        it.s = 0;
        inst.setColorAt(i, col.set(routes[it.r].color).multiplyScalar(2.2));
        inst.instanceColor.needsUpdate = true;
      }
      const seg = L.segs.find((sg) => it.s <= sg.start + sg.l) || L.segs[L.segs.length - 1];
      const hidden = (routes[it.r].hidden || []).includes(L.segs.indexOf(seg));
      if (hidden) {
        inst.setMatrixAt(i, zero);
        return;
      }
      p.copy(seg.a).lerp(seg.b, (it.s - seg.start) / seg.l);
      m4.makeRotationY(it.s * 2);
      m4.setPosition(p);
      inst.setMatrixAt(i, m4);
    });
    inst.instanceMatrix.needsUpdate = true;
  });
  return inst;
}

/** A conveyor belt along x with a scrolling stripe texture. */
export function conveyor(K, x0, x1, y, z, { width = 0.9, speed = 0.6, color = "#2a2e44" } = {}) {
  const { THREE, T, box, lambert, metal } = K;
  const len = x1 - x0;
  const tex = T.stripeTexture("#1a1c2a", "#3a3e58", 4);
  tex.repeat.set(len / 1.2, 1);
  box(len, 0.14, width, new THREE.MeshLambertMaterial({ map: tex }), (x0 + x1) / 2, y, z, { cast: false });
  box(len, 0.12, width + 0.16, lambert(color), (x0 + x1) / 2, y - 0.12, z);
  for (let x = x0 + 0.4; x < x1; x += 1.8) {
    box(0.1, y - 0.12, 0.1, metal, x, 0.075, z - width / 2);
    box(0.1, y - 0.12, 0.1, metal, x, 0.075, z + width / 2);
  }
  K.updaters.push((t, dt) => {
    tex.offset.x = (tex.offset.x - dt * speed * 0.8) % 1;
  });
}

/** A gear: disc with teeth, rotating about z. */
export function gear(K, x, y, z, r, teeth, mat, speed) {
  const { THREE } = K;
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 24), mat);
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, 0.42, 12), K.dark);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  for (let i = 0; i < teeth; i += 1) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(r * 0.28, r * 0.24, 0.3), mat);
    const a = (i / teeth) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    tooth.rotation.z = a;
    g.add(tooth);
  }
  for (let i = 0; i < 4; i += 1) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, r * 0.12, 0.34), K.dark);
    spoke.rotation.z = (i / 4) * Math.PI;
    g.add(spoke);
  }
  g.position.set(x, y, z);
  K.root.add(g);
  K.updaters.push((t, dt) => {
    g.rotation.z += speed * dt;
  });
  return g;
}

/** Sparks: a burst of points that fly out and fall. Call fire(x, y, z). */
export function sparks(K, { count = 40, color = "#ffb03a", size = 0.07 } = {}) {
  const { THREE } = K;
  const pos = new Float32Array(count * 3);
  const vel = Array.from({ length: count }, () => new THREE.Vector3());
  const life = new Float32Array(count);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(color).multiplyScalar(3), size, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false;
  K.root.add(pts);
  let next = 0;
  const fire = (x, y, z, n = 14) => {
    for (let k = 0; k < n; k += 1) {
      const i = next;
      next = (next + 1) % count;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      vel[i].set((Math.random() - 0.5) * 4, Math.random() * 3.5, (Math.random() - 0.2) * 3);
      life[i] = 0.5 + Math.random() * 0.5;
    }
  };
  for (let i = 0; i < count; i += 1) pos[i * 3 + 1] = -99;
  K.updaters.push((t, dt) => {
    for (let i = 0; i < count; i += 1) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      vel[i].y -= 9 * dt;
      pos[i * 3] += vel[i].x * dt;
      pos[i * 3 + 1] += vel[i].y * dt;
      pos[i * 3 + 2] += vel[i].z * dt;
      if (life[i] <= 0 || pos[i * 3 + 1] < 0.1) {
        life[i] = 0;
        pos[i * 3 + 1] = -99;
      }
    }
    g.attributes.position.needsUpdate = true;
  });
  return fire;
}

/** A word board cycling through rows (uses billboardTexture). */
export function board(K, words, colors, w, h, x, y, z, { px = 128, k = 1.3, period = 2.4, ry = 0 } = {}) {
  const tex = K.T.billboardTexture(words, { w: px, h: 22, colors });
  screen(K, tex, w, h, x, y, z, { k, ry });
  let i = 0;
  tex.offset.y = 1 - 1 / words.length;
  const set = (row) => {
    i = row;
    tex.offset.y = 1 - (row + 1) / words.length;
  };
  if (period) {
    K.every(period, () => set((i + 1) % words.length));
  }
  return { tex, set };
}
