// Focus areas: what I do now and where I'm heading.
// `status`: "current" (day job), "building" (actively shipping), "exploring" (studying).
// Keep `done` to things I've actually done; studying goes in `learning`.
// `district` is the city scene behind each area (see districts.js).
const focus = [
  {
    id: "ai",
    district: 2,
    title: "AI & agent security",
    status: "current",
    summary: "AI agents now execute code and access production systems. I build the telemetry and detections that monitor them.",
    done: [
      "Delivered Claude Code usage telemetry end to end, giving the security team visibility into AI tool usage",
      "Building detections around AI coding agent activity",
      "ML engineering at Boundary RSS: a CNN classifier and a hybrid quantum-classical model",
    ],
    learning: ["Prompt injection and tool-use abuse", "Agent sandboxing, permissions and audit trails", "Red-teaming LLM applications"],
  },
  {
    id: "detection",
    district: 3,
    title: "Detection engineering & logging",
    status: "current",
    summary: "My current role: bringing the right telemetry into the SIEM and writing detections for real misuse.",
    done: [
      "Team's Cribl SME (Cribl Certified Engineer, Level 3), delivering telemetry from multiple county agencies",
      "CyberArk detections for misuse of high-privilege credentials",
      "Root-caused recurring domain-admin brute-force alerts; the fix was rolled out environment-wide",
      "Forensics in a NemesIIS (CVE-2026-142748) investigation, including the associated ARTEX activity",
    ],
    learning: ["Detection-as-code", "ATT&CK coverage mapping"],
  },
  {
    id: "systems",
    district: 4,
    title: "Systems programming & Rust",
    status: "building",
    summary: "Background in software engineering. I build security tooling in Python, C++, Rust and Go.",
    done: [
      "Built FOGLight, a Go memory and live-response collector used in an active malware investigation",
      "Released the open-source edition, DeFOG",
    ],
    learning: ["Windows internals and memory forensics"],
  },
  {
    id: "anticheat",
    district: 5,
    title: "Anti-cheat & game security",
    status: "exploring",
    summary: "Game integrity is a detection engineering problem: the same telemetry and detection discipline, applied to cheats.",
    done: ["Real-time 3D and AR work: MediaPipe tracking, 3D transforms, Unity", "Built this site's real-time three.js city"],
    learning: ["Kernel-mode anti-cheat and what it can see", "Memory integrity and process protection", "Server-side cheat detection telemetry"],
  },
  {
    id: "firmware",
    district: 6,
    title: "Firmware & console security",
    status: "exploring",
    summary: "Game consoles carry some of the most heavily attacked chains of trust in consumer technology. I study how they are built and how they fail.",
    done: ["M.S. Computer Engineering at CSUF (in progress)"],
    learning: ["Secure boot and chains of trust", "Firmware reverse engineering", "Fault injection and hardware attacks"],
  },
  {
    id: "cps",
    district: 7,
    title: "Cyber-physical & embedded",
    status: "exploring",
    summary: "Where software controls physical systems, security failures have physical consequences.",
    done: ["AR and robotics research at CSUF: real-time computer vision and sensors", "M.S. focus: embedded and cyber-physical security"],
    learning: ["Embedded C and microcontroller security", "ICS / OT protocols"],
  },
];

export const statusLabels = {
  current: "Current work",
  building: "Building",
  exploring: "Exploring",
};

export default focus;
