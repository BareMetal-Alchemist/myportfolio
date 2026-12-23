import { Suspense, lazy, useState } from "react";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import "./Background.css";

// three.js only loads when the browser can actually draw it.
const CityScene = lazy(() => import("./city/CityScene"));

function hasWebGL() {
  try {
    if (typeof window === "undefined" || !window.WebGLRenderingContext) return false;
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Fixed page backdrop: the 3D city, over a CSS skyline fallback. */
export default function Background() {
  const reduced = usePrefersReducedMotion();
  const [webgl] = useState(hasWebGL);
  const [ready, setReady] = useState(false);
  return (
    <div className={`backdrop${ready ? " is-ready" : ""}`} aria-hidden="true">
      <div className="backdrop__fallback">
        <div className="backdrop__skyline backdrop__skyline--far" />
        <div className="backdrop__skyline" />
      </div>
      {webgl && (
        <p className="backdrop__boot">
          <span className="backdrop__bar" />
          linking to city grid
        </p>
      )}
      <div className="backdrop__sweep" />
      {webgl && (
        <Suspense fallback={null}>
          <CityScene reduced={reduced} onReady={() => setReady(true)} />
        </Suspense>
      )}
    </div>
  );
}
