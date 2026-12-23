import profile from "../data/profile";
import links from "../data/links";
import { GitHubIcon, LinkedInIcon } from "./Icons";
import "./Hero.css";

export default function Hero() {
  return (
    <section id="top" className="hero" data-district="0" aria-labelledby="hero-title">
      <div className="hero__inner">
        <p className="hero__kicker">
          <span className="hero__dot" aria-hidden="true" /> {profile.location}
        </p>
        <h1 id="hero-title" className="hero__title">
          <span className="hero__name">{profile.name}</span>
          <span className="hero__role">{profile.title}</span>
        </h1>
        <p className="hero__summary">{profile.summary}</p>
        <ul className="chips hero__focus" aria-label="Focus areas">
          {profile.focus.map((f) => (
            <li key={f} className="chip">
              {f}
            </li>
          ))}
        </ul>
        <div className="hero__cta">
          <a className="btn btn--primary" href="#experience">
            View experience
          </a>
          <a className="btn" href="#projects">
            See projects
          </a>
          <a className="btn btn--icon" href={links.linkedin} target="_blank" rel="me noreferrer" aria-label="LinkedIn">
            <LinkedInIcon />
          </a>
          <a className="btn btn--icon" href={links.github} target="_blank" rel="me noreferrer" aria-label="GitHub">
            <GitHubIcon />
          </a>
        </div>
      </div>
      <a className="hero__scroll" href="#about">
        <span>Scroll to explore the city</span>
        <span className="hero__arrow" aria-hidden="true" />
      </a>
    </section>
  );
}
