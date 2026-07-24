import { useEffect, useRef, useState } from "react";
import "./ClinicalNote.css";

const prefersReducedMotion =
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function TypewriterText({ text }) {
  const [shown, setShown] = useState(prefersReducedMotion ? text : "");

  useEffect(() => {
    if (prefersReducedMotion) {
      setShown(text);
      return undefined;
    }
    setShown("");
    let i = 0;
    const id = setInterval(() => {
      i += 2;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, 14);
    return () => clearInterval(id);
  }, [text]);

  return (
    <p className="clinical-note__body">
      {shown}
      <span className="clinical-note__cursor" aria-hidden="true" />
    </p>
  );
}

export default function ClinicalNote({ status, summary, source }) {
  const startedRef = useRef(false);
  if (status === "loading") startedRef.current = true;
  if (!startedRef.current) return null;

  return (
    <section className="clinical-note" aria-live="polite">
      <div className="clinical-note__letterhead">
        <span className="clinical-note__letterhead-title">Clinical impression</span>
        <span className="clinical-note__letterhead-by">
          {source === "ai" ? "AI reviewing physician" : "Diagnostic summary"}
        </span>
      </div>

      {status === "loading" && (
        <p className="clinical-note__loading">
          Reviewing chart<span className="clinical-note__ellipsis" aria-hidden="true" />
        </p>
      )}

      {status === "error" && (
        <p className="clinical-note__loading clinical-note__loading--error">
          Could not reach the reviewing physician. The vitals above are still accurate.
        </p>
      )}

      {status === "done" && <TypewriterText text={summary} />}
    </section>
  );
}
