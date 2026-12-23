import focus, { statusLabels } from "../data/focus";
import districts from "../data/districts";
import { Reveal } from "./Section";

/**
 * Focus areas as a sequence of stops. Each area sits over its own city scene
 * (its `district`), so the camera travels building to building as you read.
 * On wide screens each area's text is a hologram in its scene, and these
 * cards are for screen readers, keyboard users and phones.
 */
export default function Focus() {
  return (
    <section id="focus" className="section section--stops stage" aria-labelledby="focus-title">
      <div className="section__inner" data-district={focus[0].district}>
        <Reveal className="panel stage__card">
          <header className="section-head">
            <p className="section-head__num" aria-hidden="true">
              02
            </p>
            <h2 id="focus-title">Focus areas</h2>
            <p className="section-head__lede">Security across every layer of the stack: current work and where I&apos;m heading.</p>
          </header>
          <ol className="focus-index">
            {focus.map((f) => (
              <li key={f.id}>
                <a href={`#focus-${f.id}`}>
                  <span className={`status status--${f.status}`} aria-hidden="true" />
                  {f.title}
                </a>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
      {focus.map((f, i) => (
        <div key={f.id} className="section__inner stop" data-district={f.district} id={`focus-${f.id}`}>
          <Reveal as="article" className={`panel stage__card focus focus--${f.status}`} aria-labelledby={`focus-${f.id}-title`}>
            <div className="focus__top">
              <p className={`status status--${f.status}`}>{statusLabels[f.status]}</p>
              <p className="focus__count" aria-hidden="true">
                {String(i + 1).padStart(2, "0")} / {String(focus.length).padStart(2, "0")} · {districts[f.district].name}
              </p>
            </div>
            <h3 id={`focus-${f.id}-title`}>{f.title}</h3>
            <p className="focus__summary">{f.summary}</p>
            <ul className="ticks stagger">
              {f.done.map((d, j) => (
                <li key={d} style={{ "--i": j }}>
                  {d}
                </li>
              ))}
            </ul>
            {f.learning.length > 0 && (
              <div className="focus__learning">
                <p>Studying</p>
                <ul>
                  {f.learning.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
            )}
          </Reveal>
        </div>
      ))}
    </section>
  );
}
