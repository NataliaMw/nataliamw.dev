import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/Masthead";
import { StationInset } from "@/components/StationInset";
import { assertCaseStudies, caseStudies, findCaseStudy, publicClaimText, type Claim } from "@/content/caseStudies";

assertCaseStudies();

type StudyPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({ params }: StudyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const study = findCaseStudy(slug);
  if (!study) return {};
  return { title: `${study.title}. Hoja Guayaquil`, description: study.line };
}

const statusWord = { surveyed: "Surveyed", reported: "Reported", unsurveyed: "Unsurveyed" } as const;

function ClaimRow({ claim }: { claim: Claim }) {
  return (
    <div className={`claim claim-${claim.status}`}>
      <span className="hide">{statusWord[claim.status]} claim. </span>
      {claim.status === "surveyed" && claim.evidence && (
        <span className="claim-tag furniture">
          Surveyed · source: <a href={claim.evidence.href}>{claim.evidence.label}</a>
        </span>
      )}
      {claim.status === "unsurveyed" && <span className="claim-tag furniture">Unsurveyed</span>}
      <p>{publicClaimText(claim)}</p>
    </div>
  );
}

export default async function StationPage({ params }: StudyPageProps) {
  const { slug } = await params;
  const study = findCaseStudy(slug);
  if (!study) notFound();
  const index = caseStudies.findIndex((entry) => entry.slug === slug);
  const number = String(index + 1).padStart(2, "0");
  const previous = caseStudies[index - 1];
  const next = caseStudies[index + 1];

  return (
    <div className="station-page">
      <div className="ruler" aria-hidden="true" />
      <Masthead current="stations" />
      <header className="station-head">
        <div className="station-title">
          <p className="number-large" aria-label={`Station ${number}`}>
            {number}
          </p>
          <h1>{study.title}</h1>
          <p className="line">{study.line}</p>
        </div>
        <StationInset slug={study.slug} number={number} caption={`Station ${number} on the sheet`} />
      </header>

      <main style={{ display: "contents" }}>
        <section className="study-block" aria-labelledby="built">
          <div className="section-head">
            <h2 id="built">What was built</h2>
          </div>
          <div className="claims">
            {study.built.map((claim) => (
              <ClaimRow key={claim.text} claim={claim} />
            ))}
          </div>
        <dl className="facts">
                <div>
                  <dt>Context</dt>
                  <dd>{study.context}</dd>
                </div>
                <div>
                  <dt>Period</dt>
                  <dd>{study.period}</dd>
                </div>
                <div>
                  <dt>Stack</dt>
                  <dd>{study.stack.join(", ")}</dd>
                </div>
              </dl>

        </section>

        {study.plate && (
          <figure className="plate">
            <Image src={study.plate.src} width={study.plate.width} height={study.plate.height} alt={study.plate.alt} sizes="(max-width: 959px) 100vw, 880px" />
            <figcaption className="furniture">
              {study.plate.caption} Printed in two inks. <a href={study.plate.original}>Unaltered screenshot</a>.
            </figcaption>
          </figure>
        )}

        <section className="study-block" aria-labelledby="result">
          <div className="section-head">
            <h2 id="result">Result</h2>
          </div>
          <div className="claims">
            {[...study.result, study.placing].map((claim) => (
              <ClaimRow key={claim.text} claim={claim} />
            ))}
          </div>
          <aside className="errata" aria-label="Errata">
            {study.errata.map((claim, errIndex) => (
              <div className="slip" key={claim.text}>
                <span className="furniture">
                  Errata {number}.{errIndex + 1}
                  {claim.status === "surveyed" && claim.evidence ? " · surveyed" : ""}
                </span>
                {publicClaimText(claim)}
                {claim.status === "surveyed" && claim.evidence && (
                  <>
                    {" "}
                    <a href={claim.evidence.href}>{claim.evidence.label}</a>
                  </>
                )}
              </div>
            ))}
          </aside>
        </section>

        {study.links.length > 0 && (
          <p className="station-links furniture">
            Evidence:{" "}
            {study.links.map((link, linkIndex) => (
              <span key={link.href}>
                {linkIndex > 0 && " · "}
                <a href={link.href} rel="noopener">
                  {link.label}
                </a>
              </span>
            ))}
          </p>
        )}

        <nav className="station-nav furniture" aria-label="Neighbouring stations">
          <span>
            {previous && (
              <Link href={`/work/${previous.slug}/`}>
                ← {String(index).padStart(2, "0")} {previous.title}
              </Link>
            )}
          </span>
          <Link href="/">Back to the sheet</Link>
          <span>
            {next && (
              <Link href={`/work/${next.slug}/`}>
                {String(index + 2).padStart(2, "0")} {next.title} →
              </Link>
            )}
          </span>
        </nav>
      </main>
    </div>
  );
}
