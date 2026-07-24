// Turns the raw numbers in an audit report into a small set of qualitative
// reads ("good" / "warn" / "bad") so the UI can render color and language
// consistently instead of leaving the person to interpret raw numbers.

export function statusVerdict(status) {
  if (status >= 200 && status < 300) return { level: "good", note: "Responding normally" };
  if (status >= 300 && status < 400) return { level: "warn", note: "Redirecting" };
  return { level: "bad", note: "Not responding as expected" };
}

export function responseTimeVerdict(ms) {
  if (ms <= 600) return { level: "good", note: "Fast" };
  if (ms <= 2000) return { level: "warn", note: "Could be faster" };
  return { level: "bad", note: "Slow" };
}

export function titleVerdict(title) {
  if (!title) return { level: "bad", note: "Missing" };
  if (title.length < 15 || title.length > 65) return { level: "warn", note: "Non-ideal length" };
  return { level: "good", note: "Present" };
}

export function metaDescriptionVerdict(desc) {
  if (!desc) return { level: "bad", note: "Missing" };
  if (desc.length < 50 || desc.length > 160) return { level: "warn", note: "Non-ideal length" };
  return { level: "good", note: "Present" };
}

export function h1Verdict(count) {
  if (count === 1) return { level: "good", note: "One H1, as expected" };
  if (count === 0) return { level: "bad", note: "No H1 found" };
  return { level: "warn", note: "Multiple H1s" };
}

export function missingAltVerdict(count) {
  if (count === 0) return { level: "good", note: "All images labeled" };
  if (count <= 3) return { level: "warn", note: "A few images unlabeled" };
  return { level: "bad", note: "Many images unlabeled" };
}

export function wordCountVerdict(count) {
  if (count >= 300) return { level: "good", note: "Substantial content" };
  if (count >= 100) return { level: "warn", note: "Thin content" };
  return { level: "bad", note: "Very little content" };
}

/**
 * Rolls every per-metric verdict up into one overall read used to color the
 * pulse trace and headline the report.
 */
export function overallVerdict(report) {
  const levels = [
    statusVerdict(report.status).level,
    responseTimeVerdict(report.responseTime).level,
    titleVerdict(report.title).level,
    metaDescriptionVerdict(report.metaDescription).level,
    h1Verdict(report.h1Count).level,
    missingAltVerdict(report.missingAltImages).level,
    wordCountVerdict(report.wordCount).level,
  ];

  if (levels.includes("bad")) return "critical";
  if (levels.includes("warn")) return "warning";
  return "healthy";
}
