// Procedural pixel-art textures for the cyberpunk city. Everything is painted
// into small canvases and sampled with NearestFilter, so the 3D world keeps a
// crisp, hand-pixelled look. No image files are loaded.
import * as THREE from "three";

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function toTexture(c, { repeat = false, smooth = false, color = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapLinearFilter;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  t.anisotropy = 4;
  return t;
}

/** Paint a canvas pixel by pixel from a function returning [r,g,b,a?] or null (transparent). */
function paint(w, h, fn) {
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const col = fn(x, y);
      if (!col) continue;
      const i = (y * w + x) * 4;
      img.data[i] = col[0];
      img.data[i + 1] = col[1];
      img.data[i + 2] = col[2];
      img.data[i + 3] = col[3] === undefined ? 255 : col[3];
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const shade = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];

/* ---------------- 5x7 pixel font ---------------- */

// Classic 5x7 glyphs, one byte per column, bit 0 = top row.
const GLYPHS = {
  " ": "0000000000", "!": "00005f0000", "%": "2313086462", "#": "147f147f14", "-": "0808080808", ".": "0060600000",
  "/": "2010080402", ":": "0036360000", ">": "0041221408", "<": "0814224100", "+": "08083e0808",
  "0": "3e5149453e", "1": "00427f4000", "2": "4261514946", "3": "2141454b31", "4": "1814127f10",
  "5": "2745454539", "6": "3c4a494930", "7": "0171090503", "8": "3649494936", "9": "064949291e",
  A: "7e1111117e", B: "7f49494936", C: "3e41414122", D: "7f4141221c", E: "7f49494941",
  F: "7f09090901", G: "3e4149497a", H: "7f0808087f", I: "00417f4100", J: "2040413f01",
  K: "7f08142241", L: "7f40404040", M: "7f020c027f", N: "7f0408107f", O: "3e4141413e",
  P: "7f09090906", Q: "3e4151215e", R: "7f09192946", S: "4649494931", T: "01017f0101",
  U: "3f4040403f", V: "1f2040201f", W: "3f4038403f", X: "6314081463", Y: "0708700807",
  Z: "6151494543",
};

function glyphCols(ch) {
  const g = GLYPHS[ch] || GLYPHS[" "];
  return [0, 2, 4, 6, 8].map((i) => parseInt(g.slice(i, i + 2), 16));
}

/** Draw text into an RGBA pixel buffer setter at (x, y), scale s. Returns advance width. */
function drawText(set, text, x, y, s = 1) {
  const chars = [...text.toUpperCase()];
  chars.forEach((ch, i) => {
    const cx = x + i * 6 * s;
    glyphCols(ch).forEach((col, c) => {
      for (let r = 0; r < 7; r += 1) {
        if ((col >> r) & 1) {
          for (let dy = 0; dy < s; dy += 1) for (let dx = 0; dx < s; dx += 1) set(cx + c * s + dx, y + r * s + dy);
        }
      }
    });
  });
  return chars.length * 6 * s;
}

export const textWidth = (text, s = 1) => text.length * 6 * s - s;

/**
 * A neon sign: white glyphs (and an optional tube frame) on transparent, to be
 * tinted by the material colour. Returns { texture, w, h } in pixels.
 */
export function signTexture(text, { vertical = false, frame = true, pad = 3, scale = 1 } = {}) {
  const T = text.toUpperCase();
  let w;
  let h;
  if (vertical) {
    w = 5 * scale + pad * 2;
    h = T.length * 8 * scale - scale + pad * 2;
  } else {
    w = textWidth(T, scale) + pad * 2;
    h = 7 * scale + pad * 2;
  }
  const px = new Uint8Array(w * h);
  const set = (x, y) => {
    if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = 1;
  };
  if (vertical) {
    [...T].forEach((ch, i) => drawText(set, ch, pad, pad + i * 8 * scale, scale));
  } else {
    drawText(set, T, pad, pad, scale);
  }
  if (frame) {
    for (let x = 0; x < w; x += 1) {
      px[x] = 1;
      px[(h - 1) * w + x] = 1;
    }
    for (let y = 0; y < h; y += 1) {
      px[y * w] = 1;
      px[y * w + w - 1] = 1;
    }
  }
  const c = paint(w, h, (x, y) => (px[y * w + x] ? [255, 255, 255, 255] : null));
  return { texture: toTexture(c), w, h };
}

/** Rows of words for a scrolling billboard. Use texture.repeat.y = 1 / words.length. */
export function billboardTexture(words, { w = 64, h = 18, colors }) {
  const c = canvas(w, h * words.length);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(c.width, c.height);
  const put = (x, y, col) => {
    if (x < 0 || y < 0 || x >= c.width || y >= c.height) return;
    const i = (y * c.width + x) * 4;
    img.data[i] = col[0];
    img.data[i + 1] = col[1];
    img.data[i + 2] = col[2];
    img.data[i + 3] = 255;
  };
  words.forEach((word, row) => {
    const base = hex(colors[row % colors.length]);
    const oy = row * h;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const scan = y % 2 ? 0.16 : 0.24;
        put(x, oy + y, shade(base, scan));
      }
    }
    const tw = textWidth(word, 2);
    drawText((x, y) => put(x, y, [255, 255, 255]), word, Math.round((w - tw) / 2), oy + 2, 2);
    for (let x = 0; x < w; x += 1) {
      put(x, oy, base);
      put(x, oy + h - 1, base);
    }
  });
  ctx.putImageData(img, 0, 0);
  const t = toTexture(c);
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 1 / words.length);
  return t;
}

