import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "./App";
import experience from "./data/experience";
import projects from "./data/projects";
import sections from "./data/navigation";
import districts from "./data/districts";
import focus from "./data/focus";
import { CHARACTER_NAMES, drawCharacter } from "./components/city/characters";
import { readTrack } from "./components/city/track";

describe("App", () => {
  test("renders the name and title as the only h1", () => {
    render(<App />);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent(/Noah Scott/);
    expect(h1s[0]).toHaveTextContent(/Cybersecurity SOC Analyst/);
  });

  test("renders landmarks and a labelled region for every nav section", () => {
    render(<App />);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: /primary/i });
    for (const s of sections) {
      const link = within(nav).getByRole("link", { name: s.label });
      expect(link).toHaveAttribute("href", `#${s.id}`);
      const region = document.getElementById(s.id);
      expect(region).not.toBeNull();
      expect(region.tagName).toBe("SECTION");
      // the section, or its first scene marker (focus has one per area)
      const first = region.dataset.district ? region : region.querySelector("[data-district]");
      expect(first.dataset.district).toBe(String(s.district));
    }
  });

  test("uses plain section titles", () => {
    render(<App />);
    for (const name of ["About", "Focus areas", "Experience", "Projects", "Skills", "Education & certifications", "Contact"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  test("renders every experience entry, project and focus area from the data files", () => {
    render(<App />);
    const xp = screen.getByRole("region", { name: "Experience" });
    for (const job of experience) {
      expect(within(xp).getByRole("heading", { name: job.role })).toBeInTheDocument();
    }
    const work = screen.getByRole("region", { name: "Projects" });
    for (const p of projects) {
      expect(within(work).getByRole("heading", { name: p.name })).toBeInTheDocument();
    }
    const areas = screen.getByRole("region", { name: "Focus areas" });
    for (const f of focus) {
      expect(within(areas).getByRole("heading", { name: f.title })).toBeInTheDocument();
    }
  });

  test("mobile menu toggles open and closed", () => {
    render(<App />);
    const toggle = screen.getByRole("button", { name: "Menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });

  test("external links open safely", () => {
    render(<App />);
    for (const a of document.querySelectorAll('a[target="_blank"]')) {
      expect(a.getAttribute("rel")).toMatch(/noreferrer/);
    }
  });

  test("the cheat code trips the anti-cheat", () => {
    render(<App />);
    const keys = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    keys.forEach((key) => fireEvent.keyDown(window, { key }));
    expect(screen.getByText(/unauthorized input sequence/i)).toBeInTheDocument();
  });

  test("lists SAIC once, with no separate County of Orange job", () => {
    render(<App />);
    expect(document.body.textContent).not.toMatch(/County of Orange/i);
  });

  test("does not publish contact details beyond LinkedIn and GitHub", () => {
    render(<App />);
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(document.querySelector('a[href^="tel:"]')).toBeNull();
  });
});

describe("city data", () => {
  test("every section maps to a real district", () => {
    for (const s of sections) {
      expect(districts[s.district]).toBeDefined();
    }
  });

  test("each focus area has its own scene, and scenes appear in page order", () => {
    const ds = focus.map((f) => f.district);
    expect(new Set(ds).size).toBe(focus.length);
    ds.forEach((d) => expect(districts[d]).toBeDefined());
    render(<App />);
    const order = [...document.querySelectorAll("[data-district]")].map((el) => Number(el.dataset.district));
    const runs = order.filter((d, i) => i === 0 || d !== order[i - 1]);
    expect(runs).toEqual([...runs].sort((a, b) => a - b));
    expect(new Set(runs).size).toBe(districts.length);
  });

  test("experience jobs and projects are marked as train cars / kiosks", () => {
    render(<App />);
    expect(document.querySelectorAll("#experience [data-car]")).toHaveLength(experience.length);
    expect(document.querySelectorAll("#projects [data-car]")).toHaveLength(projects.length);
  });

  test("every character draws non-empty frames that stand on the ground", () => {
    for (const name of CHARACTER_NAMES) {
      const ch = drawCharacter(name);
      expect(ch.frames.length).toBeGreaterThan(0);
      for (const f of ch.frames) {
        expect([name, f.w, f.h]).toEqual([name, ch.w, ch.h]);
        expect(f.coverage()).toBeGreaterThan(20);
        // feet (or base) reach the bottom rows, so sprites don't float
        const bottom = f.c.slice((f.h - 3) * f.w).some(Boolean);
        expect([name, bottom]).toEqual([name, true]);
      }
    }
  });

  test("skills tabs switch the visible group and support arrow keys", () => {
    render(<App />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.length).toBeGreaterThan(1);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    fireEvent.click(tabs[3]);
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName(tabs[3].textContent.replace(/\d+$/, ""));
    fireEvent.keyDown(tabs[3], { key: "ArrowDown" });
    expect(tabs[4]).toHaveAttribute("aria-selected", "true");
  });

  test("the contact card is the phone in the walk scene", () => {
    render(<App />);
    const panel = document.querySelector("[data-phone]");
    expect(panel).not.toBeNull();
    expect(panel.closest("section").id).toBe("contact");
  });

  test("the scroll tracker always lands on a real district", () => {
    expect(readTrack().from).toBe(0);
    render(<App />);
    const tr = readTrack();
    expect(districts[tr.from]).toBeDefined();
    expect(districts[tr.to]).toBeDefined();
    expect(tr.t).toBeGreaterThanOrEqual(0);
    expect(tr.t).toBeLessThanOrEqual(1);
  });
});
