import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/SiteNav";
import { caseStudies, findCaseStudy } from "@/content/caseStudies";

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
  return { title: `${study.title} | Natalia Mawyin`, description: study.line };
}

function Section({ heading, paragraphs }: { heading: string; paragraphs: string[] }) {
  return (
    <section className="study-section">
      <h2>{heading}</h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </section>
  );
}

export default async function StudyPage({ params }: StudyPageProps) {
  const { slug } = await params;
  const study = findCaseStudy(slug);
  if (!study) notFound();

  return (
    <main className="page">
      <SiteNav />
      <p className="study-context">{study.context}</p>
      <h1 className="page-title">{study.title}</h1>
      <p className="lede">{study.line}</p>
      <dl className="facts">
        <div>
          <dt>When</dt>
          <dd>{study.period}</dd>
        </div>
        <div>
          <dt>Stack</dt>
          <dd>{study.stack.join(", ")}</dd>
        </div>
      </dl>
      <Section heading="What I built" paragraphs={study.built} />
      <Section heading="The result" paragraphs={study.result} />
      <Section heading="What failed" paragraphs={study.failed} />
      {study.links.length > 0 && (
        <p className="study-links">
          {study.links.map((link) => (
            <a key={link.href} href={link.href} rel="noopener">
              {link.label}
            </a>
          ))}
        </p>
      )}
    </main>
  );
}
