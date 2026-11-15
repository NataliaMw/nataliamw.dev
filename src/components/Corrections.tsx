import Link from "next/link";
import { cvCertifications, cvEducation, cvHeader, cvRoles, cvSkills } from "@/content/cv";

export function Corrections({ heading = "h2" }: { heading?: "h1" | "h2" }) {
  const Heading = heading;
  return (
    <section id="corrections" className="corrections" aria-labelledby="corrections-h">
      <p className="sheetno">Table of Corrections</p>
      <Heading id="corrections-h" className="section-title">Corrections to the edition, in order of issue</Heading>
      <p className="note">
        {cvHeader.name}, {cvHeader.place}.{" "}
        {cvHeader.links.map((link, i) => (
          <span key={link.href}>{i > 0 && ", "}<a href={link.href} rel="noopener">{link.label}</a></span>
        ))}
        . <Link href="/resume/">Plain resume</Link>. The phone number is left out on purpose.
      </p>
      <table>
        <caption className="hide">Work, study and certificates as corrections to the chart</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Correction</th></tr></thead>
        <tbody>
          {cvRoles.map((role) => (
            <tr key={role.title + role.organization}>
              <td className="num">{role.period}</td>
              <td>
                <p className="role">{role.title}, {role.organization} <span className="place">{role.place}</span></p>
                <ul>{role.points.map((point) => <li key={point}>{point}</li>)}</ul>
              </td>
            </tr>
          ))}
          <tr>
            <td className="num">{cvEducation.period}</td>
            <td><p className="role">{cvEducation.degree}, {cvEducation.school}</p></td>
          </tr>
          <tr>
            <td className="num">Certificates</td>
            <td><ul>{cvCertifications.map((c) => <li key={c}>{c}</li>)}</ul></td>
          </tr>
          <tr>
            <td className="num">Skills</td>
            <td><ul>{cvSkills.map((s) => <li key={s.heading}><b className="plain-b">{s.heading}.</b> {s.items}</li>)}</ul></td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
