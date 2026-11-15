import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { cvCertifications, cvEducation, cvHeader, cvRoles, cvSkills } from "@/content/cv";

export const metadata: Metadata = { title: "Plain resume. Natalia Mawyin", description: "Plain text resume of Natalia Mawyin Cabay." };

function certificate(text: string) {
  const match = /^(.*?)\s*\(([^)]+)\)(.*)$/.exec(text);
  if (!match) return { when: "", what: text };
  return { when: match[2], what: `${match[1]}${match[3]}`.replace(/\s+/g, " ").trim() };
}

export default function Resume() {
  return (
    <div className="page">
      <Masthead />
      <main className="resume">
        <header className="resume-head">
          <p className="sheetno">Plain resume</p>
          <h1>{cvHeader.name}</h1>
          <p className="resume-place">{cvHeader.place}. {cvHeader.links.map((l, i) => <span key={l.href}>{i > 0 && ", "}<a href={l.href} rel="noopener">{l.label}</a></span>)}</p>
        </header>

        <section aria-labelledby="r-work">
          <h2 id="r-work">Work</h2>
          {cvRoles.map((role) => (
            <article key={role.title + role.organization} className="resume-row">
              <p className="resume-when num">{role.period}</p>
              <div>
                <h3>{role.title}, <i>{role.organization}</i></h3>
                {role.points.map((p) => <p key={p} className="resume-point">{p}</p>)}
              </div>
            </article>
          ))}
        </section>

        <section aria-labelledby="r-study">
          <h2 id="r-study">Study</h2>
          <article className="resume-row">
            <p className="resume-when num">{cvEducation.period}</p>
            <div><h3>{cvEducation.degree}, <i>{cvEducation.school}</i></h3></div>
          </article>
        </section>

        <section aria-labelledby="r-certs">
          <h2 id="r-certs">Certificates</h2>
          {cvCertifications.map((c) => {
            const { when, what } = certificate(c);
            return (
              <article key={c} className="resume-row">
                <p className="resume-when num">{when}</p>
                <div><p className="resume-point">{what}</p></div>
              </article>
            );
          })}
        </section>

        <section aria-labelledby="r-skills">
          <h2 id="r-skills">Tools</h2>
          {cvSkills.map((s) => (
            <article key={s.heading} className="resume-row">
              <p className="resume-when">{s.heading}</p>
              <div><p className="resume-point">{s.items}</p></div>
            </article>
          ))}
        </section>

        <p className="resume-back"><Link href="/">Back to the chart</Link></p>
      </main>
    </div>
  );
}
