import { useEffect, useState } from "react";
import sections from "../data/navigation";
import links from "../data/links";
import { GitHubIcon, LinkedInIcon } from "./Icons";
import "./Nav.css";

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const line = window.innerHeight * 0.35;
        let current = null;
        for (const s of sections) {
          const el = document.getElementById(s.id);
          if (el && el.getBoundingClientRect().top <= line) current = s.id;
        }
        setActive(current);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="nav">
      <a className="nav__brand" href="#top" onClick={() => setOpen(false)}>
        <span className="nav__logo" aria-hidden="true">
          NS
        </span>
        <span>Noah Scott</span>
      </a>
      <nav aria-label="Primary" className="nav__menu">
        <button
          type="button"
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="nav-links"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </button>
        <ul id="nav-links" className={`nav__links${open ? " is-open" : ""}`}>
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined} onClick={() => setOpen(false)}>
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="nav__social">
        <a href={links.github} target="_blank" rel="me noreferrer" aria-label="GitHub">
          <GitHubIcon />
        </a>
        <a href={links.linkedin} target="_blank" rel="me noreferrer" aria-label="LinkedIn">
          <LinkedInIcon />
        </a>
      </div>
    </header>
  );
}
