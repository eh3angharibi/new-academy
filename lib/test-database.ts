/** Fail before creating, migrating or truncating a test database. Never print its URL. */
export function testDatabaseUrl(value: string | undefined, kind: "test" | "e2e"): string {
  const parsed = value && URL.parse(value);
  if (
    !parsed ||
    !["postgres:", "postgresql:"].includes(parsed.protocol) ||
    !new RegExp(`^/[a-zA-Z0-9_]+_${kind}$`).test(parsed.pathname) ||
    parsed.searchParams.has("database")
  ) {
    throw new Error(`A dedicated PostgreSQL database ending in _${kind} is required`);
  }
  return parsed.href;
}
