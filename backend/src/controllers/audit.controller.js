import { runAudit } from "../services/audit.service.js";

const ERROR_STATUS_BY_CODE = {
  INVALID_URL: 400,
  TIMEOUT: 504,
  NOT_HTML: 422,
  SERVER_ERROR: 500,
};

export async function auditController(req, res) {
  const { url } = req.body ?? {};

  try {
    const report = await runAudit(url);
    return res.status(200).json(report);
  } catch (err) {
    const code = err?.code ?? "SERVER_ERROR";
    const message = err?.message ?? "Unable to audit page";
    const status = ERROR_STATUS_BY_CODE[code] ?? 500;

    if (status === 500) {
      // eslint-disable-next-line no-console
      console.error("[audit] unexpected error:", err);
    }

    return res.status(status).json({ error: message });
  }
}
