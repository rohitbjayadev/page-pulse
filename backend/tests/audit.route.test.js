import { jest } from "@jest/globals";
import request from "supertest";

jest.unstable_mockModule("../src/utils/validateUrl.js", () => ({
  validateAndResolveUrl: jest.fn(async (raw) => {
    if (raw === "not-a-real-url") {
      throw { code: "INVALID_URL", message: "Invalid URL" };
    }
    return new URL(raw);
  }),
}));

const nock = (await import("nock")).default;
const { createApp } = await import("../src/app.js");

const app = createApp();

describe("POST /api/audit", () => {
  afterEach(() => {
    nock.cleanAll();
  });

  test("returns a full audit report for a valid HTML page", async () => {
    nock("https://example.com")
      .get("/")
      .reply(200, `<html><head><title>Example</title></head><body><h1>Hi</h1></body></html>`, {
        "Content-Type": "text/html",
      });

    const res = await request(app).post("/api/audit").send({ url: "https://example.com/" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 200,
      title: "Example",
      h1Count: 1,
    });
    expect(typeof res.body.responseTime).toBe("number");
  });

  test("returns 400 for an invalid URL", async () => {
    const res = await request(app).post("/api/audit").send({ url: "not-a-real-url" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid URL" });
  });

  test("returns 422 when the response is not HTML", async () => {
    nock("https://example.com").get("/data.json").reply(200, { a: 1 }, { "Content-Type": "application/json" });

    const res = await request(app).post("/api/audit").send({ url: "https://example.com/data.json" });
    expect(res.status).toBe(422);
    expect(res.body).toEqual({ error: "URL does not return HTML content" });
  });

  test("returns 500 when the upstream host errors out", async () => {
    nock("https://example.com").get("/").replyWithError("connection reset");

    const res = await request(app).post("/api/audit").send({ url: "https://example.com/" });
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Unable to audit page" });
  });
});
