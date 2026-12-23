// Work history, most recent first.
// A bullet is a string, or an object { before, link: { href, label }, after }
// when it needs an inline link.
import links from "./links";

const experience = [
  {
    id: "saic",
    role: "Cybersecurity SOC Analyst",
    org: "SAIC",
    orgDetail: "Security engineering team, county government SOC",
    type: "Contract",
    start: "Jul 2026",
    end: "Present",
    location: "Orange County, CA",
    mode: "Hybrid",
    headline: "Security engineering for a county government: telemetry pipelines, detections, incident response and forensics.",
    // Headline wins, shown as holograms on the train. Every one is backed by a bullet below.
    wins: [
      { tag: "AI agent visibility", text: "Delivered Claude Code usage telemetry end to end after earlier attempts stalled, then built detections on top of it." },
      { tag: "Cribl SME", text: "Design and build the pipelines that deliver security telemetry from multiple county agencies to the SIEM." },
      { tag: "NemesIIS forensics", text: "Performed forensics in a NemesIIS (CVE-2026-142748) investigation and studied the associated ARTEX activity." },
      { tag: "Forensic tooling", text: "Built FOGLight, a Go live-response collector the forensics team used in an active malware investigation." },
    ],
    bullets: [
      "The security engineering team's Cribl subject-matter expert: design and build the collectors, pipelines, routes and destinations that deliver security telemetry from multiple county agencies to the SIEM.",
      "Delivered end-to-end ingestion of Claude Code (AI coding assistant) usage telemetry after earlier attempts had stalled: diagnosed the misconfigurations and built the collector-to-destination pipeline, giving the security team visibility into AI tool usage.",
      "Build detections around AI coding agents such as Claude Code, on top of that telemetry pipeline.",
      "Migrated an agency's endpoints from Azure Arc to Cribl Edge and onboarded agency endpoints to Azure Monitor Data Collection Rules (DCRs), expanding endpoint log coverage.",
      "Built SQL audit logging pipelines to bring database activity into security monitoring.",
      "Engineer custom detections for CyberArk privileged-access audit logs to surface misuse of high-privilege credentials.",
      "Triage EDR and SIEM alerts and investigate incidents with CrowdStrike Falcon and Real Time Response (RTR).",
      "Performed forensic analysis in an investigation of NemesIIS (CVE-2026-142748), the critical pre-authentication ASP.NET/IIS remote code execution flaw, and studied its exploitation and the associated activity of ARTEX, the open-source AI pentest framework tied to the campaign.",
      "Root-caused recurring brute-force alerts against a Domain Admin account: used RTR to trace them to a SolarWinds Orion agent authenticating as IP\\admin instead of HOSTNAME\\admin, which routed local logins to the domain controller. Wrote the remediation report that led to an environment-wide configuration fix and eliminated the false-positive noise.",
      {
        before:
          "Built FOGLight, a Go volatile-memory and live-response collector (WinPmem plus concurrent WMI queries) compiled to a single binary. It outperformed the PowerShell tool it replaced and was used by the forensics team in an active malware investigation. Released an open-source edition, ",
        link: { href: links.defog, label: "DeFOG" },
        after: ".",
      },
    ],
  },
  {
    id: "csuf-it",
    role: "IT Support Specialist",
    org: "California State University, Fullerton",
    type: "Part-time",
    start: "Sep 2024",
    end: "Jun 2026",
    location: "Fullerton, CA",
    mode: "Hybrid",
    bullets: [
      "Resolved software, hardware, account access and workstation issues for students and faculty in a high-volume support environment.",
      "Troubleshot endpoint, login and deployment issues, documented resolutions in ServiceNow, and helped image and deploy campus systems.",
    ],
  },
  {
    id: "ar-research",
    role: "Research Assistant, Augmented Reality",
    org: "California State University, Fullerton",
    type: "Research",
    start: "Oct 2025",
    end: "May 2026",
    location: "Fullerton, CA",
    mode: null,
    bullets: [
      "Built the core of an iPhone accessory try-on app with markerless wrist tracking using Google MediaPipe, rendering virtual watches anchored to the user's wrist in real time.",
      "Applied 3D geometry to estimate wrist position, orientation and scale from hand landmarks, producing a stable, immersive try-on for research on combining AR with AI/ML.",
    ],
  },
  {
    id: "boundary-rss",
    role: "Machine Learning Engineer",
    org: "Boundary RSS",
    type: "Startup",
    start: "Feb 2026",
    end: "Apr 2026",
    location: "Irvine, CA",
    mode: null,
    bullets: [
      "Built a multiclass convolutional neural network (CNN) classifier to categorize fault types, establishing a classical baseline.",
      "Developed a hybrid quantum-classical classifier with PennyLane quantum circuit simulation and benchmarked it against the CNN to evaluate whether quantum layers improved performance.",
    ],
  },
  {
    id: "cyber-clinic",
    role: "Cybersecurity Associate",
    org: "Orange County Cyber Innovation Clinic",
    orgDetail: "CSUF Center for Cybersecurity",
    type: "Apprenticeship",
    start: "Jan 2025",
    end: "May 2025",
    location: "Fullerton, CA",
    mode: "Hybrid",
    bullets: [
      "Delivered cybersecurity awareness training on phishing, password security and scams.",
      "Coached participants preparing for the CompTIA Security+ certification.",
    ],
  },
  {
    id: "geek-squad",
    role: "Geek Squad",
    org: "Best Buy",
    type: "Part-time",
    start: "Jun 2022",
    end: "Jul 2024",
    location: "San Bernardino, CA",
    mode: null,
    bullets: [
      "Diagnosed and repaired hardware, OS, networking and software issues, and performed malware removal and recovery for victims of scams and cybercrime.",
    ],
    roles: [
      {
        role: "Advanced Repair Agent",
        start: "Aug 2023",
        end: "Jul 2024",
        location: null,
        bullets: ["Promoted from Consultation Agent. Performed hardware and software repairs to company SOPs and kept clients updated on repair status."],
      },
      {
        role: "Consultation Agent",
        start: "Jun 2022",
        end: "Aug 2023",
        location: null,
        bullets: ["Customer-facing troubleshooting across IT and security issues, including helping victims of malware and scams."],
      },
    ],
  },
];

// Earlier jobs, shown as a compact list under the timeline.
export const sideQuests = [
  { role: "Game Advisor", org: "GameStop", start: "Nov 2021", end: "Jul 2022" },
  { role: "Sales Associate", org: "Tilly's", start: "Nov 2021", end: "Jun 2022" },
  { role: "Sales Associate (Seasonal)", org: "H&M", start: "Jul 2021", end: "Oct 2021" },
  { role: "Warehouse Associate", org: "Amazon", start: "Sep 2020", end: "May 2021" },
];

// Leadership, competitions and talks.
export const feats = [
  {
    id: "oss",
    title: "Blue Team Lead (Volunteer)",
    org: "Offensive Security Society (OSS), CSUF",
    when: "2025 – Present",
    note: "Lead defensive security practice (Linux administration, monitoring, logging) and guide students through hardening and incident response exercises.",
  },
  {
    id: "icpc",
    title: "ICPC competitor",
    org: "Competitive programming",
    when: null,
    note: "Codeforces and LeetCode practice for the International Collegiate Programming Contest.",
  },
  {
    id: "talk",
    title: "“What Does a Cybersecurity Engineer Actually Do?”",
    org: "Workshop, university cybersecurity club",
    when: "Nov 2026",
    note: null,
  },
];

export default experience;
