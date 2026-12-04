"use client";

import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/utils";

export function WhatsAppButton() {
  const number = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "233200000000"
  ).replace(/[^0-9]/g, "");

  const href = buildWhatsAppUrl(
    number,
    "Hello EventWithNexGenDS! I would like to inquire about booking tablets & attendance management for an upcoming event."
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with EventWithNexGenDS on WhatsApp"
      className="no-print group fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/25 transition-all hover:scale-105 hover:bg-emerald-500"
    >
      <MessageCircle className="h-5 w-5 shrink-0" />
      <span className="hidden sm:inline">WhatsApp Support</span>
    </a>
  );
}
