import { parseAuditMetrics } from "../src/utils/htmlParser.js";

describe("parseAuditMetrics", () => {
  test("extracts title, meta description, h1 count and word count", () => {
    const html = `
      <html>
        <head>
          <title>  My Test Page  </title>
          <meta name="description" content="A page about testing." />
        </head>
        <body>
          <h1>Welcome</h1>
          <h1>Second heading</h1>
          <p>Hello world this is a simple test page with some words.</p>
        </body>
      </html>
    `;

    const result = parseAuditMetrics(html);

    expect(result.title).toBe("My Test Page");
    expect(result.metaDescription).toBe("A page about testing.");
    expect(result.h1Count).toBe(2);
    expect(result.wordCount).toBeGreaterThan(5);
  });

  test("counts images missing alt text, treating empty alt as missing", () => {
    const html = `
      <html><body>
        <img src="a.png" alt="A cat" />
        <img src="b.png" alt="" />
        <img src="c.png" />
      </body></html>
    `;

    const result = parseAuditMetrics(html);

    expect(result.imageCount).toBe(3);
    expect(result.missingAltImages).toBe(2);
  });

  test("falls back to og:description when meta description is absent", () => {
    const html = `
      <html><head>
        <meta property="og:description" content="OG fallback description" />
      </head><body></body></html>
    `;

    const result = parseAuditMetrics(html);
    expect(result.metaDescription).toBe("OG fallback description");
  });

  test("handles a page with no head/body content gracefully", () => {
    const result = parseAuditMetrics("<html></html>");
    expect(result.title).toBeNull();
    expect(result.metaDescription).toBeNull();
    expect(result.h1Count).toBe(0);
    expect(result.wordCount).toBe(0);
  });

  test("strips script and style content out of the word count", () => {
    const html = `
      <html><body>
        <script>var shouldNotCount = "these words should not count";</script>
        <style>.a { color: red; /* not counted either */ }</style>
        <p>Only these four words</p>
      </body></html>
    `;
    const result = parseAuditMetrics(html);
    expect(result.wordCount).toBe(4);
  });

  // --- Failure cases -------------------------------------------------
  // These matter because runAudit() in audit.service.js only wraps this
  // call in a try/catch and rethrows a generic SERVER_ERROR - it never
  // inspects *why* parsing failed. That's fine as long as failures are
  // predictable. Before the TypeError guard was added, cheerio itself threw
  // a different error for each bad input (a message for undefined, a
  // different one for a number, etc.), which is fragile to depend on. These
  // tests pin down the contract: any non-string input fails the same
  // documented way.

  test("throws a TypeError for non-string input instead of an inconsistent cheerio error", () => {
    expect(() => parseAuditMetrics(undefined)).toThrow(TypeError);
    expect(() => parseAuditMetrics(null)).toThrow(TypeError);
    expect(() => parseAuditMetrics(12345)).toThrow(TypeError);
    expect(() => parseAuditMetrics(["<html></html>"])).toThrow(TypeError);
    expect(() => parseAuditMetrics(undefined)).toThrow("parseAuditMetrics expects an HTML string");
  });

  test("degrades gracefully on truncated/malformed markup instead of throwing", () => {
    // No closing tags at all, head never closed, title left dangling.
    const brokenHtml = "<html><head><title>Broken<body><h1>Oops<p>unterminated";

    // The important guarantee here isn't a "correct" title (there's no
    // single correct answer for genuinely broken markup) - it's that the
    // parser never throws and always returns the full, well-shaped object
    // the rest of the app expects, even in the worst case.
    let result;
    expect(() => {
      result = parseAuditMetrics(brokenHtml);
    }).not.toThrow();

    expect(result).toEqual(
      expect.objectContaining({
        h1Count: expect.any(Number),
        imageCount: expect.any(Number),
        missingAltImages: expect.any(Number),
        wordCount: expect.any(Number),
      })
    );
    expect(typeof result.title === "string" || result.title === null).toBe(true);
  });
});
