import "server-only";
import { logger } from "../logger";
import type { SmsSender } from "./index";

/**
 * MeliPayamak SOAP `SendByBaseNumber2` (pattern / base-number send).
 * Credentials come only from the environment.
 */
export function createMelipayamakSender(): SmsSender {
  const username = process.env.MELIPAYAMAK_USERNAME ?? "";
  const password = process.env.MELIPAYAMAK_PASSWORD ?? "";
  const patternId = Number(process.env.MELIPAYAMAK_PATTERN_ID ?? 0);
  const wsdl = process.env.MELIPAYAMAK_WSDL_URL ?? "https://api.payamak-panel.com/post/Send.asmx?wsdl";

  return {
    async sendPattern(to, args) {
      if (!username || !password || !patternId) throw new Error("MeliPayamak is not configured");
      const soap = await import("soap");
      const client = await soap.createClientAsync(wsdl);
      const [result] = await client.SendByBaseNumber2Async({
        username,
        password,
        text: args.join(";"),
        to,
        bodyId: patternId,
      });
      const code = String(result?.SendByBaseNumber2Result ?? "");
      // Successful sends return a long recId; short numeric codes are errors.
      if (!/^\d{5,}$/.test(code)) {
        logger.error("sms.melipayamak.failed", { code });
        throw new Error(`MeliPayamak error ${code}`);
      }
    },
  };
}
