import axios from "axios";
import { validateAndResolveUrl } from "../utils/validateUrl.js";
import { parseAuditMetrics } from "../utils/htmlParser.js";

const FETCH_TIMEOUT_MS = Number(process.env.FETCH_TIMEOUT_MS) || 10000;
const MAX_CONTENT_LENGTH_BYTES = Number(process.env.MAX_CONTENT_LENGTH_BYTES) || 5_000_000;

/**
 * Runs a full audit against the given URL string.
 * Returns the report shape defined in the PRD, or throws a
 * { code, message } error that the controller maps to an HTTP response.
 */
export async function runAudit(rawUrl) {
  const url = await validateAndResolveUrl(rawUrl);

  const startedAt = process.hrtime.bigint();
  let response;
  try {
    response = await axios.get(url.toString(), {
      timeout: FETCH_TIMEOUT_MS,
      maxContentLength: MAX_CONTENT_LENGTH_BYTES,
      maxRedirects: 5,
      responseType: "text",
      validateStatus: () => true, // we report non-2xx ourselves rather than throwing
      headers: {
        "User-Agent": "PagePulse-Auditor/1.0 (+https://digitalheroesco.com)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
  } catch (err) {
    if (err.code === "ECONNABORTED") {
      throw { code: "TIMEOUT", message: "Request timed out" };
    }
    throw { code: "SERVER_ERROR", message: "Unable to audit page" };
  }
  const responseTime = Number(process.hrtime.bigint() - startedAt) / 1_000_000; // ns -> ms

  const contentType = String(response.headers["content-type"] || "");
  if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
    throw { code: "NOT_HTML", message: "URL does not return HTML content" };
  }

  let metrics;
  try {
    metrics = parseAuditMetrics(response.data);
  } catch {
    throw { code: "SERVER_ERROR", message: "Unable to audit page" };
  }

  return {
    url: url.toString(),
    status: response.status,
    responseTime: Math.round(responseTime),
    title: metrics.title,
    metaDescription: metrics.metaDescription,
    h1Count: metrics.h1Count,
    missingAltImages: metrics.missingAltImages,
    wordCount: metrics.wordCount,
  };
}
