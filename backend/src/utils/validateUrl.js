import dns from "node:dns/promises";
import net from "node:net";

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

// Private / loopback / link-local ranges we refuse to audit, so the service
// can't be abused as a proxy to probe internal infrastructure (SSRF).
const isPrivateIp = (ip) => {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 0) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return lower === "::1" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80");
  }
  return false;
};

/**
 * Parses and validates a user-supplied URL string.
 * Throws a { code, message } style error the controller can translate into
 * an API error response. Also resolves the hostname to make sure it does not
 * point at a private/internal address before we ever fetch it.
 */
export async function validateAndResolveUrl(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.trim().length === 0) {
    throw { code: "INVALID_URL", message: "Invalid URL" };
  }

  let parsed;
  try {
    // Default to https:// only if the user omitted a scheme entirely
    // (leave anything that already has a scheme, e.g. ftp://, alone so it
    // gets correctly rejected by the protocol check below).
    const trimmed = rawUrl.trim();
    const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsed = new URL(candidate);
  } catch {
    throw { code: "INVALID_URL", message: "Invalid URL" };
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw { code: "INVALID_URL", message: "Invalid URL" };
  }

  if (!parsed.hostname || parsed.hostname === "localhost") {
    throw { code: "INVALID_URL", message: "Invalid URL" };
  }

  let addresses;
  try {
    addresses = await dns.lookup(parsed.hostname, { all: true });
  } catch {
    throw { code: "INVALID_URL", message: "Invalid URL" };
  }

  if (addresses.length === 0 || addresses.some((entry) => isPrivateIp(entry.address))) {
    throw { code: "INVALID_URL", message: "Invalid URL" };
  }

  return parsed;
}
