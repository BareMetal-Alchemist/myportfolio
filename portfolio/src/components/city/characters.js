// Pixel-art characters, painted in code. Each character is a function that
// draws one animation frame onto a small pixel grid (Pix). After drawing, a
// neon rim light and a dark outline are added automatically, which keeps every
// sprite consistent. Pixels flagged as "glow" (visors, LEDs, screens) are bright
// in the emissive map, so they stay lit at night.
//
// This module is pure JavaScript (no canvas), so it can be unit tested.

export const PPU = 31; // sprite pixels per world unit

export class Pix {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.c = new Array(w * h).fill(null);
    this.g = new Uint8Array(w * h);
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  set(x, y, col, glow = 0) {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.inside(x, y)) return;
    const i = y * this.w + x;
    this.c[i] = col;
    this.g[i] = col && glow ? 1 : 0;
  }

  get(x, y) {
    return this.inside(x, y) ? this.c[y * this.w + x] : null;
  }

  rect(x, y, w, h, col, glow = 0) {
    for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) this.set(i, j, col, glow);
  }

  hline(x0, x1, y, col, glow = 0) {
    for (let x = x0; x <= x1; x += 1) this.set(x, y, col, glow);
  }

  vline(x, y0, y1, col, glow = 0) {
    for (let y = y0; y <= y1; y += 1) this.set(x, y, col, glow);
  }

  line(x0, y0, x1, y1, col, glow = 0) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i += 1) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, col, glow);
  }

  /** Filled ellipse. With `over`, only recolours pixels that are already that colour. */
  ell(cx, cy, rx, ry, col, glow = 0, over = undefined) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        const dx = (x - cx) / (rx + 0.5);
        const dy = (y - cy) / (ry + 0.5);
        if (dx * dx + dy * dy > 1) continue;
        if (over !== undefined && this.get(x, y) !== over) continue;
        this.set(x, y, col, glow);
      }
    }
  }

  /** Recolour every pixel of colour `from` inside a box. */
  swap(x0, y0, x1, y1, from, to, glow = 0) {
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) if (this.get(x, y) === from) this.set(x, y, to, glow);
  }

  /** Tint the edge pixels on one side (dir = 1 right, -1 left) toward a light colour. */
  rim(col, amount, dir) {
    const copy = this.c.slice();
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const i = y * this.w + x;
        if (!copy[i] || this.g[i]) continue;
        const nx = x + dir;
        if (nx >= 0 && nx < this.w && copy[y * this.w + nx]) continue;
        this.c[i] = mix(copy[i], col, amount);
      }
    }
  }

  outline(col) {
    const copy = this.c.slice();
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        if (copy[y * this.w + x]) continue;
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const nx = x + dx;
          const ny = y + dy;
          return nx >= 0 && ny >= 0 && nx < this.w && ny < this.h && copy[ny * this.w + nx];
        });
        if (near) this.c[y * this.w + x] = col;
      }
    }
  }

  coverage() {
    return this.c.filter(Boolean).length;
  }
}

