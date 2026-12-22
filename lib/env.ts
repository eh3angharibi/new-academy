import "server-only";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  SMS_DRIVER: z.enum(["console", "melipayamak", "smsir"]).default("console"),
  SMS_LOGIN_DRIVER: z.enum(["", "smsir"]).optional(),
  SMSIR_API_KEY: z.string().optional(),
  SMSIR_TEMPLATE_ID: z.string().optional(),
  SMSIR_CODE_PARAMETER: z.string().default("CODE"),
  MELIPAYAMAK_USERNAME: z.string().optional(),
  MELIPAYAMAK_PASSWORD: z.string().optional(),
  MELIPAYAMAK_FROM: z.string().optional(),
  MELIPAYAMAK_PATTERN_ID: z.string().optional(),
  MELIPAYAMAK_WSDL_URL: z.string().default("https://api.payamak-panel.com/post/Send.asmx?wsdl"),
  UPLOAD_DIR: z.string().default("./storage/uploads"),
  /** Per-file upload limit. Must stay below the proxy body buffer (10MB, next.config). */
  UPLOAD_MAX_MB: z.coerce.number().positive().max(9).default(5),
  NEXT_PUBLIC_SITE_URL: z.string().default("http://localhost:3012"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

/** Validated server environment. Throws once, at first use, if misconfigured. */
export function env(): Env {
  if (!cached) cached = schema.parse(process.env);
  return cached;
}
