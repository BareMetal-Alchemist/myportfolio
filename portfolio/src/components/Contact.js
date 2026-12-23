import { useEffect, useState } from "react";
import links from "../data/links";
import profile from "../data/profile";
import { GitHubIcon, LinkedInIcon } from "./Icons";

/**
 * The last section is the phone in the netrunner's hands. The city behind
 * goes first person and walks down a street (scenes/nightWalk.js) while the
 * phone, sticky in the viewport, shows the contact card. It's a real card:
 * the links work and screen readers read it as normal.
 */

// a pixel-art gloved hand, with the hoodie sleeve running off the bottom.
// Drawn for the left side; the right one is mirrored in CSS. The phone's edge
// is at x = 16.
const PX = [
  // sleeve
  [1, 27, 15, 63, "#3d2a80"],
  [2, 27, 3, 63, "#5b45b8"],
  [13, 27, 3, 63, "#261a56"],
  [1, 24, 15, 3, "#ff3fa6"],
  [1, 26, 15, 1, "#b02a74"],
  // glove: palm behind the phone, fingers wrapped round its edge
  [3, 11, 13, 13, "#1c1a2e"],
  [4, 12, 2, 10, "#2e2b48"],
  [13, 11, 3, 13, "#12101e"],
  [15, 9, 3, 3, "#1c1a2e"],
  [15, 13, 3, 3, "#1c1a2e"],
  [15, 17, 3, 3, "#1c1a2e"],
  [15, 21, 2, 2, "#1c1a2e"],
  [17, 10, 1, 1, "#3fe8ff"],
  [17, 14, 1, 1, "#3fe8ff"],
  [17, 18, 1, 1, "#3fe8ff"],
  // thumb across the screen's corner
  [12, 6, 5, 5, "#1c1a2e"],
  [16, 3, 4, 5, "#1c1a2e"],
  [19, 2, 3, 4, "#24223a"],
  [20, 2, 2, 1, "#3a3756"],
  [13, 7, 3, 1, "#2e2b48"],
  // the glove's glowing trim and knuckle plate
  [4, 21, 11, 1, "#3fe8ff"],
  [6, 14, 5, 3, "#2a3a5a"],
  [7, 15, 3, 1, "#3fe8ff"],
];

function Hand({ side }) {
  return (
    <svg className={`hand hand--${side}`} viewBox="0 0 22 90" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <g transform={side === "right" ? "translate(22 0) scale(-1 1)" : undefined}>
        {PX.map(([x, y, w, h, c]) => (
          <rect key={`${x}-${y}-${w}-${c}`} x={x} y={y} width={w} height={h} fill={c} />
        ))}
      </g>
    </svg>
  );
}

const clockText = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function Contact() {
  const [time, setTime] = useState(clockText);
  useEffect(() => {
    const id = setInterval(() => setTime(clockText()), 20000);
    return () => clearInterval(id);
  }, []);

  return (
    <section id="contact" className="contact" data-district="12" aria-labelledby="contact-title">
      <div className="hold">
        <div className="phone" data-phone>
          <div className="phone__screen">
            <div className="phone__status" aria-hidden="true">
              <span>{time}</span>
              <span className="phone__island" />
              <span className="phone__icons">
                5G <i className="phone__bars" /> 87%
              </span>
            </div>
            <div className="phone__app" aria-hidden="true">
              <span className="phone__path">secure-channel://noah-scott</span>
              <span className="phone__live">Live</span>
            </div>
            <div className="phone__body">
              <p className="phone__boot" aria-hidden="true">
                &gt; handshake complete · channel encrypted
              </p>
              <p className="section-head__num" aria-hidden="true">
                07
              </p>
              <h2 id="contact-title">Contact</h2>
              <div className="phone__card">
                <img className="phone__avatar" src={profile.portrait.src} alt="" width="64" height="64" loading="lazy" />
                <div>
                  <p className="phone__name">{profile.name}</p>
                  <p className="phone__role">{profile.title}</p>
                  <p className="phone__where">{profile.location}</p>
                </div>
              </div>
              <p className="contact__text">
                Open to roles in AI security, detection engineering and low-level security: anti-cheat, firmware and
                cyber-physical systems. Reach out on LinkedIn.
              </p>
              <div className="contact__actions">
                <a className="btn btn--primary" href={links.linkedin} target="_blank" rel="me noreferrer">
                  <LinkedInIcon /> Message me on LinkedIn
                </a>
                <a className="btn" href={links.github} target="_blank" rel="me noreferrer">
                  <GitHubIcon /> GitHub
                </a>
              </div>
            </div>
            <div className="phone__dock" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="phone__home" aria-hidden="true" />
          </div>
        </div>
        <Hand side="left" />
        <Hand side="right" />
      </div>
    </section>
  );
}
