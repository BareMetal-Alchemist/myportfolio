import education from "../data/education";
import certifications from "../data/certifications";
import { feats } from "../data/experience";
import { Head, Stage } from "./Section";
import { slides } from "../data/lecture";

/**
 * Education: on wide screens you walk into the cyber classroom and the
 * instructor presents it, one slide per stop (data-car markers).
 */
export default function Education() {
  return (
    <Stage id="education" district={11} className="stage--stops">
      <div className="panel stage__card">
        <Head id="education" n={6} title="Education & certifications" />
        <div className="edu-grid">
          <div>
            <h3 className="sub-head">Education</h3>
            <ul className="list">
              {education.map((e) => (
                <li key={e.id}>
                  <p className="list__title">
                    {e.degree}
                    {e.status && <span className="badge badge--soft">{e.status}</span>}
                  </p>
                  <p className="list__meta">
                    {e.school} · {e.start ? `${e.start} – ${e.end}` : e.end}
                  </p>
                  {e.note && <p className="list__note">{e.note}</p>}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="sub-head">Certifications</h3>
            <ul className="list">
              {certifications.map((c) => (
                <li key={c.id}>
                  <p className="list__title">{c.name}</p>
                  <p className="list__meta">{[c.issuer, c.issued, c.expires && `valid to ${c.expires}`].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
            </ul>
            <h3 className="sub-head">Leadership &amp; talks</h3>
            <ul className="list">
              {feats.map((f) => (
                <li key={f.id}>
                  <p className="list__title">{f.title}</p>
                  <p className="list__meta">{[f.org, f.when].filter(Boolean).join(" · ")}</p>
                  {f.note && <p className="list__note">{f.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      {slides.map((sl) => (
        <div key={sl.id} className="marker" data-car="" aria-hidden="true" />
      ))}
    </Stage>
  );
}
