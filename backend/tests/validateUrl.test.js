import { jest } from "@jest/globals";

const lookupMock = jest.fn();

jest.unstable_mockModule("node:dns/promises", () => ({
  default: { lookup: lookupMock },
  lookup: lookupMock,
}));

const { validateAndResolveUrl } = await import("../src/utils/validateUrl.js");

describe("validateAndResolveUrl", () => {
  beforeEach(() => {
    lookupMock.mockReset();
  });

  test("rejects empty or non-string input", async () => {
    await expect(validateAndResolveUrl("")).rejects.toMatchObject({ code: "INVALID_URL" });
    await expect(validateAndResolveUrl(undefined)).rejects.toMatchObject({ code: "INVALID_URL" });
  });

  test("rejects unsupported protocols", async () => {
    await expect(validateAndResolveUrl("ftp://example.com")).rejects.toMatchObject({
      code: "INVALID_URL",
    });
  });

  test("rejects malformed URLs", async () => {
    await expect(validateAndResolveUrl("not a url at all")).rejects.toMatchObject({
      code: "INVALID_URL",
    });
  });

  test("rejects hostnames that resolve to private IP ranges (SSRF guard)", async () => {
    lookupMock.mockResolvedValue([{ address: "127.0.0.1", family: 4 }]);
    await expect(validateAndResolveUrl("http://internal.local")).rejects.toMatchObject({
      code: "INVALID_URL",
    });
  });

  test("accepts a well-formed public URL and defaults missing scheme to https", async () => {
    lookupMock.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    const result = await validateAndResolveUrl("example.com");
    expect(result.protocol).toBe("https:");
    expect(result.hostname).toBe("example.com");
  });
});
