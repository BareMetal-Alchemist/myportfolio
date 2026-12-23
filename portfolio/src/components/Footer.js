import links from "../data/links";
import profile from "../data/profile";

export default function Footer() {
  return (
    <footer className="footer">
      <p>
        © {new Date().getFullYear()} {profile.name} · Built with React and three.js
      </p>
      <ul>
        <li>
          <a href={links.github} rel="me noreferrer" target="_blank">
            GitHub
          </a>
        </li>
        <li>
          <a href={links.linkedin} rel="me noreferrer" target="_blank">
            LinkedIn
          </a>
        </li>
        <li>
          <a href="#top">Back to top ↑</a>
        </li>
      </ul>
    </footer>
  );
}
