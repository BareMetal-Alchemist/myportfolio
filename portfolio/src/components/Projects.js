import { useEffect, useRef } from "react";
import projects from "../data/projects";
import { readTrack } from "./city/track";
import { Head, Reveal, Stage } from "./Section";
import { ExternalIcon, GitHubIcon } from "./Icons";

function Links({ p }) {
  if (!p.links.length) return null;
  return (
    <div className="project__links">
      {p.links.map((l) => (
        <a key={l.href} className={`btn btn--small${l.kind === "live" ? " btn--primary" : ""}`} href={l.href} target="_blank" rel="noreferrer">
          {l.kind !== "live" && <GitHubIcon />} {l.label} <ExternalIcon />
          <span className="sr-only"> ({p.name})</span>
        </a>
      ))}
    </div>
  );
}

/**
 * Projects: products in a cyber shop. On wide screens each project is a
 * display in the shop and the shopkeeper pitches it; only its links stay on
 * the page, as buttons. Each project is a stop (data-car) the camera pans to.
 */
export default function Projects() {
  const list = useRef(null);
  // mark the product the shop is showing, so only its buttons are live
  useEffect(() => {
    const el = list.current;
    if (!el || typeof window === "undefined") return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const tr = readTrack();
      const k = tr.from === 9 ? Math.floor(tr.car) + (tr.car % 1 >= 0.5 ? 1 : 0) : -1;
      el.querySelectorAll(".stop").forEach((li, i) => li.toggleAttribute("data-active", i === k));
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
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <Stage id="projects" district={9} className="stage--stops">
      <div className="panel stage__card stage__head">
        <Head id="projects" n={4} title="Projects" lede="Selected projects, with source where available." />
      </div>
      <ul className="project-grid" ref={list}>
        {projects.map((p) => (
          <li key={p.id} className="stop" data-car="">
            <Reveal className={`card project stage__card${p.featured ? " project--featured" : ""}`}>
              <div className="project__head">
                <h3>{p.name}</h3>
                {p.featured && <span className="badge">Featured</span>}
              </div>
              <p className="project__tagline">{p.tagline}</p>
              {p.highlight && <p className="project__highlight">{p.highlight}</p>}
              {p.points ? (
                <ul className="ticks stagger">
                  {p.points.map((pt, j) => (
                    <li key={pt} style={{ "--i": j }}>
                      {pt}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="project__desc">{p.description}</p>
              )}
              {p.points && p.more && (
                <details className="more">
                  <summary>More detail</summary>
                  <p className="project__desc">{p.description}</p>
                </details>
              )}
              <ul className="chips chips--small" aria-label={`${p.name} tech stack`}>
                {p.stack.map((s) => (
                  <li key={s} className="chip">
                    {s}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Links p={p} />
          </li>
        ))}
      </ul>
    </Stage>
  );
}
