import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleSmsSender, getSmsSender } from "@/lib/sms";
import { testDatabaseUrl } from "@/lib/test-database";

const local = "postgresql://localhost/academy";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("test database isolation", () => {
  it("allows only the matching test database, including connection parameters", () => {
    const url = `${local}_test?schema=public`;
    expect(testDatabaseUrl(url, "test")).toBe(url);
    expect(testDatabaseUrl(`${local}_e2e`, "e2e")).toBe(`${local}_e2e`);
    expect(() => testDatabaseUrl(url, "e2e")).toThrow();
    expect(() => testDatabaseUrl(`${local}_e2e`, "test")).toThrow();
  });

  it("rejects missing, invalid, ordinary and overridden targets without printing them", () => {
    for (const url of [undefined, "invalid", local, `${local}_test?database=other`]) {
      expect(() => testDatabaseUrl(url, "test")).toThrow(
        /^A dedicated PostgreSQL database ending in _test is required$/,
      );
    }
  });
});

describe("simulated SMS delivery", () => {
  it("rejects console delivery on a production database", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SMS_DRIVER", "console");
    vi.stubEnv("DATABASE_URL", local);
    vi.stubEnv("DATABASE_URL_E2E", `${local}_e2e`);
    expect(() => getSmsSender()).toThrow(expect.objectContaining({ status: 503 }));
  });

  it("keeps the recipient and message out of logs", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await new ConsoleSmsSender().sendPattern("recipient", ["message-body"]);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/recipient|message-body/);
  });
});
