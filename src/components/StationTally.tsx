import type { CaseStudy, ClaimStatus } from "@/content/caseStudies";

const labels: Record<ClaimStatus, string> = { surveyed: "Surveyed", reported: "Reported", unsurveyed: "Unsurveyed" };
const classes: Record<ClaimStatus, string> = { surveyed: "", reported: "line-reported", unsurveyed: "line-unsurveyed" };

export function tallyOf(study: CaseStudy): Record<ClaimStatus, number> {
  const tally: Record<ClaimStatus, number> = { surveyed: 0, reported: 0, unsurveyed: 0 };
  for (const claim of [...study.built, ...study.result, study.placing, ...study.errata]) tally[claim.status] += 1;
  return tally;
}

export function StationTally({ study }: { study: CaseStudy }) {
  const tally = tallyOf(study);
  return (
    <p className="tally furniture">
      {(Object.keys(labels) as ClaimStatus[]).map((status) => (
        <span key={status}>
          <i className={`line-sample ${classes[status]}`} aria-hidden="true" />
          {labels[status]} {tally[status]}
        </span>
      ))}
    </p>
  );
}
