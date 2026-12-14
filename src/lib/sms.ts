import type { SmsMessageType, SmsStatus } from "@/types/database";

export type SmsProviderName = "mock" | "arkesel" | "hubtel";

const SMS_REQUEST_TIMEOUT_MS = 8_000;
const SMS_TRANSIENT_RETRY_DELAY_MS = 150;
const ARKESEL_BULK_CHUNK_SIZE = 500;
const DEFAULT_SMS_CONCURRENCY = 35;

export interface SendSmsParams {
  to: string;
  body: string;
  eventId?: string | null;
  participantId?: string | null;
  messageType?: SmsMessageType;
}

export interface TemplatedBulkRecipient {
  to: string;
  name: string;
  ticketCode?: string | null;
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

export interface SmsBalanceInfo {
  provider: SmsProviderName;
  status: "ok" | "mock" | "cached" | "error";
  smsCredits: number | null;
  mainBalance: string | null;
  checkedAt: string;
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

/**
 * Converts `{name}` / `{ticket_code}` templates to Arkesel's `<%var%>` syntax
 * while inlining shared `event_name` directly into the message text.
 */
export function compileArkeselTemplate(
  template: string,
  eventName: string
): {
  message: string;
  usesName: boolean;
  usesTicketCode: boolean;
} {
  let usesName = false;
  let usesTicketCode = false;

  const message = template.replace(
    /\{(name|event_name|ticket_code)\}/gi,
    (_, rawKey: string) => {
      const key = rawKey.toLowerCase();
      if (key === "event_name") {
        return eventName.trim();
      }
      if (key === "name") {
        usesName = true;
        return "<%name%>";
      }
      if (key === "ticket_code") {
        usesTicketCode = true;
        return "<%ticket_code%>";
      }
      return "";
    }
  );

  return { message, usesName, usesTicketCode };
}

export function calculateSmsSegments(message: string): {
  length: number;
  segments: number;
  encoding: "GSM-7" | "Unicode";
  remainingInSegment: number;
} {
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
    return runWithConcurrency(items, Math.min(concurrency, 30), (item) =>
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

/**
 * High-speed personalized bulk SMS sender.
 * When using Arkesel with personalized `{name}` / `{ticket_code}` variables, sends up to
 * 500 personalized recipients per single HTTP request via `/api/v2/sms/template/send`,
 * falling back cleanly to `sendBulkSms` if template validation is rejected.
 */
export async function sendTemplatedBulkSms(options: {
  template: string;
  eventTitle: string;
  recipients: TemplatedBulkRecipient[];
  concurrency?: number;
}): Promise<{
  results: SendSmsResult[];
  renderedBodies: string[];
}> {
  const { template, eventTitle, recipients } = options;
  const concurrency = options.concurrency ?? DEFAULT_SMS_CONCURRENCY;

  const renderedBodies = recipients.map((rec) =>
    renderSmsTemplate(template, {
      name: rec.name,
      event_name: eventTitle,
      ticket_code: rec.ticketCode,
    })
  );

  if (recipients.length === 0) {
    return { results: [], renderedBodies };
  }

  const provider = resolveSmsProvider();
  const senderId = getSmsSenderId();

  if (provider !== "arkesel") {
    const results = await sendBulkSms(
      recipients.map((rec, idx) => ({
        to: rec.to,
        body: renderedBodies[idx],
        eventId: rec.eventId,
        participantId: rec.participantId,
        messageType: rec.messageType,
      })),
      concurrency
    );
    return { results, renderedBodies };
  }

  const compiled = compileArkeselTemplate(template, eventTitle);

  // If no per-recipient variables appear, standard `/sms/send` already packs 500 recipients/request cleanly.
  if (!compiled.usesName && !compiled.usesTicketCode) {
    const results = await sendBulkSms(
      recipients.map((rec, idx) => ({
        to: rec.to,
        body: renderedBodies[idx],
        eventId: rec.eventId,
        participantId: rec.participantId,
        messageType: rec.messageType,
      })),
      concurrency
    );
    return { results, renderedBodies };
  }

  // Partition into chunks of up to 500 unique phone numbers (object keys must be unique per request)
  type ChunkItem = {
    index: number;
    phoneNoPlus: string;
    vars: Record<string, string>;
  };

  const chunks: ChunkItem[][] = [];
  let currentChunk: ChunkItem[] = [];
  let seenPhones = new Set<string>();

  recipients.forEach((rec, index) => {
    const phoneNoPlus = rec.to.trim().replace(/^\+/, "");
    const vars: Record<string, string> = {};
    if (compiled.usesName) {
      vars.name = rec.name.trim() || "Guest";
    }
    if (compiled.usesTicketCode) {
      vars.ticket_code = (rec.ticketCode || "").trim();
    }

    if (
      currentChunk.length >= ARKESEL_BULK_CHUNK_SIZE ||
      seenPhones.has(phoneNoPlus)
    ) {
      if (currentChunk.length > 0) {
        chunks.push(currentChunk);
      }
      currentChunk = [];
      seenPhones = new Set<string>();
    }

    seenPhones.add(phoneNoPlus);
    currentChunk.push({ index, phoneNoPlus, vars });
  });

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  const results = new Array<SendSmsResult>(recipients.length);

  await runWithConcurrency(chunks, Math.min(concurrency, 12), async (chunk) => {
    const templateAttempt = await sendViaArkeselTemplateBatch(
      chunk,
      compiled.message,
      senderId
    );

    if (templateAttempt.fallbackRequired) {
      const fallbackResults = await sendBulkSms(
        chunk.map((entry) => ({
          to: recipients[entry.index].to,
          body: renderedBodies[entry.index],
          eventId: recipients[entry.index].eventId,
          participantId: recipients[entry.index].participantId,
          messageType: recipients[entry.index].messageType,
        })),
        concurrency
      );
      chunk.forEach((entry, offset) => {
        results[entry.index] = fallbackResults[offset];
      });
      return;
    }

    chunk.forEach((entry, offset) => {
      results[entry.index] = templateAttempt.results[offset];
    });
  });

  return { results, renderedBodies };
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJsonWithFastRetry(
  url: string,
  init: Omit<RequestInit, "signal">
): Promise<{
  res: Response;
  data: Record<string, unknown>;
}> {
  let lastErr: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(SMS_REQUEST_TIMEOUT_MS),
      });

      const isTransientStatus =
        res.status === 502 || res.status === 503 || res.status === 504;
      if (isTransientStatus && attempt === 0) {
        await res.arrayBuffer().catch(() => undefined);
        await sleep(SMS_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }

      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      return { res, data };
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await sleep(SMS_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
      throw err;
    }
  }

  throw lastErr;
}

function mapArkeselSuccessResponse(
  resStatus: number,
  data: Record<string, unknown>,
  formattedRecipients: string[]
): SendSmsResult[] {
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
              httpStatus: resStatus,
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
          response: { httpStatus: resStatus, ...data },
          error: "Recipient was omitted or rejected by Arkesel.",
        };
      });
    }
  }

  return formattedRecipients.map(() => ({
    ok: true,
    provider: "arkesel",
    status: "sent",
    response: { httpStatus: resStatus, ...data },
  }));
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
    const { res, data } = await fetchJsonWithFastRetry(
      "https://sms.arkesel.com/api/v2/sms/send",
      {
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
      }
    );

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

    return mapArkeselSuccessResponse(res.status, data, formattedRecipients);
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

