// Focus areas: each scene gets a projector on the floor, front left, and the
// area's text as a hologram above it: what it is, what's been done, and
// what's being studied. It pops in as the camera arrives and fills in as you
// scroll through the stop.
import focus, { statusLabels } from "../../../data/focus";
import { holoStack, reading } from "./holo";

const COLORS = { current: "#3fe8ff", building: "#ffb000", exploring: "#c58aff" };

export default function focusHolos(K, DX) {
  const { THREE, box, neon, lambert, updaters } = K;
  focus.forEach((f, i) => {
    const color = COLORS[f.status] || "#3fe8ff";
    // out front of the building, left of the set piece, so no walls get in the way
    const x = DX(f.district) - 6.6;
    const z = -3.4;
    // projector puck on the floor
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.22, 24), lambert("#22243a"));
    puck.position.set(x, 0.12, z);
    K.root.add(puck);
    box(1.3, 0.04, 1.3, neon(color, 2.2), x, 0.23, z, { cast: false });
    const items = [
      { tag: null, text: f.summary },
      { tag: f.status === "exploring" ? "So far" : "Done", list: f.done },
    ];
    if (f.learning.length) items.push({ tag: "Studying", chips: [], learning: f.learning });
    const spec = {
      kicker: `${statusLabels[f.status]}   ·   ${String(i + 1).padStart(2, "0")} / ${String(focus.length).padStart(2, "0")}`,
      title: f.title,
      items,
    };
    const stack = holoStack(K, spec, color, x, 1.0, z, { cols: 2, colW: 4.4, maxH: 4.4, seed: i });
    let timer = 0; // builds up on its own once you arrive; scrolling can run ahead
    updaters.push((t, dt) => {
      const r = reading(K, f.district);
      const on = r && r.out < 0.6 && !r.compact;
      timer = on ? Math.min(1, timer + dt * 0.4) : 0;
      const show = on ? 0.02 + Math.min(1, Math.max(timer, r.d * 2.2)) : 0;
      stack.update(t, dt, show);
    });
  });
}
