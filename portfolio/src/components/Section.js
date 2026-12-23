import { useRef } from "react";
import useInView from "../hooks/useInView";

/** A block that fades up once it scrolls into view. */
export function Reveal({ as: Tag = "div", className = "", children, ...rest }) {
  const ref = useRef(null);
  const inView = useInView(ref, { threshold: 0.08 });
  return (
    <Tag ref={ref} className={`reveal${inView ? " is-in" : ""} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * A page section: one readable panel over the city backdrop.
 * `district` picks the city scene shown behind it (see data/districts.js).
 */
export default function Section({ id, n, title, lede, district, className = "", children }) {
  return (
    <section id={id} className={`section ${className}`} data-district={district} aria-labelledby={`${id}-title`}>
      <div className="section__inner">
        <Reveal className="panel">
          <header className="section-head">
            <p className="section-head__num" aria-hidden="true">
              {String(n).padStart(2, "0")}
            </p>
            <h2 id={`${id}-title`}>{title}</h2>
            {lede && <p className="section-head__lede">{lede}</p>}
          </header>
          {children}
        </Reveal>
      </div>
    </section>
  );
}

/**
 * A section whose text lives in the city scene on wide screens. The page
 * keeps the same text in a `.stage__card` for screen readers, keyboard users
 * and phones (CSS hides it visually on wide screens, and shows it again when
 * something inside it has focus). `len` sets how much scrolling the scene
 * gets on wide screens; children are cards and/or data-car stops.
 */
export function Stage({ id, district, len = "180vh", className = "", children }) {
  return (
    <section id={id} className={`section stage ${className}`} data-district={district} aria-labelledby={`${id}-title`} style={{ "--stage": len }}>
      <div className="section__inner">{children}</div>
    </section>
  );
}

/** The usual "01 Title" header. */
export function Head({ id, n, title, lede }) {
  return (
    <header className="section-head">
      <p className="section-head__num" aria-hidden="true">
        {String(n).padStart(2, "0")}
      </p>
      <h2 id={`${id}-title`}>{title}</h2>
      {lede && <p className="section-head__lede">{lede}</p>}
    </header>
  );
}
