// Text in the world: hologram panels, stacks of them that pop in one at a
// time, and speech bubbles. Panels are canvases drawn once (and again when
// the web fonts finish loading), so the text stays crisp.

export const DISPLAY = '"Oxanium Variable", "Segoe UI", system-ui, sans-serif';
export const BODY = '"Inter Variable", "Segoe UI", system-ui, sans-serif';
export const MONO = '"JetBrains Mono Variable", Consolas, monospace';
export const PX = 200; // canvas pixels per world unit

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * Where the page is in a district's run: which item (car) is being read,
 * how far through it (hold), the slide to the next (f), run progress (d),
 * and how far the camera has left for the next district (out). Null when
 * the district isn't on screen. `compact` is true on phones, where the page
 * shows its own cards and the scenes keep their text off.
 */
export function reading(K, district) {
  const tr = K.state.track;
  if (!tr) return null;
  if (tr.from === district) {
    const n = Math.max(1, tr.cars);
    const k = clamp(Math.floor(tr.car), 0, n - 1);
    const f = tr.car - k;
    return { k, f, hold: f > 0 ? 1 : tr.hold, d: tr.d, out: tr.t, compact: !!tr.portrait };
  }
  if (tr.to === district) return { k: 0, f: 0, hold: 0, d: 0, out: 1 - tr.t, compact: !!tr.portrait };
  return null;
}

/** Word-wrap `text` to `maxW` canvas pixels with the context's current font. */
export function wrap(g, text, maxW) {
  const words = String(text).split(" ");
  const lines = [];
  let line = "";
  words.forEach((w) => {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = next;
  });
  if (line) lines.push(line);
  return lines;
}

/**
 * A hologram panel `wUnits` wide. paint(g, W, measure) returns the canvas
 * height it needs; it's called once to measure and once to draw.
 */
export function holoPanel(THREE, wUnits, paint, { px = PX, additive = false } = {}) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  c.width = Math.round(wUnits * px);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let hUnits = 1;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  if (additive) mat.blending = THREE.AdditiveBlending;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.renderOrder = 5;
  const api = {
    mesh,
    mat,
    get h() {
      return hUnits;
    },
    redraw() {
      const h = Math.max(8, Math.round(paint(g, c.width, true)));
      c.height = h;
      paint(g, c.width, false);
      hUnits = h / px;
      mesh.scale.set(wUnits, hUnits, 1);
      mesh.userData.base = { x: wUnits, y: hUnits };
      tex.needsUpdate = true;
      if (api.onResize) api.onResize();
    },
    onResize: null,
  };
  api.redraw();
  if (typeof document !== "undefined" && document.fonts && document.fonts.ready) document.fonts.ready.then(() => api.redraw());
  return api;
}

/** Dark glass with scanlines, a coloured border and corner tabs. */
export function frame(g, W, H, color, { alpha = 0.97 } = {}) {
  g.clearRect(0, 0, W, H);
  g.fillStyle = `rgba(6, 8, 26, ${alpha})`;
  g.fillRect(4, 4, W - 8, H - 8);
  g.fillStyle = "rgba(255, 255, 255, 0.03)";
  for (let y = 6; y < H; y += 6) g.fillRect(6, y, W - 12, 2);
  g.strokeStyle = color;
  g.lineWidth = 4;
  g.strokeRect(4, 4, W - 8, H - 8);
  g.fillStyle = color;
  g.fillRect(4, 4, 46, 10);
  g.fillRect(W - 50, H - 14, 46, 10);
}

/** Rounded "chip" pills laid out in rows; returns the height used. */
export function chips(g, list, x, y, maxW, { font = `600 30px ${MONO}`, color = "#3fe8ff", dashed = [], draw = true } = {}) {
  g.font = font;
  const padX = 18;
  const h = 50;
  let cx = x;
  let cy = y;
  list.forEach((label, i) => {
    const w = g.measureText(label).width + padX * 2;
    if (cx + w > x + maxW && cx > x) {
      cx = x;
      cy += h + 12;
    }
    if (draw) {
      g.strokeStyle = color;
      g.lineWidth = 2.5;
      g.setLineDash(dashed.includes(i) ? [8, 6] : []);
      g.strokeRect(cx, cy, w, h);
      g.setLineDash([]);
      g.fillStyle = dashed.includes(i) ? "#ffe9a8" : "#e8f6ff";
      g.fillText(label, cx + padX, cy + 34);
    }
    cx += w + 12;
  });
  return cy - y + h;
}

/**
 * A stack of hologram panels: a header (kicker, title, sub) and a card per
 * item, in columns, built up from (x, y0, z). Items are { tag, text } or
 * { tag, chips, learning }. update(t, dt, show) pops the header in at
 * show > 0 and each item in turn as show climbs to 1. Items can also be
 * { tag, list: [...] } for a ticked list.
 */
