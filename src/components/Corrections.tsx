import Link from "next/link";
import { cvHeader } from "@/content/cv";

const CORRECTIONS = [
  { date: "2019 to 2023", text: "Insert: Bachelor of Science in Computer Science, ESPOL." },
  { date: "Feb to Aug 2022", text: "Insert: Logical Security Intern at Telconet. I built an Angular inventory system for the security operations team." },
  { date: "Apr 2023 to now", text: "Insert: Tech Lead at Jelou AI. I lead the Workflow Engine Service, an RPA engine with AI nodes, and own the AI Agents microservice." },
  { date: "May 2023 to now", text: "Insert: Laboratory Technician at ESPOL. I keep the lab environments for the software engineering courses running." },
];

export function Corrections({ heading = "h2" }: { heading?: "h1" | "h2" }) {
  const Heading = heading;
  return (
    <section id="corrections" className="corrections" aria-labelledby="corrections-h">
      <p className="sheetno">Table of Corrections</p>
      <Heading id="corrections-h" className="section-title">Four corrections since the first edition</Heading>
      <ol className="correction-list">
        {CORRECTIONS.map((c) => (
          <li key={c.date}>
            <span className="num correction-date">{c.date}</span>
            <span>{c.text}</span>
          </li>
        ))}
      </ol>
      <p className="note">
        Certificates, skills and the full bullets are on the <Link href="/resume/">plain resume</Link>. {cvHeader.name}, {cvHeader.place}.{" "}
        {cvHeader.links.map((link, i) => (
          <span key={link.href}>{i > 0 && ", "}<a href={link.href} rel="noopener">{link.label}</a></span>
        ))}
        .
      </p>
    </section>
  );
}
