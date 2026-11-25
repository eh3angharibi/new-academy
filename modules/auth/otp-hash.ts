import { createHash } from "node:crypto";

/**
 * How a one-time code is stored (`otps.code_hash`): sha256 of «code:JWT_SECRET». Pure, so the
 * E2E suite can plant a known code in its own database instead of the production build exposing
 * codes (D-719).
 */
export const hashOtpCode = (code: string, secret = process.env.JWT_SECRET ?? "") =>
  createHash("sha256").update(`${code}:${secret}`).digest("hex");