/* ---------------- Sky & ground ---------------- */

export function skyTexture() {
  const w = 256;
  const h = 256;
  const top = hex("#05040f");
  const mid = hex("#1a0f3a");
  const low = hex("#5a1f5c");
  const horizon = hex("#c2457a");
  const r = rng(99);
  const stars = new Set();
  for (let i = 0; i < 90; i += 1) stars.add(Math.floor(r() * w) + Math.floor(r() * h * 0.45) * w);
  const c = paint(w, h, (x, y) => {
    const t = y / h;
    let col;
    if (t < 0.45) col = top.map((v, i) => v + (mid[i] - v) * (t / 0.45));
    else if (t < 0.8) col = mid.map((v, i) => v + (low[i] - v) * ((t - 0.45) / 0.35));
    else col = low.map((v, i) => v + (horizon[i] - v) * ((t - 0.8) / 0.2));
    // ordered dithering keeps the gradient banding pixel-art friendly
    const d = ((x & 1) * 2 + (y & 1) - 1.5) * 2.2;
    col = col.map((v) => v + d);
    if (stars.has(y * w + x)) col = r() > 0.7 ? [255, 210, 240] : [200, 215, 255];
    return col;
  });
  const t = toTexture(c, { smooth: true });
  return t;
}

/** Wet asphalt, RGBA: puddles are mostly transparent so the reflection underneath shows through. */
export function roadTexture() {
  const w = 128;
  const h = 56;
  const r = rng(5);
  const n = valueNoise(11, 9);
  const base = hex("#1d1b26");
  const c = paint(w, h, (x, y) => {
    const puddle = n(x / 14, y / 7);
    const grit = r();
    let col = shade(base, 0.85 + grit * 0.3);
    let a = 232;
    if (puddle > 0.62) {
      col = shade(base, 0.6);
      a = puddle > 0.7 ? 60 : 130;
    }
    // lane markings
    if ((y === 27 || y === 28) && x % 32 < 18) {
      col = [214, 176, 70];
      a = 245;
    }
    if (y === 3 || y === h - 4) {
      col = [180, 180, 200];
      a = 220;
    }
    if (grit > 0.985) col = shade(base, 1.6);
    return [...col, a];
  });
  return toTexture(c, { repeat: true });
}

export function sidewalkTexture() {
  const w = 32;
  const h = 32;
  const r = rng(21);
  const base = hex("#3a3850");
  const c = paint(w, h, (x, y) => {
    if (x % 16 === 0 || y % 16 === 0) return shade(base, 0.62);
    return shade(base, 0.9 + r() * 0.2);
  });
  return toTexture(c, { repeat: true });
}

export function concreteTexture(seed = 3, color = "#34324a") {
  const r = rng(seed);
  const base = hex(color);
  const c = paint(32, 32, () => shade(base, 0.85 + r() * 0.3));
  return toTexture(c, { repeat: true });
}

function valueNoise(seed, N = 16) {
  const r = rng(seed);
  const grid = Array.from({ length: N * N }, r);
  const at = (x, y) => grid[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
  const fade = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * xf;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * xf;
    return a + (b - a) * yf;
  };
}

/* ---------------- Buildings ---------------- */

const WINDOW_GLOWS = ["#ffc070", "#ffcf7a", "#ffd9a0", "#d8e6ff", "#bfe0ff", "#7ff3ff", "#ff7ad9", "#ffb08a"];

/**
 * A building facade: 4x4 window cells of 32px. Returns { map, emissive }.
 * Each window has a frame, mullions, a sill with grime streaking down from
 * it; lit rooms glow from a ceiling lamp and show curtains, blinds, people,
 * plants or a TV; dark glass carries a faint sky gradient and reflection.
 */
