import test from "node:test";
import assert from "node:assert/strict";
import { caseStudies, claimTotals, stationNeedsRing, validateCaseStudies } from "../src/content/caseStudies.ts";

const clone = () => structuredClone(caseStudies);

test("the shipped case studies pass the survey", () => {
  assert.deepEqual(validateCaseStudies(caseStudies), []);
  assert.equal(caseStudies.length, 9);
});

test("a claim without a status fails", () => {
  const studies = clone();
  delete studies[0].built[0].status;
  assert.match(validateCaseStudies(studies).join("\n"), /missing or unknown status/);
});

test("an unsurveyed claim without a NATALIA marker fails", () => {
  const studies = clone();
  studies[2].placing = { text: "Placed second.", status: "unsurveyed" };
  assert.match(validateCaseStudies(studies).join("\n"), /unsurveyed claim without/);
});

test("a surveyed claim without a linked source fails", () => {
  const studies = clone();
  studies[2].result[1] = { text: "Verified.", status: "surveyed" };
  assert.match(validateCaseStudies(studies).join("\n"), /without a linked source/);
});

test("a marker on a reported claim fails", () => {
  const studies = clone();
  studies[0].built[0] = { text: "Something [NATALIA: x].", status: "reported" };
  assert.match(validateCaseStudies(studies).join("\n"), /carries a/);
});

test("unconfirmed outcomes get a hatched ring and are counted", () => {
  const totals = claimTotals(caseStudies);
  assert.ok(totals.unsurveyed >= 8);
  assert.ok(totals.surveyed >= 5);
  const open = caseStudies.filter(stationNeedsRing).map((s) => s.slug);
  assert.ok(open.includes("cold-case"));
  assert.ok(!open.includes("brote"));
});

test("only real artefacts are shown as plates", () => {
  const plates = caseStudies.filter((s) => s.plate).map((s) => s.slug);
  assert.deepEqual(plates.sort(), ["aegis", "cold-case"]);
});
