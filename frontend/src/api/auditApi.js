const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

/**
 * Calls the Page Pulse backend to audit a URL.
 * Resolves with the report on success.
 * Throws an Error with a user-readable message on failure.
 */
export async function auditUrl(url, { signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/audit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
      signal,
    });
  } catch (networkErr) {
    if (networkErr.name === "AbortError") throw networkErr;
    throw new Error("Could not reach the Page Pulse server. Check your connection and try again.");
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // fall through with payload = null
  }

  if (!response.ok) {
    throw new Error(payload?.error || "Unable to audit page");
  }

  return payload;
}