function toRGB(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a, b, k) {
  const A = toRGB(a);
  const B = toRGB(b);
  const out = A.map((v, i) => Math.round(v + (B[i] - v) * k));
  return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

const OUT = "#0b0916";

function finish(p, { rimR = "#ff3fa6", rimL = "#3fe8ff", r = 0.38, l = 0.26 } = {}) {
  if (rimR) p.rim(rimR, r, 1);
  if (rimL) p.rim(rimL, l, -1);
  p.outline(OUT);
  return p;
}

/* ------------------------------------------------------------------ */
/* The netrunner: hood, visor, open jacket with neon piping, cyber arm */
/* ------------------------------------------------------------------ */
function hacker(f) {
  const p = new Pix(32, 56);
  const C = {
    hood: "#3d2a80", hoodL: "#5b45b8", hoodD: "#261a56", hoodR: "#7f6ae0",
    pink: "#ff3fa6", skin: "#e6ac84", skinS: "#b57a58", skinD: "#8a5640",
    hair: "#1b1426", hairL: "#3a2c52", visor: "#2fd8ff", visorD: "#0d5a7a", visorL: "#d8ffff",
    shirt: "#121424", cyan: "#3fe8ff", string: "#d8d8ea",
    pants: "#232a44", pantsL: "#36406a", pantsD: "#161a2c",
    strap: "#0e1020", buckle: "#c8ccd8", shoe: "#e8e8f2", shoeS: "#a0a0b8", sole: "#2fd8ff",
    metal: "#8a92b0", metalL: "#d0d6ea", metalD: "#4a5070",
  };
  const u = f === 1 || f === 2 ? 1 : 0; // breathing: upper body dips a pixel

  // legs
  p.rect(10, 40, 6, 10, C.pants);
  p.rect(17, 40, 6, 10, C.pants);
  p.rect(16, 40, 1, 3, C.pants);
  p.vline(11, 41, 49, C.pantsL);
  p.vline(22, 41, 49, C.pantsD);
  p.vline(15, 44, 49, C.pantsD);
  p.rect(19, 43, 3, 4, C.pantsL);
  p.hline(19, 21, 43, C.pantsD);
  p.hline(10, 15, 46, C.strap);
  p.set(12, 46, C.buckle);
  // sneakers with glowing soles
  p.rect(9, 50, 7, 3, C.shoe);
  p.rect(17, 50, 7, 3, C.shoe);
  p.hline(9, 15, 52, C.shoeS);
  p.hline(17, 23, 52, C.shoeS);
  [11, 13, 19, 21].forEach((x) => p.set(x, 50, C.shoeS));
  p.hline(9, 15, 53, C.sole, 1);
  p.hline(17, 23, 53, C.sole, 1);

  // torso: open jacket over a dark tee
  for (let y = 23; y <= 38; y += 1) {
    const hw = Math.round(9 - ((y - 23) * 2) / 15);
    p.hline(16 - hw, 16 + hw, y + u, C.hood);
    p.hline(16 - hw, 17 - hw, y + u, C.hoodL);
    p.hline(15 + hw, 16 + hw, y + u, C.hoodD);
  }
  p.rect(14, 24 + u, 5, 13, C.shirt);
  [[15, 28], [16, 28], [17, 28], [16, 29], [15, 30], [17, 30]].forEach(([x, y]) => p.set(x, y + u, C.cyan, 1));
  p.vline(13, 24 + u, 37 + u, C.pink, 1);
  p.vline(19, 24 + u, 37 + u, C.pink, 1);
  p.hline(8, 24, 37 + u, C.hoodD);
  p.hline(8, 24, 38 + u, C.hoodD);
  p.vline(14, 23 + u, 27 + u, C.string);
  p.vline(18, 23 + u, 27 + u, C.string);
  p.set(14, 28 + u, C.buckle);
  p.set(18, 28 + u, C.buckle);
  // backpack straps
  p.rect(10, 23 + u, 2, 9, C.strap);
  p.rect(21, 23 + u, 2, 9, C.strap);
  p.rect(10, 28 + u, 2, 1, C.buckle);
  p.rect(21, 28 + u, 2, 1, C.buckle);
  // belt
  p.hline(10, 22, 39, C.strap);
  p.rect(15, 39, 3, 1, C.buckle);

  // left arm: sleeve and hand
  p.rect(4, 24 + u, 4, 12, C.hood);
  p.vline(4, 24 + u, 35 + u, C.hoodL);
  p.vline(7, 24 + u, 35 + u, C.hoodD);
  p.hline(4, 7, 36 + u, C.hoodD);
  p.rect(4, 37 + u, 4, 3, C.skin);
  p.vline(7, 37 + u, 39 + u, C.skinS);
  // right arm: rolled sleeve and a cybernetic forearm
  p.rect(25, 24 + u, 4, 6, C.hood);
  p.vline(28, 24 + u, 29 + u, C.hoodD);
  p.hline(25, 28, 30 + u, C.hoodR);
  p.rect(25, 31 + u, 4, 7, C.metal);
  p.vline(25, 31 + u, 37 + u, C.metalL);
  p.vline(28, 31 + u, 37 + u, C.metalD);
  p.hline(25, 28, 34 + u, C.metalD);
  p.hline(25, 28, 36 + u, C.metalD);
  p.set(26, 32 + u, f === 3 ? C.metalD : C.pink, f === 3 ? 0 : 1);
  p.set(27, 32 + u, f === 3 ? C.metalD : C.pink, f === 3 ? 0 : 1);
  p.rect(25, 38 + u, 4, 2, C.metal);
  p.set(25, 40 + u, C.metal);
  p.set(27, 40 + u, C.metal);

  // collar and hood
  p.rect(11, 20 + u, 11, 3, C.hood);
  p.ell(16, 11 + u, 8, 9, C.hood);
  p.ell(13, 7 + u, 4, 4, C.hoodL, 0, C.hood);
  p.ell(21, 13 + u, 3, 7, C.hoodD, 0, C.hood);
  p.set(11, 4 + u, C.hoodR);
  p.set(12, 3 + u, C.hoodR);
  p.set(13, 3 + u, C.hoodR);
  p.ell(16, 13 + u, 6, 6, C.hoodD, 0, C.hood);
  p.ell(16, 13 + u, 6, 6, C.hoodD, 0, C.hoodL);
  p.ell(16, 13 + u, 5, 5, C.skin);
  // fringe
  for (let x = 11; x <= 21; x += 1) {
    for (let y = 8; y <= 9; y += 1) if (p.get(x, y + u) === C.skin) p.set(x, y + u, C.hair);
  }
  [11, 12, 14, 17, 20, 21].forEach((x) => p.get(x, 10 + u) === C.skin && p.set(x, 10 + u, C.hair));
  p.set(13, 8 + u, C.hairL);
  p.set(14, 8 + u, C.hairL);
  // visor with a moving scan line
  for (let x = 10; x <= 22; x += 1) {
    for (let y = 11; y <= 13; y += 1) {
      if (p.get(x, y + u) === C.skin || p.get(x, y + u) === C.hair) p.set(x, y + u, y === 13 ? C.visorD : C.visor, 1);
    }
  }
  p.hline(12, 14, 11 + u, C.visorL, 1);
  const sx = 12 + ((f * 3) % 9);
  p.vline(sx, 11 + u, 12 + u, C.visorL, 1);
  p.set(10, 12 + u, C.metalD);
  p.set(22, 12 + u, C.metalD);
  // lower face
  p.swap(19, 14 + u, 21, 18 + u, C.skin, C.skinS);
  p.swap(11, 18 + u, 21, 18 + u, C.skin, C.skinS);
  p.set(15, 16 + u, C.skinD);
  p.set(16, 16 + u, C.skinD);
  p.set(15, 20 + u, C.skinD);
  p.set(16, 20 + u, C.skinD);
  p.set(17, 20 + u, C.skinD);
  // neon piping down the hood edge
  p.line(11, 18 + u, 13, 22 + u, C.pink, 1);
  p.line(21, 18 + u, 19, 22 + u, C.pink, 1);

  return finish(p);
}

/* ------------------------------------------------------------------ */
/* Street-food vendor stirring a pot (ladle bobs)                      */
/* ------------------------------------------------------------------ */
function vendor(f) {
  const p = new Pix(34, 54);
  const C = {
    hair: "#2a1810", hairL: "#4a2c1c", band: "#ff3fa6", skin: "#d89870", skinS: "#a86a48", skinD: "#7a4a30", eye: "#1a1020",
    shirt: "#1f8a8a", shirtS: "#146060", shirtL: "#36b0b0", apron: "#ece6da", apronS: "#bdb4a4", logo: "#e04040",
    pants: "#232a3a", pantsS: "#161b28", sandal: "#5a3a28", ladle: "#c8ccdc", ladleD: "#6a6e80",
  };
  const u = f % 2;
  p.rect(11, 42, 5, 8, C.pants);
  p.rect(18, 42, 5, 8, C.pants);
  p.vline(15, 43, 49, C.pantsS);
  p.vline(22, 43, 49, C.pantsS);
  p.rect(11, 50, 5, 1, C.skin);
  p.rect(18, 50, 5, 1, C.skin);
  p.rect(10, 51, 7, 2, C.sandal);
  p.rect(17, 51, 7, 2, C.sandal);

  for (let y = 23; y <= 41; y += 1) {
    const hw = Math.round(9 - ((y - 23) * 1.5) / 18);
    p.hline(17 - hw, 17 + hw, y + u, C.shirt);
    p.set(17 - hw, y + u, C.shirtL);
    p.set(17 + hw, y + u, C.shirtS);
    p.set(16 + hw, y + u, C.shirtS);
  }
  p.rect(12, 27 + u, 11, 16, C.apron);
  p.rect(13, 23 + u, 9, 4, C.apron);
  p.vline(22, 27 + u, 42 + u, C.apronS);
  p.vline(21, 23 + u, 26 + u, C.apronS);
  p.hline(13, 21, 35 + u, C.apronS);
  p.vline(13, 35 + u, 38 + u, C.apronS);
  p.vline(21, 35 + u, 38 + u, C.apronS);
  p.hline(15, 19, 30 + u, C.logo);
  p.hline(16, 18, 31 + u, C.logo);
  p.set(16, 28 + u, C.apronS);
  p.set(18, 27 + u, C.apronS);
  p.hline(9, 25, 33 + u, C.apronS);

  // left arm, sleeve rolled to the elbow
  p.rect(5, 24 + u, 4, 6, C.shirt);
  p.hline(5, 8, 29 + u, C.shirtL);
  p.rect(5, 30 + u, 4, 8, C.skin);
  p.vline(8, 30 + u, 37 + u, C.skinS);
  p.rect(5, 38 + u, 4, 2, C.skin);
  // right arm holding a ladle
  p.rect(26, 24 + u, 4, 6, C.shirt);
  p.hline(26, 29, 29 + u, C.shirtL);
  p.rect(26, 30 + u, 4, 5, C.skin);
  p.vline(29, 30 + u, 34 + u, C.skinS);
  const ly = f % 2 ? 2 : 0;
  p.line(28, 35 + ly, 31, 22 + ly, C.ladleD);
  p.ell(31, 20 + ly, 2, 1, C.ladle);
  p.rect(26, 34 + u, 4, 2, C.skin);

  // head
  p.rect(14, 20 + u, 6, 3, C.skin);
  p.hline(14, 19, 22 + u, C.skinS);
  p.ell(17, 9 + u, 7, 6, C.hair);
  [[12, 3], [15, 2], [18, 2], [21, 3], [23, 5]].forEach(([x, y]) => p.set(x, y + u, C.hair));
  p.set(14, 4 + u, C.hairL);
  p.set(15, 3 + u, C.hairL);
  p.ell(17, 14 + u, 6, 6, C.skin);
  p.hline(10, 24, 8 + u, C.band, 1);
  p.hline(10, 24, 9 + u, C.band, 1);
  [[9, 9], [8, 10], [9, 11], [7, 11]].forEach(([x, y]) => p.set(x, y + u, C.band, 1));
  p.hline(13, 15, 11 + u, C.hair);
  p.hline(19, 21, 11 + u, C.hair);
  p.vline(14, 12 + u, 13 + u, C.eye);
  p.vline(20, 12 + u, 13 + u, C.eye);
  p.set(17, 15 + u, C.skinS);
  p.set(17, 14 + u, C.skinS);
  [[14, 17], [15, 18], [16, 18], [17, 18], [18, 18], [19, 17]].forEach(([x, y]) => p.set(x, y + u, C.skinD));
  p.swap(21, 12 + u, 23, 19 + u, C.skin, C.skinS);
  p.set(11, 13 + u, C.skinS);
  return finish(p, { rimR: "#ffb03a", r: 0.32 });
}

/* ------------------------------------------------------------------ */
/* Kid gamer with a handheld console and headphones                    */
/* ------------------------------------------------------------------ */
function kid(f) {
  const p = new Pix(26, 40);
  const C = {
    cap: "#e0304a", capD: "#a01e34", hair: "#3a2416", skin: "#ecb48c", skinS: "#c08860", skinD: "#8a5a3a", eye: "#1a1020",
    band: "#2a2e48", cup: "#4a4e70", cyan: "#3fe8ff", hood: "#ffcf3f", hoodS: "#d8992a", hoodL: "#ffe68a", string: "#ffffff",
    con: "#7a3ac8", conD: "#4a1e88", scr: f % 2 ? "#7dff6a" : "#3fe8ff", red: "#ff3f6a", yel: "#fff06a",
    shorts: "#2a3a6a", sock: "#f2f2f2", shoe: "#ff3f6a", sole: "#ffffff",
  };
  p.rect(7, 35, 4, 1, C.skin);
  p.rect(15, 35, 4, 1, C.skin);
  p.rect(7, 36, 4, 1, C.sock);
  p.rect(15, 36, 4, 1, C.sock);
  p.rect(6, 37, 6, 1, C.shoe);
  p.rect(14, 37, 6, 1, C.shoe);
  p.hline(6, 11, 38, C.sole);
  p.hline(14, 19, 38, C.sole);
  p.rect(6, 31, 14, 4, C.shorts);
  p.vline(13, 33, 34, OUT);

  for (let y = 17; y <= 30; y += 1) {
    p.hline(5, 20, y, C.hood);
    p.set(5, y, C.hoodL);
    p.set(20, y, C.hoodS);
    p.set(19, y, C.hoodS);
  }
  p.hline(5, 20, 30, C.hoodS);
  p.hline(8, 17, 28, C.hoodS);
  p.vline(11, 18, 21, C.string);
  p.vline(15, 18, 21, C.string);
  // arms forward to the console
  p.rect(3, 18, 3, 7, C.hood);
  p.rect(20, 18, 3, 7, C.hood);
  p.vline(22, 18, 24, C.hoodS);
  p.rect(5, 24, 3, 3, C.skin);
  p.rect(18, 24, 3, 3, C.skin);
  p.rect(7, 23, 12, 5, C.con);
  p.hline(7, 18, 27, C.conD);
  p.rect(10, 24, 6, 3, C.scr, 1);
  p.set(8, 25, C.red, 1);
  p.set(17, 24, C.yel, 1);
  p.set(17, 26, C.yel, 1);
  p.set(f % 2 ? 8 : 9, 24, C.skin);

  // headphones around the neck
  p.hline(7, 18, 16, C.band);
  p.ell(7, 17, 1, 1, C.cup);
  p.ell(18, 17, 1, 1, C.cup);
  p.set(7, 17, C.cyan, 1);
  p.set(18, 17, C.cyan, 1);
  // head with a backwards cap
  p.ell(13, 7, 6, 4, C.cap);
  p.ell(12, 5, 3, 2, C.capD, 0, C.cap);
  p.ell(13, 10, 5, 5, C.skin);
  p.hline(11, 15, 5, C.hair);
  [[7, 8], [19, 8], [7, 9], [19, 9], [8, 6], [18, 6]].forEach(([x, y]) => p.set(x, y, C.hair));
  p.vline(11, 10, 11, C.eye);
  p.vline(15, 10, 11, C.eye);
  p.set(11, 9, C.hair);
  p.set(15, 9, C.hair);
  p.set(13, 13, C.skinD);
  p.set(13, 14, C.skinD);
  p.swap(16, 9, 18, 15, C.skin, C.skinS);
  p.set(f % 2 ? 22 : 21, 4, C.cyan, 1);
  return finish(p, { rimR: "#ff3fa6", r: 0.3 });
}

/* ------------------------------------------------------------------ */
/* Commuter under a clear umbrella with a neon rim                     */
/* ------------------------------------------------------------------ */
function umbrella(f) {
  const p = new Pix(46, 64);
  const C = {
    rim: "#3fe8ff", rib: "#9fd8ff", drop: "#cfe8ff", tip: "#2a2e48", shaft: "#8a92b0",
    hair: "#ece6f4", hairS: "#b8b0d0", skin: "#c88a64", skinS: "#9a6448", eye: "#1a1020", mask: "#141420", led: "#ff3fa6",
    coat: "#2c3352", coatL: "#434c78", coatD: "#1a1f36", belt: "#0e1020", buckle: "#c8ccd8", pants: "#14141e", boot: "#0a0a12", bootL: "#3a3a4a",
  };
  // canopy: rim and ribs only, so it reads as clear plastic
  const cx = 25;
  const apex = [cx, 3];
  const ribs = [6, 12, 19, 25, 31, 38, 44].map((x) => [x, 15 - Math.round(Math.abs(x - cx) / 9)]);
  ribs.forEach(([x, y]) => p.line(apex[0], apex[1], x, y, C.rib));
  for (let i = 0; i < ribs.length - 1; i += 1) {
    const [x0, y0] = ribs[i];
    const [x1, y1] = ribs[i + 1];
    for (let x = x0; x <= x1; x += 1) {
      const k = (x - x0) / (x1 - x0);
      const sag = Math.round(Math.sin(k * Math.PI) * 1.4);
      p.set(x, Math.round(y0 + (y1 - y0) * k) - sag, C.rim, 1);
    }
  }
  p.set(cx, 2, C.tip);
  p.set(cx, 1, C.tip);
  [[15, 9], [30, 7], [21, 11], [36, 11], [11, 12]].forEach(([x, y]) => p.set(x, y, C.drop));
  p.set(8, 16 + (f % 2) * 2, C.drop);
  p.vline(cx, 4, 36, C.shaft);

  // boots and legs
  p.rect(16, 52, 4, 5, C.pants);
  p.rect(22, 52, 4, 5, C.pants);
  p.rect(15, 57, 6, 5, C.boot);
  p.rect(21, 57, 6, 5, C.boot);
  p.hline(15, 20, 57, C.bootL);
  p.hline(21, 26, 57, C.bootL);
  // long coat
  for (let y = 30; y <= 51; y += 1) {
    const hw = Math.round(8 + ((y - 30) * 2) / 21);
    p.hline(21 - hw, 21 + hw, y, C.coat);
    p.set(21 - hw, y, C.coatL);
    p.set(22 - hw, y, C.coatL);
    p.set(21 + hw, y, C.coatD);
  }
  p.vline(21, 34, 51, C.coatD);
  p.hline(13, 29, 41, C.belt);
  p.rect(20, 41, 3, 1, C.buckle);
  [36, 39, 45].forEach((y) => p.set(19, y, C.buckle));
  p.rect(14, 29, 15, 3, C.coatD);
  p.hline(15, 27, 28, C.coat);
  // arms: left in a pocket, right holding the umbrella
  p.rect(11, 31, 3, 12, C.coat);
  p.vline(11, 31, 42, C.coatL);
  p.rect(27, 30, 3, 6, C.coat);
  p.rect(24, 34, 3, 3, C.skin);
  p.set(cx, 35, C.shaft);
  // head: white bob, LED face mask
  p.ell(21, 21, 6, 7, C.hair);
  p.ell(21, 23, 4, 5, C.skin);
  p.hline(16, 26, 16, C.hairS);
  p.hline(17, 25, 18, C.hair);
  p.set(19, 22, C.eye);
  p.set(23, 22, C.eye);
  p.rect(17, 24, 9, 4, C.mask);
  for (let x = 18; x <= 24; x += 1) if ((x + f) % 2 === 0) p.set(x, 25, C.led, 1);
  p.vline(15, 20, 27, C.hairS);
  p.vline(27, 20, 27, C.hairS);
  return finish(p, { rimR: "#3fe8ff", r: 0.3, rimL: "#ff3fa6", l: 0.22 });
}

/* ------------------------------------------------------------------ */
/* Commuter in a beanie, face lit by a phone                           */
/* ------------------------------------------------------------------ */
function phone(f) {
  const p = new Pix(32, 56);
  const lit = f % 2 ? "#bfe6f2" : "#a8d8ea";
  const C = {
    beanie: "#3a3a5e", beanieL: "#5a5a8a", stripe: "#ffcf3f", hair: "#1a1420", skin: "#c88a64", skinS: "#9a6448", eye: "#1a1020",
    scarf: "#ffcf3f", scarfS: "#c89a1e", coat: "#3a4a5a", coatL: "#56687c", coatD: "#26323e", pants: "#1a1a26", shoe: "#2a2a36", phone: "#9ff0ff",
  };
  p.rect(10, 44, 5, 7, C.pants);
  p.rect(17, 44, 5, 7, C.pants);
  p.rect(9, 51, 7, 2, C.shoe);
  p.rect(16, 51, 7, 2, C.shoe);
  for (let y = 22; y <= 44; y += 1) {
    const hw = Math.round(8 + ((y - 22) * 1) / 22);
    p.hline(16 - hw, 16 + hw, y, C.coat);
    p.set(16 - hw, y, C.coatL);
    p.set(16 + hw, y, C.coatD);
  }
  p.vline(16, 26, 44, C.coatD);
  [30, 34, 38].forEach((y) => p.set(14, y, C.coatL));
  p.rect(10, 20, 13, 3, C.scarf);
  p.hline(10, 22, 22, C.scarfS);
  p.rect(19, 23, 2, 6, C.scarf);
  // arm raised holding a phone
  p.rect(5, 23, 3, 13, C.coat);
  p.vline(5, 23, 35, C.coatL);
  p.rect(24, 23, 3, 6, C.coat);
  p.line(24, 29, 21, 24, C.coat);
  p.rect(19, 23, 3, 3, C.skin);
  p.rect(20, 19, 3, 5, C.phone, 1);
  // head
  p.ell(16, 12, 6, 7, C.skin);
  p.ell(16, 7, 7, 4, C.beanie);
  p.hline(9, 23, 9, C.stripe);
  p.hline(9, 23, 10, C.beanieL);
  p.set(16, 2, C.beanieL);
  p.set(15, 2, C.beanieL);
  p.vline(9, 11, 15, C.hair);
  p.vline(23, 11, 15, C.hair);
  p.vline(14, 13, 14, C.eye);
  p.vline(19, 13, 14, C.eye);
  p.swap(17, 11, 22, 18, C.skin, lit);
  p.swap(10, 15, 13, 18, C.skin, C.skinS);
  p.hline(15, 17, 17, C.skinS);
  return finish(p, { rimR: "#9ff0ff", r: 0.28 });
}

/* ------------------------------------------------------------------ */
/* Maintenance robot: screen face, blinking eyes, treads               */
/* ------------------------------------------------------------------ */
function robot(f) {
  const p = new Pix(30, 36);
  const C = { metal: "#8a92b0", metalL: "#c8cee4", metalD: "#4e5470", dark: "#141828", eye: "#3fe8ff", ant: "#ff3f6a", yel: "#ffcf3f", grn: "#5dff8a", tread: "#22263a" };
  p.rect(7, 29, 16, 5, C.tread);
  [9, 13, 17, 21].forEach((x) => p.set(x, 31, C.metalL));
  for (let x = 7; x <= 22; x += 1) if ((x + f) % 3 === 0) p.set(x, 29, C.metalD);
  p.rect(7, 17, 16, 12, C.metal);
  p.vline(7, 17, 28, C.metalL);
  p.vline(8, 17, 28, C.metalL);
  p.vline(22, 17, 28, C.metalD);
  p.rect(10, 19, 10, 5, C.dark);
  p.set(11, 20, C.grn, 1);
  p.set(13, 20, f % 2 ? C.yel : C.dark, f % 2);
  p.set(15, 20, C.ant, f % 4 < 2 ? 1 : 0);
  p.hline(11, 18, 22, C.eye, 1);
  for (let x = 7; x <= 22; x += 1) p.set(x, 26, x % 2 ? C.yel : C.dark);
  for (let x = 7; x <= 22; x += 1) p.set(x, 27, x % 2 ? C.dark : C.yel);
  // arms with claws
  p.rect(3, 18, 3, 8, C.metal);
  p.rect(24, 18, 3, 8, C.metal);
  p.vline(26, 18, 25, C.metalD);
  [[3, 26], [5, 26], [3, 27], [5, 27], [24, 26], [26, 26], [24, 27], [26, 27]].forEach(([x, y]) => p.set(x, y, C.metalD));
  p.rect(12, 15, 6, 2, C.metalD);
  // dome head
  p.ell(15, 9, 8, 6, C.metal);
  p.ell(12, 6, 3, 2, C.metalL, 0, C.metal);
  p.rect(9, 7, 13, 6, C.dark);
  if (f === 3) {
    p.hline(11, 13, 10, C.eye, 1);
    p.hline(17, 19, 10, C.eye, 1);
  } else {
    p.rect(11, 8, 3, 3, C.eye, 1);
    p.rect(17, 8, 3, 3, C.eye, 1);
    p.set(11, 8, "#d8ffff", 1);
    p.set(17, 8, "#d8ffff", 1);
  }
  p.vline(15, 1, 3, C.metalD);
  p.set(15, 0, C.ant, f % 2 ? 1 : 0);
  p.set(6, 9, C.metalD);
  p.set(24, 9, C.metalD);
  return finish(p, { rimR: "#3fe8ff", r: 0.3 });
}

/* ------------------------------------------------------------------ */
/* Black cat with glowing eyes and a flicking tail                     */
/* ------------------------------------------------------------------ */
function cat(f) {
  const p = new Pix(20, 16);
  const C = { fur: "#262436", furL: "#3c3854", eye: "#7dff6a", nose: "#ff7ab0" };
  p.ell(9, 11, 5, 4, C.fur);
  p.ell(7, 10, 2, 2, C.furL, 0, C.fur);
  p.ell(9, 5, 4, 3, C.fur);
  [[5, 1], [5, 2], [6, 2], [13, 1], [13, 2], [12, 2]].forEach(([x, y]) => p.set(x, y, C.fur));
  if (f === 2) {
    p.hline(7, 8, 5, C.furL);
    p.hline(10, 11, 5, C.furL);
  } else {
    p.set(7, 5, C.eye, 1);
    p.set(11, 5, C.eye, 1);
  }
  p.set(9, 6, C.nose);
  const tail = f % 2 ? [[14, 13], [15, 12], [16, 11], [16, 10], [17, 9], [17, 8]] : [[14, 13], [15, 13], [16, 12], [17, 11], [18, 10], [18, 9]];
  tail.forEach(([x, y]) => p.set(x, y, C.fur));
  return finish(p, { rimR: "#ff3fa6", r: 0.35, rimL: null });
}

/* ------------------------------------------------------------------ */
/* Patrol drone with spinning rotors                                   */
/* ------------------------------------------------------------------ */
function drone(f) {
  const p = new Pix(24, 12);
  const C = { body: "#2a2e48", bodyL: "#4a5070", arm: "#5a6080", rotor: "#b8c0dc", eye: "#ff3f6a", cyan: "#3fe8ff" };
  p.rect(8, 4, 8, 4, C.body);
  p.hline(8, 15, 4, C.bodyL);
  p.rect(11, 6, 2, 1, C.eye, 1);
  p.hline(2, 21, 3, C.arm);
  if (f % 2) {
    p.hline(0, 5, 1, C.rotor);
    p.hline(18, 23, 1, C.rotor);
  } else {
    p.hline(1, 4, 1, C.rotor);
    p.hline(19, 22, 1, C.rotor);
    p.set(2, 0, C.rotor);
    p.set(21, 2, C.rotor);
  }
  p.vline(3, 2, 3, C.arm);
  p.vline(20, 2, 3, C.arm);
  p.hline(8, 9, 9, C.arm);
  p.hline(14, 15, 9, C.arm);
  p.set(9, 8, C.arm);
  p.set(14, 8, C.arm);
  p.set(16, 7, C.cyan, 1);
  return finish(p, { rimR: null, rimL: "#3fe8ff", l: 0.3 });
}

/* ------------------------------------------------------------------ */
/* SOC operator seen from behind, in a chair, wearing a headset        */
/* ------------------------------------------------------------------ */
const OPERATOR_LOOKS = [
  { hair: "#1b1426", hoodie: "#3d2a80", hoodieD: "#261a56", skin: "#c88a64" },
  { hair: "#e8b04a", hoodie: "#1f5a6a", hoodieD: "#123a46", skin: "#e8b496" },
  { hair: "#5a2a1a", hoodie: "#5a2a4a", hoodieD: "#3a1a30", skin: "#8a5a3c" },
  { hair: "#c8c8d8", hoodie: "#2a3a2a", hoodieD: "#1a261a", skin: "#d8a080" },
];

function operator(f, look = 0) {
  const L = OPERATOR_LOOKS[look % OPERATOR_LOOKS.length];
  const p = new Pix(34, 42);
  const C = { chair: "#14162a", chairL: "#262a48", stripe: "#3fe8ff", band: "#2a2e48", cup: "#3a3e5a", led: look % 2 ? "#ff3fa6" : "#5dff8a" };
  const tilt = f === 3 ? 1 : 0;
  const le = f === 1 ? 1 : 0; // elbows shift as they type
  const re = f === 2 ? 1 : 0;
  // chair back
  p.rect(9, 22, 16, 16, C.chair);
  p.vline(9, 23, 37, C.chairL);
  p.rect(16, 24, 2, 12, C.stripe, 1);
  p.rect(15, 38, 4, 2, C.chairL);
  p.hline(10, 24, 40, C.chairL);
  // shoulders, elbows out on the desk
  p.rect(6, 18, 22, 6, L.hoodie);
  p.rect(3 + le, 20 - le, 4, 8, L.hoodie);
  p.rect(27 - re, 20 - re, 4, 8, L.hoodie);
  p.vline(30 - re, 20 - re, 27 - re, L.hoodieD);
  p.rect(4 + le, 27 - le, 2, 2, L.skin);
  p.rect(28 - re, 27 - re, 2, 2, L.skin);
  p.hline(6, 27, 23, L.hoodieD);
  p.ell(17, 17, 6, 2, L.hoodieD);
  // back of the head and a headset
  p.ell(17 + tilt, 10, 6, 7, L.hair);
  p.ell(15 + tilt, 7, 3, 3, mix(L.hair, "#ffffff", 0.18), 0, L.hair);
  p.set(10 + tilt, 12, L.skin);
  p.set(24 + tilt, 12, L.skin);
  p.line(11 + tilt, 9, 14 + tilt, 3, C.band);
  p.line(23 + tilt, 9, 20 + tilt, 3, C.band);
  p.hline(14 + tilt, 20 + tilt, 3, C.band);
  p.rect(9 + tilt, 9, 3, 4, C.cup);
  p.rect(23 + tilt, 9, 3, 4, C.cup);
  p.set(9 + tilt, 10, C.led, f === 3 ? 0 : 1);
  p.set(25 + tilt, 10, C.led, f === 3 ? 0 : 1);
  return finish(p, { rimR: "#3fe8ff", r: 0.35, rimL: "#3fe8ff", l: 0.35 });
}

/* ------------------------------------------------------------------ */
/* Shift lead, standing, seen from behind, pointing at the video wall  */
/* ------------------------------------------------------------------ */
function lead(f) {
  const p = new Pix(32, 58);
  const C = {
    hair: "#2a1a14", hairL: "#4a3024", skin: "#b07850", jacket: "#2a2e52", jacketL: "#3e4478", jacketD: "#1a1d38",
    stripe: "#ff3fa6", pants: "#181a28", shoe: "#0c0c14", tablet: "#3fe8ff", badge: "#ffcf3f",
  };
  const up = f % 2; // pointing arm moves a little
  p.rect(10, 40, 5, 13, C.pants);
  p.rect(17, 40, 5, 13, C.pants);
  p.vline(14, 41, 52, "#10111c");
  p.rect(9, 53, 7, 3, C.shoe);
  p.rect(16, 53, 7, 3, C.shoe);
  for (let y = 21; y <= 40; y += 1) {
    const hw = Math.round(8 - ((y - 21) * 1.5) / 19);
    p.hline(16 - hw, 16 + hw, y, C.jacket);
    p.set(16 - hw, y, C.jacketL);
    p.set(16 + hw, y, C.jacketD);
  }
  p.vline(16, 23, 40, C.jacketD);
  p.hline(9, 23, 31, C.stripe, 1);
  // left arm down holding a glowing tablet
  p.rect(5, 22, 3, 13, C.jacket);
  p.vline(5, 22, 34, C.jacketL);
  p.rect(5, 35, 3, 2, C.skin);
  p.rect(2, 33, 4, 6, C.tablet, 1);
  // right arm raised, pointing up and right
  p.line(24, 23, 28, 16 - up, C.jacket);
  p.line(25, 23, 29, 16 - up, C.jacket);
  p.line(24, 24, 28, 17 - up, C.jacketD);
  p.line(28, 15 - up, 30, 10 - up, C.jacket);
  p.line(29, 15 - up, 31, 10 - up, C.jacket);
  p.rect(30, 7 - up, 2, 3, C.skin);
  // head from behind
  p.rect(13, 18, 6, 3, C.skin);
  p.ell(16, 11, 6, 7, C.hair);
  p.ell(14, 7, 3, 3, C.hairL, 0, C.hair);
  p.set(10, 12, C.skin);
  p.set(22, 12, C.skin);
  p.rect(20, 25, 2, 3, C.badge);
  return finish(p, { rimR: "#3fe8ff", r: 0.4, rimL: "#ff3fa6", l: 0.3 });
}

/* ------------------------------------------------------------------ */
/* Analyst walking the aisle (side view, 4-frame walk cycle)           */
/* ------------------------------------------------------------------ */
const WALKER_LOOKS = [
  { hair: "#1a1420", top: "#1f5a6a", topL: "#2f7a8e", topD: "#123a46", skin: "#d8a080", item: "coffee" },
  { hair: "#c86a3a", top: "#4a2a5e", topL: "#6a3e86", topD: "#2e1a3c", skin: "#8a5a3c", item: "tablet" },
];

function walker(f, look) {
  const L = WALKER_LOOKS[look];
  const p = new Pix(26, 56);
  const C = { pants: "#1a1c2c", pantsD: "#10111c", shoe: "#e8e8f2", sole: "#3fe8ff", eye: "#1a1020", cup: "#f0e8dc", lid: "#3a2a20", tablet: "#3fe8ff" };
  // legs: stride depends on frame
  const strides = [[-3, 3], [-1, 1], [3, -3], [1, -1]];
  const [a, b] = strides[f];
  const leg = (dx, col) => {
    p.line(12, 37, 12 + dx, 51, col);
    p.line(13, 37, 13 + dx, 51, col);
    p.line(14, 37, 14 + dx, 51, col);
    p.rect(11 + dx, 52, 6, 2, C.shoe);
    p.hline(11 + dx, 16 + dx, 54, C.sole, 1);
  };
  leg(b, C.pantsD);
  leg(a, C.pants);
  const bob = f % 2 ? 0 : 1;
  // torso
  p.rect(9, 21 + bob, 9, 17, L.top);
  p.vline(9, 21 + bob, 37, L.topL);
  p.vline(17, 21 + bob, 37, L.topD);
  p.hline(9, 17, 37, L.topD);
  // back arm swings opposite the front leg
  const swing = [2, 1, -2, -1][f];
  p.line(12, 23 + bob, 12 - swing, 34 + bob, L.topD);
  p.line(13, 23 + bob, 13 - swing, 34 + bob, L.topD);
  // front arm bent, holding the item out in front
  p.rect(14, 23 + bob, 3, 7, L.top);
  p.rect(14, 29 + bob, 6, 3, L.top);
  p.rect(20, 29 + bob, 2, 3, L.skin);
  if (L.item === "coffee") {
    p.rect(21, 26 + bob, 3, 5, C.cup);
    p.hline(21, 23, 25 + bob, C.lid);
  } else {
    p.rect(21, 24 + bob, 2, 7, C.tablet, 1);
  }
  // head in profile, facing right
  p.rect(12, 18 + bob, 4, 3, L.skin);
  p.ell(14, 11 + bob, 5, 6, L.skin);
  p.ell(11, 9 + bob, 4, 4, L.hair, 0, L.skin);
  p.hline(10, 17, 5 + bob, L.hair);
  p.hline(10, 18, 6 + bob, L.hair);
  p.set(14, 12 + bob, mix(L.skin, "#000000", 0.25));
  p.set(17, 11 + bob, C.eye);
  p.set(19, 13 + bob, L.skin);
  p.set(17, 15 + bob, mix(L.skin, "#000000", 0.3));
  return finish(p, { rimR: "#3fe8ff", r: 0.35, rimL: "#ff3fa6", l: 0.25 });
}

/* ------------------------------------------------------------------ */
/* The netrunner in profile, walking (used on the experience train)    */
/* ------------------------------------------------------------------ */
function runner(f) {
  const p = new Pix(30, 56);
  const C = {
    hood: "#3d2a80", hoodL: "#5b45b8", hoodD: "#261a56", pink: "#ff3fa6", skin: "#e6ac84", skinS: "#b57a58",
    visor: "#2fd8ff", visorL: "#d8ffff", pants: "#232a44", pantsD: "#161a2c", shoe: "#e8e8f2", sole: "#2fd8ff",
    metal: "#8a92b0", metalD: "#4a5070", pack: "#141628", packL: "#2a2e4a",
  };
  const strides = [[-4, 4], [-1, 1], [4, -4], [1, -1]];
  const [a, b] = strides[f];
  const bob = f % 2 ? 0 : 1;
  const leg = (dx, col, colD) => {
    for (let k = 0; k < 3; k += 1) p.line(13 + k, 38, 13 + k + dx, 50, k === 2 ? colD : col);
    p.rect(12 + dx, 51, 7, 2, C.shoe);
    p.hline(12 + dx, 18 + dx, 53, C.sole, 1);
  };
  leg(b, C.pantsD, C.pantsD);
  leg(a, C.pants, C.pantsD);
  // backpack
  p.rect(6, 22 + bob, 5, 12, C.pack);
  p.vline(6, 23 + bob, 33 + bob, C.packL);
  p.set(8, 25 + bob, C.pink, 1);
  // torso
  p.rect(10, 21 + bob, 10, 18, C.hood);
  p.vline(10, 21 + bob, 38, C.hoodD);
  p.vline(19, 21 + bob, 38, C.hoodL);
  p.vline(18, 22 + bob, 37, C.pink, 1);
  p.hline(10, 19, 38, C.hoodD);
  // back arm
  const swing = [3, 1, -3, -1][f];
  p.line(13, 23 + bob, 13 - swing, 34 + bob, C.hoodD);
  p.line(14, 23 + bob, 14 - swing, 34 + bob, C.hoodD);
  // front arm: cybernetic forearm
  p.line(16, 23 + bob, 16 + swing, 30 + bob, C.hood);
  p.line(17, 23 + bob, 17 + swing, 30 + bob, C.hood);
  p.line(16 + swing, 31 + bob, 17 + swing * 1.4, 36 + bob, C.metal);
  p.line(17 + swing, 31 + bob, 18 + swing * 1.4, 36 + bob, C.metalD);
  // hood and face in profile, facing right
  p.ell(15, 11 + bob, 7, 8, C.hood);
  p.ell(12, 8 + bob, 3, 3, C.hoodL, 0, C.hood);
  p.ell(18, 13 + bob, 4, 5, C.skin);
  p.swap(14, 8 + bob, 22, 20 + bob, C.hood, C.hood);
  for (let x = 16; x <= 22; x += 1) {
    for (let y = 11; y <= 12; y += 1) if (p.get(x, y + bob) === C.skin) p.set(x, y + bob, C.visor, 1);
  }
  p.set(21, 11 + bob, C.visorL, 1);
  p.swap(15, 15 + bob, 17, 18 + bob, C.skin, C.skinS);
  p.line(13, 19 + bob, 15, 21 + bob, C.pink, 1);
  return finish(p);
}

/* The netrunner walking in profile (facing right; flip for left), phone held
   up in the cyber hand, its screen lighting the visor. Pairs with the
   first-person phone walk at the end of the page. */
function phoneWalker(f) {
  const p = new Pix(30, 56);
  const C = {
    hood: "#3d2a80", hoodL: "#5b45b8", hoodD: "#261a56", pink: "#ff3fa6", skin: "#e6ac84", skinS: "#b57a58", skinL: "#cfe6f0",
    visor: "#2fd8ff", visorL: "#d8ffff", pants: "#232a44", pantsL: "#36406a", pantsD: "#161a2c", shoe: "#e8e8f2", sole: "#2fd8ff",
    metal: "#8a92b0", metalL: "#d0d6ea", metalD: "#4a5070", pack: "#141628", packL: "#2a2e4a", phone: "#0e1020", screen: "#7ff4ff",
  };
  // a relaxed walk: smaller strides than the runner, head bobbing on each step
  const strides = [[-3, 3], [-1, 1], [3, -3], [1, -1]];
  const [a, b] = strides[f];
  const bob = f % 2 ? 0 : 1;
  const leg = (dx, col, colD) => {
    for (let k = 0; k < 3; k += 1) p.line(13 + k, 38, 13 + k + dx, 50, k === 2 ? colD : col);
    p.rect(12 + dx, 51, 7, 2, C.shoe);
    p.hline(12 + dx, 18 + dx, 53, C.sole, 1);
  };
  leg(b, C.pantsD, C.pantsD);
  leg(a, C.pants, C.pantsD);
  // backpack with a status light
  p.rect(6, 22 + bob, 5, 12, C.pack);
  p.vline(6, 23 + bob, 33 + bob, C.packL);
  p.set(8, 25 + bob, C.pink, 1);
  p.set(8, 28 + bob, C.visor, 1);
  // torso
  p.rect(10, 21 + bob, 10, 18, C.hood);
  p.vline(10, 21 + bob, 38, C.hoodD);
  p.vline(19, 21 + bob, 38, C.hoodL);
  p.vline(18, 22 + bob, 37, C.pink, 1);
  p.hline(10, 19, 38, C.hoodD);
  p.hline(10, 19, 39, C.pantsD);
  // back arm swings with the step
  const swing = [2, 1, -2, -1][f];
  p.line(12, 23 + bob, 12 - swing, 34 + bob, C.hoodD);
  p.line(13, 23 + bob, 13 - swing, 34 + bob, C.hoodD);
  p.rect(11 - swing, 35 + bob, 2, 2, C.skinS);
  // front arm: elbow tucked in, cyber forearm raised, phone up at face height
  p.line(16, 23 + bob, 19, 29 + bob, C.hood);
  p.line(17, 23 + bob, 20, 29 + bob, C.hood);
  p.line(19, 30 + bob, 22, 24 + bob, C.metal);
  p.line(20, 30 + bob, 23, 24 + bob, C.metalD);
  p.set(21, 27 + bob, C.pink, 1);
  p.rect(22, 22 + bob, 2, 2, C.metalL);
  // the phone, screen facing the face
  p.rect(23, 16 + bob, 2, 8, C.phone);
  p.vline(23, 17 + bob, 22 + bob, C.screen, 1);
  // hood and face in profile, chin down toward the phone
  p.ell(15, 12 + bob, 7, 8, C.hood);
  p.ell(12, 9 + bob, 3, 3, C.hoodL, 0, C.hood);
  p.ell(18, 14 + bob, 4, 5, C.skin);
  for (let x = 16; x <= 22; x += 1) {
    for (let y = 12; y <= 13; y += 1) if (p.get(x, y + bob) === C.skin) p.set(x, y + bob, C.visor, 1);
  }
  p.set(21, 12 + bob, C.visorL, 1);
  p.set(22, 13 + bob, C.visorL, 1);
  // screen light on the cheek and chin
  p.swap(19, 14 + bob, 22, 18 + bob, C.skin, C.skinL);
  p.swap(15, 16 + bob, 17, 19 + bob, C.skin, C.skinS);
  p.line(13, 20 + bob, 15, 22 + bob, C.pink, 1);
  return finish(p);
}

/* A small orange crab that lives at the forge. */
function crab(f) {
  const p = new Pix(24, 14);
  const C = { shell: "#e0582a", shellL: "#ff8a4a", shellD: "#a03a1a", eye: "#1a1020", white: "#ffffff" };
  const up = f % 2;
  p.ell(12, 9, 7, 3, C.shell);
  p.ell(10, 8, 3, 1, C.shellL, 0, C.shell);
  p.hline(6, 18, 12, C.shellD);
  [[5, 12], [7, 13], [17, 13], [19, 12]].forEach(([x, y]) => p.set(x, y, C.shellD));
  // claws wave
  p.rect(1, 4 - up, 3, 3, C.shell);
  p.rect(20, 4 - up, 3, 3, C.shell);
  p.set(4, 7 - up, C.shell);
  p.set(19, 7 - up, C.shell);
  p.vline(10, 4, 6, C.shellD);
  p.vline(14, 4, 6, C.shellD);
  p.set(10, 3, C.white);
  p.set(14, 3, C.white);
  p.set(10, 4, C.eye);
  p.set(14, 4, C.eye);
  return finish(p, { rimR: "#ffcf3f", r: 0.3, rimL: null });
}

/* A rubber duck, for the monitor bezel. Every SOC has one. */
function duck() {
  const p = new Pix(12, 11);
  const C = { y: "#ffd83f", yS: "#d8a81e", beak: "#ff8a2a", eye: "#1a1020" };
  p.ell(6, 7, 5, 3, C.y);
  p.ell(4, 3, 3, 3, C.y);
  p.hline(2, 10, 10, C.yS);
  p.set(4, 2, C.eye);
  p.hline(0, 1, 4, C.beak);
  p.set(1, 3, C.beak);
  return finish(p, { rimR: "#3fe8ff", r: 0.3, rimL: null });
}

const DEFS = {
  hacker: { draw: hacker, frames: 4, fps: 3.2 },
  vendor: { draw: vendor, frames: 2, fps: 2.2 },
  kid: { draw: kid, frames: 2, fps: 3 },
  umbrella: { draw: umbrella, frames: 2, fps: 2 },
  phone: { draw: phone, frames: 2, fps: 1.5 },
  robot: { draw: robot, frames: 4, fps: 2.5 },
  cat: { draw: cat, frames: 4, fps: 1.6 },
  drone: { draw: drone, frames: 2, fps: 14 },
  duck: { draw: duck, frames: 1, fps: 0 },
};
DEFS.lead = { draw: lead, frames: 2, fps: 0.8 };
DEFS.runner = { draw: runner, frames: 4, fps: 8 };
DEFS.phonewalk = { draw: phoneWalker, frames: 4, fps: 6 };
DEFS.crab = { draw: crab, frames: 2, fps: 2 };
WALKER_LOOKS.forEach((_, i) => {
  DEFS[`walker${i}`] = { draw: (f) => walker(f, i), frames: 4, fps: 6 };
});
OPERATOR_LOOKS.forEach((_, i) => {
  DEFS[`operator${i}`] = { draw: (f) => operator(f, i), frames: 4, fps: 5 };
});

export const CHARACTER_NAMES = Object.keys(DEFS);

/** Draw every frame of a character. Returns { w, h, frames: Pix[], fps }. */
export function drawCharacter(name) {
  const def = DEFS[name];
  if (!def) throw new Error(`Unknown character: ${name}`);
  const frames = Array.from({ length: def.frames }, (_, f) => def.draw(f));
  return { w: frames[0].w, h: frames[0].h, frames, fps: def.fps };
}
