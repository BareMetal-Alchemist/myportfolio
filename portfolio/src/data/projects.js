// Projects. `featured` gets the wide card.
import links from "./links";

const projects = [
  {
    id: "defog",
    name: "DeFOG",
    tagline: "Lightweight Windows triage collector in Go.",
    featured: true,
    label: "open-source edition of FOGLight · used in a real malware investigation",
    description:
      "The open-source version of FOGLight, the internal tool I built at SAIC that our forensics team used on a real malware case. A single static executable with no PowerShell, .NET or installer dependency, so it runs where scripting is locked down. It captures volatile memory with embedded WinPmem, then collects 30+ live-response artifacts (network connections, processes, services, scheduled tasks, WMI persistence, Defender and firewall posture) with bounded concurrency to limit host impact. Running executables are SHA-256 hashed and signature-checked, and pre-flight checks run before capture.",
    stack: ["Go", "WinPmem", "WMI", "Windows internals"],
    highlight: "Memory first, then live response, so the tool's own activity stays out of the image.",
    points: [
      "One static Go binary: no PowerShell, .NET or installer, so it runs where scripting is locked down",
      "Captures memory with embedded WinPmem, then 30+ live-response artifacts",
      "Hashes and signature-checks running executables, with bounded concurrency to limit host impact",
    ],
    more: true,
    links: [{ label: "Source on GitHub", href: links.defog }],
  },
  {
    id: "deep-threes",
    name: "Deep Threes",
    tagline: "Basketball analytics backend.",
    description:
      "Backend API and database workflows for a basketball analytics platform that turns video-pipeline output into structured player, event, and session insights.",
    stack: ["Python", "FastAPI", "MongoDB"],
    highlight: "Best Use of MongoDB at FullyHacks 2026",
    points: ["Backend API and database workflows", "Turns video-pipeline output into player, event and session insights"],
    links: [],
  },
  {
    id: "pc-build-generator",
    name: "PC Build Generator",
    tagline: "Budget-optimized, compatibility-verified PC builds.",
    description:
      "Led backend, database and server infrastructure on a 5-person capstone team. Built the Express 5 REST API and PostgreSQL data layer, including session-based authentication (bcrypt, PostgreSQL-backed sessions), per-user saved builds and auth-event audit logging. The server is a dependency-injected app factory tested with in-memory fakes (Jest, Supertest), shipped through PRs with GitHub Actions CI gating merges and continuous deployment.",
    stack: ["Node.js", "Express 5", "PostgreSQL", "React", "Jest", "GitHub Actions"],
    highlight: "Led the backend on a 5-person team, with audit logging built in",
    points: [
      "Led backend, database and server infrastructure on a 5-person capstone team",
      "Express 5 REST API on PostgreSQL with session auth, saved builds and auth-event audit logging",
      "Tested with in-memory fakes, shipped through CI-gated PRs with continuous deployment",
    ],
    more: true,
    links: [
      { label: "Live site", href: "https://pc-build-generator.vercel.app", kind: "live" },
      { label: "Source on GitHub", href: "https://github.com/dimmittkeelan/CPSC491-CapstoneProject" },
    ],
  },
  {
    id: "foresight",
    name: "Foresight",
    tagline: "Markerless AR try-on.",
    description:
      "Real-time AR try-on with markerless wrist tracking: Google MediaPipe hand landmarks plus 3D geometry estimate wrist position, orientation and scale, so a virtual watch stays anchored to the user's wrist.",
    stack: ["C#", "Unity", "ARKit", "MediaPipe"],
    highlight: "CSUF Innovation Expo 2026 finalist",
    points: ["Markerless wrist tracking from MediaPipe hand landmarks", "3D geometry estimates wrist position, orientation and scale so the watch stays anchored"],
    links: [],
  },
  {
    id: "cyber-range",
    name: "WRCCDC-Style Cyber Range",
    tagline: "Blue-team practice under pressure.",
    description:
      "Helped build and administer a virtualized blue-team environment (Linux, DNS, web services, centralized logging), and supported hardening, service restoration and incident response under simulated red-team pressure.",
    stack: ["Linux", "Proxmox", "Wazuh", "Splunk", "Networking"],
    highlight: "Blue-team defensive practice environment",
    points: [
      "Built and ran a virtualized blue-team network: Linux, DNS, web services, centralized logging",
      "Hardening, service restoration and incident response under simulated red-team pressure",
    ],
    links: [],
  },
];

export default projects;
