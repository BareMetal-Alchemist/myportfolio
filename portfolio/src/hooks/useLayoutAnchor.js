import { useEffect } from "react";

// The wide layout (scene text in the city) and the compact one (cards over
// the city) give sections different heights. When a resize or rotation
// crosses between them, keep the reader on the same spot of the same
// section, and crossfade the page instead of letting it jump.
export const WIDE = "(min-width: 1101px) and (min-aspect-ratio: 17/20)"; // matches Sections.css

export default function useLayoutAnchor() {
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    let anchor = null;
    let timer = 0;
    const sections = () => Array.from(document.querySelectorAll("main > section"));
    const note = () => {
      const mid = window.innerHeight / 2;
      const el = sections().find((s) => s.getBoundingClientRect().bottom > mid);
      if (!el) return;
      const r = el.getBoundingClientRect();
      anchor = { el, frac: (mid - r.top) / Math.max(1, r.height), wide: mq.matches };
    };
    const onScroll = () => {
      // a scroll from the new layout, before the change below has run: ignore it
      if (anchor && anchor.wide !== mq.matches) return;
      note();
    };
    const onChange = () => {
      const root = document.documentElement;
      root.classList.add("is-reflowing");
      if (anchor) {
        const r = anchor.el.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + r.top + anchor.frac * r.height - window.innerHeight / 2);
      }
      note();
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.remove("is-reflowing"), 600);
    };
    note();
    window.addEventListener("scroll", onScroll, { passive: true });
    mq.addEventListener("change", onChange);
    return () => {
      window.removeEventListener("scroll", onScroll);
      mq.removeEventListener("change", onChange);
      clearTimeout(timer);
    };
  }, []);
}
