import { useEffect, useState } from "react";
import districts from "../data/districts";
import { readTrack, currentDistrict } from "./city/track";

/** Small corner readout naming the city district behind the current section. */
export default function Hud() {
  const [i, setI] = useState(0);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setI(currentDistrict(readTrack())));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const d = districts[i] || districts[0];
  return (
    <div className="hud" aria-hidden="true">
      <span className="hud__dot" />
      <span className="hud__label">District {String(i + 1).padStart(2, "0")}</span>
      <span className="hud__name">{d.name}</span>
    </div>
  );
}