export function facadeTextures(seed, wall) {
  const r = rng(seed);
  const C = 32;
  const W = C * 4;
  const base = hex(wall);
  const KINDS = ["plain", "plain", "curtain", "blinds", "person", "plant", "tv"];
  const cells = [];
  for (let i = 0; i < 16; i += 1) {
    const lit = r() < 0.26;
    cells.push({
      lit,
      glow: hex(WINDOW_GLOWS[Math.floor(r() * WINDOW_GLOWS.length)]),
      kind: KINDS[Math.floor(r() * KINDS.length)],
      ac: r() < 0.14,
      wide: r() < 0.25,
      tvDark: !lit && r() < 0.08, // a dark room lit only by a screen
      px: 8 + Math.floor(r() * 10), // where the person or plant stands
      grime: Array.from({ length: 6 }, () => Math.floor(r() * 26) + 3),
    });
  }
  const noise = Array.from({ length: W * W }, r);
  const at = (x, y) => {
    const cell = cells[Math.floor(y / C) * 4 + Math.floor(x / C)];
    const lx = x % C;
    const ly = y % C;
    const x0 = cell.wide ? 3 : 7;
    const x1 = cell.wide ? 28 : 24;
    return { cell, lx, ly, x0, x1, inWin: lx >= x0 && lx <= x1 && ly >= 5 && ly <= 22 };
  };
  // interior colour of a lit window at local (lx, ly); null = frame
  const room = (c, lx, ly, x0, x1) => {
    const wx = lx - x0;
    const ww = x1 - x0;
    const top = (ly - 5) / 17;
    const mullions = c.wide ? [x0 + Math.round(ww / 3), x0 + Math.round((2 * ww) / 3)] : [x0 + Math.round(ww / 2)];
    if (lx === x0 || lx === x1 || ly === 5 || ly === 22 || mullions.includes(lx)) return null;
    let k = 1.05 - top * 0.45; // ceiling lamp falloff
    if (ly === 6 && Math.abs(lx - (x0 + x1) / 2) < 2) return [255, 250, 235];
    if (c.kind === "curtain" && (wx <= 3 || wx >= ww - 3)) k *= (lx % 2 ? 0.5 : 0.62);
    if (c.kind === "blinds" && ly % 2 === 0) k *= 0.42;
    if (c.kind === "person") {
      const dx = lx - (x0 + c.px);
      if ((ly >= 11 && ly <= 14 && Math.abs(dx) <= 1) || (ly >= 15 && Math.abs(dx) <= 3 - (ly < 17 ? 1 : 0))) return [18, 14, 28];
    }
    if (c.kind === "plant") {
      const dx = lx - (x0 + c.px);
      if (ly >= 19 && Math.abs(dx) <= 1) return [90, 50, 40];
      if (ly >= 14 && ly <= 18 && Math.abs(dx) <= 3 - Math.abs(ly - 16) / 2) return ly % 2 ? [40, 120, 70] : [60, 160, 90];
    }
    if (c.kind === "tv" && ly >= 13 && ly <= 18 && Math.abs(lx - (x0 + c.px)) <= 3) return [120, 200, 255];
    return shade(c.glow, k);
  };
  const map = paint(W, W, (x, y) => {
    const { cell, lx, ly, x0, x1, inWin } = at(x, y);
    const n = noise[y * W + x];
    // floor ledge with a lit top edge
    if (ly >= 28) return ly === 28 ? shade(base, 1.18) : shade(base, ly === 31 ? 0.42 : 0.58);
    if (inWin) {
      if (cell.lit) return room(cell, lx, ly, x0, x1) || shade(base, 0.4);
      if (lx === x0 || lx === x1 || ly === 5 || ly === 22) return shade(base, 0.4);
      if (!cell.wide && lx === x0 + Math.round((x1 - x0) / 2)) return shade(base, 0.4);
      if (cell.tvDark && ly >= 15 && ly <= 19 && Math.abs(lx - (x0 + cell.px)) <= 2) return [70, 120, 200];
      // dark glass: sky gradient and a diagonal reflection
      const g = (22 - ly) / 17;
      const refl = (lx + ly) % 13 < 2 ? 18 : 0;
      return [16 + g * 14 + refl, 18 + g * 16 + refl, 34 + g * 26 + refl];
    }
    // sill under the window and grime streaking down from it
    if (ly === 23 && lx >= x0 - 1 && lx <= x1 + 1) return shade(base, 1.3);
    if (ly >= 24 && ly <= 27 && cell.grime.includes(lx) && n < 0.8) return shade(base, 0.7 + (ly - 24) * 0.05);
    // AC unit hung under the window
    if (cell.ac && ly >= 23 && ly <= 27 && lx >= x1 - 8 && lx <= x1) {
      if (ly === 23 || lx === x1 - 8 || lx === x1) return [70, 74, 92];
      return lx % 2 ? [128, 132, 150] : [100, 104, 122];
    }
    // panel seams and a pilaster between bays
    if (lx === 0) return shade(base, 0.62);
    if (lx === 1) return shade(base, 1.08);
    if (ly === 0) return shade(base, 0.78);
    return shade(base, 0.86 + n * 0.18);
  });
  const emissive = paint(W, W, (x, y) => {
    const { cell, lx, ly, x0, x1, inWin } = at(x, y);
    if (!inWin || ly >= 28) return [0, 0, 0];
    if (cell.tvDark && ly >= 15 && ly <= 19 && Math.abs(lx - (x0 + cell.px)) <= 2 && lx !== x0 + Math.round((x1 - x0) / 2)) return [60, 110, 200];
    if (!cell.lit) return [0, 0, 0];
    const c = room(cell, lx, ly, x0, x1);
    if (!c) return [0, 0, 0];
    return shade(c, 0.95);
  });
  return { map: toTexture(map, { repeat: true }), emissive: toTexture(emissive, { repeat: true }) };
}

/** Lit shop interior seen through glass: a ceiling light strip, shelves of
    coloured goods with shadows under each shelf, a shopper or two in
    silhouette, and the window's own frame and reflections. */
