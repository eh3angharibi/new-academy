/** Minimal structured server logger (stdout JSON lines). */
type Level = "info" | "warn" | "error";

function serialize(extra: unknown) {
  if (extra instanceof Error) return { error: extra.message, stack: extra.stack };
  return extra;
}

function write(level: Level, event: string, extra?: unknown) {
  if (process.env.NODE_ENV === "test" && level === "info") return;
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...wrap(serialize(extra)) });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

function wrap(v: unknown): Record<string, unknown> {
  if (v === undefined) return {};
  if (typeof v === "object" && v !== null && !Array.isArray(v)) return v as Record<string, unknown>;
  return { data: v };
}

export const logger = {
  info: (event: string, extra?: unknown) => write("info", event, extra),
  warn: (event: string, extra?: unknown) => write("warn", event, extra),
  error: (event: string, extra?: unknown) => write("error", event, extra),
};
