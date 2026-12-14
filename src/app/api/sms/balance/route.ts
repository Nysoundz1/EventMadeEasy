import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { getAdminSmsBalance } from "@/lib/sms-balance";

export async function GET() {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const balance = await getAdminSmsBalance();

  return NextResponse.json(
    { balance },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
