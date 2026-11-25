import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" });
  return new PrismaClient({ adapter });
}
type Client = ReturnType<typeof createClient>;

const globalForPrisma = globalThis as unknown as { prisma?: Client };

/**
 * The generated data model of a client (models, fields and relations). Internal to Prisma, so
 * read defensively; a client opens no connection until its first query, so building one to
 * compare is free.
 */
const dataModelOf = (c: Client) =>
  JSON.stringify((c as unknown as { _runtimeDataModel?: unknown })._runtimeDataModel ?? null);

/**
 * Single Prisma client per process (survives dev hot reloads, D-814). In development the cached
 * client is kept only while its data model equals the freshly generated one: after a migration and
 * `prisma generate`, a running `next dev` would otherwise keep a client without the new models or
 * fields («Unknown field … for include», `db.newModel` undefined).
 */
function client(): Client {
  if (process.env.NODE_ENV === "production") return createClient();
  const fresh = createClient();
  const cached = globalForPrisma.prisma;
  if (cached && dataModelOf(cached) === dataModelOf(fresh)) return cached;
  if (cached) void cached.$disconnect().catch(() => undefined);
  globalForPrisma.prisma = fresh;
  return fresh;
}

export const db = client();

export type Db = typeof db;
