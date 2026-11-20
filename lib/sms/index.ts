import "server-only";
import { logger } from "../logger";
import { createMelipayamakSender } from "./melipayamak";

/** Sends a templated (pattern) SMS. `args` fill the pattern placeholders in order. */
export interface SmsSender {
  sendPattern(to: string, args: string[]): Promise<void>;
}

/** Development/test driver: never sends, records and logs the message. */
export class ConsoleSmsSender implements SmsSender {
  readonly outbox: { to: string; args: string[]; at: Date }[] = [];
  async sendPattern(to: string, args: string[]) {
    this.outbox.push({ to, args, at: new Date() });
    if (this.outbox.length > 200) this.outbox.shift();
    logger.info("sms.console", { to, args });
  }
}

const globalForSms = globalThis as unknown as { smsSender?: SmsSender };

export function getSmsSender(): SmsSender {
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
