import type { SmsMessageType, SmsStatus } from "@/types/database";

export type SmsProviderName = "mock" | "arkesel" | "hubtel";

export interface SendSmsParams {
  to: string;
  body: string;
  eventId?: string | null;
  participantId?: string | null;
  messageType?: SmsMessageType;
}

export interface SendSmsResult {
  ok: boolean;
  provider: SmsProviderName;
  status: SmsStatus;
  response: Record<string, unknown>;
  error?: string;
}

export function resolveSmsProvider(): SmsProviderName {
  const configured = (process.env.SMS_PROVIDER || "mock").toLowerCase().trim();
  const apiKey = process.env.SMS_API_KEY?.trim();

  if (!apiKey) {
    return "mock";
  }

  if (configured === "arkesel") return "arkesel";
  if (configured === "hubtel") return "hubtel";
  return "mock";
}

export function renderSmsTemplate(
  template: string,
  variables: {
    name: string;
    event_name: string;
    ticket_code?: string | null;
  }
): string {
  return template
    .replace(/\{name\}/gi, variables.name.trim())
    .replace(/\{event_name\}/gi, variables.event_name.trim())
    .replace(/\{ticket_code\}/gi, (variables.ticket_code || "").trim());
}

export function calculateSmsSegments(message: string): {
  length: number;
  segments: number;
  encoding: "GSM-7" | "Unicode";
  remainingInSegment: number;
} {
  // Check for non-GSM-7 characters (e.g. emojis, curly quotes, accented characters outside GSM-7)
  const gsm7Basic =
    /^[@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞ ÆæßÉ !"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà^{}\\[~\]|€]*$/;
  const isGsm = gsm7Basic.test(message);
  const length = message.length;

  if (length === 0) {
    return {
      length: 0,
      segments: 0,
      encoding: "GSM-7",
      remainingInSegment: 160,
    };
  }

  if (isGsm) {
    if (length <= 160) {
      return {
        length,
        segments: 1,
        encoding: "GSM-7",
        remainingInSegment: 160 - length,
      };
    }
    const segments = Math.ceil(length / 153);
    return {
      length,
      segments,
      encoding: "GSM-7",
      remainingInSegment: segments * 153 - length,
    };
  }

  if (length <= 70) {
    return {
      length,
      segments: 1,
      encoding: "Unicode",
      remainingInSegment: 70 - length,
    };
  }

  const segments = Math.ceil(length / 67);
  return {
    length,
    segments,
    encoding: "Unicode",
    remainingInSegment: segments * 67 - length,
  };
}

export async function sendSms(params: SendSmsParams): Promise<SendSmsResult> {
  const provider = resolveSmsProvider();
  const senderId = (process.env.SMS_SENDER_ID || "EventEasy").trim().slice(0, 11);
  const recipient = params.to.trim();

  if (provider === "mock") {
    console.info(
      `[SMS MOCK] To: ${recipient} | Sender: ${senderId} | Type: ${params.messageType || "custom"} | Body: ${params.body}`
    );
    return {
      ok: true,
      provider: "mock",
      status: "mocked",
      response: {
        mode: "mock",
        senderId,
        recipient,
        timestamp: new Date().toISOString(),
      },
    };
  }

  if (provider === "arkesel") {
    return sendViaArkesel(recipient, params.body, senderId);
  }

  return sendViaHubtel(recipient, params.body, senderId);
}

async function sendViaArkesel(
  recipientE164: string,
  message: string,
  senderId: string
): Promise<SendSmsResult> {
  const apiKey = process.env.SMS_API_KEY?.trim() || "";
  const formattedRecipient = recipientE164.replace(/^\+/, "");

  try {
    const res = await fetch("https://sms.arkesel.com/api/v2/sms/send", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: senderId,
        message,
        recipients: [formattedRecipient],
      }),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const ok = res.ok && data.status !== "error";

    return {
      ok,
      provider: "arkesel",
      status: ok ? "sent" : "failed",
      response: { httpStatus: res.status, ...data },
      error: ok
        ? undefined
        : String(data.message || `Arkesel responded with HTTP ${res.status}`),
    };
  } catch (err) {
    const messageErr =
      err instanceof Error ? err.message : "Network error calling Arkesel API";
    return {
      ok: false,
      provider: "arkesel",
      status: "failed",
      response: { error: messageErr },
      error: messageErr,
    };
  }
}

async function sendViaHubtel(
  recipientE164: string,
  message: string,
  senderId: string
): Promise<SendSmsResult> {
  const rawKey = process.env.SMS_API_KEY?.trim() || "";
  const rawSecret = process.env.SMS_API_SECRET?.trim() || "";

  let clientId = rawKey;
  let clientSecret = rawSecret;

  if (!clientSecret && rawKey.includes(":")) {
    const [idPart, ...rest] = rawKey.split(":");
    clientId = idPart;
    clientSecret = rest.join(":");
  }

  if (!clientId || !clientSecret) {
    return {
      ok: false,
      provider: "hubtel",
      status: "failed",
      response: {
        error:
          "Hubtel requires SMS_API_KEY (Client ID) and SMS_API_SECRET (Client Secret) or 'clientId:clientSecret'.",
      },
      error: "Missing Hubtel Client ID or Client Secret.",
    };
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const formattedRecipient = recipientE164.replace(/^\+/, "");

  try {
    const res = await fetch("https://smsc.hubtel.com/v1/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        From: senderId,
        To: formattedRecipient,
        Content: message,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const ok = res.ok;

    return {
      ok,
      provider: "hubtel",
      status: ok ? "sent" : "failed",
      response: { httpStatus: res.status, ...data },
      error: ok
        ? undefined
        : String(data.Message || data.message || `Hubtel HTTP ${res.status}`),
    };
  } catch (err) {
    const messageErr =
      err instanceof Error ? err.message : "Network error calling Hubtel API";
    return {
      ok: false,
      provider: "hubtel",
      status: "failed",
      response: { error: messageErr },
      error: messageErr,
    };
  }
}

export async function runInBatches<T, R>(
  items: T[],
  batchSize: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(slice.map(worker));
    results.push(...batchResults);
  }
  return results;
}
