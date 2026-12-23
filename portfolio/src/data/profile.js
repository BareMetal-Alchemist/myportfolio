// Who I am. Edit this file to change the hero, about section and meta copy.
const profile = {
  name: "Noah Scott",
  pronouns: "he/him",
  title: "Cybersecurity SOC Analyst",
  // Tagline.
  epithet: "Security across every layer of the stack",
  focus: ["AI Security", "Detection Engineering", "Systems & Rust", "Anti-Cheat", "Firmware"],
  location: "Orange County, CA",

  // One-line summary under the name.
  summary:
    "Detection engineering, security telemetry and incident response at SAIC, including detections for AI coding agents. Focused next on AI security and low-level security: anti-cheat, console firmware and cyber-physical systems.",

  // Three short beats. **Double asterisks** mark the phrase to highlight.
  intro: [
    {
      label: "Now",
      text: "SOC analyst on SAIC's security engineering team, supporting a county government's security operations: **detection engineering, telemetry pipelines and incident response**, including detections for **AI coding agents such as Claude Code**.",
    },
    {
      label: "Background",
      text: "Background in **software engineering**. I build security tooling in **Python, C++, Rust and Go**, and my **M.S. in Computer Engineering** at CSUF extends that work down to hardware.",
    },
    {
      label: "Next",
      text: "**AI security and frontier cybersecurity**, including **anti-cheat, console firmware and cyber-physical systems**: environments where a security failure has direct, real-world impact.",
    },
  ],

  // Quick facts shown next to the portrait.
  facts: [
    { label: "Role", value: "Cybersecurity SOC Analyst, SAIC (security engineering team)" },
    { label: "Education", value: "M.S. Computer Engineering (in progress), B.S. Computer Science" },
    { label: "Certifications", value: "Cribl Certified Engineer L3, CompTIA Security+" },
    { label: "Based in", value: "Orange County, CA" },
  ],

  portrait: {
    src: "/noah-scott-portrait-480.jpg",
    srcSet: "/noah-scott-portrait-480.jpg 480w, /noah-scott-portrait-760.jpg 760w",
    alt: "Noah Scott smiling in a light gray suit at California State University, Fullerton",
  },

  meta: {
    title: "Noah Scott · Cybersecurity SOC Analyst",
    description:
      "Noah Scott is a cybersecurity SOC analyst on SAIC's security engineering team, working on detection engineering, AI agent security and low-level tooling, and exploring anti-cheat, console firmware and cyber-physical security.",
    url: "https://noah-scott.onrender.com",
  },
};

export default profile;