async function sendViaArkeselTemplateBatch(
  chunk: Array<{
    index: number;
    phoneNoPlus: string;
    vars: Record<string, string>;
  }>,
  templateMessage: string,
  senderId: string
): Promise<{
  fallbackRequired: boolean;
  results: SendSmsResult[];
}> {
  const apiKey = process.env.SMS_API_KEY?.trim() || "";
  const recipientsMap: Record<string, Record<string, string>> = {};
  const formattedRecipients: string[] = [];

  for (const item of chunk) {
    recipientsMap[item.phoneNoPlus] = item.vars;
    formattedRecipients.push(item.phoneNoPlus);
  }

  try {
    const { res, data } = await fetchJsonWithFastRetry(
      "https://sms.arkesel.com/api/v2/sms/template/send",
      {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sender: senderId,
          message: templateMessage,
          recipients: recipientsMap,
        }),
      }
    );

    const ok = res.ok && data.status !== "error";
    if (!ok) {
      // Fallback to standard `/sms/send` only if template syntax/validation caused HTTP 400/422
      if (res.status === 400 || res.status === 422) {
        return { fallbackRequired: true, results: [] };
      }
      const errorMsg = String(
        data.message || `Arkesel responded with HTTP ${res.status}`
      );
      return {
        fallbackRequired: false,
        results: formattedRecipients.map(() => ({
          ok: false,
          provider: "arkesel",
          status: "failed",
          response: { httpStatus: res.status, ...data },
          error: errorMsg,
        })),
      };
    }

    return {
      fallbackRequired: false,
      results: mapArkeselSuccessResponse(res.status, data, formattedRecipients),
    };
  } catch (err) {
    const messageErr = formatErrorMessage(
      err,
      "Network error calling Arkesel template API"
    );
    return {
      fallbackRequired: false,
      results: formattedRecipients.map(() => ({
        ok: false,
        provider: "arkesel",
        status: "failed",
        response: { error: messageErr },
        error: messageErr,
      })),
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
    const { res, data } = await fetchJsonWithFastRetry(
      "https://smsc.hubtel.com/v1/messages/send",
      {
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
      }
    );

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

export function parseArkeselBalancePayload(
  payload: Record<string, unknown>
): { smsCredits: number | null; mainBalance: string | null } {
  const candidates: Array<Record<string, unknown>> = [payload];
  const rawData = payload.data;

  if (Array.isArray(rawData)) {
    for (const item of rawData) {
      if (item && typeof item === "object") {
        candidates.push(item as Record<string, unknown>);
      }
    }
  } else if (rawData && typeof rawData === "object") {
    candidates.push(rawData as Record<string, unknown>);
  }

  let rawSms: unknown;
  let rawMain: unknown;
  for (const obj of candidates) {
    if (rawSms === undefined && obj.sms_balance !== undefined) {
      rawSms = obj.sms_balance;
    }
    if (rawMain === undefined && obj.main_balance !== undefined) {
      rawMain = obj.main_balance;
    }
  }

  let smsCredits: number | null = null;
  if (rawSms !== undefined && rawSms !== null && String(rawSms).trim() !== "") {
    const parsedNum = Number(String(rawSms).replace(/[^0-9.-]/g, ""));
    if (Number.isFinite(parsedNum)) {
      smsCredits = parsedNum;
    }
  }

  let mainBalance: string | null = null;
  if (rawMain !== undefined && rawMain !== null && String(rawMain).trim() !== "") {
    const rawStr = String(rawMain).trim();
    if (/^[A-Za-z]/.test(rawStr)) {
      mainBalance = rawStr.replace(/\s+/g, " ");
    } else {
      const numeric = Number(rawStr.replace(/[^0-9.-]/g, ""));
      mainBalance = Number.isFinite(numeric)
        ? `GHS ${numeric.toFixed(2)}`
        : rawStr;
    }
  }

  return { smsCredits, mainBalance };
}

export async function fetchLiveSmsBalance(): Promise<SmsBalanceInfo> {
  const provider = resolveSmsProvider();
  const checkedAt = new Date().toISOString();

  if (provider === "mock") {
    return {
      provider: "mock",
      status: "mock",
      smsCredits: null,
      mainBalance: null,
      checkedAt,
    };
  }

  if (provider === "hubtel") {
    return {
      provider: "hubtel",
      status: "error",
      smsCredits: null,
      mainBalance: null,
      checkedAt,
      error: "Live balance check is currently supported for Arkesel only.",
    };
  }

  const apiKey = process.env.SMS_API_KEY?.trim() || "";
  try {
    const res = await fetch(
      "https://sms.arkesel.com/api/v2/clients/balance-details",
      {
        method: "GET",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5_000),
      }
    );

    const data = (await res.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    if (!res.ok || data.status === "error") {
      return {
        provider: "arkesel",
        status: "error",
        smsCredits: null,
        mainBalance: null,
        checkedAt,
        error: String(
          data.message || `Failed to fetch Arkesel balance (HTTP ${res.status}).`
        ),
      };
    }

    const parsed = parseArkeselBalancePayload(data);
    if (parsed.smsCredits === null && parsed.mainBalance === null) {
      return {
        provider: "arkesel",
        status: "error",
        smsCredits: null,
        mainBalance: null,
        checkedAt,
        error: "Arkesel balance response did not include balance details.",
      };
    }

    return {
      provider: "arkesel",
      status: "ok",
      smsCredits: parsed.smsCredits,
      mainBalance: parsed.mainBalance,
      checkedAt,
    };
  } catch (err) {
    return {
      provider: "arkesel",
      status: "error",
      smsCredits: null,
      mainBalance: null,
      checkedAt,
      error: formatErrorMessage(err, "Unable to reach Arkesel balance API."),
    };
  }
}

export async function runInBatches<T, R>(
  items: T[],
  batchSize: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  return runWithConcurrency(items, batchSize, (item) => worker(item));
}
