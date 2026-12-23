import { useRef, useState } from "react";
import skills from "../data/skills";
import { Head, Stage } from "./Section";

/**
 * Skills as a tabbed "loadout": one group at a time, so it's a few chips to
 * scan rather than a wall of them. Standard ARIA tabs with arrow-key support.
 * On wide screens the market's neural skill tree lights up the groups one per stop
 * (the empty data-car markers pace it) and this card is for screen readers.
 */
export default function Skills() {
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  const select = (i) => {
    const n = (i + skills.length) % skills.length;
    setActive(n);
    tabs.current[n]?.focus();
  };
  const onKey = (e) => {
    const keys = {
      ArrowRight: active + 1,
      ArrowDown: active + 1,
      ArrowLeft: active - 1,
      ArrowUp: active - 1,
      Home: 0,
      End: skills.length - 1,
    };
    if (e.key in keys) {
      e.preventDefault();
      select(keys[e.key]);
    }
  };
  const g = skills[active];
  return (
    <Stage id="skills" district={10} className="stage--stops">
      <div className="panel stage__card">
        <Head id="skills" n={5} title="Skills" />
        <div className="loadout">
          <div className="loadout__tabs" role="tablist" aria-label="Skill groups" aria-orientation="vertical" onKeyDown={onKey}>
            {skills.map((s, i) => (
              <button
                key={s.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`skill-tab-${s.id}`}
                aria-selected={i === active}
                aria-controls={`skill-panel-${s.id}`}
                tabIndex={i === active ? 0 : -1}
                className="loadout__tab"
                onClick={() => setActive(i)}
              >
                <span className="loadout__name">{s.title}</span>
                <span className="loadout__count" aria-hidden="true">
                  {s.items.length + (s.learning || []).length}
                </span>
              </button>
            ))}
          </div>
          <div className="loadout__panel" role="tabpanel" id={`skill-panel-${g.id}`} aria-labelledby={`skill-tab-${g.id}`} tabIndex={0}>
            <h3 className="loadout__title">{g.title}</h3>
            {/* key remounts the list so the chips deal in again on every switch */}
            <ul className="chips deal" key={g.id}>
              {g.items.map((s, i) => (
                <li key={s} className="chip" style={{ "--i": i }}>
                  {s}
                </li>
              ))}
              {(g.learning || []).map((s, i) => (
                <li key={s} className="chip chip--learning" style={{ "--i": g.items.length + i }}>
                  {s} <span>learning</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      {skills.map((g) => (
        <div key={g.id} className="marker" data-car="" aria-hidden="true" />
      ))}
    </Stage>
  );
}
