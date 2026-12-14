export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) return false;
  if (
    url.includes("your-project-id") ||
    anonKey.includes("your-supabase-anon-key")
  ) {
    return false;
  }

  return url.startsWith("https://") || url.startsWith("http://");
}

export function hasServiceRoleKey(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(key && !key.includes("your-supabase-service-role-key"));
}

export function getKioskSessionSecret(): string {
  const secret = process.env.KIOSK_SESSION_SECRET?.trim();
  if (
    secret &&
    secret.length >= 16 &&
    !secret.includes("replace-with-a-long-random")
  ) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "KIOSK_SESSION_SECRET must be configured with at least 16 characters in production."
    );
  }

  return "dev-only-eventmadeeasy-kiosk-session-secret-change-in-production";
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && (raw.startsWith("https://") || raw.startsWith("http://"))) {
    return raw.replace(/\/+$/, "");
  }
  return "https://eventsmeasy.com";
}

export function getPublicContactInfo() {
  return {
    whatsappNumber: (
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "233200000000"
    ).replace(/[^0-9]/g, ""),
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@eventmadeeasy.com",
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "+233 20 000 0000",
    location: process.env.NEXT_PUBLIC_CONTACT_LOCATION || "Accra, Ghana",
  };
}
