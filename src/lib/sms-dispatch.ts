import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { sendSms, type SendSmsResult } from "@/lib/sms";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SmsMessageType } from "@/types/database";

export interface DispatchParticipantSmsInput {
  to: string;
  body: string;
  eventId: string;
  participantId: string | null;
  messageType: SmsMessageType;
  markWelcomeSentOnSuccess?: boolean;
}

/**
 * Sends a single SMS and persists its log (and optional welcome flag) in parallel.
 * Designed for use inside Next.js `after()` so user responses never block on SMS I/O.
 */
export async function sendAndLogParticipantSms(
  input: DispatchParticipantSmsInput
): Promise<SendSmsResult> {
  try {
    const smsResult = await sendSms({
      to: input.to,
      body: input.body,
      eventId: input.eventId,
      participantId: input.participantId,
      messageType: input.messageType,
    });

    await recordSmsLogAndStatus({
      ...input,
      smsResult,
    });

    return smsResult;
  } catch (err) {
    const errorMsg =
      err instanceof Error ? err.message : "Unexpected SMS dispatch error.";
    console.error("[SMS DISPATCH ERROR]", err);
    return {
      ok: false,
      provider: "mock",
      status: "failed",
      response: { error: errorMsg },
      error: errorMsg,
    };
  }
}

/**
 * Inserts an `sms_logs` row and updates `welcome_sms_sent` in parallel when applicable.
 */
export async function recordSmsLogAndStatus(options: {
  to: string;
  body: string;
  eventId: string;
  participantId: string | null;
  messageType: SmsMessageType;
  smsResult: SendSmsResult;
  markWelcomeSentOnSuccess?: boolean;
}): Promise<void> {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return;
  }

  try {
    const admin = createAdminClient();
    const shouldMarkWelcome =
      Boolean(options.markWelcomeSentOnSuccess) &&
      Boolean(options.participantId) &&
      (options.smsResult.status === "sent" ||
        options.smsResult.status === "mocked");

    const tasks: PromiseLike<unknown>[] = [
      admin.from("sms_logs").insert({
        event_id: options.eventId,
        participant_id: options.participantId,
        recipient_phone: options.to,
        message_type: options.messageType,
        message_body: options.body,
        provider: options.smsResult.provider,
        status: options.smsResult.status,
        provider_response: options.smsResult.response,
      }),
    ];

    if (shouldMarkWelcome && options.participantId) {
      tasks.push(
        admin
          .from("participants")
          .update({ welcome_sms_sent: true })
          .eq("id", options.participantId)
      );
    }

    await Promise.all(tasks);
  } catch (err) {
    console.error("[SMS LOGGING ERROR]", err);
  }
}

/**
 * Splits large Supabase array operations into safe chunks and runs them concurrently.
 */
export async function chunkExecute<T>(
  items: T[],
  chunkSize: number,
  runner: (chunk: T[]) => PromiseLike<unknown>
): Promise<void> {
  if (items.length === 0) return;
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  await Promise.all(chunks.map((chunk) => runner(chunk)));
}
