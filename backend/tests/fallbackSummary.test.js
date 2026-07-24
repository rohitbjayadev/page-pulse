import { buildFallbackSummary } from "../src/utils/fallbackSummary.js";

const healthyReport = {
  url: "https://example.com",
  status: 200,
  responseTime: 300,
  title: "A Well Sized Example Page Title",
  metaDescription: "A meta description that sits comfortably within the ideal fifty to one sixty character range.",
  h1Count: 1,
  missingAltImages: 0,
  wordCount: 500,
};

const troubledReport = {
  url: "https://broken-example.com",
  status: 500,
  responseTime: 4200,
  title: null,
  metaDescription: null,
  h1Count: 0,
  missingAltImages: 12,
  wordCount: 40,
};

describe("buildFallbackSummary", () => {
  test("produces an all-good summary for a healthy report", () => {
    const summary = buildFallbackSummary(healthyReport);
    expect(summary).toContain(healthyReport.url);
    expect(summary.toLowerCase()).toContain("healthy");
  });

  test("surfaces priority issues for a troubled report", () => {
    const summary = buildFallbackSummary(troubledReport);
    expect(summary).toContain(troubledReport.url);
    expect(summary).toMatch(/priority fixes/i);
    expect(summary).toMatch(/500/);
  });

  test("always returns a non-empty string", () => {
    expect(buildFallbackSummary(healthyReport).length).toBeGreaterThan(0);
    expect(buildFallbackSummary(troubledReport).length).toBeGreaterThan(0);
  });
});
