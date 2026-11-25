import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/**
 * Public, unguessable links to one record (certificate QR inquiry): «<id>.<hmac>». The HMAC is
 * keyed by JWT_SECRET and a purpose string, so a token for one purpose is useless for another.
 */
const mac = (purpose: string, id: string) =>
  createHmac("sha256", env().JWT_SECRET).update(`${purpose}:${id}`).digest("base64url").slice(0, 22);

export const signId = (purpose: string, id: string) => `${id}.${mac(purpose, id)}`;

/** The id inside a valid token, or null. */
export function verifySignedId(purpose: string, token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const id = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(mac(purpose, id));
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}
