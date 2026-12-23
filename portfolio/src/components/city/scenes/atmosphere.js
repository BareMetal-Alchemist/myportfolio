// Atmosphere that follows the camera through every district: low ground mist
// rolling over the wet street, a city-glow haze on the horizon, lanes of
// flying traffic far off between the towers, and motes drifting in the lamp
// light. Everything here is additive or softly transparent and writes no
// depth, so it layers over the scenes without hiding anything.

const canvasTex = (THREE, w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export function atmosphere(K) {
  const { THREE, root, R, lowPower } = K;

  /* ---------- ground mist: soft noise, three drifting layers ---------- */
  const mistTex = canvasTex(THREE, 256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // overlapping soft blobs, drawn wrapped so the texture tiles
    for (let i = 0; i < 70; i += 1) {
      const x = R() * w;
      const y = R() * h;
      const r = 18 + R() * 46;
      const a = 0.05 + R() * 0.09;
      [-w, 0, w].forEach((ox) =>
        [-h, 0, h].forEach((oy) => {
          const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          grad.addColorStop(0, `rgba(255,255,255,${a})`);
          grad.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = grad;
          g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
        }),
      );
    }
  });
  mistTex.wrapS = mistTex.wrapT = THREE.RepeatWrapping;
  const MIST_W = 90;
  const mist = [
    { y: 0.32, op: 0.32, speed: 0.012, rep: 3.2, color: "#8f7fe0" },
    { y: 0.75, op: 0.22, speed: -0.008, rep: 2.4, color: "#c07ad8" },
    { y: 1.35, op: 0.12, speed: 0.005, rep: 1.7, color: "#7fb0ff" },
  ].map((l) => {
    const tex = mistTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(l.rep, l.rep * 0.2);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(MIST_W, 18),
      new THREE.MeshBasicMaterial({ map: tex, color: l.color, transparent: true, opacity: l.op, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, l.y, 2.2);
    m.renderOrder = 2;
    root.add(m);
    return { ...l, m, tex };
  });

  /* ---------- horizon haze: the glow a neon city throws into wet air ---------- */
  const hazeTex = canvasTex(THREE, 4, 128, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.35)");
    grad.addColorStop(0.85, "rgba(255,255,255,0.8)");
    grad.addColorStop(1, "rgba(255,255,255,0.5)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
  const haze = [
    { z: -34, h: 26, op: 0.16, color: "#ff4fb4" },
    { z: -70, h: 40, op: 0.2, color: "#7a5cff" },
  ].map((l) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(260, l.h),
      new THREE.MeshBasicMaterial({ map: hazeTex, color: l.color, transparent: true, opacity: l.op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    );
    m.position.set(0, l.h / 2 - 1, l.z);
    root.add(m);
    return m;
  });

  /* ---------- cloud ceiling: a low deck lit pink by the city, seen
     receding to the horizon down any street; lightning lights it up ---------- */
  const cloudTex = canvasTex(THREE, 256, 256, (g, w, h) => {
    g.fillStyle = "rgba(0,0,0,0)";
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 140; i += 1) {
      const x = R() * w;
      const y = R() * h;
      const rx = 20 + R() * 60;
      const a = 0.06 + R() * 0.12;
      [-w, 0, w].forEach((ox) =>
        [-h, 0, h].forEach((oy) => {
          const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rx);
          grad.addColorStop(0, `rgba(255,255,255,${a})`);
          grad.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = grad;
          g.fillRect(x + ox - rx, y + oy - rx, rx * 2, rx * 2);
        }),
      );
    }
  });
  cloudTex.wrapS = cloudTex.wrapT = THREE.RepeatWrapping;
  cloudTex.repeat.set(5, 5);
  // fade out toward the edges of the deck so it melts into the sky
  const edgeTex = canvasTex(THREE, 64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 6, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });
  const CLOUD_BASE = new THREE.Color("#5a2c78");
  const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex, alphaMap: edgeTex, color: CLOUD_BASE.clone(), transparent: true, opacity: 0.9, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), cloudMat);
  clouds.rotation.x = Math.PI / 2;
  clouds.position.y = 46;
  clouds.renderOrder = -1;
  root.add(clouds);

  /* ---------- glowing point sprites (traffic, motes) ---------- */
  const dotTex = canvasTex(THREE, 32, 32, (g) => {
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.3, "rgba(255,255,255,0.6)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
  });
  const points = (n, size, attenuate, fog) => {
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: attenuate, fog });
    const p = new THREE.Points(geo, mat);
    p.frustumCulled = false;
    root.add(p);
    return { p, pos, col, geo };
  };

  // flying traffic: lanes of head and tail lights crossing between the towers
  const LANES = [
    { y: 19, z: -46, v: 7, n: 16 },
    { y: 24, z: -58, v: -5.5, n: 16 },
    { y: 31, z: -72, v: 4.2, n: 14 },
    { y: 15, z: -38, v: -8.5, n: 10 },
  ];
  const SPAN = 150;
  const cars = [];
  LANES.forEach((l, li) => {
    for (let i = 0; i < (lowPower ? l.n / 2 : l.n); i += 1) cars.push({ li, x: R() * SPAN, wob: R() * 6.28, tail: R() < 0.5 });
  });
  const traffic = points(cars.length * 2, 3.2, false, false);
  const head = new THREE.Color("#fff4d8");
  const tail = new THREE.Color("#ff3a5a");
  const cyan = new THREE.Color("#4ff0ff");
  cars.forEach((c, i) => {
    const front = LANES[c.li].v > 0;
    // each craft: a bright head lamp and a coloured tail lamp a little behind
    head.toArray(traffic.col, i * 6);
    (c.tail ? tail : cyan).toArray(traffic.col, i * 6 + 3);
    c.dir = front ? 1 : -1;
  });

  // motes: specks of dust and drizzle catching the light near the camera
  const MOTES = lowPower ? 60 : 150;
  const motes = points(MOTES, 0.07, true, true);
  const mote = Array.from({ length: MOTES }, () => ({ x: R() * 36 - 18, y: 0.4 + R() * 7, z: -3 + R() * 11, ph: R() * 6.28, s: 0.1 + R() * 0.25 }));
  const tint = [new THREE.Color("#ffd8a8"), new THREE.Color("#a8ecff"), new THREE.Color("#ffb0dc")];
  mote.forEach((m, i) => tint[i % 3].clone().multiplyScalar(0.5 + R() * 0.5).toArray(motes.col, i * 3));
  motes.geo.attributes.color.needsUpdate = true;

  const flashCol = new THREE.Color("#c8d0ff");
  return (t, dt, camX, indoor, flash = 0) => {
    clouds.position.x = camX;
    cloudTex.offset.x = (camX / 700) * 5 + t * 0.002;
    cloudTex.offset.y = t * 0.0012;
    cloudMat.color.copy(CLOUD_BASE).lerp(flashCol, Math.min(1, flash * 1.4));
    // outdoors only for the mist
    const out = 1 - indoor;
    mist.forEach((l) => {
      l.m.position.x = camX;
      // keep the noise locked to the world as the layer follows the camera, plus a slow drift
      l.tex.offset.x = (camX / MIST_W) * l.rep + t * l.speed;
      l.tex.offset.y = t * l.speed * 0.4;
      l.m.material.opacity = l.op * out;
      l.m.visible = out > 0.02;
    });
    haze.forEach((m) => {
      m.position.x = camX * 0.85;
    });

    for (let i = 0; i < cars.length; i += 1) {
      const c = cars[i];
      const l = LANES[c.li];
      c.x = (((c.x + l.v * dt) % SPAN) + SPAN) % SPAN;
      const x = camX * 0.75 + c.x - SPAN / 2;
      const y = l.y + Math.sin(t * 0.7 + c.wob) * 0.4;
      const k = i * 6;
      traffic.pos[k] = x;
      traffic.pos[k + 1] = y;
      traffic.pos[k + 2] = l.z;
      traffic.pos[k + 3] = x - c.dir * 0.9;
      traffic.pos[k + 4] = y;
      traffic.pos[k + 5] = l.z;
    }
    traffic.geo.attributes.position.needsUpdate = true;

    for (let i = 0; i < MOTES; i += 1) {
      const m = mote[i];
      m.y -= m.s * dt;
      m.x += Math.sin(t * 0.6 + m.ph) * 0.12 * dt;
      if (m.y < 0.2) m.y = 7.5;
      // they ride along with the camera, so they always fill the view
      const k = i * 3;
      motes.pos[k] = camX + m.x;
      motes.pos[k + 1] = m.y;
      motes.pos[k + 2] = m.z;
    }
    motes.geo.attributes.position.needsUpdate = true;
  };
}
