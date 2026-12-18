/** Local CLI only. Import services after installing the transaction in lib/db's development cache. */
import "dotenv/config";
import assert from "node:assert/strict";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { getStorage } from "@/lib/storage";
import { TAG } from "./data";

const marker = `demo:${TAG}`;
const files: string[] = [];

async function build(tx: Prisma.TransactionClient) {
  // Services use both callback and array transactions. Execute their operations sequentially
  // on this connection so a batch cannot open and commit a separate transaction.
  async function nested(work: ((db: Prisma.TransactionClient) => Promise<unknown>) | Promise<unknown>[]) {
    if (typeof work === "function") return work(client);
    const results = [];
    for (const query of work) results.push(await query);
    return results;
  }
  const client: Prisma.TransactionClient = new Proxy(tx, {
    get(target, key) {
      return key === "$transaction" ? nested : Reflect.get(target, key);
    },
  });
  const cache = globalThis as typeof globalThis & { prisma?: Prisma.TransactionClient };
  assert(!cache.prisma);
  cache.prisma = client;
  try {
    const { db } = await import("@/lib/db");
    assert.equal(db, client, "Services must use the seed transaction");
    const { verify, seed, demoAdmin } = await import("./scenario");
    const previous = await tx.appMeta.findUnique({ where: { key: marker } });
    const ids = previous ? JSON.parse(previous.value) : await seed(files);
    if (process.argv.includes("--documents")) {
      const { documents } = await import("./documents");
      await documents(ids, await demoAdmin(), files);
    }
    await verify(ids);
    if (!previous) await tx.appMeta.create({ data: { key: marker, value: JSON.stringify(ids) } });
    console.log(previous ? "Verified existing scenario" : "Verified new scenario", {
      nastaran: ids.nastaran,
      saman: ids.saman,
    });
  } finally {
    delete cache.prisma;
  }
}

async function main() {
  const connectionString = process.env.DATABASE_URL!;
  const url = new URL(connectionString);
  assert(
    process.env.NODE_ENV === "development" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
      url.pathname === "/rava_academy" &&
      !url.searchParams.has("host"),
    "Only the local development database is supported",
  );
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const preview = new Error("preview");
  try {
    await db.$transaction(
      async (tx) => {
        const [row] = await tx.$queryRaw<
          { name: string; local: boolean }[]
        >`SELECT current_database() AS name, inet_server_addr() IN ('127.0.0.1'::inet,'::1'::inet) AS local`;
        assert(row.local && row.name === "rava_academy");
        await build(tx);
        if (process.argv.includes("--preview")) throw preview;
      },
      { timeout: 180000, isolationLevel: "Serializable" },
    );
    console.log(TAG, "✓");
  } catch (err) {
    // Local file bytes do not participate in PostgreSQL rollback.
    for (const fileId of files) {
      if (!(await db.uploadArtifact.findFirst({ where: { fileId } }))) await getStorage().remove(fileId);
    }
    if (err !== preview) throw err;
    console.log("Preview rolled back");
  } finally {
    await db.$disconnect();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
