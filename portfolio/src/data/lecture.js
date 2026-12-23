// The classroom lecture: the slides the instructor presents in the Education
// scene, built from education.js, certifications.js and feats. `say` is the
// instructor's speech bubble. Edit those files, not this one, to change facts.
import education from "./education";
import certifications from "./certifications";
import { feats } from "./experience";

const when = (e) => (e.start ? `${e.start} – ${e.end}` : e.end);
const degrees = education.filter((e) => !e.degree.startsWith("A.S."));
const foundations = education.filter((e) => e.degree.startsWith("A.S."));

export const slides = [
  {
    id: "intro",
    kicker: "Cyber Lab · today's lecture",
    title: "Education & certifications",
    lines: [`${degrees.length} degrees in progress or done, ${foundations.length} associate degrees, ${certifications.length} certifications`],
    list: degrees.map((e) => e.degree),
    say: "Today's lecture: Noah's education and certifications.",
  },
  ...degrees.map((e) => ({
    id: e.id,
    kicker: [e.school, e.status].filter(Boolean).join(" · "),
    title: e.degree,
    lines: [when(e), e.note].filter(Boolean),
    // the note is first person, so it stays on the board and out of the teacher's mouth
    say: `${e.status === "in progress" ? "In progress now" : "Completed"}: ${e.degree}, at ${e.school}.`,
  })),
  {
    id: "foundations",
    kicker: "Where it started",
    title: "Foundations",
    list: foundations.map((e) => `${e.degree} · ${e.school} · ${when(e)}`),
    say: `Foundations at ${foundations[0] ? foundations[0].school : "community college"}: ${foundations.map((e) => e.degree).join(" and ")}.`,
  },
  {
    id: "certs",
    kicker: "Certifications",
    title: "Certified",
    list: certifications.map((c) => [c.name, c.issuer, c.issued, c.expires && `valid to ${c.expires}`].filter(Boolean).join(" · ")),
    say: `Certifications: ${certifications
      .slice(0, 2)
      .map((c) => c.name)
      .join(" and ")} lead the list.`,
  },
  {
    id: "feats",
    kicker: "Outside the classroom",
    title: "Leadership & talks",
    list: feats.map((f) => [f.title, f.org, f.when].filter(Boolean).join(" · ")),
    say: feats[0] ? `Leadership: ${feats[0].title}, ${feats[0].org}.` : "Leadership and talks.",
  },
];
