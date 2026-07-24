import { useEffect, useState } from "react";
import "./DiagnosticMonitor.css";

const SCAN_STEPS = [
  "Resolving host\u2026",
  "Opening connection\u2026",
  "Reading response headers\u2026",
  "Parsing document\u2026",
  "Counting headings\u2026",
  "Auditing image alt text\u2026",
  "Compiling report\u2026",
];

const TRACE_PATH = "M0,40 L46,40 L64,40 L78,10 L92,70 L106,40 L124,40 L138,25 L148,40 L400,40";

function useCountUp(target, active) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active || typeof target !== "number") return undefined;
    setValue(0);
    const duration = 700;
    const start = performance.now();

    let frame;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, active]);

  return value;
}

function ScanLog() {
  const [visible, setVisible] = useState([SCAN_STEPS[0]]);

  useEffect(() => {
    setVisible([SCAN_STEPS[0]]);
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      if (i >= SCAN_STEPS.length) {
        clearInterval(id);
        return;
      }
      setVisible((prev) => [...prev.slice(-2), SCAN_STEPS[i]]);
    }, 420);
    return () => clearInterval(id);
  }, []);

  return (
    <ul className="monitor__log" aria-hidden="true">
      {visible.map((line, idx) => (
        <li key={line} className={idx === visible.length - 1 ? "monitor__log-line is-active" : "monitor__log-line"}>
          <span className="monitor__log-caret">&gt;</span> {line}
        </li>
      ))}
    </ul>
  );
}

/**
 * size: "compact" (used pre-scan, above the URL form) | "full" (used in the
 * sidebar once a report exists, showing the composite score readout)
 */
export default function DiagnosticMonitor({ status, score, grade, size = "compact" }) {
  const isScanning = status === "loading";
  const isDone = status === "success";
  const isError = status === "error";

  const traceClass = isScanning
    ? "is-scanning"
    : isError
    ? "is-error"
    : isDone
    ? `is-${grade === "A" || grade === "B" ? "good" : grade === "C" || grade === "D" ? "warn" : "bad"}`
    : "is-idle";

  const displayedScore = useCountUp(score, isDone && size === "full");

  return (
    <div className={`monitor monitor--${size} ${!isScanning && !isDone && !isError ? "monitor--idle-glow" : ""}`}>
      <div className="monitor__bezel-strip" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => (
          <span key={i} className="monitor__hole" />
        ))}
      </div>

      <div className={`monitor__screen ${traceClass}`}>
        {size === "full" && isDone && (
          <div className="monitor__score">
            <span className="monitor__score-number">{displayedScore}</span>
            <span className="monitor__score-grade">{grade}</span>
          </div>
        )}

        {isScanning ? (
          <ScanLog />
        ) : (
          <svg viewBox="0 0 400 80" preserveAspectRatio="none" className="monitor__trace-svg">
            <line x1="0" y1="40" x2="400" y2="40" className="monitor__baseline" />
            <path d={TRACE_PATH} className="monitor__trace-path" />
            {!isScanning && !isDone && !isError && <circle r="3.5" className="monitor__idle-blip" />}
          </svg>
        )}

        <span className="monitor__readout-label">
          {isScanning
            ? "LIVE SCAN"
            : isDone
            ? "COMPOSITE SCORE"
            : isError
            ? "NO SIGNAL"
            : "STANDBY \u00b7 awaiting URL"}
        </span>
      </div>
    </div>
  );
}
