import { useEffect, useRef, useState } from "react";
import UrlForm from "./components/UrlForm.jsx";
import DiagnosticMonitor from "./components/DiagnosticMonitor.jsx";
import ReportList from "./components/ReportList.jsx";
import ErrorAlert from "./components/ErrorAlert.jsx";
import Stamp from "./components/Stamp.jsx";
import ClinicalNote from "./components/ClinicalNote.jsx";
import { auditUrl } from "./api/auditApi.js";
import { fetchSummary } from "./api/summaryApi.js";
import { overallVerdict } from "./utils/verdict.js";
import { computeScore } from "./utils/score.js";

const VERDICT_COPY = {
  healthy: "All vitals in range.",
  warning: "A few things worth a look.",
  critical: "Some vitals need attention.",
};

function formatTimestamp(date) {
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function App() {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [report, setReport] = useState(null);
  const [scannedAt, setScannedAt] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [summaryStatus, setSummaryStatus] = useState("idle"); // idle | loading | done | error
  const [summary, setSummary] = useState("");
  const [summarySource, setSummarySource] = useState(null);
  const abortRef = useRef(null);
  const summaryAbortRef = useRef(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      summaryAbortRef.current?.abort();
    },
    []
  );

  async function handleSubmit(url) {
    abortRef.current?.abort();
    summaryAbortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus("loading");
    setErrorMessage("");
    setSummaryStatus("idle");
    setSummary("");

    try {
      const result = await auditUrl(url, { signal: controller.signal });
      setReport(result);
      setScannedAt(new Date());
      setStatus("success");
      requestSummary(result);
    } catch (err) {
      if (err.name === "AbortError") return;
      setErrorMessage(err.message || "Unable to audit page");
      setStatus("error");
    }
  }

  async function requestSummary(auditReport) {
    const controller = new AbortController();
    summaryAbortRef.current = controller;
    setSummaryStatus("loading");

    try {
      const result = await fetchSummary(auditReport, { signal: controller.signal });
      setSummary(result.summary);
      setSummarySource(result.source);
      setSummaryStatus("done");
    } catch (err) {
      if (err.name === "AbortError") return;
      setSummaryStatus("error");
    }
  }

  const verdict = report ? overallVerdict(report) : null;
  const { score, grade } = report ? computeScore(report) : { score: null, grade: null };

  return (
    <div className="page">
      <header className="site-header">
        <div className="site-header__mark">
          <span className="site-header__wordmark">Page Pulse</span>
          <span className="site-header__eyebrow">Website audit tool</span>
        </div>
        <div className="site-header__status">
          <span className="site-header__dot" aria-hidden="true" />
          System ready
        </div>
      </header>

      <main className="content">
        {status !== "success" && (
          <section className="intake">
            <p className="intake__file-tab">Form PP&#8209;07 &middot; New Admission</p>
            <h1 className="intake__title">Check any page&rsquo;s vitals in seconds.</h1>
            <p className="intake__subtitle">
              Enter a URL and Page Pulse reads its status, speed, headings, alt text and content depth &mdash; the
              essentials, without the bloat of a full SEO suite.
            </p>

            <div className="intake__panel">
              <UrlForm onSubmit={handleSubmit} isLoading={status === "loading"} />
              <DiagnosticMonitor status={status} size="compact" />
            </div>

            {status === "error" && <ErrorAlert message={errorMessage} />}
          </section>
        )}

        {status === "success" && report && (
          <section className="chart" aria-live="polite">
            <aside className="chart__sidebar">
              <Stamp verdict={verdict} />
              <p className="chart__patient-label">Patient record</p>
              <p className="chart__url">{report.url}</p>
              <p className="chart__timestamp">{scannedAt && formatTimestamp(scannedAt)}</p>

              <DiagnosticMonitor status={status} size="full" score={score} grade={grade} />

              <p className={`chart__verdict chart__verdict--${verdict}`}>{VERDICT_COPY[verdict]}</p>

              <button
                type="button"
                className="chart__new-scan"
                onClick={() => {
                  setStatus("idle");
                  setReport(null);
                  setSummaryStatus("idle");
                  setSummary("");
                }}
              >
                &larr; Run another audit
              </button>
            </aside>

            <div className="chart__body">
              <p className="chart__body-heading">Chart notes</p>
              <ReportList report={report} />
            </div>
          </section>
        )}

        {status === "success" && (
          <ClinicalNote status={summaryStatus} summary={summary} source={summarySource} />
        )}
      </main>

      <footer className="site-footer">
        Built for the Digital Heroes training task &middot;{" "}
        <a href="https://digitalheroesco.com" target="_blank" rel="noreferrer">
          digitalheroesco.com
        </a>
      </footer>
    </div>
  );
}
