// Maps the page scroll position to a place in the city. Elements carry a
// data-district attribute; consecutive elements with the same district form a
// "run". The camera holds (drifting slowly) through a run and glides to the
// next district over the last stretch of it.
//
// A run can contain items marked data-car (train cars, shop kiosks). Then
// `car` is a float index: it holds on each item while it's being read and
// slides to the next one as that item comes up. `hold` (0..1) is how far
// through reading the current item the page is, before that slide starts.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (k) => k * k * (3 - 2 * k);

const EMPTY = { from: 0, to: 0, t: 0, d: 0.5, car: 0, cars: 0, hold: 0 };

export function readTrack() {
  if (typeof document === "undefined") return EMPTY;
  const els = document.querySelectorAll("[data-district]");
  const vh = window.innerHeight || 800;
  const y = window.scrollY || 0;
  const probe = y + vh * 0.35;
  const runs = [];
  els.forEach((el) => {
    const r = el.getBoundingClientRect();
    const top = r.top + y;
    const bottom = top + r.height;
    const d = Number(el.dataset.district) || 0;
    const last = runs[runs.length - 1];
    if (last && last.d === d) {
      last.bottom = Math.max(last.bottom, bottom);
      last.els.push(el);
    } else runs.push({ d, top, bottom, els: [el] });
  });
  if (!runs.length) return EMPTY;
  let i = 0;
  for (let k = 0; k < runs.length; k += 1) if (runs[k].top <= probe) i = k;
  const run = runs[i];
  const next = runs[i + 1];
  const span = Math.max(1, run.bottom - run.top);
  const d = clamp((probe - run.top) / span, 0, 1);
  let t = 0;
  if (next) {
    const win = Math.min(vh * 0.8, span * 0.6);
    t = smooth(clamp((probe - (run.bottom - win)) / win, 0, 1));
  }

  let car = 0;
  let hold = 0;
  const items = [];
  run.els.forEach((el) => el.querySelectorAll("[data-car]").forEach((c) => items.push(c)));
  if (items.length) {
    const tops = items.map((c) => c.getBoundingClientRect().top + y);
    let k = 0;
    for (let j = 0; j < tops.length; j += 1) if (tops[j] <= probe + vh * 0.15) k = j;
    let f = 0;
    const at = probe + vh * 0.15;
    if (k < tops.length - 1) {
      const gap = Math.max(1, tops[k + 1] - tops[k]);
      const win = Math.min(vh * 0.5, gap * 0.6);
      f = smooth(clamp((at - (tops[k + 1] - win)) / win, 0, 1));
      hold = clamp((at - tops[k]) / Math.max(1, gap - win), 0, 1);
    } else {
      hold = clamp((at - tops[k]) / (vh * 0.6), 0, 1);
    }
    car = k + f;
  }
  return { from: run.d, to: next ? next.d : run.d, t, d, car, cars: items.length, hold };
}

/** The district currently on screen (for the HUD). */
export const currentDistrict = (tr) => (tr.t > 0.5 ? tr.to : tr.from);