export function holoStack(K, spec, color, x, y0, z, { cols = 2, colW = 5, gap = 0.22, maxH = 3.6, beam = true, seed = 0 } = {}) {
  const { THREE } = K;
  const width = colW * cols + gap * (cols - 1);
  const head = holoPanel(THREE, width, (g, W, measure) => {
    g.font = `700 62px ${DISPLAY}`;
    const titleLines = wrap(g, spec.title, W - 80).slice(0, 2);
    const H = 92 + titleLines.length * 70 + (spec.sub ? 56 : 0);
    if (measure) return H;
    frame(g, W, H, color);
    g.fillStyle = color;
    g.font = `600 30px ${MONO}`;
    g.fillText(spec.kicker || "", 40, 58, W - 80);
    g.fillStyle = "#ffffff";
    g.font = `700 62px ${DISPLAY}`;
    titleLines.forEach((l, k) => g.fillText(l, 40, 128 + k * 70, W - 80));
    if (spec.sub) {
      g.fillStyle = "#cfcaff";
      g.font = `500 34px ${DISPLAY}`;
      g.fillText(spec.sub, 40, 128 + titleLines.length * 70 - 16 + 38, W - 80);
    }
    return H;
  });
  const cards = spec.items.map((it) =>
    holoPanel(THREE, colW, (g, W, measure) => {
      const top = it.tag ? 96 : 52;
      let H;
      let lines = [];
      let rows = [];
      if (it.chips) {
        H = top + chips(g, it.chips.concat(it.learning || []), 40, top - 30, W - 80, { draw: false }) + 10;
      } else if (it.list) {
        g.font = `500 36px ${BODY}`;
        rows = it.list.map((l) => wrap(g, l, W - 120));
        H = top + rows.reduce((n, r) => n + r.length * 46 + 14, 0) + 10;
      } else {
        g.font = `500 38px ${BODY}`;
        lines = wrap(g, it.text, W - 80);
        H = top + lines.length * 50 + 18;
      }
      if (measure) return H;
      frame(g, W, H, color);
      if (it.tag) {
        g.fillStyle = color;
        g.font = `700 34px ${MONO}`;
        g.fillText(it.tag.toUpperCase(), 40, 62, W - 80);
      }
      if (it.chips) {
        const all = it.chips.concat(it.learning || []);
        const dashed = (it.learning || []).map((_, j) => it.chips.length + j);
        chips(g, all, 40, top - 30, W - 80, { color, dashed });
      } else if (it.list) {
        g.font = `500 36px ${BODY}`;
        let y = top + 24;
        rows.forEach((r) => {
          g.fillStyle = color;
          g.fillRect(44, y - 24, 14, 14);
          g.fillStyle = "#eef0ff";
          r.forEach((l, k) => g.fillText(l, 80, y + k * 46));
          y += r.length * 46 + 14;
        });
      } else {
        g.fillStyle = "#eef0ff";
        g.font = `500 38px ${BODY}`;
        lines.forEach((l, k) => g.fillText(l, 40, top + 26 + k * 50));
      }
      return H;
    })
  );
  const group = new THREE.Group();
  group.position.set(x, y0, z);
  K.root.add(group);
  group.add(head.mesh);
  cards.forEach((c) => group.add(c.mesh));
  // cards in columns from the bottom up (first items on top), header above
  const layout = () => {
    const n = cards.length;
    const used = Math.min(cols, Math.max(1, n));
    const heights = new Array(used).fill(0);
    const slots = cards.map((c, k) => {
      const col = k % used;
      const yb = heights[col];
      heights[col] += c.h + gap;
      return { col, yb };
    });
    const rows = Math.max(0, ...heights);
    const span = colW * used + gap * (used - 1);
    cards.forEach((c, k) => {
      const { col, yb } = slots[k];
      c.mesh.position.set(-span / 2 + colW / 2 + col * (colW + gap), rows - yb - c.h / 2 - gap, 0);
    });
    head.mesh.position.set(0, rows + head.h / 2, 0);
    group.userData.height = rows + head.h;
  };
  layout();
  head.onResize = layout;
  cards.forEach((c) => (c.onResize = layout));
  let ray = null;
  if (beam) {
    ray = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.45, 0.35, 0.8, 18, 1, true), holo(K, color));
    ray.position.set(x, y0 - 0.15, z);
    K.root.add(ray);
  }
  const all = [head, ...cards];
  const pop = all.map(() => 0);
  return {
    group,
    update(t, dt, show) {
      group.scale.setScalar(Math.min(1, maxH / (group.userData.height || maxH)));
      const n = cards.length;
      all.forEach((p, k) => {
        const on = k === 0 ? show > 0 : show > 0.12 + (0.78 * (k - 1)) / Math.max(1, n);
        pop[k] = clamp(pop[k] + (on ? dt * 3.2 : -dt * 4), 0, 1);
        popAnim(p, pop[k], t, k + seed);
      });
      if (ray) ray.material.opacity = 0.02 + 0.09 * pop[0];
    },
  };
}

