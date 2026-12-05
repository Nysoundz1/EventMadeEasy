import type { SmsMessageType, SmsStatus } from "@/types/database";

export type SmsProviderName = "mock" | "arkesel" | "hubtel";

const SMS_REQUEST_TIMEOUT_MS = 12_000;
const ARKESEL_BULK_CHUNK_SIZE = 500;
const DEFAULT_SMS_CONCURRENCY = 25;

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

export function getSmsSenderId(): string {
  return (process.env.SMS_SENDER_ID || "EventEasy").trim().slice(0, 11);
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
  const senderId = getSmsSenderId();
  const recipient = params.to.trim();

  if (provider === "mock") {
    console.info(
      `[SMS MOCK] To: ${recipient} | Sender: ${senderId} | Type: ${params.messageType || "custom"} | Body: ${params.body}`
    );
    return createMockResult(senderId, recipient);
  }

  if (provider === "arkesel") {
    const [result] = await sendViaArkeselBatch([recipient], params.body, senderId);
    return result;
  }

  return sendViaHubtel(recipient, params.body, senderId);
}

/**
 * Dispatches multiple SMS messages using Arkesel multi-recipient grouping when
 * message bodies match, and a bounded sliding worker pool for unique bodies.
 */
export async function sendBulkSms(
  items: SendSmsParams[],
  concurrency = DEFAULT_SMS_CONCURRENCY
): Promise<SendSmsResult[]> {
  if (items.length === 0) return [];

  const provider = resolveSmsProvider();
  const senderId = getSmsSenderId();

  if (provider === "mock") {
    console.info(
      `[SMS MOCK BULK] Count: ${items.length} | Sender: ${senderId}`
    );
    return items.map((item) => createMockResult(senderId, item.to.trim()));
  }

  if (provider === "hubtel") {
    return runWithConcurrency(items, Math.min(concurrency, 20), (item) =>
      sendViaHubtel(item.to.trim(), item.body, senderId)
    );
  }

  // Group identical rendered messages so static blasts go out in up to 500-recipient chunks per HTTP request.
  const groups = new Map<string, Array<{ index: number; to: string }>>();
  items.forEach((item, index) => {
    const bucket = groups.get(item.body);
    const entry = { index, to: item.to.trim() };
    if (bucket) {
      bucket.push(entry);
    } else {
      groups.set(item.body, [entry]);
    }
  });

  const chunks: Array<{
    body: string;
    entries: Array<{ index: number; to: string }>;
  }> = [];

  for (const [body, entries] of groups.entries()) {
    for (let i = 0; i < entries.length; i += ARKESEL_BULK_CHUNK_SIZE) {
      chunks.push({
        body,
        entries: entries.slice(i, i + ARKESEL_BULK_CHUNK_SIZE),
      });
    }
  }

  const results = new Array<SendSmsResult>(items.length);

  await runWithConcurrency(chunks, concurrency, async (chunk) => {
    const chunkResults = await sendViaArkeselBatch(
      chunk.entries.map((entry) => entry.to),
      chunk.body,
      senderId
    );
    chunk.entries.forEach((entry, offset) => {
      results[entry.index] = chunkResults[offset];
    });
  });

  return results;
}

function createMockResult(senderId: string, recipient: string): SendSmsResult {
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

function formatErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      return `SMS request timed out after ${SMS_REQUEST_TIMEOUT_MS / 1000}s`;
    }
    return err.message;
  }
  return fallback;
}

async function sendViaArkeselBatch(
  recipientsE164: string[],
  message: string,
  senderId: string
): Promise<SendSmsResult[]> {
  const apiKey = process.env.SMS_API_KEY?.trim() || "";
  const formattedRecipients = recipientsE164.map((r) =>
    r.trim().replace(/^\+/, "")
  );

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
        recipients: formattedRecipients,
      }),
      signal: AbortSignal.timeout(SMS_REQUEST_TIMEOUT_MS),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const ok = res.ok && data.status !== "error";

    if (!ok) {
      const errorMsg = String(
        data.message || `Arkesel responded with HTTP ${res.status}`
      );
      return formattedRecipients.map(() => ({
        ok: false,
        provider: "arkesel",
        status: "failed",
        response: { httpStatus: res.status, ...data },
        error: errorMsg,
      }));
    }

    const entries = Array.isArray(data.data) ? data.data : null;
    if (entries && entries.length > 0) {
      const deliveredByPhone = new Map<string, Record<string, unknown>>();
      for (const entry of entries) {
        if (entry && typeof entry === "object") {
          const rec = entry as Record<string, unknown>;
          const normalizedRec = String(rec.recipient ?? "")
            .trim()
            .replace(/^\+/, "");
          if (normalizedRec) {
            deliveredByPhone.set(normalizedRec, rec);
          }
        }
      }

      if (deliveredByPhone.size > 0) {
        return formattedRecipients.map((phone) => {
          const matched = deliveredByPhone.get(phone);
          if (matched) {
            return {
              ok: true,
              provider: "arkesel",
              status: "sent",
              response: {
                httpStatus: res.status,
                status: data.status,
                data: [matched],
                sms_balance: data.sms_balance,
                main_balance: data.main_balance,
              },
            };
          }
          return {
            ok: false,
            provider: "arkesel",
            status: "failed",
            response: { httpStatus: res.status, ...data },
            error: "Recipient was omitted or rejected by Arkesel.",
          };
        });
      }
    }

    return formattedRecipients.map(() => ({
      ok: true,
      provider: "arkesel",
      status: "sent",
      response: { httpStatus: res.status, ...data },
    }));
  } catch (err) {
    const messageErr = formatErrorMessage(
      err,
      "Network error calling Arkesel API"
    );
    return formattedRecipients.map(() => ({
      ok: false,
      provider: "arkesel",
      status: "failed",
      response: { error: messageErr },
      error: messageErr,
    }));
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
      signal: AbortSignal.timeout(SMS_REQUEST_TIMEOUT_MS),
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
    const messageErr = formatErrorMessage(
      err,
      "Network error calling Hubtel API"
    );
    return {
      ok: false,
      provider: "hubtel",
      status: "failed",
      response: { error: messageErr },
      error: messageErr,
    };
  }
}

/**
 * Executes async work using a sliding concurrency pool without head-of-line batch stalls.
 */
export async function runWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const limit = Math.max(1, Math.min(concurrency, items.length));
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function nextWorker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => nextWorker()));
  return results;
}

export async function runInBatches<T, R>(
  items: T[],
  batchSize: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  return runWithConcurrency(items, batchSize, (item) => worker(item));
}
