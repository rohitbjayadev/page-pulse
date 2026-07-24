import * as cheerio from "cheerio";

/**
 * Extracts the audit metrics Page Pulse reports on from raw HTML.
 * Kept pure (no I/O) so it is trivially unit-testable.
 */
export function parseAuditMetrics(html) {
  if (typeof html !== "string") {
    // Cheerio's own error here is inconsistent (different message/type per
    // input: undefined vs a number vs an array all fail differently), which
    // makes it unsafe for a caller to pattern-match on. Normalize to one
    // clear, typed error instead.
    throw new TypeError("parseAuditMetrics expects an HTML string");
  }

  const $ = cheerio.load(html);

  const title = $("head > title").first().text().trim() || null;

  const metaDescription =
    $('meta[name="description"]').attr("content")?.trim() ||
    $('meta[property="og:description"]').attr("content")?.trim() ||
    null;

  const h1Count = $("h1").length;

  const images = $("img");
  let missingAltImages = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") {
      missingAltImages += 1;
    }
  });

  // Approximate word count from visible body text, ignoring script/style/noscript.
  $("script, style, noscript, template").remove();
  const bodyText = $("body").text().replace(/\s+/g, " ").trim();
  const wordCount = bodyText.length === 0 ? 0 : bodyText.split(" ").length;

  return {
    title,
    metaDescription,
    h1Count,
    imageCount: images.length,
    missingAltImages,
    wordCount,
  };
}