/** Scale/flicker a panel in as e goes 0 to 1. */
export function popAnim(p, e, t, salt = 0) {
  const s = e < 1 ? e * (1 + 0.25 * Math.sin(e * Math.PI)) : 1;
  const base = p.mesh.userData.base;
  p.mesh.visible = e > 0.001;
  p.mesh.scale.x = base.x * (0.6 + 0.4 * s);
  p.mesh.scale.y = base.y * s;
  const flick = e < 1 ? (Math.sin(t * 60 + salt) > -0.2 ? 1 : 0.35) : 0.97 + 0.03 * Math.sin(t * 8 + salt);
  p.mat.opacity = e * flick;
}

function holo(K, color) {
  const { THREE } = K;
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(1.6),
    transparent: true,
    opacity: 0.08,
    toneMapped: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * A comic speech bubble that types its text out. say(text) swaps the text;
 * update(t, dt, visible) types and fades. The tail points down at whoever
 * is talking; place the mesh just above their head.
 */
export function bubble(K, { w = 5.2, maxLines = 5, font = `600 36px ${BODY}`, ink = "#eaf4ff", edge = "#3fe8ff" } = {}) {
  const { THREE } = K;
  let text = "";
  let shown = 0;
  let drawn = -1;
  let fade = 0;
  let caret = true;
  const p = holoPanel(THREE, w, (g, W, measure) => {
    g.font = font;
    const lines = wrap(g, text, W - 80).slice(0, maxLines);
    const H = 60 + Math.max(1, lines.length) * 46 + 50;
    if (measure) return H;
    g.clearRect(0, 0, W, H);
    const bodyH = H - 44;
    const r = 26;
    // dark holo glass with a glowing edge in the speaker's colour
    const fill = g.createLinearGradient(0, 0, 0, bodyH);
    fill.addColorStop(0, "rgba(16, 22, 48, 0.96)");
    fill.addColorStop(1, "rgba(10, 10, 28, 0.96)");
    g.fillStyle = fill;
    g.strokeStyle = edge;
    g.lineWidth = 5;
    g.shadowColor = edge;
    g.shadowBlur = 0;
    g.beginPath();
    g.moveTo(r + 4, 4);
    g.lineTo(W - r - 4, 4);
    g.quadraticCurveTo(W - 4, 4, W - 4, r + 4);
    g.lineTo(W - 4, bodyH - r);
    g.quadraticCurveTo(W - 4, bodyH, W - r - 4, bodyH);
    g.lineTo(W * 0.34, bodyH);
    g.lineTo(W * 0.22, H - 4);
    g.lineTo(W * 0.24, bodyH);
    g.lineTo(r + 4, bodyH);
    g.quadraticCurveTo(4, bodyH, 4, bodyH - r);
    g.lineTo(4, r + 4);
    g.quadraticCurveTo(4, 4, r + 4, 4);
    g.closePath();
    g.fill();
    g.shadowBlur = 18;
    g.stroke();
    g.shadowBlur = 0;
    // scanlines and a tinted top strip
    g.save();
    g.clip();
    g.fillStyle = "rgba(255, 255, 255, 0.025)";
    for (let y = 8; y < bodyH; y += 6) g.fillRect(0, y, W, 2);
    g.globalAlpha = 0.16;
    g.fillStyle = edge;
    g.fillRect(0, 0, W, 10);
    g.restore();
    g.fillStyle = ink;
    g.font = font;
    let left = shown;
    let cx = 40;
    let cy = 62;
    lines.forEach((l, k) => {
      const part = l.slice(0, Math.max(0, left));
      if (left > 0) {
        cx = 40 + g.measureText(part).width;
        cy = 62 + k * 46;
      }
      left -= l.length + 1;
      g.fillText(part, 40, 62 + k * 46);
    });
    // a blinking caret while it types, and after
    if (caret) {
      g.fillStyle = edge;
      g.fillRect(cx + 6, cy - 30, 14, 34);
    }
    return H;
  });
  p.mat.color.setScalar(0.92); // bright, but under the bloom threshold
  return {
    mesh: p.mesh,
    say(next) {
      if (next === text) return;
      text = next;
      shown = 0;
      drawn = -1;
      p.redraw();
    },
    update(t, dt, visible) {
      fade = clamp(fade + (visible ? dt * 4 : -dt * 5), 0, 1);
      if (visible) shown = Math.min(text.length, shown + dt * 55);
      const n = Math.floor(shown);
      const blink = n < text.length || Math.floor(t * 2.2) % 2 === 0;
      if ((n !== drawn || blink !== caret) && fade > 0) {
        drawn = n;
        caret = blink;
        p.redraw();
      }
      p.mesh.visible = fade > 0.001;
      p.mat.opacity = fade;
      const base = p.mesh.userData.base;
      const s = 0.85 + 0.15 * fade;
      p.mesh.scale.set(base.x * s, base.y * s, 1);
    },
  };
}