export function shopTexture(seed, tint = "#e8f6ff") {
  const r = rng(seed);
  const base = hex(tint);
  const goods = ["#ff5e8a", "#ffd34f", "#5ef0ff", "#8aff7a", "#c58aff", "#ff9a4f"].map(hex);
  const W = 64;
  const H = 32;
  // what sits on each shelf slot (so the pattern isn't regular)
  const slot = Array.from({ length: 64 }, () => (r() < 0.82 ? goods[Math.floor(r() * goods.length)] : null));
  const people = Array.from({ length: 1 + Math.floor(r() * 2) }, () => 6 + Math.floor(r() * (W - 12)));
  const c = paint(W, H, (x, y) => {
    // window frame: top rail, mullions
    if (y === 0 || x === 0 || x === W - 1 || x === W / 2) return [26, 26, 40];
    // reflection streak across the glass
    const refl = (x + y * 2) % 37 < 3 ? 1.18 : 1;
    if (y <= 2) return shade([255, 250, 235], refl); // ceiling light strip
    const fall = 1 - (y / H) * 0.38; // light falls off toward the floor
    // shoppers in silhouette
    for (const px of people) {
      const dx = x - px;
      if (y >= 12 && y <= 14 && Math.abs(dx) <= 1) return [20, 16, 30];
      if (y >= 15 && Math.abs(dx) <= 2 + (y > 17 ? 1 : 0)) return [24, 20, 36];
    }
    const row = Math.floor((y - 3) / 7);
    const ly = (y - 3) % 7;
    if (ly === 6) return shade(base, 0.62 * refl); // shelf edge
    if (ly === 0) return shade(base, 0.42 * fall); // shadow under the shelf above
    if (ly >= 2 && x % 4 !== 0) {
      const g = slot[(Math.floor(x / 4) + row * 17) % slot.length];
      if (g) return shade(g, (ly === 2 ? 1.15 : 0.92) * refl);
    }
    return shade(base, 0.66 * fall * refl);
  });
  return toTexture(c);
}

export function stripeTexture(a, b, n = 8) {
  const ca = hex(a);
  const cb = hex(b);
  const c = paint(n * 4, 8, (x, y) => (Math.floor(x / 4) % 2 ? (y === 7 ? shade(cb, 0.7) : cb) : y === 7 ? shade(ca, 0.7) : ca));
  return toTexture(c, { repeat: true });
}

/** Server rack front: dark panel with rows of LEDs. Scroll offset.y to blink. */
export function rackTexture() {
  const r = rng(77);
  const leds = ["#3dff8a", "#3dff8a", "#4fd8ff", "#ffb84f", "#ff4f7a"].map(hex);
  const w = 16;
  const h = 64;
  const map = paint(w, h, (x, y) => {
    if (x === 0 || x === w - 1) return [40, 44, 60];
    if (y % 4 === 3) return [16, 18, 28];
    if ((x === 3 || x === 5 || x === 7) && y % 4 === 1 && r() < 0.6) return leds[Math.floor(r() * leds.length)];
    if (x >= 10 && x <= 13 && y % 4 === 1) return [52, 56, 76];
    return [26, 28, 42];
  });
  return toTexture(map, { repeat: true });
}

/** A monitor full of scrolling log lines. Scroll offset.y to animate. */
export function logScreenTexture(seed, color = "#4ff0ff") {
  const r = rng(seed);
  const base = hex(color);
  const w = 32;
  const h = 64;
  const rows = Array.from({ length: h / 2 }, () => ({ len: 6 + Math.floor(r() * 22), alert: r() < 0.12, indent: Math.floor(r() * 4) }));
  const c = paint(w, h, (x, y) => {
    const row = rows[Math.floor(y / 2)];
    if (y % 2 === 1) return [6, 12, 22];
    if (x >= 1 + row.indent && x < 1 + row.indent + row.len && r() < 0.85) return row.alert ? [255, 90, 140] : base;
    return [6, 12, 22];
  });
  return toTexture(c, { repeat: true });
}

/** Tiny arcade game frames in a strip. Scroll offset.x by 1/4 to change frame. */
export function arcadeScreenTexture(seed) {
  const r = rng(seed);
  const frames = 4;
  const w = 16;
  const h = 14;
  const pal = ["#ff4fa8", "#4ff0ff", "#ffe14f", "#7dff6a", "#b26bff"].map(hex);
  const c = paint(w * frames, h, (x, y) => {
    const f = Math.floor(x / w);
    const lx = x % w;
    if (y === h - 3 && lx > 1 && lx < w - 2) return pal[(f + 2) % pal.length];
    if (((lx + f * 3) % 7 === 0 && y > 2 && y < 8) || (lx === (f * 4 + 5) % w && y >= 8 && y <= 10)) return pal[(f + lx) % pal.length];
    if (r() < 0.03) return [255, 255, 255];
    return [10, 8, 30];
  });
  const t = toTexture(c, { repeat: true });
  t.repeat.set(1 / frames, 1);
  return t;
}

export function carpetTexture() {
  const pal = ["#2a0f3a", "#3a1450", "#ff4fa8", "#4ff0ff", "#ffe14f"].map(hex);
  const c = paint(16, 16, (x, y) => {
    if ((x + y) % 8 === 0) return pal[2];
    if ((x - y + 16) % 8 === 4) return pal[3];
    if (x % 8 === 4 && y % 8 === 4) return pal[4];
    return (x + y) % 2 ? pal[0] : pal[1];
  });
  return toTexture(c, { repeat: true });
}

export function solarTexture() {
  const c = paint(16, 16, (x, y) => (x % 4 === 0 || y % 4 === 0 ? [150, 170, 200] : y % 4 === 1 ? [40, 70, 140] : [26, 46, 100]));
  return toTexture(c, { repeat: true });
}

/** Chaser bulbs around a sign. Shift offset.x by one bulb to animate. */
export function chaserTexture() {
  const c = paint(8, 1, (x) => (x % 4 === 0 ? [255, 230, 150] : x % 4 === 2 ? [90, 60, 20] : [0, 0, 0, 0]));
  return toTexture(c, { repeat: true });
}

