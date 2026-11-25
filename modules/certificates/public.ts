import "server-only";
import QRCode from "qrcode";
import { env } from "@/lib/env";
import { signId, verifySignedId } from "@/lib/signed-token";
import { getCertificateDto } from "./service";
import { VERIFY_PATH } from "./kinds";

const PURPOSE = "certificate";

/** Absolute public inquiry URL of a certificate (signed, D-1011). */
export const verifyUrl = (id: string) =>
  `${env().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}${VERIFY_PATH}/${signId(PURPOSE, id)}`;

/** QR code (PNG data URL) of the inquiry URL. */
export const verifyQr = (id: string) => QRCode.toDataURL(verifyUrl(id), { margin: 1, width: 180 });

/** What the public inquiry page may show — no scores, results or notes. */
export async function publicCertificate(token: string) {
  const id = verifySignedId(PURPOSE, token);
  const c = id ? await getCertificateDto(id) : null;
  if (!c || c.status === "pending") return null;
  return {
    number: c.number,
    holder: c.person.fullName,
    family: c.family.name,
    levelLabel: c.levelLabel,
    state: c.state,
    stateLabel: c.stateLabel,
    issuedAt: c.issuedAt,
    expiresAt: c.expiresAt,
    endedAt: c.endedAt,
  };
}
