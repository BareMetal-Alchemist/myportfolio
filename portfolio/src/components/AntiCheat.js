import { useEffect, useState } from "react";
import "./AntiCheat.css";

const SEQUENCE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

/** Enter the classic cheat code anywhere on the page and the anti-cheat notices. */
export default function AntiCheat() {
  const [tripped, setTripped] = useState(false);

  useEffect(() => {
    let pos = 0;
    const onKey = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = key === SEQUENCE[pos] ? pos + 1 : key === SEQUENCE[0] ? 1 : 0;
      if (pos === SEQUENCE.length) {
        pos = 0;
        setTripped(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!tripped) return undefined;
    const t = setTimeout(() => setTripped(false), 9000);
    return () => clearTimeout(t);
  }, [tripped]);

  return (
    <div className="anticheat" role="status" aria-live="polite">
      {tripped && (
        <div className="panel anticheat__box">
          <p className="anticheat__title">⚠ Anti-cheat</p>
          <p>Unauthorized input sequence detected. Integrity check failed: client attempted to grant itself infinite lives.</p>
          <p className="anticheat__small">
            Kidding, you&apos;re not banned. But catching this kind of thing is exactly what I want to work on.
          </p>
          <button type="button" className="btn btn--small" onClick={() => setTripped(false)}>
            Appeal ban
          </button>
        </div>
      )}
    </div>
  );
}
