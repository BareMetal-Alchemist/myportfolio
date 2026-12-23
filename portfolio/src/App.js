import Background from "./components/Background";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import About from "./components/About";
import Focus from "./components/Focus";
import Experience from "./components/Experience";
import Projects from "./components/Projects";
import Skills from "./components/Skills";
import Education from "./components/Education";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Hud from "./components/Hud";
import AntiCheat from "./components/AntiCheat";
import useLayoutAnchor from "./hooks/useLayoutAnchor";
import "./components/Sections.css";

export default function App() {
  useLayoutAnchor();
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Background />
      <Nav />
      <main id="main">
        <Hero />
        <About />
        <Focus />
        <Experience />
        <Projects />
        <Skills />
        <Education />
        <Contact />
      </main>
      <Footer />
      <Hud />
      <AntiCheat />
    </>
  );
}
