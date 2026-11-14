import type { Metadata } from "next";
import { Masthead } from "@/components/Masthead";
import { cvCertifications, cvEducation, cvHeader, cvRoles, cvSkills } from "@/content/cv";

export const metadata: Metadata = {
  title: "Index (CV). Hoja Guayaquil",
  description: "Work experience, education, certifications and skills of Natalia Mawyin Cabay.",
};

export default function CvPage() {
  return (
    <div className="index-page">
      <div className="ruler" aria-hidden="true" />
      <Masthead current="index" />
      <header className="station-head">
        <p className="furniture">Sheet index</p>
        <h1>{cvHeader.name}</h1>
        <p className="line">
          {cvHeader.place}
          {cvHeader.links.map((link) => (
            <span key={link.href}>
              {" · "}
              <a href={link.href} rel="noopener">
                {link.label}
              </a>
            </span>
          ))}
        </p>
      </header>
      <main className="index-body">
        <section aria-labelledby="work">
          <div className="section-head">
            <span className="furniture">I</span>
            <h2 id="work">Work experience</h2>
          </div>
          {cvRoles.map((role) => (
            <article key={role.title} className="entry">
              <h3>
                {role.title}, {role.organization}
              </h3>
              <p className="furniture">
                {role.period} · {role.place}
              </p>
              <ul>
                {role.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>
        <section aria-labelledby="education" style={{ marginTop: 40 }}>
          <div className="section-head">
            <span className="furniture">II</span>
            <h2 id="education">Education</h2>
          </div>
          <h3>{cvEducation.degree}</h3>
          <p className="furniture">
            {cvEducation.school} · {cvEducation.period}
          </p>
        </section>
        <section aria-labelledby="certifications" style={{ marginTop: 40 }}>
          <div className="section-head">
            <span className="furniture">III</span>
            <h2 id="certifications">Certifications</h2>
          </div>
          <ul>
            {cvCertifications.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="skills" style={{ marginTop: 40 }}>
          <div className="section-head">
            <span className="furniture">IV</span>
            <h2 id="skills">Skills</h2>
          </div>
          <dl className="index-skills">
            {cvSkills.map((group) => (
              <div key={group.heading}>
                <dt>{group.heading}</dt>
                <dd>{group.items}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  );
}
