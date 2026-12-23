import { useEffect } from "react";

/**
 * Scroll-linked highlighting for a list.
 * - Sets `--progress` (0 to 1) on the container: how far the reading line
 *   (45% down the viewport) has travelled through it.
 * - Marks the item nearest the reading line with `data-active`.
 * Writes straight to the DOM on animation frames, so scrolling never
 * re-renders React.
 */
export default function useScrollTrack(ref, selector) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return undefined;
    let raf = 0;
    let last = null;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.45;
      const r = el.getBoundingClientRect();
      const p = r.height ? Math.min(1, Math.max(0, (line - r.top) / r.height)) : 0;
      el.style.setProperty("--progress", p.toFixed(4));
      let best = null;
      let bestD = Infinity;
      el.querySelectorAll(selector).forEach((item) => {
        const b = item.getBoundingClientRect();
        const d = line < b.top ? b.top - line : line > b.bottom ? line - b.bottom : 0;
        if (d < bestD) {
          bestD = d;
          best = item;
        }
      });
      // Only highlight while the list is actually on screen.
      if (r.bottom < 0 || r.top > window.innerHeight) best = null;
      if (best !== last) {
        if (last) last.removeAttribute("data-active");
        if (best) best.setAttribute("data-active", "");
        last = best;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, selector]);
}
