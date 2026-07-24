import {
  statusVerdict,
  responseTimeVerdict,
  titleVerdict,
  metaDescriptionVerdict,
  h1Verdict,
  missingAltVerdict,
  wordCountVerdict,
} from "../utils/verdict.js";

function Row({ code, label, value, note, level, mono }) {
  return (
    <div className={`chart-row chart-row--${level}`}>
      <span className="chart-row__code">{code}</span>
      <span className="chart-row__label">{label}</span>
      <span className={mono ? "chart-row__value chart-row__value--mono" : "chart-row__value"}>{value}</span>
      <span className={`chart-row__note chart-row__note--${level}`}>{note}</span>
    </div>
  );
}

export default function ReportList({ report }) {
  const status = statusVerdict(report.status);
  const speed = responseTimeVerdict(report.responseTime);
  const title = titleVerdict(report.title);
  const meta = metaDescriptionVerdict(report.metaDescription);
  const h1 = h1Verdict(report.h1Count);
  const alt = missingAltVerdict(report.missingAltImages);
  const words = wordCountVerdict(report.wordCount);

  return (
    <div className="chart-list">
      <div className="chart-row chart-row--head" aria-hidden="true">
        <span className="chart-row__code">Ref</span>
        <span className="chart-row__label">Vital</span>
        <span className="chart-row__value">Reading</span>
        <span className="chart-row__note">Read</span>
      </div>
      <Row code="RT-01" label="HTTP status" value={report.status} note={status.note} level={status.level} mono />
      <Row
        code="RT-02"
        label="Response time"
        value={`${report.responseTime} ms`}
        note={speed.note}
        level={speed.level}
        mono
      />
      <Row code="RT-03" label="Page title" value={report.title || "\u2014"} note={title.note} level={title.level} />
      <Row
        code="RT-04"
        label="Meta description"
        value={report.metaDescription || "\u2014"}
        note={meta.note}
        level={meta.level}
      />
      <Row code="RT-05" label="H1 headings" value={report.h1Count} note={h1.note} level={h1.level} mono />
      <Row
        code="RT-06"
        label="Images missing alt text"
        value={report.missingAltImages}
        note={alt.note}
        level={alt.level}
        mono
      />
      <Row
        code="RT-07"
        label="Approx. word count"
        value={report.wordCount.toLocaleString()}
        note={words.note}
        level={words.level}
        mono
      />
    </div>
  );
}
