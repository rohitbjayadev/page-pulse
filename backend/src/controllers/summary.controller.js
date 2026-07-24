import { generateSummary } from "../services/summary.service.js";

const REQUIRED_FIELDS = [
  "url",
  "status",
  "responseTime",
  "h1Count",
  "missingAltImages",
  "wordCount",
];

function isValidReport(body) {
  if (!body || typeof body !== "object") return false;
  return REQUIRED_FIELDS.every((field) => body[field] !== undefined);
}

export async function summaryController(req, res) {
  const report = req.body;

  if (!isValidReport(report)) {
    return res.status(400).json({ error: "A valid audit report is required" });
  }

  try {
    const { summary, source } = await generateSummary(report);
    return res.status(200).json({ summary, source });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[summary] unexpected error:", err);
    return res.status(500).json({ error: "Unable to generate summary" });
  }
}