/** Soft round puff for steam and glows (smooth, not pixelated). */
export function puffTexture() {
  const c = canvas(64, 64);
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return toTexture(c, { smooth: true });
}


/* ---------------- Characters ---------------- */

/**
 * Turn a drawn character (see characters.js) into a horizontal sprite sheet:
 * { map, glow, w, h, frames }. `glow` is the emissive map: a dim copy of the
 * sprite (so it reads at night) with glowing pixels at full strength.
 */
export function characterSheet({ w, h, frames }) {
  const W = w * frames.length;
  const pick = (x, y) => frames[Math.floor(x / w)];
  const map = paint(W, h, (x, y) => {
    const f = pick(x, y);
    const col = f.c[y * w + (x % w)];
    return col ? hex(col) : null;
  });
  const glow = paint(W, h, (x, y) => {
    const f = pick(x, y);
    const i = y * w + (x % w);
    const col = f.c[i];
    if (!col) return [0, 0, 0];
    return f.g[i] ? hex(col) : shade(hex(col), 0.2);
  });
  const m = toTexture(map, { repeat: true });
  const g = toTexture(glow, { repeat: true });
  [m, g].forEach((t) => t.repeat.set(1 / frames.length, 1));
  return { map: m, glow: g, w, h, frames: frames.length };
}

/* ---------------- SOC room ---------------- */

export function socFloorTexture() {
  const r = rng(61);
  const c = paint(32, 32, (x, y) => {
    if (x % 16 === 0 || y % 16 === 0) return [40, 70, 110];
    return shade([18, 22, 40], 0.9 + r() * 0.2);
  });
  return toTexture(c, { repeat: true });
}

export function wallPanelTexture() {
  const c = paint(32, 32, (x, y) => {
    if (x % 16 === 0) return [16, 18, 32];
    if (x % 16 === 8 && y > 4 && y < 28) return [40, 120, 160];
    return y % 8 === 0 ? [30, 34, 56] : [36, 40, 66];
  });
  return toTexture(c, { repeat: true });
}

