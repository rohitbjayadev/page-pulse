const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

/**
 * Requests an AI-written (or deterministic fallback) review of an audit
 * report. Resolves with { summary, source }.
 */
export async function fetchSummary(report, { signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/summary`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
      signal,
    });
  } catch (networkErr) {
    if (networkErr.name === "AbortError") throw networkErr;
    throw new Error("Could not reach the summary service.");
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // fall through with payload = null
  }

  if (!response.ok) {
    throw new Error(payload?.error || "Unable to generate summary");
  }

  return payload;
}
