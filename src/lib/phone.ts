export type PhoneNormalizationResult =
  | { valid: true; e164: string; formatted: string }
  | { valid: false; error: string };

/**
 * Normalizes Ghana (+233) local/international numbers and general E.164 international numbers.
 * Examples:
 * - "024 123 4567" -> "+233241234567"
 * - "233241234567" -> "+233241234567"
 * - "+233 24 123 4567" -> "+233241234567"
 * - "+44 7911 123456" -> "+447911123456"
 */
export function normalizePhone(rawInput: string): PhoneNormalizationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: "Phone number is required." };
  }

  let cleaned = trimmed.replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  // Ghana local format: 0XXXXXXXXX (10 digits starting with 0)
  if (/^0[235][0-9]{8}$/.test(cleaned) || /^0[0-9]{9}$/.test(cleaned)) {
    const e164 = `+233${cleaned.slice(1)}`;
    return {
      valid: true,
      e164,
      formatted: formatPhoneDisplay(e164),
    };
  }

  // Ghana number without leading +: 233XXXXXXXXX (12 digits)
  if (/^233[0-9]{9}$/.test(cleaned)) {
    const e164 = `+${cleaned}`;
    return {
      valid: true,
      e164,
      formatted: formatPhoneDisplay(e164),
    };
  }

  // International E.164 format
  if (/^\+[1-9][0-9]{7,14}$/.test(cleaned)) {
    return {
      valid: true,
      e164: cleaned,
      formatted: formatPhoneDisplay(cleaned),
    };
  }

  return {
    valid: false,
    error:
      "Enter a valid Ghana phone number (e.g. 024 123 4567 or +233241234567) or international +E.164 number.",
  };
}

export function formatPhoneDisplay(phone: string): string {
  const cleaned = phone.trim();
  if (/^\+233[0-9]{9}$/.test(cleaned)) {
    const local = cleaned.slice(4);
    return `+233 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
  }
  return cleaned;
}