/** A live world map with attack arcs. Call update(t) to animate; returns { texture, update }. */
export function attackMapTexture() {
  const w = 128;
  const h = 60;
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const n = valueNoise(404, 12);
  // rough landmass mask from noise, banded so it reads as continents
  const land = [];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const lat = Math.abs(y - h * 0.46) / (h * 0.5);
      land.push(n(x / 11, y / 9) - lat * 0.35 > 0.42);
    }
  }
  const sites = [];
  const r = rng(9);
  while (sites.length < 14) {
    const x = Math.floor(r() * w);
    const y = Math.floor(r() * h);
    if (land[y * w + x]) sites.push([x, y]);
  }
  const arcs = Array.from({ length: 6 }, (_, i) => ({ a: i % sites.length, b: (i * 5 + 3) % sites.length, p: i / 6, v: 0.25 + r() * 0.3 }));
  const tex = toTexture(c);
  let last = 0;
  const update = (t) => {
    const dt = Math.min(0.5, t - last);
    last = t;
    ctx.fillStyle = "#04101e";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (land[y * w + x]) {
          ctx.fillStyle = "#1e5a7e";
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    ctx.fillStyle = "#0e2a40";
    for (let x = 0; x < w; x += 16) ctx.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 15) ctx.fillRect(0, y, w, 1);
    sites.forEach(([x, y]) => {
      ctx.fillStyle = "#7af0ff";
      ctx.fillRect(x, y, 1, 1);
    });
    arcs.forEach((arc, i) => {
      arc.p += arc.v * dt;
      if (arc.p > 1.4) {
        arc.p = 0;
        arc.a = Math.floor(r() * sites.length);
        arc.b = Math.floor(r() * sites.length);
      }
      const [x0, y0] = sites[arc.a];
      const [x1, y1] = sites[arc.b];
      const mx = (x0 + x1) / 2;
      const my = Math.min(y0, y1) - 12;
      const col = i % 3 === 0 ? "#ff3f7a" : "#3fe8ff";
      const steps = 24;
      const upto = Math.min(1, arc.p) * steps;
      for (let s = 0; s <= upto; s += 1) {
        const k = s / steps;
        const x = (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * mx + k * k * x1;
        const y = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * my + k * k * y1;
        ctx.fillStyle = s > upto - 3 ? "#ffffff" : col;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
      if (arc.p >= 1) {
        const rr = Math.round((arc.p - 1) * 10);
        ctx.strokeStyle = col;
        ctx.strokeRect(x1 - rr, y1 - rr, rr * 2 + 1, rr * 2 + 1);
      }
    });
    tex.needsUpdate = true;
  };
  update(0);
  return { texture: tex, update };
}

/** A scrolling events-per-second graph. Returns { texture, update }. */
export function trafficGraphTexture() {
  const w = 64;
  const h = 34;
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const r = rng(12);
  const data = Array.from({ length: w }, () => 0.35 + r() * 0.2);
  const tex = toTexture(c);
  const update = () => {
    data.shift();
    const prev = data[data.length - 1];
    let next = prev + (r() - 0.5) * 0.12;
    if (r() < 0.04) next = 0.9;
    data.push(Math.min(0.95, Math.max(0.15, next * 0.9 + 0.45 * 0.1)));
    ctx.fillStyle = "#04101e";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#0e2a40";
    for (let y = 4; y < h; y += 8) ctx.fillRect(0, y, w, 1);
    data.forEach((v, x) => {
      const y = Math.round(h - 2 - v * (h - 6));
      const spike = v > 0.8;
      ctx.fillStyle = spike ? "rgba(255,63,122,0.35)" : "rgba(63,232,255,0.18)";
      ctx.fillRect(x, y, 1, h - y);
      ctx.fillStyle = spike ? "#ff3f7a" : "#3fe8ff";
      ctx.fillRect(x, y, 1, 1);
    });
    tex.needsUpdate = true;
  };
  for (let i = 0; i < w; i += 1) update();
  return { texture: tex, update };
}

/** A long one-line strip of pixel text for a scrolling ticker. Scroll offset.x. */
export function tickerTexture(items, { colors = ["#3fe8ff"], h = 11 } = {}) {
  const parts = items.map((s) => `${s}   //   `);
  const w = parts.reduce((n, s) => n + s.length * 6, 0);
  const W = Math.max(64, w);
  const c = canvas(W, h);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(W, h);
  const put = (x, y, col) => {
    if (x < 0 || y < 0 || x >= W || y >= h) return;
    const i = (y * W + x) * 4;
    img.data[i] = col[0];
    img.data[i + 1] = col[1];
    img.data[i + 2] = col[2];
    img.data[i + 3] = 255;
  };
  for (let y = 0; y < h; y += 1) for (let x = 0; x < W; x += 1) put(x, y, y % 2 ? [4, 10, 20] : [6, 14, 26]);
  let x = 0;
  parts.forEach((s, i) => {
    const col = hex(colors[i % colors.length]);
    drawText((px, py) => put(px, py, col), s, x, 2, 1);
    x += s.length * 6;
  });
  ctx.putImageData(img, 0, 0);
  const t = toTexture(c, { repeat: true });
  return { texture: t, width: W };
}

function animated(w, h, draw) {
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const tex = toTexture(c);
  const update = (t) => {
    draw(ctx, t);
    tex.needsUpdate = true;
  };
  update(0);
  return { texture: tex, update };
}

/** A radar sweep with blips that light up as the beam passes. */
export function radarTexture(seed = 3) {
  const r = rng(seed);
  const blips = Array.from({ length: 9 }, () => ({ a: r() * Math.PI * 2, d: 0.25 + r() * 0.7, hot: r() < 0.25 }));
  return animated(48, 48, (ctx, t) => {
    const cx = 24;
    const cy = 24;
    ctx.fillStyle = "#03110e";
    ctx.fillRect(0, 0, 48, 48);
    ctx.strokeStyle = "#0e4a3a";
    [8, 15, 22].forEach((rr) => {
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.fillStyle = "#0e4a3a";
    ctx.fillRect(cx, 2, 1, 44);
    ctx.fillRect(2, cy, 44, 1);
    const sweep = (t * 1.6) % (Math.PI * 2);
    for (let k = 0; k < 14; k += 1) {
      const a = sweep - k * 0.06;
      ctx.strokeStyle = `rgba(93,255,170,${0.6 - k * 0.04})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22);
      ctx.stroke();
    }
    blips.forEach((b) => {
      let age = (sweep - b.a) % (Math.PI * 2);
      if (age < 0) age += Math.PI * 2;
      const k = Math.max(0, 1 - age / 3);
      if (k <= 0) return;
      ctx.fillStyle = b.hot ? `rgba(255,70,120,${0.3 + k * 0.7})` : `rgba(140,255,200,${0.25 + k * 0.75})`;
      ctx.fillRect(Math.round(cx + Math.cos(b.a) * b.d * 22) - 1, Math.round(cy + Math.sin(b.a) * b.d * 22) - 1, 2, 2);
    });
  });
}

/** Live bar chart (alerts by severity / source). */
export function barsTexture(seed = 5, colors = ["#3fe8ff", "#c58aff", "#ffcf3f", "#ff3f7a"]) {
  const r = rng(seed);
  const vals = Array.from({ length: 10 }, () => 0.2 + r() * 0.7);
  const target = vals.slice();
  let last = 0;
  return animated(48, 32, (ctx, t) => {
    if (t - last > 0.6) {
      last = t;
      for (let i = 0; i < target.length; i += 1) target[i] = Math.min(0.95, Math.max(0.1, target[i] + (r() - 0.5) * 0.35));
    }
    ctx.fillStyle = "#04101e";
    ctx.fillRect(0, 0, 48, 32);
    ctx.fillStyle = "#0e2a40";
    for (let y = 6; y < 32; y += 6) ctx.fillRect(0, y, 48, 1);
    vals.forEach((v, i) => {
      vals[i] += (target[i] - v) * 0.15;
      const hgt = Math.round(vals[i] * 28);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(2 + i * 4.6, 31 - hgt, 3, hgt);
    });
  });
}

/** Host graph: nodes and links, with packets travelling along the links. */
export function networkTexture(seed = 8) {
  const r = rng(seed);
  const nodes = Array.from({ length: 11 }, () => [4 + Math.floor(r() * 56), 4 + Math.floor(r() * 28)]);
  const links = [];
  nodes.forEach((_, i) => {
    if (i) links.push([i, Math.floor(r() * i)]);
  });
  links.push([3, 9], [5, 10]);
  const bad = 6;
  return animated(64, 36, (ctx, t) => {
    ctx.fillStyle = "#050a1a";
    ctx.fillRect(0, 0, 64, 36);
    links.forEach(([a, b], i) => {
      const [x0, y0] = nodes[a];
      const [x1, y1] = nodes[b];
      ctx.strokeStyle = a === bad || b === bad ? "#5a1a34" : "#1a3a5a";
      ctx.beginPath();
      ctx.moveTo(x0 + 0.5, y0 + 0.5);
      ctx.lineTo(x1 + 0.5, y1 + 0.5);
      ctx.stroke();
      const k = (t * 0.5 + i * 0.37) % 1;
      ctx.fillStyle = a === bad || b === bad ? "#ff3f7a" : "#7af0ff";
      ctx.fillRect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k), 1, 1);
    });
    nodes.forEach(([x, y], i) => {
      const hot = i === bad;
      const pulse = hot && Math.sin(t * 6) > 0;
      ctx.fillStyle = hot ? (pulse ? "#ffffff" : "#ff3f7a") : "#3fe8ff";
      ctx.fillRect(x - 1, y - 1, 3, 3);
      if (hot) {
        ctx.strokeStyle = "#ff3f7a";
        const rr = 3 + Math.floor((t * 6) % 4);
        ctx.strokeRect(x - rr + 0.5, y - rr + 0.5, rr * 2, rr * 2);
      }
    });
  });
}

const canvasText = (ctx, text, x, y, color, s = 1) => {
  ctx.fillStyle = color;
  drawText((px, py) => ctx.fillRect(px, py, 1, 1), text, x, y, s);
};

/**
 * A first-person shooter feed for the esports screen. update(t, cheat):
 * when `cheat` is on, the crosshair snaps between heads (an aimbot), wall
 * hacks draw boxes through cover, and the anti-cheat banner appears.
 */
export function fpsTexture() {
  const w = 112;
  const h = 60;
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const tex = toTexture(c);
  const foes = [0, 1, 2].map((i) => ({ x: 20 + i * 34, y: 30 + (i % 2) * 4, ph: i * 2.1 }));
  const update = (t, cheat = false) => {
    // sky and floor with a perspective grid
    for (let y = 0; y < h; y += 1) {
      const k = y / h;
      ctx.fillStyle = y < 28 ? `rgb(${18 + k * 30},${12 + k * 20},${44 + k * 40})` : `rgb(${20 + k * 20},${18 + k * 16},${34 + k * 12})`;
      ctx.fillRect(0, y, w, 1);
    }
    ctx.fillStyle = "#3a3060";
    for (let i = -8; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * 2, 28);
      ctx.lineTo(w / 2 + i * 22, h);
      ctx.strokeStyle = "#2c2650";
      ctx.stroke();
    }
    // cover blocks
    ctx.fillStyle = "#4a4078";
    ctx.fillRect(8, 24, 22, 18);
    ctx.fillRect(74, 22, 26, 20);
    ctx.fillStyle = "#5c5294";
    ctx.fillRect(8, 24, 22, 2);
    ctx.fillRect(74, 22, 26, 2);
    // enemies
    const pos = foes.map((f) => ({ x: Math.round(f.x + Math.sin(t * 0.9 + f.ph) * 7), y: f.y }));
    pos.forEach((p, i) => {
      const hidden = i !== 1; // two are behind cover
      if (!hidden || cheat) {
        ctx.fillStyle = hidden ? "rgba(255,80,120,0.0)" : "#ff6a8a";
        if (!hidden) {
          ctx.fillRect(p.x - 2, p.y - 8, 4, 4);
          ctx.fillRect(p.x - 3, p.y - 4, 6, 8);
        }
      }
      if (cheat) {
        ctx.strokeStyle = "#ff3f3f";
        ctx.strokeRect(p.x - 4.5, p.y - 9.5, 9, 18);
        ctx.fillStyle = "#ff3f3f";
        ctx.fillRect(p.x - 4, p.y + 9, Math.round(8 * (0.4 + 0.6 * ((i + 1) / 3))), 1);
      }
    });
    // crosshair: drifts normally, snaps head to head with the aimbot
    let cx = w / 2 + Math.sin(t * 0.7) * 10;
    let cy = 26 + Math.cos(t * 0.5) * 3;
    if (cheat) {
      const target = pos[Math.floor(t * 2.5) % pos.length];
      cx = target.x;
      cy = target.y - 6;
      ctx.strokeStyle = "rgba(255,63,63,0.8)";
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(cx, cy);
      ctx.stroke();
    }
    ctx.fillStyle = cheat ? "#ff3f3f" : "#7dffb0";
    ctx.fillRect(Math.round(cx) - 4, Math.round(cy), 3, 1);
    ctx.fillRect(Math.round(cx) + 2, Math.round(cy), 3, 1);
    ctx.fillRect(Math.round(cx), Math.round(cy) - 4, 1, 3);
    ctx.fillRect(Math.round(cx), Math.round(cy) + 2, 1, 3);
    // HUD
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, h - 9, w, 9);
    canvasText(ctx, "HP 100", 2, h - 8, "#7dffb0");
    canvasText(ctx, "AMMO 24", w - 44, h - 8, "#ffcf3f");
    if (cheat) {
      const on = Math.sin(t * 10) > -0.3;
      ctx.fillStyle = on ? "rgba(255,40,60,0.9)" : "rgba(120,10,20,0.9)";
      ctx.fillRect(10, 4, w - 20, 11);
      canvasText(ctx, "CHEAT DETECTED", w / 2 - 41, 6, "#ffffff");
    } else {
      canvasText(ctx, "LIVE", 3, 3, "#ff3f6a");
    }
    tex.needsUpdate = true;
  };
  update(0);
  return { texture: tex, update };
}

/** A circuit-board tile (repeatable): traces, vias and pads. */
export function pcbTexture(seed = 17) {
  const r = rng(seed);
  const S = 64;
  const c = canvas(S, S);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0a2a24";
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = "#0d332c";
  for (let i = 0; i < 40; i += 1) ctx.fillRect(Math.floor(r() * S), Math.floor(r() * S), 2, 2);
  for (let i = 0; i < 14; i += 1) {
    let x = Math.floor(r() * S);
    let y = Math.floor(r() * S);
    ctx.fillStyle = r() < 0.3 ? "#d8a84a" : "#2fa88a";
    for (let k = 0; k < 6; k += 1) {
      const horiz = r() < 0.5;
      const len = 4 + Math.floor(r() * 14);
      for (let s = 0; s < len; s += 1) {
        ctx.fillRect(((x % S) + S) % S, ((y % S) + S) % S, 1, 1);
        if (horiz) x += 1;
        else y += 1;
      }
    }
    ctx.fillStyle = "#e8d08a";
    ctx.fillRect(((x % S) + S) % S, ((y % S) + S) % S, 2, 2);
  }
  ctx.fillStyle = "#1a1a1a";
  for (let i = 0; i < 3; i += 1) {
    const x = Math.floor(r() * (S - 12));
    const y = Math.floor(r() * (S - 10));
    ctx.fillRect(x, y, 10, 8);
    ctx.fillStyle = "#c8c8c8";
    for (let k = 0; k < 4; k += 1) {
      ctx.fillRect(x + 1 + k * 2.5, y - 1, 1, 1);
      ctx.fillRect(x + 1 + k * 2.5, y + 8, 1, 1);
    }
    ctx.fillStyle = "#1a1a1a";
  }
  return toTexture(c, { repeat: true });
}

/** Oscilloscope trace. update(t, glitch). */
export function waveTexture() {
  const w = 64;
  const h = 40;
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const tex = toTexture(c);
  const update = (t, glitch = false) => {
    ctx.fillStyle = "#041a12";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#0c3a28";
    for (let x = 0; x < w; x += 8) ctx.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, w, 1);
    ctx.fillStyle = glitch ? "#ff3f7a" : "#5dffaa";
    for (let x = 0; x < w; x += 1) {
      let v = Math.sin(x * 0.35 + t * 6) * 6 + Math.sin(x * 0.11 + t * 2) * 3;
      if (glitch && Math.abs(x - 32) < 3) v = -16;
      const y = Math.round(h / 2 + v);
      ctx.fillRect(x, y, 1, 1);
    }
    canvasText(ctx, glitch ? "VCC DROP" : "3.3V", 2, 2, glitch ? "#ff3f7a" : "#5dffaa");
    tex.needsUpdate = true;
  };
  update(0);
  return { texture: tex, update };
}

/** Hand landmarks being tracked, with a watch anchored to the wrist. */
export function handTexture() {
  const w = 64;
  const h = 48;
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const tex = toTexture(c);
  // 21 landmarks: wrist, then 4 per finger
  const base = [[32, 40]];
  [[-12, -6], [-6, -14], [0, -16], [6, -14], [11, -9]].forEach(([dx, dy], f) => {
    for (let k = 1; k <= 4; k += 1) base.push([32 + (dx * k) / 2.2 + (f === 0 ? -3 : 0), 34 + (dy * k) / 2.4]);
  });
  const update = (t) => {
    ctx.fillStyle = "#06101e";
    ctx.fillRect(0, 0, w, h);
    const a = Math.sin(t * 0.8) * 0.18;
    const pts = base.map(([x, y]) => {
      const dx = x - 32;
      const dy = y - 40;
      return [32 + dx * Math.cos(a) - dy * Math.sin(a), 40 + dx * Math.sin(a) + dy * Math.cos(a)];
    });
    ctx.strokeStyle = "#3fe8ff";
    for (let f = 0; f < 5; f += 1) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k <= 4; k += 1) ctx.lineTo(pts[f * 4 + k][0], pts[f * 4 + k][1]);
      ctx.stroke();
    }
    pts.forEach(([x, y]) => {
      ctx.fillStyle = "#ff3fa6";
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    });
    // watch on the wrist
    ctx.fillStyle = "#ffcf3f";
    ctx.fillRect(Math.round(pts[0][0]) - 4, Math.round(pts[0][1]) - 2, 8, 4);
    ctx.fillStyle = "#06101e";
    ctx.fillRect(Math.round(pts[0][0]) - 2, Math.round(pts[0][1]) - 1, 4, 2);
    canvasText(ctx, "TRACKING", 2, 2, "#5dff8a");
    tex.needsUpdate = true;
  };
  update(0);
  return { texture: tex, update };
}
