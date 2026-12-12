import crypto from "crypto";
import { cookies } from "next/headers";
import { getKioskSessionSecret } from "@/lib/env";

const KIOSK_COOKIE_PREFIX = "eme_kiosk_";
const KIOSK_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface KioskTokenPayload {
  eventId: string;
  iat: number;
  exp: number;
}

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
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
  if (!token || !isValidUuid(expectedEventId)) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  let secret: string;
  try {
    secret = getKioskSessionSecret();
  } catch {
    return false;
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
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
    if (
      typeof payload.iat !== "number" ||
      typeof payload.exp !== "number" ||
      payload.exp <= payload.iat ||
      payload.exp - payload.iat > KIOSK_TTL_MS + 1000
    ) {
      return false;
    }
    if (Date.now() > payload.exp) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function isKioskAuthenticated(eventId: string): Promise<boolean> {
  if (!isValidUuid(eventId)) return false;
  const cookieStore = await cookies();
  const cookie = cookieStore.get(getKioskCookieName(eventId));
  return verifyKioskToken(cookie?.value, eventId);
}
