import { buildFallbackSummary } from "../utils/fallbackSummary.js";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const DEFAULT_MODEL = "claude-haiku-4-5-20251001";
const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 12000;

function buildPrompt(report) {
  return `You are a senior web performance and SEO consultant. A tool called Page Pulse just audited a webpage and produced this raw data:

${JSON.stringify(report, null, 2)}

Write a short clinical-style review (as if it were a doctor's assessment of the page's "vitals") in 3 to 5 sentences. Lead with the overall verdict, then call out the single highest-priority fix, then one or two quick wins if relevant. Be specific and reference the actual numbers. Do not use markdown formatting, bullet points, or headers - write it as flowing prose. Keep it under 90 words.`;
}

/**
 * Requests an AI-written review of the audit report. Falls back to a
 * deterministic, rule-based summary if no ANTHROPIC_API_KEY is configured,
 * or if the API call fails for any reason, so this feature never blocks
 * the rest of the app from working.
 */
export async function generateSummary(report) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return { summary: buildFallbackSummary(report), source: "fallback" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
        max_tokens: 220,
        messages: [{ role: "user", content: buildPrompt(report) }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API responded with ${response.status}`);
    }

    const data = await response.json();
    const text = data?.content?.find((block) => block.type === "text")?.text?.trim();

    if (!text) {
      throw new Error("Anthropic API returned no text content");
    }

    return { summary: text, source: "ai" };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[summary] AI generation failed, using fallback:", err.message);
    return { summary: buildFallbackSummary(report), source: "fallback" };
  } finally {
    clearTimeout(timeout);
  }
}
