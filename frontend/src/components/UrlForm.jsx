import { useState } from "react";

export default function UrlForm({ onSubmit, isLoading }) {
  const [value, setValue] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  }

  return (
    <form className="url-form" onSubmit={handleSubmit}>
      <label htmlFor="audit-url" className="url-form__label">
        Specimen URL
      </label>
      <div className="url-form__row">
        <input
          id="audit-url"
          name="url"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck="false"
          placeholder="https://example.com"
          className="url-form__input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={isLoading}
        />
        <button type="submit" className="url-form__button" disabled={isLoading || value.trim().length === 0}>
          {isLoading ? "Scanning\u2026" : "Run audit"}
        </button>
      </div>
    </form>
  );
}
