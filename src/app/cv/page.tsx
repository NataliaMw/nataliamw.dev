import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { StationInset } from "@/components/StationInset";
import { caseStudies } from "@/content/caseStudies";
import { cvCertifications, cvEducation, cvHeader, cvRoles, cvSkills } from "@/content/cv";
import { splitSkillItems, stationsUsing } from "@/content/xref";

export const metadata: Metadata = {
  title: "Index (CV). Hoja Guayaquil",
  description: "Work experience, education, certifications and skills of Natalia Mawyin Cabay.",
};

const pad = (n: number) => String(n).padStart(2, "0");

function SkillLine({ items }: { items: string }) {
  const tokens = splitSkillItems(items);
  return (
    <>
      {tokens.map((token, tokenIndex) => {
        const stations = stationsUsing(token, caseStudies);
        return (
          <span key={token}>
            {token}
            {stations.map((station) => (
              <Link key={station} className="xref furniture" href={`/work/${caseStudies[station - 1].slug}/`} aria-label={`Station ${pad(station)}: ${caseStudies[station - 1].title}`}>
                {pad(station)}
              </Link>
            ))}
            {tokenIndex < tokens.length - 1 ? ", " : ""}
          </span>
        );
      })}
    </>
  );
}

export default function CvPage() {
  return (
    <div className="index-page">
      <div className="ruler" aria-hidden="true" />
      <Masthead current="index" />
      <header className="station-head">
        <div className="station-title">
          <h1>{cvHeader.name}</h1>
          <p className="line">{cvHeader.place}</p>
          <p className="cv-links furniture">
            {cvHeader.links.map((link, linkIndex) => (
              <span key={link.href}>
                {linkIndex > 0 && " · "}
                <a href={link.href} rel="noopener">
                  {link.label}
                </a>
              </span>
            ))}
          </p>
        </div>
        <StationInset point="triangulation" caption="Guayaquil, triangulation point" />
      </header>
      <main className="cv-body">
        <div className="cv-main">
          <section aria-labelledby="work">
            <div className="section-head">
              <h2 id="work">Work experience</h2>
            </div>
            {cvRoles.map((role) => (
              <article key={role.title} className="cv-entry">
                <p className="cv-period furniture">{role.period}</p>
                <div>
                  <h3>
                    {role.title}, {role.organization}
                  </h3>
                  <p className="cv-place">{role.place}</p>
                  <ul>
                    {role.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </section>
          <section aria-labelledby="education" style={{ marginTop: 40 }}>
            <div className="section-head">
              <h2 id="education">Education</h2>
            </div>
            <article className="cv-entry">
              <p className="cv-period furniture">{cvEducation.period}</p>
              <div>
                <h3>{cvEducation.degree}</h3>
                <p className="cv-place">{cvEducation.school}</p>
              </div>
            </article>
          </section>
          <section aria-labelledby="certifications" style={{ marginTop: 40 }}>
            <div className="section-head">
              <h2 id="certifications">Certifications</h2>
            </div>
            <ul className="cv-plain">
              {cvCertifications.map((entry) => (
                <li key={entry}>{entry}</li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="cv-skills" aria-labelledby="skills">
          <div className="section-head">
            <h2 id="skills">Skills</h2>
          </div>
          <p className="cv-skills-note furniture">A number is a station whose stack lists that skill.</p>
          <dl className="index-skills">
            {cvSkills.map((group) => (
              <div key={group.heading}>
                <dt>{group.heading}</dt>
                <dd>{group.heading === "Languages" ? group.items : <SkillLine items={group.items} />}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </main>
    </div>
  );
}
