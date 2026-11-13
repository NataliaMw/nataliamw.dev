import type { Metadata } from "next";
import { SiteNav } from "@/components/SiteNav";
import {
  cvCertifications,
  cvEducation,
  cvHeader,
  cvRoles,
  cvSkills,
} from "@/content/cv";

export const metadata: Metadata = {
  title: "CV | Natalia Mawyin",
  description: "Work experience, education, certifications and skills of Natalia Mawyin Cabay.",
};

export default function CvPage() {
  return (
    <main className="page">
      <SiteNav />
      <h1 className="page-title">{cvHeader.name}</h1>
      <p className="lede">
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

      <section className="study-section">
        <h2>Work experience</h2>
        {cvRoles.map((role) => (
          <article key={role.title} className="cv-role">
            <h3>
              {role.title}, {role.organization}
            </h3>
            <p className="study-context">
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

      <section className="study-section">
        <h2>Education</h2>
        <h3>{cvEducation.degree}</h3>
        <p className="study-context">
          {cvEducation.school} · {cvEducation.period}
        </p>
      </section>

      <section className="study-section">
        <h2>Certifications</h2>
        <ul>
          {cvCertifications.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
      </section>

      <section className="study-section">
        <h2>Skills</h2>
        <dl className="skills">
          {cvSkills.map((group) => (
            <div key={group.heading}>
              <dt>{group.heading}</dt>
              <dd>{group.items}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
