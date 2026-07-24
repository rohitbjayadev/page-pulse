# Page Pulse — Website Audit Tool

A fast, lightweight tool that audits any public webpage and reports the essentials: HTTP status, response time, page title, meta description, H1 count, images missing alt text, and approximate word count. An optional AI step turns the raw numbers into a short, readable review.

Built for the Digital Heroes internship qualification task (SDE).

## Architecture

```
page-pulse/
├── backend/     Express REST API (Node.js)
└── frontend/    React + Vite single-page app
```

The backend is a small layered service:

```
routes/      → HTTP routes + rate limiting
controllers/ → request/response mapping, error → status code translation
services/    → business logic (fetch the page, time it, parse it, summarize it)
utils/       → pure helpers: URL validation (SSRF guard), HTML parsing, fallback summary
```

Everything in `utils/` is pure (no network, no I/O), which is what makes it cheaply unit-testable — see [Testing](#testing).

## Setup

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev        # http://localhost:5000
```

Relevant `.env` values (see `.env.example` for the full list with defaults):

| Variable | Purpose |
| --- | --- |
| `PORT` | port the API listens on |
| `CORS_ORIGIN` | comma-separated list of allowed frontend origins |
| `FETCH_TIMEOUT_MS` | how long to wait on the target page before giving up |
| `MAX_CONTENT_LENGTH_BYTES` | cap on how much of the target page we'll download |
| `RATE_LIMIT_MAX` / `SUMMARY_RATE_LIMIT_MAX` | per-IP request caps |
| `ANTHROPIC_API_KEY` | optional — enables the AI-written summary; the app works without it |

### Frontend

```bash
cd frontend
cp .env.example .env   # point VITE_API_BASE_URL at your backend
npm install
npm run dev             # http://localhost:5173
```

### Running tests

```bash
cd backend
npm test
```

This runs Jest with coverage: unit tests for URL validation and HTML parsing (pure functions, no mocking needed), plus integration tests for `/api/audit` and `/api/summary` with the network mocked via `nock`.

## API Contract

### `POST /api/audit`

**Request**

```json
{ "url": "https://example.com" }
```

**Success — `200 OK`**

```json
{
  "url": "https://example.com/",
  "status": 200,
  "responseTime": 342,
  "title": "Example Domain",
  "metaDescription": "Example description",
  "h1Count": 1,
  "missingAltImages": 2,
  "wordCount": 1342
}
```

**Errors**

| Status | Body | Cause |
| --- | --- | --- |
| `400` | `{ "error": "Invalid URL" }` | Malformed URL, bad scheme, or resolves to a private/internal address |
| `422` | `{ "error": "URL does not return HTML content" }` | Response `Content-Type` isn't HTML |
| `429` | `{ "error": "Too many audit requests..." }` | Per-IP rate limit exceeded |
| `500` | `{ "error": "Unable to audit page" }` | Upstream fetch or parsing failed unexpectedly |
| `504` | `{ "error": "Request timed out" }` | Upstream page took too long to respond |

### `POST /api/summary`

Takes an audit report (the exact shape `/api/audit` returns) and returns a short natural-language review of it.

**Request** — the audit report JSON (all fields in the table above are required).

**Response — `200 OK`**

```json
{ "summary": "A quick read on https://example.com: ...", "source": "ai" }
```

`source` is `"ai"` when `ANTHROPIC_API_KEY` is configured and the call succeeds, or `"fallback"` (a deterministic, rule-based summary) when no key is set or the AI call fails/times out. This endpoint never errors out just because the AI provider is unavailable — see Decision 3 below.

| Status | Body | Cause |
| --- | --- | --- |
| `400` | `{ "error": "A valid audit report is required" }` | Request body is missing required report fields |
| `500` | `{ "error": "Unable to generate summary" }` | Unexpected server error (not the AI call itself — that has its own fallback) |

### `GET /api/health`

Returns `{ "status": "ok" }` — used for uptime checks after deployment.

## Design decisions

### 1. SSRF guard: resolve-then-check, not just a protocol check

**What:** Before fetching a user-submitted URL, the backend resolves its hostname via DNS and rejects the request if any resolved address falls in a private, loopback, or link-local range (`validateUrl.js`). It's not enough to just check that the URL starts with `http(s)://` — a hostname like `internal.company.local` or a DNS record that points at `127.0.0.1` looks perfectly valid at the string level.

**Why:** This service's entire job is "fetch a URL a stranger gives you and report on it," which is close to a textbook SSRF vector — without this check, anyone could point the auditor at internal infrastructure (a metadata endpoint, an internal admin panel, etc.) and use the tool's response as a probe. Rejecting by protocol alone would miss the DNS-rebinding case entirely. The tradeoff is a bit of latency (one extra DNS lookup per request) and a small maintenance cost (the private-range list has to stay current for IPv6), which is worth paying for a service designed to be public-facing.

### 2. Normalize parser failures to one predictable error type

**What:** `parseAuditMetrics()` now throws a single `TypeError` with a fixed message for any non-string input, instead of letting the underlying HTML parser fail however it happens to fail.

**Why:** While writing failure-case tests for the parser, I found that passing `undefined`, a number, or an array into the old code each produced a *different* error shape from Cheerio internally — a caller has no reliable way to detect "bad input" versus "some other internal parser bug" without depending on library internals that could change on a dependency bump. `runAudit()` already wraps this call in a try/catch and reports a generic `SERVER_ERROR` either way, so today this doesn't change the API's behavior — but it means the parser's failure contract is something you can actually write a test against, rather than something you'd have to reverse-engineer from whatever Cheerio happens to throw this week. Cheap to add, and it's the difference between "we caught *an* error" and "we know exactly what went wrong."

### 3. AI summary always has a deterministic fallback, and never blocks the core result

**What:** `generateSummary()` calls the Anthropic API to write a short review of the audit results, but if no API key is configured, the call errors, or it times out, it silently falls back to `buildFallbackSummary()` — a rule-based function that builds the same kind of sentence from the raw metrics. The frontend also renders the audit report immediately and fetches the summary separately in the background, rather than blocking the whole result on it.

**Why:** The AI call is the one part of this system with genuine external dependencies (a third-party API, network variability, cost, an API key that may not be configured in every environment). Making the *entire* audit result depend on that call succeeding would mean one flaky external service outage takes down a feature that's otherwise 100% self-contained. Treating it as a strictly additive enhancement — nice narrative framing on top of numbers that are already complete and useful on their own — means the tool degrades gracefully instead of failing outright, and it's also just simpler to reason about and test (the fallback path has no network calls to mock).

## What I'd change with another day

`htmlParser.js`'s title extraction is naive about malformed markup: on truncated or badly unclosed HTML (missing `</title>`, `</head>`, etc.), the title field can end up including whatever content followed it in the source rather than `null` or a clean truncation. The parser never *crashes* on this input (see the "degrades gracefully on truncated markup" test), but the value it returns for genuinely broken pages is best-effort, not correct. With more time I'd add a sanity check — cap the extracted title's length, or fall back to `null` if it contains what look like un-decoded HTML tags — so the failure mode is "no title" instead of "wrong-looking title." I'd also move the private-IP range logic in `validateUrl.js` behind a small, independently-tested module, since right now it's easy to add a new range and forget to also add its test case (it's currently exercised by only one route-level test rather than direct unit tests).

## AI Usage

AI tools (ChatGPT and Claude) were used throughout the project to assist with implementation, code generation, debugging, refining logic, improving unit tests, deployment (Render and Vercel). AI suggestions were reviewed, adapted, and integrated as needed, and the final implementation, testing, and verification were completed by me.

## Deployment

- **Frontend → Vercel**: import `frontend/` as the project root, set `VITE_API_BASE_URL` to your deployed backend URL.
- **Backend → Render**: import `backend/` as a Web Service, set the environment variables from `.env.example` (especially `CORS_ORIGIN` to your Vercel domain), build command `npm install`, start command `npm start`.

## Future enhancements

Out of scope for this task, but straightforward to add on top of the existing service layer: Lighthouse integration, Open Graph checks, broken-link detection, PDF/CSV export, JS-rendered page support via Playwright.
