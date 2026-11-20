import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { toAppError } from "@/lib/errors";
import { resetDb } from "../support/db";

describe("database foundation", () => {
  beforeEach(resetDb);

  it("connects to PostgreSQL", async () => {
    const [row] = await db.$queryRaw<{ one: number }[]>`SELECT 1::int AS one`;
    expect(row.one).toBe(1);
  });

  it("maps a real unique violation to a Persian 409", async () => {
    await db.appMeta.create({ data: { key: "k", value: "1" } });
    const err = await db.appMeta.create({ data: { key: "k", value: "2" } }).catch((e: unknown) => e);
    const mapped = toAppError(err);
    expect(mapped.status).toBe(409);
    expect(mapped.message).toMatch(/تکراری/);
  });
});
