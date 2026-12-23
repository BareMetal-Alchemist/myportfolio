// About: the front page of a holographic news feed, projected over the
// rooftop. Dark glass, neon type and a HUD-framed photo: masthead and
// headline first, then the photo, the story columns and the facts panel
// fill in as you scroll. A ticker runs along the bottom.
import profile from "../../../data/profile";
import { reading, DISPLAY, BODY, MONO } from "./holo";

const SERIF = BODY; // story text
const SANS = MONO; // labels
const INK = "#d6def2"; // body text
const RED = "#ff4d8d"; // labels and accents
const CYAN = "#3fe8ff";
const WHITE = "#ffffff";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Split "**bold** plain" into runs and wrap them to maxW. */
function richLines(g, text, maxW, size) {
  const fonts = { n: `400 ${size}px ${SERIF}`, b: `700 ${size}px ${SERIF}` };
  const words = [];
  text.split(/(\*\*[^*]+\*\*)/).forEach((part) => {
    const bold = part.startsWith("**");
    const clean = bold ? part.slice(2, -2) : part;
    clean.split(" ").forEach((w, i, arr) => {
      if (w) words.push({ w, bold });
      else if (i > 0 && i < arr.length - 1) words.push({ w: "", bold });
    });
  });
  const lines = [];
  let line = [];
  let width = 0;
  const space = (() => {
    g.font = fonts.n;
    return g.measureText(" ").width;
  })();
  words.forEach((wd) => {
    if (!wd.w) return;
    g.font = wd.bold ? fonts.b : fonts.n;
    const ww = g.measureText(wd.w).width;
    if (width + ww > maxW && line.length) {
      lines.push(line);
      line = [];
      width = 0;
    }
    line.push({ ...wd, ww });
    width += ww + space;
  });
  if (line.length) lines.push(line);
  return { lines, fonts, space };
}

function plainLines(g, text, maxW) {
  const out = [];
  let line = "";
  text.split(" ").forEach((w) => {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > maxW && line) {
      out.push(line);
      line = w;
    } else line = next;
  });
  if (line) out.push(line);
  return out;
}

