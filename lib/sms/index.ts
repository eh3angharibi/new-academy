import "server-only";
import { AppError } from "../errors";
import { logger } from "../logger";
import { testDatabaseUrl } from "../test-database";
import { createMelipayamakSender } from "./melipayamak";

/** Sends a templated (pattern) SMS. `args` fill the pattern placeholders in order. */
export interface SmsSender {
  sendPattern(to: string, args: string[]): Promise<void>;
}

/** Development/test driver. Never log the destination or message. */
export class ConsoleSmsSender implements SmsSender {
  readonly outbox: { to: string; args: string[]; at: Date }[] = [];
  async sendPattern(to: string, args: string[]) {
    this.outbox.push({ to, args, at: new Date() });
    if (this.outbox.length > 200) this.outbox.shift();
    logger.info("sms.console");
  }
}

const globalForSms = globalThis as unknown as { smsSender?: SmsSender };

export function getSmsSender(): SmsSender {
  if (process.env.NODE_ENV === "production" && process.env.SMS_DRIVER !== "melipayamak") {
    // Playwright runs a production build on its dedicated database with simulated delivery.
    const target = process.env.DATABASE_URL_E2E;
    if (process.env.SMS_DRIVER !== "console" || !target || target !== process.env.DATABASE_URL) {
      throw new AppError(503, "سرویس ارسال پیامک در دسترس نیست");
    }
    testDatabaseUrl(target, "e2e");
  }
  if (!globalForSms.smsSender) {
    globalForSms.smsSender =
      process.env.SMS_DRIVER === "melipayamak" ? createMelipayamakSender() : new ConsoleSmsSender();
  }
  return globalForSms.smsSender;
}

/** Test hook: replace the sender. */
export function setSmsSender(sender: SmsSender) {
  globalForSms.smsSender = sender;
}
