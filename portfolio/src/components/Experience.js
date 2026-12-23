import { useRef } from "react";
import experience, { sideQuests } from "../data/experience";
import useScrollTrack from "../hooks/useScrollTrack";
import { Reveal } from "./Section";

function Bullet({ b }) {
  if (typeof b === "string") return <li>{b}</li>;
  return (
    <li>
      {b.before}
      <a href={b.link.href} target="_blank" rel="noreferrer">
        {b.link.label}
      </a>
      {b.after}
    </li>
  );
}

function meta(...parts) {
  return parts.filter(Boolean).join(" · ");
}

/** Long bullet lists and sub-roles fold away behind a native disclosure. */
function Details({ job }) {
  const count = job.bullets.length + (job.roles ? job.roles.length : 0);
  const body = (
    <>
      {job.bullets.length > 0 && (
        <ul className="job__bullets">
          {job.bullets.map((b, i) => (
            <Bullet key={i} b={b} />
          ))}
        </ul>
      )}
      {job.roles && (
        <ul className="job__roles">
          {job.roles.map((r) => (
            <li key={r.role}>
              <p className="job__subrole">
                {r.role}{" "}
                <span>
                  {r.start} – {r.end}
                </span>
              </p>
              <ul className="job__bullets">
                {r.bullets.map((b, i) => (
                  <Bullet key={i} b={b} />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </>
  );
  // The card stays slim: the full detail folds away.
  return (
    <details className="more">
      <summary>{count > 1 ? `All ${count} details` : "Details"}</summary>
      {body}
    </details>
  );
}

/**
 * Experience rides the train. Each job is a train car (data-car): the camera
 * pans one car per job and the netrunner walks through it while the job's
 * details pop up as holograms above the car. On wide screens the cards here
 * are for screen readers and keyboard users only; phones show them.
 */
export default function Experience() {
  const list = useRef(null);
  useScrollTrack(list, ".job");
  return (
    <section id="experience" className="section section--rail" data-district={8} aria-labelledby="experience-title">
      <div className="section__inner rail">
        <Reveal className="panel rail__head stage__card">
          <header className="section-head">
            <p className="section-head__num" aria-hidden="true">
              03
            </p>
            <h2 id="experience-title">Experience</h2>
            <p className="section-head__lede">One train car per role, most recent first.</p>
          </header>
        </Reveal>
        <ol className="rail__jobs" ref={list}>
          {experience.map((job, i) => (
            <Reveal as="li" key={job.id} className={`job${job.wins ? " job--lead" : ""}`} data-car="">
              <div className="panel job__card stage__card">
                <p className="job__car">
                  Car {String(i + 1).padStart(2, "0")} / {String(experience.length).padStart(2, "0")}
                </p>
                <h3>{job.role}</h3>
                <p className="job__org">
                  {job.org}
                  {job.orgDetail && <span> · {job.orgDetail}</span>}
                </p>
                <p className="job__meta">
                  <span className="job__dates">
                    {job.start} – {job.end}
                  </span>
                  {meta(job.type, job.location, job.mode) && <span> · {meta(job.type, job.location, job.mode)}</span>}
                </p>
                {job.headline && <p className="job__headline">{job.headline}</p>}
                <Details job={job} />
              </div>
            </Reveal>
          ))}
        </ol>
        <Reveal className="panel rail__earlier earlier stage__card">
          <h3>Earlier roles</h3>
          <ul>
            {sideQuests.map((s) => (
              <li key={s.org}>
                <span className="earlier__role">
                  {s.role}, {s.org}
                </span>
                <span className="earlier__dates">
                  {s.start} – {s.end}
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
