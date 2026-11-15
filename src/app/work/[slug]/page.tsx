import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/Masthead";
import { SailingDirection } from "@/components/SailingDirection";
import { assertCaseStudies } from "@/content/caseStudies";
import { buildEntries } from "@/lib/chart-data";

assertCaseStudies();

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return buildEntries().map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = buildEntries().find((e) => e.slug === slug);
  if (!entry) return {};
  return { title: `${entry.study.title}. Sailing Direction, Chart No. 1`, description: entry.study.line };
}

export default async function WorkEntry({ params }: Props) {
  const { slug } = await params;
  const entries = buildEntries();
  const entry = entries.find((e) => e.slug === slug);
  if (!entry) notFound();
  return (
    <div className="page">
      <Masthead />
      <main className="below">
        <p className="note"><Link href="/">Back to the chart</Link></p>
        <SailingDirection entry={entry} total={entries.length} heading="h1" />
      </main>
    </div>
  );
}
