// Skills, focused on security and AI. `learning` lists things I'm actively
// studying (each one also appears in focus.js).
const skills = [
  {
    id: "detection",
    title: "Detection engineering",
    items: ["SIEM detection engineering", "CrowdStrike Falcon (EDR, RTR)", "CyberArk privileged-access detections", "Threat hunting", "Incident response"],
    learning: ["Detection-as-code", "ATT&CK coverage mapping"],
  },
  {
    id: "telemetry",
    title: "Security telemetry",
    items: ["Cribl Stream / Edge (CCE L3)", "Azure Monitor & DCRs", "Azure Arc", "SQL audit logging", "Endpoint log coverage"],
  },
  {
    id: "ai",
    title: "AI security",
    items: ["AI agent telemetry", "Detections for AI coding agents"],
    learning: ["Prompt injection & tool-use abuse", "Agent sandboxing & audit trails", "LLM threat modeling", "AI red-teaming"],
  },
  {
    id: "ml",
    title: "Machine learning",
    items: ["Deep learning (CNNs)", "Quantum ML (PennyLane)", "Computer vision (MediaPipe)"],
  },
  {
    id: "forensics",
    title: "Forensics & Windows internals",
    items: ["Memory forensics (WinPmem)", "Live response (WMI)", "IIS / ASP.NET exploitation forensics", "Windows internals", "Active Directory", "Sysinternals"],
  },
  {
    id: "tooling",
    title: "Security tooling languages",
    items: ["Python", "C / C++", "Rust", "Go", "PowerShell / Bash", "SQL"],
  },
  {
    id: "lowlevel",
    title: "Low-level & hardware security",
    items: ["Linux & networking", "Wireshark / Nmap", "Wazuh / Splunk"],
    learning: ["Kernel anti-cheat internals", "Secure boot & firmware RE", "Embedded & ICS security"],
  },
];

export default skills;