export default function aboutNews(K, X, Y) {
  const { THREE, T, box, neon, metal, updaters, sprite, light, NEON } = K;
  const PW = 14;
  const PH = 8.6;
  const PXU = 170;
  const W = Math.round(PW * PXU);
  const H = Math.round(PH * PXU);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const photo = new Image();
  let photoReady = false;
  photo.onload = () => {
    photoReady = true;
    last = -1;
  };
  photo.src = profile.portrait.src;

  const quote = (() => {
    const next = profile.intro[profile.intro.length - 1].text.replace(/\*\*/g, "");
    const parts = next.split(". ");
    return parts[parts.length - 1].replace(/\.$/, "") + ".";
  })();

  // p: 0..1, how much of the page has printed
  const draw = (p) => {
    const at = (a, b) => clamp((p - a) / (b - a), 0, 1);
    g.clearRect(0, 0, W, H);
    // dark glass: a deep gradient, a faint grid and scanlines
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "rgba(10, 18, 40, 0.985)");
    bg.addColorStop(0.55, "rgba(7, 9, 26, 0.985)");
    bg.addColorStop(1, "rgba(22, 8, 36, 0.985)");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(63, 232, 255, 0.045)";
    for (let x = 0; x < W; x += 56) g.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 56) g.fillRect(0, y, W, 1);
    g.fillStyle = "rgba(255, 255, 255, 0.025)";
    for (let y = 0; y < H; y += 5) g.fillRect(0, y, W, 2);
    // HUD corner brackets
    g.strokeStyle = CYAN;
    g.lineWidth = 6;
    [
      [24, 24, 1, 1],
      [W - 24, 24, -1, 1],
      [24, H - 24, 1, -1],
      [W - 24, H - 24, -1, -1],
    ].forEach(([x, y, sx, sy]) => {
      g.beginPath();
      g.moveTo(x, y + sy * 70);
      g.lineTo(x, y);
      g.lineTo(x + sx * 70, y);
      g.stroke();
    });

    // masthead: glowing wordmark, a LIVE badge and the edition line
    g.save();
    g.shadowColor = CYAN;
    g.shadowBlur = 28;
    const mg = g.createLinearGradient(60, 0, 1100, 0);
    mg.addColorStop(0, CYAN);
    mg.addColorStop(1, "#c58aff");
    g.fillStyle = mg;
    g.font = `800 112px ${DISPLAY}`;
    g.fillText("NEON DISPATCH", 60, 136);
    g.restore();
    const tagW = 150;
    g.fillStyle = RED;
    g.fillRect(W - 60 - tagW, 62, tagW, 56);
    g.fillStyle = WHITE;
    g.font = `700 32px ${MONO}`;
    g.textAlign = "center";
    g.fillText("● LIVE", W - 60 - tagW / 2, 101);
    g.textAlign = "left";
    const rule = g.createLinearGradient(60, 0, W - 60, 0);
    rule.addColorStop(0, CYAN);
    rule.addColorStop(0.6, "rgba(197, 138, 255, 0.8)");
    rule.addColorStop(1, "rgba(255, 77, 141, 0.2)");
    g.fillStyle = rule;
    g.fillRect(60, 162, W - 120, 4);
    g.fillStyle = "#8f9bc0";
    g.font = `500 28px ${MONO}`;
    g.fillText(`FEED 07 // ${profile.location.toUpperCase()} // SECURITY & TECHNOLOGY // SPECIAL EDITION: WHO'S WHO`, 60, 208);
    g.fillStyle = "rgba(63, 232, 255, 0.25)";
    g.fillRect(60, 226, W - 120, 2);

    // headline and deck
    const hA = at(0.06, 0.16);
    if (hA > 0) {
      g.globalAlpha = hA;
      g.fillStyle = WHITE;
      g.font = `700 82px ${DISPLAY}`;
      const head = `${profile.name}: ${profile.epithet.toLowerCase()}`;
      const hl = plainLines(g, head, W - 120);
      hl.slice(0, 2).forEach((l, k) => g.fillText(l, 60, 318 + k * 92));
      g.font = `400 36px ${BODY}`;
      g.fillStyle = "#9fdcff";
      const dy = 318 + Math.min(2, hl.length) * 92 - 30;
      plainLines(g, profile.summary, W - 120)
        .slice(0, 2)
        .forEach((l, k) => g.fillText(l, 60, dy + k * 50));
      g.globalAlpha = 1;
    }
    const bodyTop = 560;
    g.fillStyle = "rgba(63, 232, 255, 0.25)";
    g.fillRect(60, bodyTop - 24, W - 120, 2);

    // photo column
    const phA = at(0.16, 0.26);
    if (phA > 0) {
      g.globalAlpha = phA;
      const pw = 560;
      const ph = 700;
      g.fillStyle = "#101a30";
      g.fillRect(60, bodyTop, pw, ph);
      if (photoReady) {
        // cover-fit the portrait, with a cool holo tint and scanlines over it
        const r = Math.max(pw / photo.width, ph / photo.height);
        const sw = pw / r;
        const sh = ph / r;
        g.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, 60, bodyTop, pw, ph);
        const tint = g.createLinearGradient(0, bodyTop, 0, bodyTop + ph);
        tint.addColorStop(0, "rgba(63, 232, 255, 0.10)");
        tint.addColorStop(1, "rgba(197, 80, 255, 0.22)");
        g.fillStyle = tint;
        g.fillRect(60, bodyTop, pw, ph);
        g.fillStyle = "rgba(0, 0, 0, 0.16)";
        for (let y = bodyTop; y < bodyTop + ph; y += 6) g.fillRect(60, y, pw, 2);
      }
      g.strokeStyle = "rgba(63, 232, 255, 0.5)";
      g.lineWidth = 2;
      g.strokeRect(60, bodyTop, pw, ph);
      // targeting brackets and an ID tag on the photo
      g.strokeStyle = CYAN;
      g.lineWidth = 5;
      [
        [70, bodyTop + 10, 1, 1],
        [60 + pw - 10, bodyTop + 10, -1, 1],
        [70, bodyTop + ph - 10, 1, -1],
        [60 + pw - 10, bodyTop + ph - 10, -1, -1],
      ].forEach(([x, y, sx, sy]) => {
        g.beginPath();
        g.moveTo(x, y + sy * 44);
        g.lineTo(x, y);
        g.lineTo(x + sx * 44, y);
        g.stroke();
      });
      g.fillStyle = "rgba(7, 11, 28, 0.8)";
      g.fillRect(84, bodyTop + ph - 74, 300, 46);
      g.fillStyle = CYAN;
      g.font = `600 24px ${MONO}`;
      g.fillText("ID: VERIFIED ✓", 100, bodyTop + ph - 42);
      g.fillStyle = "#8f9bc0";
      g.font = `400 26px ${BODY}`;
      plainLines(g, `${profile.name}, photographed at California State University, Fullerton.`, pw)
        .slice(0, 2)
        .forEach((l, k) => g.fillText(l, 60, bodyTop + ph + 40 + k * 34));
      g.globalAlpha = 1;
    }

    // story: Now + Background in column A, Next + pull quote in column B
    const colA = { x: 680, w: 540 };
    const colB = { x: 1270, w: 540 };
    const beats = profile.intro;
    const story = (beat, col, y, a) => {
      if (a <= 0) return y;
      const size = 36;
      const lead = 48;
      const { lines, fonts, space } = richLines(g, beat.text, col.w, size);
      g.fillStyle = RED;
      g.font = `700 28px ${SANS}`;
      g.fillText(beat.label.toUpperCase(), col.x, y);
      y += 46;
      const n = Math.ceil(lines.length * a);
      lines.slice(0, n).forEach((line) => {
        let x = col.x;
        line.forEach((wd) => {
          g.font = wd.bold ? fonts.b : fonts.n;
          g.fillStyle = wd.bold ? WHITE : INK;
          g.fillText(wd.w, x, y);
          x += wd.ww + space;
        });
        y += lead;
      });
      return y + 26;
    };
    let ya = bodyTop + 30;
    if (beats[0]) ya = story(beats[0], colA, ya, at(0.26, 0.38));
    if (beats[1]) story(beats[1], colA, ya, at(0.38, 0.5));
    let yb = bodyTop + 30;
    if (beats[2]) yb = story(beats[2], colB, yb, at(0.5, 0.62));
    const qA = at(0.62, 0.7);
    if (qA > 0) {
      g.globalAlpha = qA;
      g.font = `700 44px ${DISPLAY}`;
      const ql = plainLines(g, `“${quote}”`, colB.w - 34);
      g.save();
      g.shadowColor = RED;
      g.shadowBlur = 20;
      g.fillStyle = RED;
      g.fillRect(colB.x, yb + 10, 6, ql.length * 56 + 20);
      g.restore();
      g.fillStyle = "#ffd3e4";
      ql.forEach((l, k) => g.fillText(l, colB.x + 30, yb + 62 + k * 56));
      g.globalAlpha = 1;
    }
    // column rules
    g.fillStyle = "rgba(63, 232, 255, 0.16)";
    g.fillRect(650, bodyTop, 2, H - bodyTop - 70);
    g.fillRect(1240, bodyTop, 2, H - bodyTop - 70);
    g.fillRect(1840, bodyTop, 2, H - bodyTop - 70);

    // facts box
    const fA = at(0.7, 0.8);
    if (fA > 0) {
      g.globalAlpha = fA;
      const fx = 1870;
      const fw = W - 60 - fx;
      g.fillStyle = "rgba(63, 232, 255, 0.06)";
      g.fillRect(fx, bodyTop, fw, H - bodyTop - 70);
      g.strokeStyle = "rgba(63, 232, 255, 0.35)";
      g.lineWidth = 2;
      g.strokeRect(fx, bodyTop, fw, H - bodyTop - 70);
      g.fillStyle = CYAN;
      g.fillRect(fx, bodyTop, fw, 64);
      g.fillStyle = "#06121f";
      g.font = `700 30px ${SANS}`;
      g.fillText("AT A GLANCE", fx + 22, bodyTop + 43);
      let y = bodyTop + 118;
      profile.facts.forEach((f) => {
        g.fillStyle = RED;
        g.font = `700 24px ${SANS}`;
        g.fillText(f.label.toUpperCase(), fx + 18, y);
        g.fillStyle = INK;
        g.font = `400 28px ${SERIF}`;
        const vl = plainLines(g, f.value, fw - 36);
        vl.forEach((l, k) => g.fillText(l, fx + 18, y + 40 + k * 36));
        y += 40 + vl.length * 36 + 34;
      });
      g.globalAlpha = 1;
    }
    tex.needsUpdate = true;
  };

  /* ----- the projection rig on the roof ----- */
  const cx = X;
  const cy = Y + 7.1;
  const cz = -9.3;
  const group = new THREE.Group();
  group.position.set(cx, cy, cz);
  group.rotation.x = -0.05;
  K.root.add(group);
  const pageMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  pageMat.color.setScalar(1.05); // the neon type just catches the bloom
  const page = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), pageMat);
  page.renderOrder = 4;
  group.add(page);
  // glowing frame and a scan bar sweeping down the page
  const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(NEON.cyan).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0 });
  [
    [PW + 0.2, 0.06, 0, PH / 2 + 0.05],
    [PW + 0.2, 0.06, 0, -PH / 2 - 0.05],
    [0.06, PH + 0.1, -PW / 2 - 0.07, 0],
    [0.06, PH + 0.1, PW / 2 + 0.07, 0],
  ].forEach(([w, h, x, y]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), edge);
    m.position.set(x, y, 0.01);
    group.add(m);
  });
  const scanMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(NEON.cyan).multiplyScalar(1.4), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(PW, 0.18), scanMat);
  scan.position.z = 0.02;
  group.add(scan);
  // ticker under the page
  const ticker = T.tickerTexture(["BREAKING", ...profile.focus.map((f) => f.toUpperCase()), profile.location.toUpperCase()], {
    colors: ["#ff4d8d", "#3fe8ff", "#7dff8a", "#ffb000", "#c58aff"],
  });
  ticker.texture.repeat.set(PW / 14 / 2.2, 1);
  const tickMat = K.screenMat(ticker.texture, 1.6);
  tickMat.transparent = true;
  const tick = new THREE.Mesh(new THREE.PlaneGeometry(PW, 0.42), tickMat);
  tick.position.set(0, -PH / 2 - 0.36, 0.01);
  // always legible: the roof hut and beams in front would otherwise clip it
  tickMat.depthTest = false;
  tick.renderOrder = 10;
  group.add(tick);
  // projector beams rising from two emitters on the roof
  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(NEON.cyan).multiplyScalar(1.2),
    transparent: true,
    opacity: 0,
    toneMapped: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  [-4.6, 4.6].forEach((dx) => {
    box(0.7, 0.35, 0.7, metal, cx + dx, Y, cz + 1.2);
    box(0.5, 0.05, 0.5, neon(NEON.cyan, 3), cx + dx, Y + 0.36, cz + 1.2, { cast: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 0.2, cy - PH / 2 - Y - 0.3, 16, 1, true), beamMat);
    beam.position.set(cx + dx, Y + (cy - PH / 2 - Y) / 2 + 0.2, cz + 0.9);
    K.root.add(beam);
  });
  light(cx, cy - 2, cz + 3, "#cfe8ff", 6, 12);
  // a press drone circling the story
  const drone = sprite("drone", cx + 7.8, cy + 2, cz + 1.5, { scale: 0.8 });

  let last = -1;
  let shown = 0;
  let printed = 0; // prints on its own once you're there; scrolling can run ahead
  draw(0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => (last = -1));
  updaters.push((t, dt) => {
    const r = reading(K, 1);
    const on = r && r.out < 0.7 && !r.compact;
    shown = clamp(shown + (on ? dt * 2.5 : -dt * 3), 0, 1);
    printed = on ? Math.min(1, printed + dt * 0.32) : 0;
    const p = on ? Math.min(1, Math.max(printed, 0.02 + r.d * 1.5)) : 0;
    const step = Math.round(p * 60);
    if (step !== last && shown > 0) {
      last = step;
      draw(step / 60);
    }
    const flick = shown < 1 ? (Math.sin(t * 50) > -0.3 ? 1 : 0.4) : 1;
    pageMat.opacity = shown * flick;
    edge.opacity = shown;
    tickMat.opacity = shown;
    beamMat.opacity = 0.07 * shown;
    scanMat.opacity = 0.18 * shown;
    group.scale.set(1, 0.4 + 0.6 * shown, 1);
    scan.position.y = PH / 2 - ((t * 0.35) % 1) * PH;
    ticker.texture.offset.x = (ticker.texture.offset.x + dt * (14 / ticker.width)) % 1;
    drone.position.x = cx + 7.6 + Math.sin(t * 0.5) * 0.6;
    drone.position.y = cy + 1.5 + Math.sin(t * 1.3) * 0.25;
  });
}
