import type { Metadata } from "next";
import Link from "next/link";
import { cvCertifications, cvEducation, cvHeader, cvRoles, cvSkills } from "@/content/cv";

export const metadata: Metadata = { title: "Plain resume. Natalia Mawyin", description: "Plain text resume of Natalia Mawyin Cabay." };

export default function Resume() {
  return (
    <main className="resume">
      <p><Link href="/">Back to the chart</Link></p>
      <h1>{cvHeader.name}</h1>
      <p>{cvHeader.place}. {cvHeader.links.map((l) => l.label).join(", ")}</p>
      <h2>Experience</h2>
      {cvRoles.map((role) => (
        <section key={role.title + role.organization}>
          <h3>{role.title}, {role.organization}, {role.place}. {role.period}</h3>
          <ul>{role.points.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      ))}
      <h2>Education</h2>
      <p>{cvEducation.degree}, {cvEducation.school}. {cvEducation.period}</p>
      <h2>Certificates</h2>
      <ul>{cvCertifications.map((c) => <li key={c}>{c}</li>)}</ul>
      <h2>Skills</h2>
      <ul>{cvSkills.map((s) => <li key={s.heading}>{s.heading}: {s.items}</li>)}</ul>
    </main>
  );
}
