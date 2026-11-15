import { caseStudies, collectGaps } from "../src/content/caseStudies.ts";
import { SHEET_GAPS } from "../src/content/gaps.ts";

const lines = [...SHEET_GAPS, ...collectGaps(caseStudies)];
console.log(lines.join("\n"));
console.log(`\n${lines.length} open items for Natalia. None of them render on the site.`);
