export default function ErrorAlert({ message }) {
  return (
    <div className="error-alert" role="alert">
      <span className="error-alert__mark" aria-hidden="true">
        !
      </span>
      <div>
        <p className="error-alert__title">Audit could not complete</p>
        <p className="error-alert__message">{message}</p>
      </div>
    </div>
  );
}
