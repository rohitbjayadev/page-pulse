import {
  statusVerdict,
  responseTimeVerdict,
  titleVerdict,
  metaDescriptionVerdict,
  h1Verdict,
  missingAltVerdict,
  wordCountVerdict,
} from "./verdict.js";

// Each metric contributes points out of its weight. "good" scores full
// weight, "warn" scores half, "bad" scores zero. Weights sum to 100.
const WEIGHTS = {
  status: 20,
  responseTime: 15,
  title: 15,
  metaDescription: 15,
  h1: 15,
  missingAlt: 10,
  wordCount: 10,
};

function pointsFor(level, weight) {
  if (level === "good") return weight;
  if (level === "warn") return weight * 0.5;
  return 0;
}

export function gradeFor(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export function computeScore(report) {
  const raw =
    pointsFor(statusVerdict(report.status).level, WEIGHTS.status) +
    pointsFor(responseTimeVerdict(report.responseTime).level, WEIGHTS.responseTime) +
    pointsFor(titleVerdict(report.title).level, WEIGHTS.title) +
    pointsFor(metaDescriptionVerdict(report.metaDescription).level, WEIGHTS.metaDescription) +
    pointsFor(h1Verdict(report.h1Count).level, WEIGHTS.h1) +
    pointsFor(missingAltVerdict(report.missingAltImages).level, WEIGHTS.missingAlt) +
    pointsFor(wordCountVerdict(report.wordCount).level, WEIGHTS.wordCount);

  const score = Math.round(raw);
  return { score, grade: gradeFor(score) };
}
