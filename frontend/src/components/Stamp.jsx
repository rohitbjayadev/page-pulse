const STAMP_COPY = {
  healthy: "PASS",
  warning: "REVIEW",
  critical: "URGENT",
};

export default function Stamp({ verdict }) {
  return (
    <div className={`stamp stamp--${verdict}`} aria-hidden="true">
      {STAMP_COPY[verdict]}
    </div>
  );
}
