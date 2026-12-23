import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { HorizontalTiltShiftShader } from "three/examples/jsm/shaders/HorizontalTiltShiftShader.js";
import { VerticalTiltShiftShader } from "three/examples/jsm/shaders/VerticalTiltShiftShader.js";
import { buildCity, CAMERAS, districtX } from "./world";
import { readTrack } from "./track";

/* The page background: an HD-2D cyberpunk city in three.js. Pixel sprites and
   pixel textures in a lit 3D world, with bloom, tilt-shift depth of field, a
   wet mirrored street and a colour grade. The camera follows the scroll from
   district to district. */

const POOL = 14; // point lights, reassigned each frame to the nearest neon

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAberration: { value: 0.0005 },
    uFlash: { value: 0 },
    uRain: { value: 0 },
    uAspect: { value: 1.6 },
  },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uAberration;
    uniform float uFlash; uniform float uRain; uniform float uAspect;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    // rain on the lens: sparse drops that bead, slide a little and refract.
    // xy: offset (in uv) to sample through the drop, z: rim amount
    vec3 drops(vec2 uv, float t, float scale, float seed) {
      vec2 g = uv * vec2(uAspect, 1.0) * scale;
      g.y += t * 0.08;
      vec2 id = floor(g);
      vec2 f = fract(g) - 0.5;
      float n = hash(id + seed);
      if (n < 0.86) return vec3(0.0);
      float life = fract(t * (0.08 + n * 0.06) + n * 13.0);
      vec2 p = vec2(hash(id + seed + 1.7) - 0.5, hash(id + seed + 4.3) - 0.5) * 0.5;
      p.y += life * life * 0.35; // drips down as it swells
      float r = 0.16 * smoothstep(0.0, 0.15, life) * (1.0 - smoothstep(0.75, 1.0, life));
      vec2 dd = (f - p) * vec2(1.0, 0.85);
      float len = length(dd);
      float m = smoothstep(r, r * 0.8, len);
      float rim = m * smoothstep(r * 0.5, r * 0.95, len);
      // a drop acts as a tiny lens: it shows a small, flipped view of the scene
      return vec3(-dd * 2.2 / (scale * vec2(uAspect, 1.0)) * m, rim);
    }
    void main() {
      vec2 d = vUv - 0.5;
      vec2 uv = vUv;
      float rim = 0.0;
      if (uRain > 0.01) {
        vec3 a = drops(vUv, uTime, 7.0, 0.0);
        vec3 b = drops(vUv, uTime * 0.8, 13.0, 9.0) * 0.6;
        uv += (a.xy + b.xy) * uRain;
        rim = (a.z + b.z) * uRain;
      }
      float ab = uAberration * length(d) * 2.0;
      vec4 c = texture2D(tDiffuse, uv);
      c.r = texture2D(tDiffuse, uv + d * ab * 4.0).r;
      c.b = texture2D(tDiffuse, uv - d * ab * 4.0).b;
      c.rgb = c.rgb * (1.0 - 0.1 * rim) + vec3(0.04, 0.05, 0.08) * rim;
      // split tone: cool shadows, warm-magenta highlights
      float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb += mix(vec3(0.0, 0.012, 0.03), vec3(0.03, -0.005, 0.02), smoothstep(0.1, 0.8, l));
      c.rgb = mix(vec3(l), c.rgb, 1.12);
      float v = smoothstep(0.95, 0.25, length(d * vec2(1.1, 1.0)));
      c.rgb *= mix(0.55, 1.0, v);
      float n = fract(sin(dot(vUv * vec2(1234.5, 987.6) + uTime, vec2(12.9898, 78.233))) * 43758.5453);
      c.rgb += (n - 0.5) * 0.02;
      // lightning: a cold flash, strongest in the sky
      c.rgb += vec3(0.55, 0.6, 0.95) * uFlash * (0.25 + 0.75 * smoothstep(0.3, 1.0, vUv.y)) * (1.0 - l * 0.6);
      gl_FragColor = c;
    }`,
};

const smoothstep = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export default function CityScene({ reduced, onReady }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    } catch {
      return undefined; // no WebGL: the CSS backdrop stays
    }
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const lowPower = mobile || (navigator.hardwareConcurrency || 8) <= 4;
    // sharper on capable desktops; the loop below drops it if frames run slow
    const prMax = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.5);
    let pr = prMax;
    renderer.setPixelRatio(pr);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const city = buildCity({ lowPower, mirrorSize: [Math.round((W() * pr) / 2), Math.round((H() * pr) / 2)] });
    const scene = new THREE.Scene();
    scene.background = city.sky;
    scene.fog = new THREE.Fog("#2a1440", 34, 150);
    scene.add(city.root, city.far);

    const hemi = new THREE.HemisphereLight("#6a58b0", "#140f22", 1.1);
    scene.add(hemi);
    const moon = new THREE.DirectionalLight("#9fb0ff", 1.1);
    moon.castShadow = true;
    moon.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
    Object.assign(moon.shadow.camera, { left: -24, right: 24, top: 20, bottom: -20, near: 1, far: 90 });
    moon.shadow.bias = -0.0008;
    moon.shadow.normalBias = 0.03;
    moon.shadow.radius = 2.5;
    scene.add(moon, moon.target);

    const pool = Array.from({ length: POOL }, () => {
      const l = new THREE.PointLight(0xffffff, 0, 10, 2);
      scene.add(l);
      return l;
    });

    const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 300);
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.4, 0.9);
    composer.addPass(bloom);
    const tiltBase = { h: 0, v: 0 };
    const hTilt = new ShaderPass(HorizontalTiltShiftShader);
    const vTilt = new ShaderPass(VerticalTiltShiftShader);
    composer.addPass(hTilt);
    composer.addPass(vTilt);
    const grade = new ShaderPass(GradeShader);
    composer.addPass(grade);
    composer.addPass(new OutputPass());

    // Framing: on wide screens the content column sits on the left, so the
    // camera pans left and each district's set piece lands on the right.
    const view = { shift: 0, back: 1 };
    const frame = () => {
      const w = W();
      const h = H();
      const aspect = w / h;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloom.resolution.set(Math.round(w / 2), Math.round(h / 2));
      camera.aspect = aspect;
      grade.uniforms.uAspect.value = aspect;
      // Framing is a continuous function of the aspect ratio, so resizing a
      // window (or rotating a tablet) glides between phone and desktop framing
      // instead of snapping between presets.
      // Landscape windows keep the horizontal field of view of the 16:9 design
      // (so scene text never runs off the sides; narrower windows just see
      // more sky and street); portrait phones ease toward a 50 degree lens.
      const HALF = Math.tan(THREE.MathUtils.degToRad(16)) * (16 / 9); // tan(half hfov)
      const fit = THREE.MathUtils.radToDeg(2 * Math.atan(HALF / aspect));
      const wide = smoothstep(1.0, 1.3, aspect); // content column on the left
      const tall = 1 - smoothstep(0.62, 0.95, aspect); // portrait phone
      camera.fov = Math.max(32, Math.min(58, fit)) * (1 - tall) + 50 * tall;
      view.back = 1 + 0.08 * tall;
      // pan by a fixed share of the visible width (wider than 16:9 sees more)
      view.shift = wide * 22 * Math.tan(THREE.MathUtils.degToRad(16)) * Math.max(aspect, 16 / 9) * 0.36;
      view.lift = tall;
      view.portrait = tall > 0.5;
      // phones (and narrow portrait windows) read the page's own cards; scenes keep their text off
      view.compact = aspect < 0.85 || w <= 1100; // matches Sections.css
      camera.updateProjectionMatrix();
      tiltBase.h = 3.2 / w;
      tiltBase.v = 3.2 / h;
      hTilt.uniforms.h.value = tiltBase.h;
      vTilt.uniforms.v.value = tiltBase.v;
      hTilt.uniforms.r.value = 0.5;
      vTilt.uniforms.r.value = 0.5;
      if (city.mirror) city.mirror.getRenderTarget().setSize(Math.round((w * pr) / 2), Math.round((h * pr) / 2));
    };
    frame();

    // camera rig
    const cur = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
    const want = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const input = { mx: 0, my: 0, smx: 0, smy: 0 };
    const onMove = (e) => {
      input.mx = (e.clientX / window.innerWidth) * 2 - 1;
      input.my = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // enter: how far through the walk-in a district with an `enter` pose is
    const pose = (district, drift, outPos, outTarget, enter = 1) => {
      const c = CAMERAS[district] || CAMERAS[0];
      const ox = districtX(district) + drift - view.shift * (c.lead ?? 1);
      outTarget.set(c.target[0] + ox, c.target[1], c.target[2]);
      outPos.set(c.pos[0] + ox, c.pos[1], c.pos[2]);
      if (c.enter && enter < 1) {
        const e = enter * enter * (3 - 2 * enter);
        outPos.set(c.enter.pos[0] + ox, c.enter.pos[1], c.enter.pos[2]).lerp(tmpE.set(c.pos[0] + ox, c.pos[1], c.pos[2]), e);
        outTarget.set(c.enter.target[0] + ox, c.enter.target[1], c.enter.target[2]).lerp(tmpE.set(c.target[0] + ox, c.target[1], c.target[2]), e);
      }
      // on phones the cards sit low, so every scene rides higher in the frame
      // (eased in with the aspect ratio, so rotating or resizing glides)
      const rise = (c.lift ?? 1.4) * view.lift;
      if (rise) {
        outTarget.y -= rise;
        outPos.y -= rise * 0.6;
      }
      if (view.back !== 1) outPos.sub(outTarget).multiplyScalar(view.back).add(outTarget);
    };
    const tA = new THREE.Vector3();
    const tmpE = new THREE.Vector3();
    const tB = new THREE.Vector3();
    const computeWant = () => {
      const tr = readTrack();
      // long districts pan through their items; others drift a little
      const pan = CAMERAS[tr.from] && CAMERAS[tr.from].pan;
      const fromDrift = pan ? (tr.cars > 1 ? (tr.car / (tr.cars - 1)) * pan : 0) : 3 * (tr.d - 0.5);
      const toDrift = CAMERAS[tr.to] && CAMERAS[tr.to].pan ? 0 : -1.5;
      // a walk-in district finishes entering over its first item
      const entered = tr.cars ? Math.min(1, tr.car >= 1 ? 1 : tr.hold * 1.6) : Math.min(1, tr.d * 4);
      pose(tr.from, fromDrift, tmpA, tA, entered);
      pose(tr.to, toDrift, tmpB, tB, 0);
      // the point in the world the page is "at" (the walking character follows it)
      want.focus = districtX(tr.from) + fromDrift + (districtX(tr.to) + toDrift - districtX(tr.from) - fromDrift) * tr.t;
      want.pos.copy(tmpA).lerp(tmpB, tr.t);
      want.target.copy(tA).lerp(tB, tr.t);
      // A little lift mid-glide so long moves read as a camera move, not a slide.
      want.pos.y += Math.sin(tr.t * Math.PI) * 1.5;
      // walking in first person (the contact walk): head bob, and the pointer looks around instead of swaying
      const walks = (i) => (CAMERAS[i] && CAMERAS[i].walk ? 1 : 0);
      want.walk = walks(tr.from) * (1 - tr.t) + walks(tr.to) * tr.t;
      // riding a moving district (the train): the camera rocks with it
      const rides = (i) => (CAMERAS[i] && CAMERAS[i].ride ? 1 : 0);
      want.ride = rides(tr.from) * (1 - tr.t) + rides(tr.to) * tr.t;
      // districts with text in the scene drop most of the depth-of-field blur
      // indoors (the shop; the classroom once you're through the doors): no weather
      const inside = (i, e) => (CAMERAS[i] && CAMERAS[i].indoor ? (CAMERAS[i].enter ? e : 1) : 0);
      want.indoor = inside(tr.from, entered) * (1 - tr.t) + inside(tr.to, 0) * tr.t;
      const sharps = (i) => (CAMERAS[i] && (CAMERAS[i].sharp || CAMERAS[i].ride) ? 1 : 0);
      want.sharp = sharps(tr.from) * (1 - tr.t) + sharps(tr.to) * tr.t;
      tr.portrait = !!view.compact; // scenes keep their text off on phones
      return tr;
    };
    computeWant();
    cur.pos.copy(want.pos);
    cur.target.copy(want.target);

    const order = city.lights.map((s, i) => i);
    const assignLights = () => {
      // measure from the scene being shown, not the (sideways-offset) camera
      const cx = cur.focus === undefined ? cur.target.x : cur.focus;
      order.sort((a, b) => Math.abs(city.lights[a].x - cx) - Math.abs(city.lights[b].x - cx));
      for (let i = 0; i < POOL; i += 1) {
        const s = city.lights[order[i]];
        const l = pool[i];
        if (!s) {
          l.intensity = 0;
          continue;
        }
        const fade = 1 - smoothstep(16, 26, Math.abs(s.x - cx));
        l.position.set(s.x, s.y, s.z);
        l.color.copy(s.color);
        l.distance = s.distance;
        l.intensity = s.intensity * s.scale * fade;
      }
    };

    let rideClock = 0;
    let indoor = 0;
    let lastTrack = null;
    const place = (dt, snap) => {
      const tr = computeWant();
      lastTrack = tr;
      rideClock += dt;
      // a slow rock plus a small jolt as the wheels cross each rail joint
      const joint = Math.max(0, Math.sin(rideClock * 5.3)) ** 24;
      const rock = want.ride * (Math.sin(rideClock * 2.2) * 0.035 + joint * 0.05);
      const k = snap ? 1 : 1 - Math.exp(-dt * 3.5);
      cur.pos.lerp(want.pos, k);
      cur.target.lerp(want.target, k);
      cur.focus = cur.focus === undefined || snap ? want.focus : cur.focus + (want.focus - cur.focus) * k;
      const wk = want.walk;
      const sway = 1 - wk;
      // a step every ~0.4s: the head dips on each footfall and rolls side to side
      const step = rideClock * 7.6;
      const bob = wk * (Math.abs(Math.sin(step)) * 0.07 - 0.035);
      const roll = wk * Math.sin(step) * 0.04;
      camera.position.set(cur.pos.x + input.smx * 0.9 * sway, cur.pos.y - input.smy * 0.45 * sway + rock + bob, cur.pos.z + roll);
      camera.lookAt(cur.target.x, cur.target.y + rock * 0.6 + bob * 0.5 - input.smy * 2.2 * wk, cur.target.z + input.smx * 4 * wk);
      // ease off the depth-of-field blur where there's text in the scene
      const sharp = 1 - 0.85 * want.sharp;
      hTilt.uniforms.h.value = tiltBase.h * sharp;
      vTilt.uniforms.v.value = tiltBase.v * sharp;
      moon.position.set(cur.target.x - 14, 32, 18);
      moon.target.position.set(cur.target.x, 0, -6);
      assignLights();
    };

    // lightning: a double flicker every 12-30 seconds, outdoors only
    const storm = { next: 6 + Math.random() * 8, at: -10, flash: 0 };
    const weather = (t) => {
      if (reduced) return;
      if (t > storm.next) {
        storm.at = t;
        storm.next = t + 12 + Math.random() * 18;
      }
      const s = t - storm.at;
      const f = s < 0 ? 0 : Math.exp(-s * 9) + 0.7 * Math.exp(-Math.max(0, s - 0.18) * 7) * (s > 0.18 ? 1 : 0);
      const outdoors = 1 - indoor;
      storm.flash = Math.min(1, f) * outdoors;
      grade.uniforms.uFlash.value = storm.flash * 0.22;
      hemi.intensity = 1.1 + storm.flash * 1.6;
      grade.uniforms.uRain.value = want.walk || 0;
    };

    // adaptive resolution: watch the frame time and step the pixel ratio down (or back up)
    const perf = { acc: 0, n: 0 };
    const adapt = (dt) => {
      perf.acc += dt;
      perf.n += 1;
      if (perf.acc < 2) return;
      const ms = (perf.acc / perf.n) * 1000;
      perf.acc = 0;
      perf.n = 0;
      let next = pr;
      if (ms > 24 && pr > 0.75) next = Math.max(0.75, pr - 0.25);
      else if (ms < 14 && pr < prMax) next = Math.min(prMax, pr + 0.25);
      if (next !== pr) {
        pr = next;
        renderer.setPixelRatio(pr);
        composer.setPixelRatio(pr);
        frame();
      }
    };

    const clock = new THREE.Clock();
    let raf = 0;
    let first = true;
    const render = (t, dt, snap) => {
      place(dt, snap);
      indoor += ((want.indoor || 0) - indoor) * (snap ? 1 : Math.min(1, dt * 4));
      weather(t);
      city.update(t, dt, cur.target.x, cur.pos.y, cur.pos.z, cur.focus, lastTrack, indoor, storm.flash);
      grade.uniforms.uTime.value = t;
      composer.render(dt);
      if (first) {
        first = false;
        onReady?.();
      }
    };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      input.smx += (input.mx - input.smx) * 0.04;
      input.smy += (input.my - input.smy) * 0.04;
      render(clock.elapsedTime, dt, false);
      adapt(dt);
    };

    // Reduced motion: no animation loop; redraw a still frame when the page scrolls.
    let pending = false;
    const still = () => {
      if (pending) return;
      pending = true;
      raf = requestAnimationFrame(() => {
        pending = false;
        render(3, 0, true);
      });
    };

    if (reduced) {
      still();
      window.addEventListener("scroll", still, { passive: true });
    } else {
      loop();
    }

    const onResize = () => {
      frame();
      if (reduced) still();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", still);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach((m) => {
          Object.values(m).forEach((v) => v && v.isTexture && v.dispose());
          m.dispose();
        });
      });
      if (city.mirror) city.mirror.dispose();
      city.sky.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  return <div ref={hostRef} className="city" />;
}
