import profile from "../data/profile";
import { Head, Reveal, Stage } from "./Section";
import Rich from "./Rich";

/** About: on wide screens it's the front page of a newspaper on the rooftops. */
export default function About() {
  const { portrait } = profile;
  return (
    <Stage id="about" district={1} len="230vh">
      <Reveal className="panel stage__card">
        <Head id="about" n={1} title="About" />
        <div className="about">
          <img
            className="about__photo"
            src={portrait.src}
            srcSet={portrait.srcSet}
            sizes="(max-width: 640px) 160px, 200px"
            alt={portrait.alt}
            width="200"
            height="250"
            loading="lazy"
          />
          <ol className="beats">
            {profile.intro.map((b, i) => (
              <Reveal as="li" key={b.label} className="beat" style={{ "--i": i }}>
                <p className="beat__label">{b.label}</p>
                <p className="beat__text">
                  <Rich text={b.text} />
                </p>
              </Reveal>
            ))}
          </ol>
        </div>
        <dl className="facts stagger">
          {profile.facts.map((f, i) => (
            <div key={f.label} style={{ "--i": i }}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </Stage>
  );
}
