// Mirrors the scoring logic in the frontend (frontend/src/utils/verdict.js,
// score.js) just closely enough to build a deterministic, human-readable
// fallback summary when no AI provider is configured. Kept intentionally
// small and dependency-free.

function level(condition, warnCondition) {
  if (condition) return "good";
  if (warnCondition) return "warn";
  return "bad";
}

export function summarizeMetrics(report) {
  const notes = [];
  const issues = [];
  const wins = [];

  const statusLevel = report.status >= 200 && report.status < 300 ? "good" : report.status < 400 ? "warn" : "bad";
  if (statusLevel === "good") wins.push("the page responds with a healthy HTTP status");
  else issues.push(`the page returned HTTP ${report.status}, which visitors and crawlers may treat as a failure`);

  const speedLevel = level(report.responseTime <= 600, report.responseTime <= 2000);
  if (speedLevel === "good") wins.push("it loads quickly");
  else if (speedLevel === "warn") notes.push("response time is a little slow and could cost conversions under load");
  else issues.push(`response time is ${report.responseTime}ms, slow enough to hurt both users and search ranking`);

  if (!report.title) issues.push("the page has no <title>, a basic and easy SEO fix");
  else if (report.title.length < 15 || report.title.length > 65)
    notes.push("the page title's length isn't in the ideal range for search results");
  else wins.push("the title tag is present and well-sized");

  if (!report.metaDescription) issues.push("there's no meta description, so search engines will auto-generate one");
  else if (report.metaDescription.length < 50 || report.metaDescription.length > 160)
    notes.push("the meta description length could be tightened for search snippets");
  else wins.push("the meta description is well-formed");

  if (report.h1Count === 0) issues.push("there is no H1 heading, which weakens both SEO and page structure");
  else if (report.h1Count > 1) notes.push("multiple H1 headings were found, which can confuse the page outline");
  else wins.push("heading structure looks correct with a single H1");

  if (report.missingAltImages === 0) wins.push("every image has alt text, which is good for accessibility");
  else if (report.missingAltImages <= 3)
    notes.push(`${report.missingAltImages} image(s) are missing alt text`);
  else issues.push(`${report.missingAltImages} images are missing alt text, a real accessibility gap`);

  if (report.wordCount < 100) issues.push("the page has very little text content, which limits SEO value");
  else if (report.wordCount < 300) notes.push("content is on the thin side");
  else wins.push("there's a healthy amount of on-page content");

  return { wins, notes, issues };
}

export function buildFallbackSummary(report) {
  const { wins, notes, issues } = summarizeMetrics(report);

  const parts = [];
  if (issues.length === 0 && notes.length === 0) {
    parts.push(`${report.url} looks healthy overall: ${wins.join(", ")}.`);
  } else {
    parts.push(
      `A quick read on ${report.url}: ${wins.length ? wins.join(", ") + "." : "the fundamentals are mostly in place."}`
    );
    if (issues.length) {
      parts.push(`The priority fixes are that ${issues.join("; ")}.`);
    }
    if (notes.length) {
      parts.push(`Worth a look when there's time: ${notes.join("; ")}.`);
    }
  }

  return parts.join(" ");
}
