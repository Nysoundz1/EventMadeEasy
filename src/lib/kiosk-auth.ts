import crypto from "crypto";
import { cookies } from "next/headers";
import { getKioskSessionSecret } from "@/lib/env";

const KIOSK_COOKIE_PREFIX = "eme_kiosk_";
const KIOSK_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

interface KioskTokenPayload {
  eventId: string;
  iat: number;
  exp: number;
}

export function getKioskCookieName(eventId: string): string {
  const safeId = eventId.replace(/[^a-zA-Z0-9_-]/g, "");
  return `${KIOSK_COOKIE_PREFIX}${safeId}`;
}

export function signKioskToken(eventId: string): string {
  const now = Date.now();
  const payload: KioskTokenPayload = {
    eventId,
    iat: now,
    exp: now + KIOSK_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getKioskSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyKioskToken(
  token: string | undefined,
  expectedEventId: string
): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  const expectedSig = crypto
    .createHmac("sha256", getKioskSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBufA = Buffer.from(providedSig, "utf8");
  const sigBufB = Buffer.from(expectedSig, "utf8");
  if (sigBufA.length !== sigBufB.length) return false;
  if (!crypto.timingSafeEqual(sigBufA, sigBufB)) return false;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as KioskTokenPayload;

    if (payload.eventId !== expectedEventId) return false;
    if (typeof payload.exp !== "number" || Date.now() > payload.exp) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function isKioskAuthenticated(eventId: string): Promise<boolean> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(getKioskCookieName(eventId));
  return verifyKioskToken(cookie?.value, eventId);
}
