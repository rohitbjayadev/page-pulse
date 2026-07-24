import { createApp } from "../src/app.js";
import request from "supertest";

const app = createApp();

const sampleReport = {
  url: "https://example.com",
  status: 200,
  responseTime: 300,
  title: "Example",
  metaDescription: "An example description",
  h1Count: 1,
  missingAltImages: 0,
  wordCount: 500,
};

describe("POST /api/summary", () => {
  const originalKey = process.env.ANTHROPIC_API_KEY;

  afterEach(() => {
    process.env.ANTHROPIC_API_KEY = originalKey;
  });

  test("returns a fallback summary when no API key is configured", async () => {
    delete process.env.ANTHROPIC_API_KEY;

    const res = await request(app).post("/api/summary").send(sampleReport);

    expect(res.status).toBe(200);
    expect(res.body.source).toBe("fallback");
    expect(typeof res.body.summary).toBe("string");
    expect(res.body.summary.length).toBeGreaterThan(0);
  });

  test("returns 400 when the report is missing required fields", async () => {
    const res = await request(app).post("/api/summary").send({ url: "https://example.com" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "A valid audit report is required" });
  });
});
