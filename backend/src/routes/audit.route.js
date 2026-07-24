import { Router } from "express";
import rateLimit from "express-rate-limit";
import { auditController } from "../controllers/audit.controller.js";
import { summaryController } from "../controllers/summary.controller.js";

const router = Router();

const auditLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  limit: Number(process.env.RATE_LIMIT_MAX) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many audit requests. Please slow down and try again shortly." },
});

const summaryLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  limit: Number(process.env.SUMMARY_RATE_LIMIT_MAX) || 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many summary requests. Please slow down and try again shortly." },
});

router.post("/audit", auditLimiter, auditController);
router.post("/summary", summaryLimiter, summaryController);

export default router;
